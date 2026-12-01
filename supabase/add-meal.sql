-- 이미 readings 테이블을 만든 경우에만, SQL Editor 에서 한 번 실행하세요.
-- 아침 / 점심 / 저녁 구분 칸을 추가합니다. 기존 기록은 그대로 남습니다.

alter table readings
  add column meal text check (meal in ('아침', '점심', '저녁'));
