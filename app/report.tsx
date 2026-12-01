"use client";

import { useEffect, useState } from "react";
import { type Login, call } from "@/lib/login";

type Row = {
  value: number;
  meal: string | null;
  timing: string;
  insulin: number | null;
  measured_at: string;
};

// 전체 기록 표의 칸 순서
const SLOTS = ["아침 식전", "아침 식후", "점심 식전", "점심 식후", "저녁 식전", "저녁 식후", "취침 전", "식전", "식후"];

function thisMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function addMonths(month: Date, n: number) {
  return new Date(month.getFullYear(), month.getMonth() + n, 1);
}

export default function Report({ login }: { login: Login }) {
  const [month, setMonth] = useState(thisMonth);
  // 어느 달의 결과인지 함께 보관해서, 달을 바꾼 직후 이전 달 숫자가 보이지 않게 한다
  const [loaded, setLoaded] = useState<{ month: Date; rows?: Row[]; error?: string }>();

  useEffect(() => {
    let ignore = false;
    call<{ rows: Row[] }>("list_readings", login, {
      p_from: month.toISOString(),
      p_to: addMonths(month, 1).toISOString(),
      p_limit: 2000,
    }).then(({ data, error }) => {
      // 최신순으로 오므로 날짜순으로 뒤집는다
      if (!ignore) setLoaded({ month, rows: data?.rows.reverse(), error });
    });
    return () => {
      ignore = true;
    };
  }, [login, month]);

  const current = loaded?.month === month ? loaded : undefined;
  const isThisMonth = month.getTime() === thisMonth().getTime();

  return (
    <>
      <div className="month-nav">
        <button className="quiet" onClick={() => setMonth(addMonths(month, -1))}>
          이전 달
        </button>
        <h2>
          {month.getFullYear()}년 {month.getMonth() + 1}월
        </h2>
        <button className="quiet" disabled={isThisMonth} onClick={() => setMonth(addMonths(month, 1))}>
          다음 달
        </button>
      </div>

      {!current && <p className="card empty">불러오는 중입니다.</p>}
      {current?.error && (
        <p className="card message error">
          리포트를 불러오지 못했습니다.
          <small className="detail">{current.error}</small>
        </p>
      )}
      {current?.rows?.length === 0 && <p className="card empty">이 달에는 기록이 없습니다.</p>}
      {current?.rows && current.rows.length > 0 && <Summary month={month} rows={current.rows} />}
    </>
  );
}

const slotOf = (r: Row) => (r.meal ? `${r.meal} ${r.timing}` : r.timing);

function Summary({ month, rows }: { month: Date; rows: Row[] }) {
  // 날짜 → 구분 → 그날 그 구분의 기록들
  const byDay = new Map<number, Map<string, Row[]>>();
  for (const r of rows) {
    const day = new Date(r.measured_at).getDate();
    const slots = byDay.get(day) ?? new Map<string, Row[]>();
    slots.set(slotOf(r), [...(slots.get(slotOf(r)) ?? []), r]);
    byDay.set(day, slots);
  }
  const days = [...byDay.keys()];
  const columns = SLOTS.filter((slot) => rows.some((r) => slotOf(r) === slot));

  const weekday = (day: number) =>
    new Date(month.getFullYear(), month.getMonth(), day).toLocaleDateString("ko-KR", { weekday: "short" });

  return (
    <section className="card">
      <h2>전체 기록</h2>
      <div className="sheet-scroll">
        <table className="sheet">
          <thead>
            <tr>
              <th>날짜</th>
              {columns.map((slot) => (
                <th key={slot}>{slot}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day}>
                <th>
                  {day}일 <small>{weekday(day)}</small>
                </th>
                {columns.map((slot) => (
                  <td key={slot}>
                    {byDay
                      .get(day)!
                      .get(slot)
                      ?.map((r, i) => (
                        <div key={i}>
                          <b>{r.value}</b>
                          {r.insulin !== null && <small>인슐린 {r.insulin}</small>}
                        </div>
                      ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
