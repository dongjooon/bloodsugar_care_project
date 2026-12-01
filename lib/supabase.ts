import { createClient } from "@supabase/supabase-js";

// 로그인은 이름 + PIN으로 직접 확인하므로 Supabase 계정 세션은 쓰지 않는다
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
