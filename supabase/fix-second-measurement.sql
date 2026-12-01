-- import-2026-09-to-12.sql 을 이미 실행한 경우에만, SQL Editor 에서 한 번 실행하세요.
-- 시트에서 옮긴 10~11월의 두 번째 측정을 "점심 식전"에서 "아침 식후"로 바꿉니다. (36건)
-- 12:00 으로 들어간 가져온 기록만 바꾸고, 앱에서 직접 입력한 기록은 건드리지 않습니다.

update readings
set meal = '아침', timing = '식후', measured_at = measured_at - interval '3 hours'
where meal = '점심' and timing = '식전'
  and measured_at >= '2026-10-01 00:00+09' and measured_at < '2026-12-01 00:00+09'
  and (measured_at at time zone 'Asia/Seoul')::time = '12:00';
