# 개인 구독 관리 서비스 (subscription-manager)

## 1. 프로젝트 개요
- 개인이 쓰는 구독 서비스와 고정지출을 한 곳에서 관리하는 서비스.
- 목적: 다음 사이드 프로젝트(Paper Plane)에 들어가기 전에 **Spring Boot + JPA를 깊게 연습**하는 것.
  새 기술을 써 보는 게 목적이 아니니까, 기능을 늘리는 것보다 설계를 제대로 하는 게 우선이다.
- 범위는 작게 유지한다. 1차 목표는 구독 등록·조회·해지와 월 합계가 폰 화면에서 동작하는 것.
- 최종 목표는 폰에서 쓰는 앱이다 (웹 → PWA → 필요하면 Capacitor).
- 작업 순서와 진행 상황은 `docs/roadmap.md`를 본다. 단계를 끝내면 해당 체크박스를 갱신한다.

## 2. 레포 구조
```
subscription-manager/
 ├─ AGENTS.md        ← 프로젝트 규칙 (이 파일이 유일한 원본)
 ├─ CLAUDE.md        ← @AGENTS.md (Claude Code용 연결)
 ├─ GEMINI.md        ← @./AGENTS.md (Antigravity용 연결)
 ├─ docs/roadmap.md  ← 작업 순서와 진행 상황
 ├─ mise.toml        ← Java, Node 버전 고정
 ├─ compose.yaml     ← 로컬 PostgreSQL (Docker)
 ├─ api/             ← Spring Boot 백엔드
 └─ web/             ← React 프론트엔드
     ├─ AGENTS.md    ← Astryx 사용법 (Astryx CLI가 관리, 직접 수정하지 않는다)
     ├─ CLAUDE.md    ← @AGENTS.md
     └─ GEMINI.md    ← Astryx CLI가 관리
```

## 3. 개발 환경
- 런타임 버전은 루트 `mise.toml`로 관리한다: Java `temurin-25`, Node `24`.
- 버전을 바꾸거나 다른 설치 방식을 쓰지 않는다. 필요하면 먼저 묻는다.
- 줄바꿈은 LF로 통일한다 (`.gitattributes`). `.bat`, `.cmd`만 CRLF.
- 로컬 실행
  - DB: 루트에서 `docker compose up -d` (PostgreSQL 18, `localhost:5432/subdb`, 계정 `sub`/`sub`)
  - 백엔드: `api/`에서 `./gradlew bootRun` → `http://localhost:8080`
  - 프론트: `web/`에서 `npm run dev` → `http://localhost:5173`
  - 프론트의 `/api` 요청은 Vite proxy로 8080에 전달된다.

## 4. 검증 커맨드
- api: `api/`에서 `./gradlew test` (Windows: `.\gradlew test`)
- web: `web/`에서 `npm run build` (타입 체크 포함), `npm run lint`, `npm test`
- 화면 작업은 실행해서 모바일 폭(360~430px)으로 직접 확인한 내용을 같이 보고한다.
- 각 단계가 끝나면 작업한 폴더의 검증 커맨드를 돌린다. 실패한 상태로 끝내지 않는다.

## 5. 작업 방식
- **구현하기 전에 설계부터 보여 준다.** 무엇을 어떤 구조로 만들지, 어떤 파일을 바꿀지 설명하고 내 확인을 받은 다음 코드를 작성한다.
- **이상한 점이 있으면 먼저 질문한다.** 요구사항이 애매하거나 설계에 문제가 보이거나 더 나은 방법이 있으면 구현 전에 반문한다.
- **한 번에 한 단계만 한다.** roadmap의 여러 단계를 한꺼번에 하지 않는다.
- **허락 없이 하지 않을 것**
  - 의존성 추가, 버전 변경
  - 범위 밖 기능 추가
  - 이미 만든 구조(폴더, 패키지, 엔티티, API 형식)를 크게 바꾸는 것
  - 커밋, 푸시
- 확실하지 않은 최신 버전 API(Spring Boot 4, Hibernate 7, React 19, Vite 8 등)는 추측하지 말고 공식 문서를 확인한다.

## 6. API 규칙 (백엔드·프론트 공통)
- 모든 API는 `/api/...`로 시작한다.
- 요청/응답은 JSON. 날짜는 `yyyy-MM-dd`, 금액은 숫자(문자열 아님).
- `/api/auth/signup`, `/api/auth/login` 외에는 로그인이 필요하다. 로그인은 세션 쿠키로 유지하고, 변경 요청에는 CSRF 토큰 헤더(`X-XSRF-TOKEN`)가 필요하다 (프론트는 `api/client.ts`가 처리).
- 에러 응답 형식은 하나로 통일한다 (백엔드에서 정하고 프론트는 그 형식으로 처리).
- **API를 바꾸면 같은 작업 안에서 프론트 타입과 호출 코드도 같이 수정한다.**

## 7. 백엔드 (api/)

### 기술 스택
- Java 25, Spring Boot 4.2.x, Gradle (Groovy DSL)
- Spring Web, Spring Data JPA (Hibernate 7), Validation, Spring Security 7, Lombok
- DB: PostgreSQL 18 (Docker, 루트 `compose.yaml`), `ddl-auto: update`, `show-sql: true`
  - 접속 정보는 환경변수 `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`로 바꿀 수 있다 (기본값 5432, sub, sub)
- 테스트 DB: H2 인메모리 (PostgreSQL 호환 모드). 설정은 `src/test/resources/application.yaml`
  - 테스트는 Docker 없이 돌아가야 한다. PostgreSQL 전용 문법(네이티브 쿼리 등)을 쓰면 H2에서 깨질 수 있으니 먼저 묻는다.
- springdoc-openapi 3.1.x (Spring Boot 4용. 2.x 쓰지 않는다)
- 설정 파일: `src/main/resources/application.yaml` (앱), `src/test/resources/application.yaml` (테스트)

### 패키지 구조 (도메인 기준)
```
com.baekeon.subscriptionmanager
 ├─ global/
 │   ├─ config/      (JpaConfig 등)
 │   ├─ domain/      (BaseTimeEntity)
 │   └─ error/       (공통 예외, 에러 응답)
 ├─ member/
 ├─ category/
 └─ subscription/
     ├─ domain/      (엔티티, enum)
     ├─ repository/
     ├─ service/
     └─ controller/  (+ dto)
```

### 도메인 모델
- `Member`: id, email(소문자로 저장, 중복 불가), password(암호화), createdAt. 로그인한 회원은 `CurrentMemberProvider`로 얻는다
- `Category`: id, member(N:1), name (회원 안에서 이름 중복 불가)
- `Subscription`: id, member(N:1), category(N:1, 미분류면 null), name, amount(BigDecimal), billingCycle(enum), cycleInterval, startDate, status, canceledAt
- `PaymentHistory` (roadmap 10단계, 아직 없음): id, subscription(N:1), paidAt, amount
- enum: `BillingCycle` (DAILY, WEEKLY, MONTHLY, YEARLY), `SubscriptionStatus` (ACTIVE, CANCELED)

### 도메인 규칙
- **이번 달 총액** = 이번 달(1일~말일)에 결제일이 돌아오는 금액의 합. 월 환산 비용이 아니다.
  - 한 달에 결제일이 여러 번 오면(주간 등) 그 횟수만큼 더한다.
  - 연간 구독은 결제일이 이번 달에 있을 때만 전액을 더한다.
  - 이번 달에 이미 지난 결제일도 포함한다.
  - 월 중간에 해지한 구독은 해지일(`canceledAt`) 전의 결제만 포함한다.
  - 결제 기록이 없으므로 구독을 수정하면 이번 달에 이미 지난 결제도 새 값으로 다시 계산된다 (10단계에서 다룬다).
  - 결제일 계산은 결제일 계산 도메인 로직을 재사용한다 (JPQL 집계만으로 처리하지 않는다).
- 월말 시작 구독은 해당 월에 그 날짜가 없으면 말일에 결제된다 (1/31 시작 월간 → 2월은 말일).
- **다음 결제일은 저장하지 않고 조회 시 계산한다.** `startDate`, `billingCycle`, `cycleInterval`과 기준일로 도메인 메서드가 계산하고, 응답 DTO에만 담는다. 스케줄러로 갱신하지 않는다.

### 코드 규칙
- 엔티티
  - `@Setter` 쓰지 않는다. 상태 변경은 의미 있는 메서드로만 한다 (`cancel()`, `changeAmount()` 등).
  - 기본 생성자는 `@NoArgsConstructor(access = AccessLevel.PROTECTED)`.
  - 생성은 `@Builder`를 붙인 private 생성자 또는 정적 팩토리 메서드로 한다.
  - enum은 `@Enumerated(EnumType.STRING)`.
  - 금액은 `BigDecimal`. `double`/`float` 쓰지 않는다.
  - 연관관계는 모두 `FetchType.LAZY`. 양방향은 정말 필요할 때만 쓴다.
- API: 엔티티를 그대로 응답하지 않는다. 요청/응답은 DTO(`record`)로 한다.
- 서비스
  - 생성자 주입 (`@RequiredArgsConstructor`).
  - 조회 메서드는 `@Transactional(readOnly = true)`.
  - 수정은 더티 체킹으로 처리한다 (불필요한 `save()` 호출 안 함).
- 테스트
  - 도메인 로직(결제일 계산 등)은 단위 테스트를 꼭 쓴다.
  - Repository는 `@DataJpaTest`로 확인한다.

## 8. 프론트엔드 (web/)

### 기술 스택
- React + TypeScript + Vite (SPA). Next.js, SSR 쓰지 않는다.
  - 이유: SEO가 필요 없는 개인 데이터 앱이고, 정적 빌드라 PWA·Capacitor 패키징이 쉽고, API는 Spring이 담당한다.
- UI: Astryx 디자인 시스템 (`@astryxdesign/core`). 사용법은 `web/AGENTS.md`의 Astryx 블록을 따른다.
  - 테마 `submanager`의 원본은 `web/themes/submanager/`이고 Astryx 테마 편집기로 고친다. `src/themes/`와 `src/astryx-themes.ts`는 생성 파일이라 직접 수정하지 않는다.
  - 글꼴은 Pretendard (`pretendard` 패키지)
- 화면 이동: React Router 8 (`BrowserRouter`). 데이터는 `useFetch`로 화면에 들어올 때마다 불러온다 (TanStack Query는 쓰지 않는다).
- 린터: Oxlint (`.oxlintrc.json`)
- 테스트: Vitest (`npm test`). API 래퍼, 포맷 함수 같은 로직만 테스트하고 컴포넌트 테스트 도구는 쓰지 않는다.
- `/api` 요청은 `vite.config.ts`의 proxy로 `http://localhost:8080`에 전달한다. CORS 설정에 의존하지 않는다.

### 화면 원칙
- **모바일 화면 기준**으로 만든다 (폭 360~430px에서 먼저 확인). 데스크톱은 깨지지만 않으면 된다.
- 화면은 적게, 단순하게. 1차 화면: 로그인, 회원가입, 구독 목록(이번 달 총액 포함), 구독 등록/수정, 구독 상세 + 해지.
- Astryx 외의 UI 라이브러리는 필요해지면 먼저 묻는다.

### 폴더 구조 (기본안, 바꾸려면 먼저 제안)
```
src/
 ├─ api/          (API 호출 함수, 공통 fetch 래퍼)
 ├─ types/        (API 요청/응답 타입: 백엔드 DTO와 이름·필드 일치)
 ├─ pages/        (화면 단위 컴포넌트)
 ├─ components/   (재사용 컴포넌트)
 ├─ hooks/        (공통 훅: 데이터 불러오기, 뒤로가기)
 ├─ utils/        (포맷 함수 등 공통 순수 함수)
 └─ main.tsx, App.tsx
```

### 코드 규칙
- `any` 쓰지 않는다. API 응답은 `types/`의 타입으로 받는다.
- API 호출은 `api/` 폴더의 함수로만 한다. 컴포넌트에서 `fetch`를 직접 부르지 않는다.
- 백엔드 DTO가 바뀌면 `types/`를 같은 작업 안에서 수정한다.
- 라우터(React Router), 서버 상태 관리(TanStack Query) 같은 라이브러리는 **필요해지는 시점에 먼저 물어보고** 추가한다.
- 금액 표시는 한 곳의 포맷 함수로 통일한다 (예: `₩12,900`).

## 9. 이번 범위에서 제외
- 비밀번호 찾기, 이메일 인증, JWT (소셜 로그인은 roadmap 11단계)
- 알림 (결제일 푸시, 메일)
- 통계 차트(합계 화면의 카테고리 비율 막대와 첫 화면의 결제 막대는 예외), 카드사·메일 연동
- 배포·서버 운영은 기능 범위가 아니다. `docs/roadmap.md`의 "서버 트랙"에서 따로 진행하고, 기능 단계 작업 중에는 서버·배포 관련 파일을 만들거나 바꾸지 않는다.
- Flyway 같은 마이그레이션 도구 (스키마는 `ddl-auto: update`로 관리)
- PWA, Capacitor 패키징
