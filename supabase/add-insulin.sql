-- 혈당과 함께 인슐린 주사 단위를 기록할 수 있게 하는 파일입니다.
-- pin-login.sql 을 실행한 프로젝트에서 SQL Editor 로 한 번만 실행하세요. 기존 기록은 그대로 남습니다.

alter table readings
  add column insulin int check (insulin between 1 and 100); -- 인슐린 주사 단위, 안 맞았으면 비워 둠

-- 기록을 읽을 때 인슐린도 함께 돌려줍니다.
create or replace function list_readings(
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

-- 기록을 저장할 때 인슐린 단위를 받도록 함수를 바꿉니다.
drop function add_reading(text, text, int, text, text);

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

revoke execute on function add_reading(text, text, int, text, text, int) from public;
grant execute on function add_reading(text, text, int, text, text, int) to anon, authenticated;
