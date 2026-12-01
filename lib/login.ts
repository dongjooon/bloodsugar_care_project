import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

export type Login = { name: string; pin: string };

// 한 번 로그인하면 이 기기에 이름과 PIN을 기억해 둔다
const KEY = "blood-sugar-login";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Login | null } | undefined;

function read() {
  const raw = localStorage.getItem(KEY);
  if (cache?.raw !== raw) cache = { raw, value: raw ? JSON.parse(raw) : null };
  return cache!.value;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setLogin(login: Login | null) {
  if (login) localStorage.setItem(KEY, JSON.stringify(login));
  else localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

// undefined: 확인 중(서버 렌더링), null: 로그아웃 상태
export function useLogin(): Login | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

export type LoginStatus = "ok" | "wrong" | "locked";

export async function checkLogin(login: Login): Promise<LoginStatus | { error: string }> {
  const { data, error } = await supabase.rpc("login", { p_name: login.name, p_pin: login.pin });
  return error ? { error: error.message } : data;
}

type Result<T> = { data: T; error?: undefined } | { data?: undefined; error: string };

// 이름과 PIN을 붙여서 DB 함수를 호출한다
export async function call<T = object>(fn: string, login: Login, args: object = {}): Promise<Result<T>> {
  const { data, error } = await supabase.rpc(fn, { p_name: login.name, p_pin: login.pin, ...args });
  if (error) return { error: error.message };
  if (data.status !== "ok") {
    setLogin(null); // PIN이 바뀌었거나 잠긴 경우 로그인 화면으로 돌려보낸다
    return { error: "다시 로그인해 주세요." };
  }
  return { data };
}
