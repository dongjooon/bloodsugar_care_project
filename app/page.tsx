"use client";

import { useState } from "react";
import { useLogin } from "@/lib/login";
import Login from "./login";
import Report from "./report";
import Tracker from "./tracker";

export default function Home() {
  const login = useLogin();
  const [tab, setTab] = useState<"log" | "report">("log");

  if (login === undefined) return null;

  return (
    <main>
      <header className="top">
        <h1>혈당 기록</h1>
        <span className="today">
          {new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" })}
        </span>
      </header>
      {login ? (
        <>
          <nav className="tabs">
            <button aria-current={tab === "log" ? "page" : undefined} onClick={() => setTab("log")}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              기록하기
            </button>
            <button aria-current={tab === "report" ? "page" : undefined} onClick={() => setTab("report")}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 20v-7M12 20V5M19 20v-10" />
              </svg>
              월간 리포트
            </button>
          </nav>
          {tab === "log" ? <Tracker login={login} /> : <Report login={login} />}
        </>
      ) : (
        <Login />
      )}
    </main>
  );
}
