-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 한 번 실행하세요.

create table readings (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  value int not null check (value between 20 and 600), -- mg/dL
  meal text check (meal in ('아침', '점심', '저녁')), -- 취침 전이면 비워 둠
  timing text not null check (timing in ('식전', '식후', '취침 전')),
  measured_at timestamptz not null default now()
);

create index readings_user_time on readings (user_id, measured_at desc);

-- 로그인한 본인 계정의 기록만 읽고 쓸 수 있게 합니다.
alter table readings enable row level security;

create policy "본인 기록 조회" on readings
  for select to authenticated using (user_id = auth.uid());

create policy "본인 기록 추가" on readings
  for insert to authenticated with check (user_id = auth.uid());

create policy "본인 기록 삭제" on readings
  for delete to authenticated using (user_id = auth.uid());

-- 로그인한 사용자에게 테이블 사용 권한을 줍니다. (어떤 행을 볼 수 있는지는 위 정책이 정합니다.)
grant select, insert, delete on readings to authenticated;
