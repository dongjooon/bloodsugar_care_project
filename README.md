# 혈당 기록

할아버지 혈당 수치를 기록하고 가족이 함께 보는 웹앱입니다. Next.js + Supabase, Vercel 배포.

## 처음 설정

### 1. Supabase

1. [supabase.com](https://supabase.com)에서 새 프로젝트를 만듭니다. (Region: Seoul)
2. **SQL Editor**에 `supabase/schema.sql` 내용을 붙여 넣고 실행합니다.
3. **Authentication > Users > Add user**로 할아버지용 계정(이메일·비밀번호)을 하나 만듭니다.
   가족은 이 계정으로 같이 로그인해서 기록을 봅니다.
4. **Authentication > Sign In / Providers**에서 "Allow new users to sign up"을 끕니다.
5. **Project Settings > API Keys**에서 Project URL과 Publishable(anon) key를 복사합니다.

### 2. 내 컴퓨터에서 실행

프로젝트 폴더에 `.env.local` 파일을 만들고 아래 두 줄을 넣습니다.

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_KEY=복사한 키
```

```
npm install
npm run dev
```

http://localhost:3000 에서 확인합니다.

### 3. 배포 (Vercel)

1. 이 폴더를 GitHub 저장소에 올립니다. (`.env.local`은 `.gitignore`에 있어 올라가지 않습니다.)
2. [vercel.com](https://vercel.com)에서 저장소를 Import 합니다.
3. Environment Variables에 위 두 값을 똑같이 넣고 Deploy 합니다.

### 4. 할아버지 폰에 아이콘 추가

배포된 주소를 폰 브라우저로 열고 한 번 로그인한 뒤,
- 안드로이드(Chrome): 메뉴 > 홈 화면에 추가
- 아이폰(Safari): 공유 > 홈 화면에 추가

## 구조

- `app/page.tsx` 로그인 여부에 따라 화면 전환
- `app/login.tsx` 로그인
- `app/tracker.tsx` 입력, 그래프, 기록 목록
- `lib/supabase.ts` Supabase 클라이언트
- `supabase/schema.sql` 테이블과 권한(RLS)
