-- 새 Supabase 프로젝트에서 처음 한 번 실행하는 파일입니다. (SQL Editor 에 붙여 넣고 실행)
-- 맨 아래 set_member 줄의 이름과 PIN을 원하는 값으로 바꾼 뒤 실행하세요.

create table readings (
  id bigint generated always as identity primary key,
  value int not null check (value between 20 and 600), -- mg/dL
  meal text check (meal in ('아침', '점심', '저녁')), -- 취침 전이면 비워 둠
  timing text not null check (timing in ('식전', '식후', '취침 전')),
  insulin int check (insulin between 1 and 100), -- 인슐린 주사 단위, 안 맞았으면 비워 둠
  measured_at timestamptz not null default now()
);

create index readings_time on readings (measured_at desc);

-- 앱에서 표를 직접 읽고 쓸 수 없게 잠급니다. 아래 함수로만 접근합니다.
alter table readings enable row level security;

-- ── 이름 + PIN 로그인 ─────────────────────────────────────────────

create extension if not exists pgcrypto with schema extensions;

-- 로그인할 수 있는 사람들. 앱에서는 직접 읽을 수 없고 아래 함수로만 확인합니다.
create table members (
  name text primary key,
  pin_hash text not null,
  failed_count int not null default 0,
  locked_until timestamptz
);

alter table members enable row level security;

-- 사람 추가 / PIN 변경. SQL Editor 에서만 실행할 수 있습니다.
--   select set_member('할아버지', '1234');
create function set_member(p_name text, p_pin text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_pin !~ '^[0-9]{4}$' then
    raise exception 'PIN은 숫자 4자리여야 합니다';
  end if;
  insert into public.members (name, pin_hash)
  values (p_name, extensions.crypt(p_pin, extensions.gen_salt('bf')))
  on conflict (name) do update
    set pin_hash = excluded.pin_hash, failed_count = 0, locked_until = null;
end
$$;

revoke execute on function set_member(text, text) from public, anon, authenticated;

-- 이름과 PIN 확인. 'ok' / 'wrong' / 'locked' 중 하나를 돌려줍니다.
-- 5번 연속으로 틀리면 그 이름은 10분 동안 잠깁니다.
create function login(p_name text, p_pin text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  m public.members;
begin
  select * into m from public.members where name = p_name for update;
  if not found then
    return 'wrong';
  end if;
  if m.locked_until > now() then
    return 'locked';
  end if;
  if m.pin_hash = extensions.crypt(p_pin, m.pin_hash) then
    if m.failed_count > 0 or m.locked_until is not null then
      update public.members set failed_count = 0, locked_until = null where name = p_name;
    end if;
    return 'ok';
  end if;
  if m.failed_count >= 4 then
    update public.members
      set failed_count = 0, locked_until = now() + interval '10 minutes'
      where name = p_name;
  else
    update public.members set failed_count = failed_count + 1 where name = p_name;
  end if;
  return 'wrong';
end
$$;

-- 아래 함수들은 호출할 때마다 이름과 PIN을 확인하고, 결과를 { status, ... } 로 돌려줍니다.

create function list_readings(
  p_name text,
  p_pin text,
  p_from timestamptz default null,
  p_to timestamptz default null,
  p_limit int default 30
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  status text := public.login(p_name, p_pin);
begin
  if status <> 'ok' then
    return jsonb_build_object('status', status);
  end if;
  return jsonb_build_object('status', 'ok', 'rows', coalesce((
    select jsonb_agg(to_jsonb(r) order by r.measured_at desc)
    from (
      select id, value, meal, timing, insulin, measured_at
      from public.readings
      where (p_from is null or measured_at >= p_from)
        and (p_to is null or measured_at < p_to)
      order by measured_at desc
      limit p_limit
    ) r
  ), '[]'::jsonb));
end
$$;

create function add_reading(
  p_name text,
  p_pin text,
  p_value int,
  p_meal text,
  p_timing text,
  p_insulin int default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  status text := public.login(p_name, p_pin);
begin
  if status = 'ok' then
    insert into public.readings (value, meal, timing, insulin)
    values (p_value, p_meal, p_timing, p_insulin);
  end if;
  return jsonb_build_object('status', status);
end
$$;

create function delete_reading(p_name text, p_pin text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  status text := public.login(p_name, p_pin);
begin
  if status = 'ok' then
    delete from public.readings where id = p_id;
  end if;
  return jsonb_build_object('status', status);
end
$$;

-- 앱(로그인 전 상태)에서 호출할 수 있는 것은 이 네 함수뿐입니다.
revoke execute on function login(text, text) from public;
revoke execute on function list_readings(text, text, timestamptz, timestamptz, int) from public;
revoke execute on function add_reading(text, text, int, text, text, int) from public;
revoke execute on function delete_reading(text, text, bigint) from public;
grant execute on function login(text, text) to anon, authenticated;
grant execute on function list_readings(text, text, timestamptz, timestamptz, int) to anon, authenticated;
grant execute on function add_reading(text, text, int, text, text, int) to anon, authenticated;
grant execute on function delete_reading(text, text, bigint) to anon, authenticated;

-- ── 여기를 고쳐서 실행하세요: 로그인할 이름과 숫자 4자리 PIN ──────────
select set_member('할아버지', '0000');
