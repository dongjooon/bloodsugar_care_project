"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const BEDTIME = "취침 전";
const MEALS = ["아침", "점심", "저녁", BEDTIME] as const;
const TIMINGS = ["식전", "식후"] as const;

// 지금 시각에 맞는 끼니를 미리 골라 둔다
function currentMeal() {
  const hour = new Date().getHours();
  if (hour < 4) return BEDTIME;
  if (hour < 11) return "아침";
  if (hour < 16) return "점심";
  if (hour < 21) return "저녁";
  return BEDTIME;
}

type Reading = {
  id: number;
  value: number;
  meal: string | null;
  timing: string;
  measured_at: string;
};

function fetchReadings() {
  return supabase
    .from("readings")
    .select("id, value, meal, timing, measured_at")
    .order("measured_at", { ascending: false })
    .limit(30);
}

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });
}

// 최신순으로 정렬된 기록을 날짜별로 묶는다
function groupByDay(readings: Reading[]) {
  const today = formatDay(new Date().toISOString());
  const days: { label: string; items: Reading[] }[] = [];
  for (const r of readings) {
    const day = formatDay(r.measured_at);
    const label = day === today ? "오늘" : day;
    if (days.at(-1)?.label === label) days.at(-1)!.items.push(r);
    else days.push({ label, items: [r] });
  }
  return days;
}

export default function Tracker() {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [value, setValue] = useState("");
  const [meal, setMeal] = useState<string>(currentMeal);
  const [timing, setTiming] = useState<string>(TIMINGS[0]);
  const [message, setMessage] = useState<{ text: string; error?: boolean; detail?: string }>();
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data, error } = await fetchReadings();
    if (error) setMessage({ text: "기록을 불러오지 못했습니다.", error: true, detail: error.message });
    else setReadings(data);
  }

  useEffect(() => {
    let ignore = false;
    fetchReadings().then(({ data, error }) => {
      if (ignore) return;
      if (error) setMessage({ text: "기록을 불러오지 못했습니다.", error: true, detail: error.message });
      else setReadings(data);
    });
    return () => {
      ignore = true;
    };
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from("readings").insert(
      meal === BEDTIME
        ? { value: Number(value), timing: BEDTIME }
        : { value: Number(value), meal, timing },
    );
    setBusy(false);
    if (error) {
      setMessage({ text: "저장하지 못했습니다. 다시 눌러 주세요.", error: true, detail: error.message });
      return;
    }
    setMessage({ text: `${value} 저장했습니다.` });
    setValue("");
    load();
  }

  async function remove(r: Reading) {
    if (!window.confirm(`${formatDay(r.measured_at)} ${formatTime(r.measured_at)} ${r.value} 기록을 지울까요?`)) return;
    const { error } = await supabase.from("readings").delete().eq("id", r.id);
    if (error) setMessage({ text: "지우지 못했습니다.", error: true, detail: error.message });
    else load();
  }

  return (
    <>
      <form className="card" onSubmit={save}>
        <label className="field-label" htmlFor="value">
          혈당 수치
        </label>
        <div className="amount">
          <input
            id="value"
            type="number"
            inputMode="numeric"
            min={20}
            max={600}
            required
            placeholder="0"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <span className="unit">mg/dL</span>
        </div>
        <span className="field-label">언제 쟀나요?</span>
        <div className="segments">
          {MEALS.map((m) => (
            <button key={m} type="button" aria-pressed={meal === m} onClick={() => setMeal(m)}>
              {m}
            </button>
          ))}
        </div>
        {meal !== BEDTIME && (
          <div className="segments">
            {TIMINGS.map((t) => (
              <button key={t} type="button" aria-pressed={timing === t} onClick={() => setTiming(t)}>
                {t}
              </button>
            ))}
          </div>
        )}
        <button className="primary" disabled={busy}>
          저장
        </button>
        {message && (
          <p className={message.error ? "message error" : "message"} role="status">
            {message.text}
            {message.detail && <small className="detail">{message.detail}</small>}
          </p>
        )}
      </form>

      {readings.length >= 2 && (
        <section className="card">
          <h2>최근 추이</h2>
          <Chart readings={readings.slice(0, 7).reverse()} />
        </section>
      )}

      <section className="card">
        <h2>기록</h2>
        {readings.length === 0 && <p className="empty">아직 기록이 없습니다. 위에서 첫 수치를 저장해 보세요.</p>}
        {groupByDay(readings).map((day) => (
          <section key={day.label}>
            <h3 className="day">{day.label}</h3>
            <ul className="readings">
              {day.items.map((r) => (
                <li key={r.id}>
                  <span className="tag">{r.meal ? `${r.meal} ${r.timing}` : r.timing}</span>
                  <span className="time">{formatTime(r.measured_at)}</span>
                  <span className="num">{r.value}</span>
                  <button className="quiet" onClick={() => remove(r)}>
                    삭제
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <p className="logout">
        <button className="quiet" onClick={() => supabase.auth.signOut()}>
          로그아웃
        </button>
      </p>
    </>
  );
}

// 오래된 기록이 왼쪽, 최근 기록이 오른쪽
function Chart({ readings }: { readings: Reading[] }) {
  const W = 520;
  const H = 230;
  const X = 28;
  const TOP = 44;
  const BASE = H - 16;
  const values = readings.map((r) => r.value);
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const last = readings.length - 1;
  const points = readings.map((r, i) => ({
    x: X + (i * (W - X * 2)) / last,
    y: BASE - 24 - ((r.value - min) / span) * (BASE - 24 - TOP),
    value: r.value,
  }));
  const line = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="최근 혈당 추이 그래프">
      <line className="grid" x1={X} x2={W - X} y1={BASE} y2={BASE} />
      <polygon className="area" points={`${X},${BASE} ${line} ${W - X},${BASE}`} />
      <polyline className="line" points={line} />
      {points.map((p, i) => (
        <g key={i}>
          <circle className={i === last ? "dot solid" : "dot"} cx={p.x} cy={p.y} r={i === last ? 8 : 5} />
          <text className="value" x={p.x} y={p.y - 16} textAnchor="middle" fontSize={22}>
            {p.value}
          </text>
        </g>
      ))}
    </svg>
  );
}
