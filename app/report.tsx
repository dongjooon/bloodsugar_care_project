"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Row = {
  value: number;
  meal: string | null;
  timing: string;
  measured_at: string;
};

// 구분별 평균을 보여 주는 순서
const SLOTS = ["아침 식전", "아침 식후", "점심 식전", "점심 식후", "저녁 식전", "저녁 식후", "취침 전", "식전", "식후"];

const average = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) / values.length);

function thisMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function addMonths(month: Date, n: number) {
  return new Date(month.getFullYear(), month.getMonth() + n, 1);
}

export default function Report() {
  const [month, setMonth] = useState(thisMonth);
  // 어느 달의 결과인지 함께 보관해서, 달을 바꾼 직후 이전 달 숫자가 보이지 않게 한다
  const [loaded, setLoaded] = useState<{ month: Date; rows?: Row[]; error?: string }>();

  useEffect(() => {
    let ignore = false;
    supabase
      .from("readings")
      .select("value, meal, timing, measured_at")
      .gte("measured_at", month.toISOString())
      .lt("measured_at", addMonths(month, 1).toISOString())
      .order("measured_at")
      .then(({ data, error }) => {
        if (!ignore) setLoaded({ month, rows: data ?? undefined, error: error?.message });
      });
    return () => {
      ignore = true;
    };
  }, [month]);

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

function Summary({ month, rows }: { month: Date; rows: Row[] }) {
  const values = rows.map((r) => r.value);

  const bySlot = new Map<string, number[]>();
  const byDay = new Map<number, number[]>();
  for (const r of rows) {
    const slot = r.meal ? `${r.meal} ${r.timing}` : r.timing;
    bySlot.set(slot, [...(bySlot.get(slot) ?? []), r.value]);
    const day = new Date(r.measured_at).getDate();
    byDay.set(day, [...(byDay.get(day) ?? []), r.value]);
  }
  const daily = [...byDay].map(([day, v]) => ({ day, value: average(v) }));

  return (
    <>
      <section className="card">
        <span className="field-label">한 달 평균</span>
        <div className="amount readonly">
          <output>{average(values)}</output>
          <span className="unit">mg/dL</span>
        </div>
        <dl className="rows">
          <div>
            <dt>측정 횟수</dt>
            <dd>{rows.length}회</dd>
          </div>
          <div>
            <dt>가장 높은 값</dt>
            <dd>{Math.max(...values)}</dd>
          </div>
          <div>
            <dt>가장 낮은 값</dt>
            <dd>{Math.min(...values)}</dd>
          </div>
        </dl>
      </section>

      <section className="card">
        <h2>날짜별 평균</h2>
        <MonthChart
          daily={daily}
          days={new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()}
        />
      </section>

      <section className="card">
        <h2>구분별 평균</h2>
        <ul className="readings slots">
          {SLOTS.filter((s) => bySlot.has(s)).map((s) => (
            <li key={s}>
              <span className="tag">{s}</span>
              <span className="count">{bySlot.get(s)!.length}회</span>
              <span className="num">{average(bySlot.get(s)!)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

// 가로축은 1일부터 말일까지, 점 하나가 하루 평균
function MonthChart({ daily, days }: { daily: { day: number; value: number }[]; days: number }) {
  const W = 520;
  const H = 240;
  const LEFT = 52;
  const RIGHT = 28;
  const TOP = 20;
  const BASE = H - 36;
  const values = daily.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (day: number) => LEFT + ((day - 1) * (W - LEFT - RIGHT)) / (days - 1);
  const y = (value: number) => BASE - 12 - ((value - min) / span) * (BASE - 12 - TOP);
  const ticks = [1, 10, 20, days];

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="날짜별 평균 혈당 그래프">
      {(max === min ? [max] : [max, min]).map((v) => (
        <g key={v}>
          <line className="grid dashed" x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} />
          <text className="value" x={LEFT - 10} y={y(v) + 7} textAnchor="end" fontSize={20}>
            {v}
          </text>
        </g>
      ))}
      <line className="grid" x1={LEFT} x2={W - RIGHT} y1={BASE} y2={BASE} />
      {ticks.map((d) => (
        <text key={d} className="axis" x={x(d)} y={H - 8} textAnchor="middle" fontSize={18}>
          {d}일
        </text>
      ))}
      <polyline className="line" points={daily.map((d) => `${x(d.day)},${y(d.value)}`).join(" ")} />
      {daily.map((d) => (
        <circle key={d.day} className="dot solid" cx={x(d.day)} cy={y(d.value)} r={4.5} />
      ))}
    </svg>
  );
}
