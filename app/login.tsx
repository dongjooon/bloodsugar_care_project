"use client";

import { useState } from "react";
import { checkLogin, setLogin } from "@/lib/login";

export default function Login() {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState<{ text: string; detail?: string }>();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const login = { name: name.trim(), pin };
    const result = await checkLogin(login);
    setBusy(false);
    if (result === "ok") setLogin(login);
    else if (result === "wrong") setMessage({ text: "이름이나 비밀번호가 맞지 않습니다." });
    else if (result === "locked") setMessage({ text: "여러 번 틀려서 잠겼습니다. 10분 뒤에 다시 해 주세요." });
    else setMessage({ text: "확인하지 못했습니다. 다시 눌러 주세요.", detail: result.error });
  }

  return (
    <form className="card" onSubmit={submit}>
      <label className="field-label" htmlFor="name">
        이름
      </label>
      <input
        id="name"
        className="text-input"
        type="text"
        autoComplete="username"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <label className="field-label" htmlFor="pin">
        비밀번호 (숫자 4자리)
      </label>
      <input
        id="pin"
        className="text-input pin"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        pattern="[0-9]{4}"
        maxLength={4}
        required
        value={pin}
        onChange={(e) => setPin(e.target.value)}
      />
      <button className="primary" disabled={busy}>
        로그인
      </button>
      {message && (
        <p className="message error" role="status">
          {message.text}
          {message.detail && <small className="detail">{message.detail}</small>}
        </p>
      )}
    </form>
  );
}
