import type { DeveloperPost } from '../types';

// 모든 개발 지원 화면과 상세 페이지가 참조하는 단일 원본이다.
export const developmentSupportPosts: DeveloperPost[] = [
  {
    id: 1, category: 'FRONTEND', title: 'React useEffect에서 API가 두 번 호출되는 문제', errorType: '렌더링', stack: ['React', 'TypeScript'], project: '사내 포털',
    message: '개발 환경에서 화면 진입 시 동일한 GET 요청이 두 번 전송됩니다.', cause: 'React StrictMode가 개발 환경에서 effect를 재실행하는 동작을 실제 중복 요청으로 처리했습니다.',
    solution: '조회 요청을 취소 가능한 함수로 만들고 effect 정리 함수에서 이전 요청을 중단했습니다.', code: `const controller = new AbortController();\nloadData(controller.signal);\nreturn () => controller.abort();`,
    author: '사용자', authorId: 'current-user', date: '2026-07-21', updatedAt: '2026-07-23', review: '검수 완료', language: 'TypeScript', framework: 'React', version: '18', environment: 'Vite 개발 서버',
    reproduction: 'StrictMode가 활성화된 개발 환경에서 목록 화면을 새로 열고 네트워크 요청 횟수를 확인합니다.', tags: ['react', 'useeffect', 'api'], visibility: '개발 직군',
    status: '해결 완료', severity: '보통', assignee: '김서준', resolvedAt: '2026-07-23', viewCount: 184, helpfulCount: 31, occurrenceCount: 8, attachments: [], relatedPostIds: [4, 12]
  },
  {
    id: 2, category: 'AUTH_SECURITY', title: 'JWT 갱신 이후 API 요청이 계속 401을 반환하는 문제', errorType: '토큰 인증', stack: ['Spring Boot', 'React'], project: '업무지원 시스템',
    message: 'Access token 갱신 성공 후에도 재시도한 요청이 401 Unauthorized로 응답합니다.', cause: '재시도 요청이 갱신 전 Authorization 헤더를 그대로 사용했습니다.',
    solution: '토큰 갱신을 단일 Promise로 직렬화하고 재시도 직전에 최신 토큰으로 헤더를 다시 생성했습니다.', code: `const token = await refreshOnce();\nreturn api.request({ ...config, headers: { Authorization: \`Bearer \${token}\` } });`,
    author: '박지민', authorId: 'user-park', date: '2026-07-25', updatedAt: '2026-08-02', review: '재검토 요청', language: 'TypeScript / Java', framework: 'React / Spring Boot', version: '18 / 3.3', environment: '사내 인증 API',
    reproduction: '만료된 토큰으로 여러 API를 동시에 호출하고 갱신 후 각 재시도 요청의 헤더를 확인합니다.', tags: ['jwt', '401', 'authentication'], visibility: '개발 직군',
    status: '재검토', severity: '높음', assignee: '이현우', resolvedAt: null, viewCount: 267, helpfulCount: 42, occurrenceCount: 12, attachments: ['인증흐름.png'], relatedPostIds: [3, 12]
  },
  {
    id: 3, category: 'BACKEND', title: 'Spring Boot CORS 설정 후 preflight가 차단되는 문제', errorType: 'API 통신', stack: ['Spring Boot', 'Java'], project: '파트너 연동 API',
    message: 'OPTIONS 요청이 403 Forbidden으로 종료되어 실제 API 요청이 전송되지 않습니다.', cause: 'SecurityFilterChain에서 OPTIONS 요청이 인증 필터보다 먼저 허용되지 않았습니다.',
    solution: '허용 origin과 method를 명시하고 SecurityFilterChain에서 preflight 요청을 허용하도록 설정했습니다.', code: `requestMatchers(HttpMethod.OPTIONS, "/**").permitAll();`,
    author: '이현우', authorId: 'user-lee', date: '2026-07-29', updatedAt: '2026-08-04', review: '원인 확인', language: 'Java', framework: 'Spring Boot', version: '3.3', environment: 'Railway API',
    reproduction: '다른 origin의 프론트엔드에서 Authorization 헤더가 포함된 POST 요청을 전송합니다.', tags: ['cors', 'preflight', 'spring-security'], visibility: '개발 직군',
    status: '해결 중', severity: '높음', assignee: '이현우', resolvedAt: null, viewCount: 143, helpfulCount: 19, occurrenceCount: 6, attachments: [], relatedPostIds: [2, 9]
  },
  {
    id: 4, category: 'INFRA_DEPLOY', title: 'Vite 환경변수가 배포 환경에서 undefined로 반환되는 문제', errorType: '환경변수', stack: ['Vite', 'TypeScript'], project: '사내 포털',
    message: 'Production 빌드에서 import.meta.env.VITE_API_BASE_URL 값이 undefined입니다.', cause: '배포 프로젝트에 변수가 Preview 범위로만 등록되어 Production 빌드에 주입되지 않았습니다.',
    solution: 'VITE_ 접두사와 Production 적용 범위를 확인하고 새 배포를 생성했습니다.', code: `const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;`,
    author: '사용자', authorId: 'current-user', date: '2026-08-01', updatedAt: '2026-08-04', review: '검수 완료', language: 'TypeScript', framework: 'Vite', version: '7', environment: 'Vercel Production',
    reproduction: 'Production 환경으로 빌드한 뒤 API 기본 URL과 배포 환경변수 적용 범위를 확인합니다.', tags: ['vite', 'environment', 'deploy'], visibility: '개발 직군',
    status: '해결 완료', severity: '높음', assignee: '사용자', resolvedAt: '2026-08-04', viewCount: 321, helpfulCount: 57, occurrenceCount: 15, attachments: ['환경변수_체크리스트.md'], relatedPostIds: [9, 8]
  },
  {
    id: 5, category: 'DATABASE', title: 'JPA 양방향 연관관계 응답에서 순환 참조가 발생하는 문제', errorType: '데이터 처리', stack: ['JPA', 'Spring Boot'], project: '과제 관리 API',
    message: 'JSON 응답 직렬화 중 StackOverflowError가 발생합니다.', cause: '양방향 엔티티를 API 응답으로 직접 반환해 부모와 자식 참조가 반복됐습니다.',
    solution: '조회 결과를 응답 DTO로 변환하고 필요한 관계 필드만 명시적으로 매핑했습니다.', code: `return ProjectResponse.from(project);`,
    author: '최유진', authorId: 'user-choi', date: '2026-07-11', updatedAt: '2026-07-14', review: '검수 완료', language: 'Java', framework: 'Spring Boot / JPA', version: '3.3', environment: '업무지원 API',
    reproduction: '과제와 작업 엔티티를 양방향으로 연결한 뒤 과제 상세 API를 호출합니다.', tags: ['jpa', 'serialization', 'dto'], visibility: '개발 직군',
    status: '해결 완료', severity: '높음', assignee: '최유진', resolvedAt: '2026-07-14', viewCount: 229, helpfulCount: 46, occurrenceCount: 7, attachments: [], relatedPostIds: [6, 12]
  },
  {
    id: 6, category: 'DATABASE', title: 'MariaDB connection pool이 반환되지 않아 고갈되는 문제', errorType: '연결 관리', stack: ['MariaDB', 'Spring Boot'], project: '통계 집계 서비스',
    message: 'HikariPool connection is not available, request timed out after 30000ms.', cause: '대용량 집계 트랜잭션이 외부 API 응답까지 기다리며 연결을 오래 점유했습니다.',
    solution: '외부 호출을 트랜잭션 밖으로 분리하고 느린 쿼리와 pool 사용 시간을 함께 측정하고 있습니다.', code: `@Transactional(readOnly = true)\npublic Summary loadSummary() { ... }`,
    author: '정하늘', authorId: 'user-jung', date: '2026-07-30', updatedAt: '2026-08-05', review: '성능 확인 중', language: 'Java / SQL', framework: 'Spring Boot / HikariCP', version: '3.3 / 11.4', environment: 'Railway MariaDB',
    reproduction: '집계 API에 동시 요청을 보내고 active connection과 트랜잭션 지속 시간을 확인합니다.', tags: ['mariadb', 'hikari', 'transaction'], visibility: '개발 직군',
    status: '해결 중', severity: '긴급', assignee: '정하늘', resolvedAt: null, viewCount: 398, helpfulCount: 64, occurrenceCount: 10, attachments: ['pool-metrics.csv'], relatedPostIds: [5, 9]
  },
  {
    id: 7, category: 'VERSION_CONTROL', title: 'Git rebase 이후 원격 저장소 push가 거부되는 문제', errorType: '브랜치 이력', stack: ['Git'], project: '공통 UI 라이브러리',
    message: 'Updates were rejected because the tip of your current branch is behind its remote counterpart.', cause: 'rebase로 로컬 커밋 이력이 변경됐지만 원격 브랜치에도 다른 커밋이 추가됐습니다.',
    solution: '원격 변경 내용을 다시 확인한 뒤 팀 합의 없이 강제 push하지 않도록 작업을 보류했습니다.', code: `git fetch origin\ngit log --oneline --graph HEAD origin/feature/ui`,
    author: '오민재', authorId: 'user-oh', date: '2026-07-17', updatedAt: '2026-07-18', review: '협업자 확인 필요', language: 'Shell', framework: 'Git', version: '2.50', environment: 'GitHub',
    reproduction: '공유 브랜치를 rebase한 사이 원격에 새 커밋을 추가한 뒤 일반 push를 시도합니다.', tags: ['git', 'rebase', 'collaboration'], visibility: '개발 직군',
    status: '보류', severity: '보통', assignee: '오민재', resolvedAt: null, viewCount: 116, helpfulCount: 18, occurrenceCount: 3, attachments: [], relatedPostIds: [10, 11]
  },
  {
    id: 8, category: 'INFRA_DEPLOY', title: 'Docker 컨테이너에서 Spring profile이 적용되지 않는 문제', errorType: '컨테이너', stack: ['Docker', 'Spring Boot'], project: '업무지원 API',
    message: '컨테이너 로그에 No active profile set, falling back to default profile이 표시됩니다.', cause: 'compose 파일의 환경변수 이름이 SPRING_PROFILES_ACTIVE와 다르게 작성됐습니다.',
    solution: '표준 환경변수 이름을 사용하고 컨테이너 시작 로그에서 활성 profile을 검증했습니다.', code: `environment:\n  SPRING_PROFILES_ACTIVE: production`,
    author: '한소라', authorId: 'user-han', date: '2026-07-09', updatedAt: '2026-07-10', review: '검수 완료', language: 'YAML / Java', framework: 'Docker / Spring Boot', version: '27 / 3.3', environment: 'Docker Compose',
    reproduction: 'production 설정을 기대하는 컨테이너를 실행하고 시작 로그의 active profile을 확인합니다.', tags: ['docker', 'spring-profile', 'config'], visibility: '개발 직군',
    status: '해결 완료', severity: '보통', assignee: '한소라', resolvedAt: '2026-07-10', viewCount: 173, helpfulCount: 29, occurrenceCount: 5, attachments: [], relatedPostIds: [4, 9]
  },
  {
    id: 9, category: 'INFRA_DEPLOY', title: 'Railway 배포에서 지정 포트를 사용하지 않아 실행에 실패한 문제', errorType: '배포 포트', stack: ['Railway', 'Spring Boot'], project: '자동화 API',
    message: 'Application failed to respond on the port provided by the PORT environment variable.', cause: '서버 포트를 고정값으로 지정해 Railway가 전달한 PORT 환경변수를 사용하지 않았습니다.',
    solution: 'server.port가 PORT 환경변수를 우선 사용하도록 설정하고 health check 경로를 확인했습니다.', code: `server.port=\${PORT:8080}`,
    author: '사용자', authorId: 'current-user', date: '2026-07-27', updatedAt: '2026-07-28', review: '검수 완료', language: 'Java / Properties', framework: 'Spring Boot', version: '3.3', environment: 'Railway',
    reproduction: '고정 포트 설정으로 Railway에 배포한 뒤 배포 로그와 health check 결과를 확인합니다.', tags: ['railway', 'port', 'deployment'], visibility: '개발 직군',
    status: '해결 완료', severity: '긴급', assignee: '사용자', resolvedAt: '2026-07-28', viewCount: 354, helpfulCount: 72, occurrenceCount: 9, attachments: ['배포로그.txt'], relatedPostIds: [4, 8]
  },
  {
    id: 10, category: 'FRONTEND', title: 'npm 의존성 버전 충돌로 Vite 빌드가 실패하는 문제', errorType: '의존성', stack: ['npm', 'Vite'], project: '관리자 콘솔',
    message: 'npm ERR! ERESOLVE unable to resolve dependency tree.', cause: 'UI 패키지가 요구하는 React peer dependency 범위와 프로젝트 버전이 일치하지 않았습니다.',
    solution: 'peer dependency 범위를 확인해 호환되는 패키지 버전으로 맞추고 lockfile을 다시 검증했습니다.', code: `npm explain react\nnpm install --dry-run`,
    author: '김서준', authorId: 'user-kim', date: '2026-07-13', updatedAt: '2026-07-15', review: '검수 완료', language: 'JavaScript', framework: 'Vite / npm', version: '7 / 11', environment: 'GitHub Actions',
    reproduction: '기존 lockfile이 없는 환경에서 npm ci를 실행하고 dependency tree 오류를 확인합니다.', tags: ['npm', 'dependency', 'vite'], visibility: '개발 직군',
    status: '해결 완료', severity: '보통', assignee: '김서준', resolvedAt: '2026-07-15', viewCount: 205, helpfulCount: 38, occurrenceCount: 6, attachments: [], relatedPostIds: [7, 11]
  },
  {
    id: 11, category: 'FRONTEND', title: '파일명 대소문자 차이로 Linux 배포에서 import가 실패하는 문제', errorType: '모듈 경로', stack: ['TypeScript', 'Linux'], project: '고객 포털',
    message: "Module not found: Can't resolve './components/userCard'.", cause: 'Windows에서는 통과한 import 경로와 실제 UserCard.tsx 파일명의 대소문자가 달랐습니다.',
    solution: '파일명과 import 경로의 대소문자를 통일하고 TypeScript의 일관된 파일명 검사를 활성화했습니다.', code: `"forceConsistentCasingInFileNames": true`,
    author: '박지민', authorId: 'user-park', date: '2026-07-06', updatedAt: '2026-07-08', review: '검수 완료', language: 'TypeScript', framework: 'Vite', version: '7', environment: 'Linux CI',
    reproduction: '대소문자가 다른 import 경로를 커밋하고 Linux 빌드 환경에서 Vite build를 실행합니다.', tags: ['linux', 'import', 'case-sensitive'], visibility: '개발 직군',
    status: '해결 완료', severity: '낮음', assignee: '박지민', resolvedAt: '2026-07-08', viewCount: 92, helpfulCount: 21, occurrenceCount: 4, attachments: [], relatedPostIds: [7, 10]
  },
  {
    id: 12, category: 'FRONTEND', title: 'API 응답 필드 변경 후 프론트 목록이 렌더링되지 않는 문제', errorType: '응답 변환', stack: ['React', 'TypeScript'], project: '자산 관리',
    message: "Cannot read properties of undefined (reading 'map').", cause: 'API의 items 필드가 content로 변경됐지만 프론트 응답 타입과 변환 함수가 갱신되지 않았습니다.',
    solution: 'API 응답 DTO와 프론트 타입을 함께 갱신하고 경계 계층에서 빈 배열 기본값을 적용하고 있습니다.', code: `const items = response.content ?? [];`,
    author: '최유진', authorId: 'user-choi', date: '2026-08-03', updatedAt: '2026-08-05', review: '회귀 테스트 중', language: 'TypeScript', framework: 'React', version: '18', environment: '사내 API',
    reproduction: '변경된 content 필드 응답으로 목록 화면을 열고 응답 변환 단계와 렌더링 오류를 확인합니다.', tags: ['api', 'response', 'typescript'], visibility: '개발 직군',
    status: '해결 중', severity: '높음', assignee: '최유진', resolvedAt: null, viewCount: 138, helpfulCount: 16, occurrenceCount: 5, attachments: [], relatedPostIds: [1, 5]
  }
];
