# Record Archive

개발 과정과 프로젝트 기록을 아카이빙하는 Next.js App Router 웹사이트입니다. 공개 페이지와 기존 디자인은 유지하며, 게시글·이미지·첨부 파일은 Supabase에서 관리합니다.

## 기술 구성

- Next.js App Router, TypeScript
- Supabase Database, Auth, Storage
- React Markdown, rehype-highlight
- Vercel 런타임 배포

## 로컬 실행

1. Node.js 20.9 이상을 설치하고 `npm ci`를 실행합니다.
2. `.env.example`을 `.env.local`로 복사합니다.
3. Supabase 프로젝트의 Project URL과 anon/publishable key를 환경 변수에 설정합니다.
4. Supabase SQL Editor에서 `supabase/schema.sql`을 실행합니다.
5. Supabase Authentication에서 관리자 이메일 계정을 생성하거나 초대합니다.
6. 생성된 계정의 UUID를 `public.admin_users`에 등록합니다.

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'admin@example.com';
```

관리자 이메일은 Supabase Auth에서 이메일/비밀번호 로그인을 허용하고 이메일 확인을 완료해야 합니다. `admin_users` 등록은 Supabase Dashboard SQL Editor 또는 신뢰할 수 있는 관리자 도구에서만 수행하세요. 브라우저에 service role key를 노출하지 마세요.

`.env.local` 예시:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

설정 후 `npm run dev`로 실행합니다. 확인 명령은 `npm run lint`, `npm run build`입니다.

## 게시글과 파일 관리

`/admin`에서 관리자 이메일/비밀번호로 로그인해 게시글을 작성·수정·삭제할 수 있습니다. 본문은 Markdown으로 저장하고 입력과 동시에 미리보기를 제공합니다. 업로드 이미지는 `archive-images`, 문서와 영상은 `archive-files` Storage bucket에 저장됩니다. 대표 이미지, 갤러리, 첨부 파일은 업로드 후 게시글에 연결됩니다.

`supabase/schema.sql`은 `posts`, `admin_users`, `post_likes` 테이블, `updated_at` trigger, 두 Storage bucket, 공개 게시글 읽기와 관리자 쓰기만 허용하는 RLS 정책을 설정합니다. 상세 글의 하트는 브라우저별 익명 UUID를 사용해 Supabase에 저장되며, 같은 브라우저에서는 글마다 한 번만 좋아요를 누르거나 취소할 수 있습니다. 브라우저 저장소를 지우면 새 방문자로 취급됩니다. 좋아요 테이블은 직접 접근할 수 없고 전용 RPC 함수만 허용합니다. 공개 anon key는 클라이언트에 포함되므로 접근 제어는 반드시 RLS와 함수 권한에 의존합니다.

이번 구현에서는 기존 Markdown 게시글을 자동 이전하지 않습니다. Supabase의 새 `posts` 테이블은 빈 상태로 시작하며, 기존 콘텐츠 이전은 별도 작업입니다. 기존 Markdown/업로드 파일은 이 CMS 코드에서 읽지 않습니다.

## 배포

GitHub Pages는 정적 호스팅이라 동적 Supabase 게시글 URL과 안전한 관리자 서버 구성을 제공할 수 없습니다. 이 프로젝트는 Vercel에 배포해야 합니다.

1. 저장소를 Vercel 프로젝트에 연결하고 Production 환경변수 `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`를 등록합니다.
2. GitHub 저장소에 Actions Variables `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`와 Actions Secret `VERCEL_TOKEN`을 등록합니다.
3. Supabase Authentication의 Site URL 및 Redirect URLs에 배포 도메인과 로컬 주소를 등록합니다.
4. Supabase SQL Editor에서 `supabase/schema.sql`을 실행하고 관리자 계정을 `admin_users`에 등록합니다. 기존 프로젝트에 하트 기능을 추가하는 경우에도 schema 파일을 다시 실행해 좋아요 테이블과 RPC 함수를 적용합니다.
5. `main`에 push하면 `.github/workflows/deploy-vercel.yml`이 production 배포를 수행합니다.

Vercel에 저장소를 직접 연결해 자동 배포를 사용한다면 GitHub Actions workflow 대신 Vercel의 Git integration을 사용할 수 있습니다.
