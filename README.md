# 오프비트 · 소규모 공연 탐색 프로토타입

Next.js 16.4.5 App Router, React 19, TypeScript, Tailwind CSS v4 기반입니다.

## Week 2 vertical slice (공연 상세 → checkout → 주문 생성·재고 선점)

PostgreSQL + Prisma를 사용합니다. 전화번호 OTP 로그인과 마이페이지(`/me`)가
있고, 실제 PG 결제, Create 저장, 체크인, 지정석 UI는 아직 없습니다(다음 slice).

### 로컬 실행 (Docker 없이 embedded Postgres)

한 줄 실행 (PowerShell·cmd·bash 공통). embedded Postgres 시작,
`prisma generate`·`db push`·seed, `next dev`까지 한 번에 합니다.
`DATABASE_URL`을 직접 설정할 필요가 없고, Ctrl+C로 Postgres까지 같이 꺼집니다.
단, 실행할 때마다 seed가 seed 공연과 그 주문을 초기화합니다.

```sh
npm install
npm run dev:local
```

수동으로 나눠 실행하려면:

터미널 1 — 로컬 Postgres 시작 (데이터는 `.local-postgres/`에 저장):

```sh
npm install
npm run db:local
# DATABASE_URL=postgresql://postgres:postgres@localhost:54329/event_platform 출력
```

터미널 2:

```sh
export DATABASE_URL=postgresql://postgres:postgres@localhost:54329/event_platform
# PowerShell에서는: $env:DATABASE_URL="postgresql://postgres:postgres@localhost:54329/event_platform"
npx prisma generate
npm run db:push
npm run db:seed
npm run dev
```

http://localhost:3000/events/spring-live-2027 에서 seed 공연을 확인합니다.
메인 페이지의 목업 공연 12건도 DB에 seed되어 카드에서 각 구매 페이지
(`/events/<목업 id>`)로 들어갈 수 있습니다. 모든 seed 공연의 티켓 구성은
동일합니다: 일반석 30,000원 정원 50(판매 중), 얼리버드 20,000원 정원 0
(매진 예시), 2차 오픈 35,000원 정원 30(판매 예정 예시).

Docker나 hosted Postgres(Supabase, Neon 등)를 쓰는 경우 `DATABASE_URL`만
해당 연결 문자열로 바꾸면 됩니다. 운영 환경도 같은 방식입니다.

### 전화번호 OTP 로그인

`/login`에서 전화번호를 입력하면 6자리 인증번호가 발급됩니다(5분 유효,
재발송 쿨다운 60초, 시도 5회 제한). 코드는 해시로만 저장되고, 세션은
DB 세션 + httpOnly 쿠키입니다. 실제 SMS 사업자 연결 전이라 발송은
`src/lib/sms.ts`의 console provider가 서버 로그에 코드를 찍고, 개발
모드에서는 로그인 화면에도 코드가 표시됩니다(운영에서는 절대 표시되지
않음). 실제 SMS 연결 시 `src/lib/sms.ts`에 provider를 추가하고
`SMS_PROVIDER` 환경변수로 선택하면 됩니다. 운영에서는 `OTP_PEPPER`를
긴 랜덤 값으로 설정하세요.

### 개발용 사용자 전환 (개발 편의 fallback)

실제 로그인 세션이 있으면 세션이 우선합니다. 세션이 없을 때 개발 모드에서는
seed 사용자로 주문이 연결됩니다. 기본 사용자는 `010-0000-0001`(김관객)입니다.

- API/테스트: `x-dev-user-phone: 010-0000-0002` 헤더
- 브라우저: `dev_user_phone` 쿠키
- 기본값 변경: `DEV_USER_PHONE` 환경변수

개발용 인증은 production에서 기본 비활성화됩니다(`ALLOW_DEV_AUTH=1`로만 강제
활성화 가능, 실운영에서는 켜지 마세요).

### 테스트

```sh
npm test   # embedded Postgres + prisma db push + 인수 테스트 8개 + OTP 인증 테스트
npm run lint
npm run build
```

### 가정 (명세 A1~A5, `src/lib/config.ts`)

- A1 재고 선점 10분 (`HOLD_MINUTES`)
- A2 수량 기반(비지정)만 구현, `seat_mode`는 저장만 함
- A3 전화번호 OTP 로그인 구현, 개발용 seed 사용자는 fallback으로 유지
- A4 실제 PG 결제 없음, 주문은 `held` 상태까지
- A5 환불 정책은 표시 문구만 (`events.refund_policy_text`)
- 티켓 종류당 최대 구매 수량 10 (`MAX_QUANTITY_PER_TYPE`)

## 실행 (메인 페이지)

```sh
npx next typegen
npx tsc --noEmit
npm run lint
npm run build
```

## 구현과 파일 역할

| 파일 | 역할 | Python에 대응하면 |
| --- | --- | --- |
| `src/types/event.ts` | 공연 필드와 카테고리 타입 | `TypedDict`와 `Literal` 타입 힌트. 런타임 검증은 아님 |
| `src/data/events.ts` | 가상 공연 12건, 조회·날짜·가격 함수 | 상수 딕셔너리 리스트와 유틸리티 모듈 |
| `src/app/layout.tsx` | 한국어 메타데이터와 공통 Header/Footer | Jinja2의 `base.html` |
| `src/app/page.tsx` | 메인 화면 진입점 | Flask의 `/` 뷰 함수 |
| `src/components/header.tsx`, `footer.tsx` | 공통 화면 | 재사용하는 템플릿 조각 |
| `src/components/event-browser.tsx` | 검색·지역·카테고리·주말 상태와 결과 목록 | 리스트 컴프리헨션에 브라우저 상태 관리를 더한 코드 |
| `src/components/event-card.tsx` | 공연 한 건을 링크 카드로 표시 | 공연을 인자로 받는 템플릿 매크로 |
| `src/app/events/[slug]/page.tsx` | DB 기반 공연 상세와 티켓 선택 | `/events/<slug>` 뷰 |
| `src/app/not-found.tsx` | 없는 공연과 잘못된 주소 안내 | 404 오류 템플릿 |
| `src/app/globals.css` | 밝은 테마, 공통 스타일, 반응형 | 템플릿에서 공유하는 스타일시트 |
| `public/posters/*.svg` | 자체 제작 가상 포스터 6종 | static 폴더의 이미지 |

## 핵심 코드 읽기

`EventCard({ event })`의 `event`는 함수 인자입니다. 부모에서 `<EventCard event={event} />`로 전달하며, React에서는 이를 props라고 부릅니다. 배열의 `map`은 Python의 `[render_card(event) for event in events]`와 비슷합니다. `key={event.id}`는 React가 각 카드를 구분하는 고유 식별자입니다.

`event-browser.tsx`의 `useState`는 검색어와 선택한 필터를 보관합니다. `setQuery` 같은 setter를 호출하면 React가 새 상태로 화면을 다시 계산합니다. Python 서버 템플릿과 달리 요청을 다시 보내지 않고 브라우저 안에서 결과를 바꿉니다. 이 상호작용을 위해 파일 맨 위에 `"use client"`가 있습니다. layout과 상세 페이지는 기본 Server Component이며 별도 백엔드 API를 만들지는 않습니다.

```tsx
const [query, setQuery] = useState("");
const filtered = events.filter((event) =>
  (city === "전체 지역" || event.city === city) &&
  (category === "전체" || event.category === category)
);
```

위 `filter`는 Python의 `[event for event in events if city_matches and category_matches]`에 해당합니다. 실제 코드는 검색어와 주말 조건도 AND로 결합하며 공연명·아티스트·지역·공연장·카테고리를 검색합니다. 입력 즉시 결과가 바뀌고 ‘공연 찾기’는 결과 위치로 이동합니다. 빈 검색어는 전체와 일치합니다. 기본 화면은 추천 4건과 주말 8건을 보여주며 필터를 사용하면 조건에 맞는 모든 공연을 보여줍니다. ‘전체 공연 보기’를 선택하면 12건을 모두 확인할 수 있습니다.

```tsx
const event = getEventById((await params).id);
if (!event) notFound();
```

Next.js 16의 동적 경로 `params`는 Promise이므로 `await`로 읽습니다. Python의 비동기 함수에서 `await`로 결과를 받는 것과 같습니다. 정해진 공연 12건은 `generateStaticParams`로 빌드 시 미리 생성합니다.

## 목업 날짜와 스타일 선택

데모 기준은 **2026년 11월 12일**, 이번 주말은 **11월 14–15일**로 고정했습니다. 시간이 지나도 데모 목록이 비지 않으며 화면에 기준일을 표시합니다. `startsAt`은 `+09:00` ISO 날짜이고 표시는 `Asia/Seoul`로 고정합니다. 범위 비교는 같은 한국 시간대의 ISO 날짜 부분을 사용합니다.

폰트 다운로드 없이 빌드하도록 시스템 한글 폰트(`Malgun Gothic` 등)를 사용합니다. CSS에는 Tailwind v4 진입점을 유지하며 재사용 스타일은 이름 있는 클래스로 구성했습니다. 4열 → 3열 → 모바일 2열 카드, 모바일 단일 열 상세, 가로 스크롤 카테고리를 적용했습니다. 포스터는 외부 이미지 URL 없이 로컬 SVG를 `next/image`로 표시합니다.

## 검증

- 타입 검사, ESLint, 프로덕션 빌드 통과.
- 목업 12건·고유 ID·주말 8건·조합 필터·빈 검색 결과·존재하지 않는 ID·포스터 파일 존재 검사 통과.
- 프로덕션 서버에서 메인·상세·포스터 응답, 한국어 HTML, 비활성 구매 버튼 및 없는 공연의 not-found 처리를 확인.
- 브라우저 도구의 연결 호스트가 사용 불가여서 실제 클릭 동작과 모바일 시각 검증은 완료하지 못함.

브라우저 수동 확인: 검색어 입력 → 지역 선택 → 카테고리 조합 → 없는 검색어 → 필터 초기화 → 주말만 선택 → 카드 상세 이동 → 없는 ID → 390px 모바일 너비 확인.
