# IWaz Synapse

사내 업무지원 포털입니다. Next.js에서 화면과 위키 API를 실행하고 Neon PostgreSQL에 위키 데이터를 저장합니다.

## 실행

```bash
npm ci
npm run dev
```

기본 주소는 `http://localhost:3000`입니다.

## 검증

```bash
npm run build
npm test
```

## 화면 구성

- 대시보드
- 인프라: 서버 개요, GPU/자원 현황, 서버별 프로젝트, 프로그램 실행 현황
- 사내 위키: 공지·정책·매뉴얼, 사내 LLM 챗봇
- 개발자 지원: 코드 오류, 해결 사례, 자주 발생하는 오류, 내가 작성한 글
- 워크스페이스: 자동화 후보·요청·이력, 업무 인사이트, 활동·이슈 분석
- 마이페이지

배포와 환경변수 설정은 `DEPLOYMENT.md`를 참고합니다. 서버 자산 데이터는 승인된 CSV의 필요한 필드만 정제해 `src/data/infrastructure.ts`에 보관하며, 원본 파일은 저장소와 정적 배포 결과물에 포함하지 않습니다.

## 프론트엔드 데이터 계층

- `src/providers/AppDataProvider.tsx`: 서버 자원, 업무 활동, 이슈, 자동화 상태의 공통 공급 지점
- `src/services/infrastructureSimulator.ts`: 5초 주기의 결정적 자원 값과 공통 상태 판정
- `src/services/workActivityDataProvider.ts`: 날짜·프로젝트·프로그램·업무 유형 필터와 통계 계산
- `src/services/storageRepository.ts`: 스키마 버전이 있는 브라우저 저장소 접근
- `src/data/workActivity`: 구조화된 업무 활동과 이슈
- `src/data/automation`: 자동화 후보, 요청, 처리 이력과 실행 결과

실제 API를 연결할 때 페이지 컴포넌트 대신 Provider와 서비스 구현을 교체합니다.
