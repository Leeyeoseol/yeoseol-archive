# Record Archive

Next.js App Router와 TypeScript로 만든 Markdown 기반 개인 기록 아카이브입니다. 화면은 기존 미니멀한 타임라인을 유지하고, 기록은 `content/posts/`의 Markdown 파일로 관리합니다.

## 실행

1. Node.js 20.9 이상을 설치하고 `npm install`을 실행합니다.
2. `.env.example`을 `.env.local`로 복사하고 `NEXT_PUBLIC_SITE_URL`을 설정합니다.
3. `npm run dev`로 개발 서버를 실행합니다.

## 기록 추가 및 수정

`/admin`에서 **New Record**를 선택해 내용을 입력한 뒤 Markdown 다운로드를 누릅니다. 다운로드한 파일을 `content/posts/`에 넣고 Git에 커밋하면 기록이 사이트에 반영됩니다. 기존 기록을 눌러 수정할 때도 동일하게 파일을 내려받아 기존 Markdown을 교체합니다. 이 도구는 서버에 파일을 쓰거나 데이터베이스를 호출하지 않습니다.

파일명은 `YYYY-MM-DD-title.md` 형식을 권장합니다. Front Matter 예시:

```yaml
---
title: "StayCheck 개발 기록"
date: "2026-12-11"
category: "Project"
tags:
  - Flutter
  - UI
  - App
thumbnail: "/images/posts/staycheck/thumbnail.png"
role: "Frontend 개발"
techStack:
  - Flutter
  - Dart
period: "2026.10 — 2026.12"
overview: "프로젝트 소개"
developmentProcess: "기획부터 배포까지의 개발 과정."
result: "프로젝트 결과"
links:
  - title: "GitHub"
    url: "https://github.com/example"
  - title: "Demo"
    url: "https://example.com"
files:
  - name: "StayCheck 발표자료.pdf"
    url: "/files/posts/staycheck/presentation.pdf"
gallery:
  - src: "/images/posts/staycheck/screen1.png"
    alt: "메인 화면"
---

본문은 Markdown으로 작성합니다.

![화면 설명](/images/posts/staycheck/screen1.png)
```

카테고리는 `Development`, `Design`, `Project`, `Study`, `Life`, `Activity`, `Award`, `ETC` 중 하나를 사용합니다. 대표 이미지, 본문 이미지, 갤러리 이미지는 `public/images/posts/<slug>/`에, 첨부 파일은 `public/files/posts/<slug>/`에 둡니다. 관련 링크 제목은 GitHub, Demo, Figma, Velog, Portfolio, Other 등 자유롭게 지정할 수 있습니다.

`npm run build`로 `out/` 정적 사이트를 생성하고 `npm run lint`로 린트를 실행합니다. Markdown 기록은 빌드 시 HTML로 생성되므로 Pages 서버에 Node.js나 파일 시스템 접근이 필요하지 않습니다.

StayCheck, SODAM, T:MATE, ASTERUM POS의 초기 기록은 `content/posts/`에서 확인하고 보완할 수 있습니다. SODAM과 T:MATE의 날짜는 입력된 일정이 없어 임시 날짜로 지정했으니 실제 기록일에 맞게 수정해 주세요.

프로필 링크와 이메일은 `https://github.com/Leeyeoseol`, `https://velog.io/@seollyu/posts`, `iyeoseol096@gmail.com`으로 설정되어 있습니다.

## 관리자 로그인

`/admin`은 비밀번호를 SHA-256으로 해시해 `NEXT_PUBLIC_ADMIN_PASSWORD_HASH`와 비교합니다. 평문 비밀번호는 소스 코드나 환경 변수에 저장하지 마세요. 로컬에서 `node scripts/hash-admin-password.mjs`를 실행하면 터미널 입력은 화면에 표시하지 않고 해시만 출력합니다. 출력된 64자리 16진수 해시를 GitHub 저장소 **Settings → Secrets and variables → Actions → Variables**의 `ADMIN_PASSWORD_HASH`에 등록하세요. 로컬에서는 `.env.local`의 `NEXT_PUBLIC_ADMIN_PASSWORD_HASH`에 해시를 설정합니다.

비밀번호 실패가 5회 누적되면 해당 브라우저에서 5분간 잠기며, 로그인 상태는 현재 탭의 `sessionStorage`에 유지됩니다. GitHub Pages는 정적 호스팅이므로 해시와 검증 코드가 브라우저에 전달되고, 브라우저 저장소 기반 잠금은 우회할 수 있습니다. 즉 이는 관리자 UI를 가리는 용도이지 서버 수준의 보안 장치가 아닙니다. 해시로부터 비밀번호를 추측하는 오프라인 공격도 가능하므로 길고 임의적인 비밀번호를 사용하세요. 실제 접근 통제나 무차별 대입 방지가 필요하면 서버 측 인증이 필요합니다.

## GitHub Pages 배포

프로젝트는 GitHub Pages용 정적 export를 사용합니다. `.github/workflows/nextjs.yml`이 `main` 브랜치에 푸시될 때 Node.js 20으로 `npm ci`와 `npm run build`를 실행하고 `out/`을 Pages에 배포합니다. 저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정해 주세요.

배포 워크플로우는 저장소 하위 경로 `/yeoseol-archive`와 공개 사이트 주소 `https://leeyeoseol.github.io/yeoseol-archive`를 빌드 환경에 설정합니다. Next.js의 `basePath`와 `assetPrefix`는 이 환경 변수에서 설정되며, Markdown의 대표 이미지·본문 이미지·갤러리·첨부 파일 링크에도 하위 경로를 적용합니다.
