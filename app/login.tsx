"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setFailed(!!error);
    setBusy(false);
  }

  return (
    <form className="card" onSubmit={submit}>
      <label className="field-label" htmlFor="email">
        이메일
      </label>
      <input
        id="email"
        className="text-input"
        type="email"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <label className="field-label" htmlFor="password">
        비밀번호
      </label>
      <input
        id="password"
        className="text-input"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button className="primary" disabled={busy}>
        로그인
      </button>
      {failed && <p className="message error">이메일이나 비밀번호가 맞지 않습니다.</p>}
    </form>
  );
}
