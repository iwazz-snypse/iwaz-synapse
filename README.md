# IWaz Synapse Frontend Prototype

“업무 흐름을 스스로 학습하고 연결하는 지능형 자동화 플랫폼”을 표현한 아이와즈 사내 업무지원 웹 플랫폼의 1차 프론트엔드 와이어프레임입니다.

## 실행

```bash
npm install
npm run dev
```

기본 주소는 `http://localhost:5173` 입니다.

현재 vercel을 통해 `https://iwaz-synapse.vercel.app` 외부 호스팅 중입니다.

## 검증

```bash
npm test
npm run build
```

## 구현 범위

- 6개 메인 메뉴와 알림/마이페이지
- 라이트·다크 테마 및 localStorage 저장
- 메신저형 일일 업무 요약과 활동 구간 타임라인
- 업무 이슈, 일정 후보, 자동화 후보의 연결된 상세 흐름
- 일정 후보 수정·승인·거절과 승인 후 Mock 캘린더 등록
- 월요일 시작 6주형 월간 캘린더와 이전 달·오늘·다음 달 이동
- 일정 등록·상세·수정·취소·완전 삭제 및 localStorage Mock 영속화
- 부서·유형·공개 범위·상태·출처 필터와 현재 월 일정 검색
- 다일·종일 일정, 하루 3건 초과 더보기, AI 추출 출처와 중복 일정 경고
- `CalendarRepository` 기반 저장 계층과 향후 REST API 교체 지점
- 구조화 서버 로그와 관리자 확인용 Mock 제어 요청
- 사용자 검토를 거치는 개발 오류 공유 후보
- 위키 통합 검색과 근거 문서 기반 사내 LLM Mock
- 알림 유형 필터와 개인 업무 인사이트 대시보드
- 정상, 로딩, 빈 상태, 오류, 권한 없음 예시
- 데스크톱·태블릿·모바일 반응형

실제 API, DB, 인증, AI, 서버 모니터링, UiPath, 파일 업로드는 연결하지 않았습니다.
직원 화면 원본, 캡처 이미지, OCR 원문을 나타내는 UI나 Mock 필드는 포함하지 않습니다.

일정 기능은 기본적으로 `VITE_USE_MOCK_API=true`로 동작합니다. 2차 구현에서는
`src/features/calendar/repositories/createCalendarRepository.ts`에서
`ApiCalendarRepository`를 선택하도록 교체하면 화면 코드를 유지할 수 있습니다.

## 로고

사용자가 제공한 `iwaz synapse` PNG 원본을 `public/iwaz-synapse-logo.png`로 보관하고 비율을 유지해 헤더에 표시합니다.
