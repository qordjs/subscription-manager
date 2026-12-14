# Roadmap

백엔드와 프론트를 기능 단위로 번갈아 진행한다. 한 번에 한 단계씩 하고, 끝나면 체크한다.

## 1. [api] 엔티티, Repository, 결제일 계산
- [x] 프로젝트 생성, H2 콘솔 접속 확인
- [ ] `JpaConfig`(`@EnableJpaAuditing`), `BaseTimeEntity`
- [ ] `Subscription` 엔티티 + enum 2개 (연관관계 없이). 테이블 생성 확인
- [ ] `SubscriptionRepository` + 저장·조회 테스트 (`@DataJpaTest`)
- [ ] 다음 결제일 계산: 도메인 메서드로 구현하고 단위 테스트를 먼저 쓴다
  - 월말 처리 확인: 1/31 시작 월간 구독 → 2월은 말일

## 2. [api] 구독 CRUD, 해지, 공통 예외
- [ ] 구독 CRUD API + 요청/응답 DTO + Validation + 공통 예외 처리
- [ ] 해지 처리 (삭제가 아니라 status 변경)

## 3. [web] 화면 기본 구조
- [x] Vite + React + TS 프로젝트 생성, Astryx 설치
- [ ] `vite.config.ts` proxy 설정 확인, Vite 샘플 코드 제거
- [ ] 공통 fetch 래퍼 + 에러 처리, 백엔드 DTO에 맞춘 타입 정의
- [ ] 모바일 기본 레이아웃

## 4. [web] 구독 목록·등록·해지 화면
- [ ] 구독 목록 화면 (총액 포함)
- [ ] 구독 등록/수정 화면 (입력 검증 포함)
- [ ] 구독 상세 + 해지

## 5. [api] 연관관계, N+1, 월 합계
- [ ] `Member`, `Category` 추가하고 연관관계 연결 (모두 `LAZY`)
- [ ] 목록 조회에서 N+1 발생을 `show-sql`로 확인하고 fetch join으로 해결
- [ ] 이번 달 총액, 카테고리별 합계 (JPQL `GROUP BY`)

## 6. [web] 카테고리, 월 합계 화면
- [ ] 카테고리, 카테고리별 합계

## 7. [api] 마무리
- [ ] springdoc 적용, Swagger로 전체 API 확인
