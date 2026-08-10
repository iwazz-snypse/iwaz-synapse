# 배포 설정

## 구성

- 프론트엔드 및 서버 함수: Vercel `iwaz-synapse`
- API: Railway `iwaz-synapse-api`
- 데이터베이스: Railway PostgreSQL
- 운영 프론트엔드: `https://iwaz-synapse.vercel.app`
- 운영 API: `https://iwaz-synapse-api-production.up.railway.app`

## Railway

Spring Boot API는 `backend/Dockerfile`로 배포합니다. 시작 시 Flyway가 PostgreSQL 스키마를 자동 적용합니다.

필수 API 서비스 변수:

- `SPRING_PROFILES_ACTIVE=prod`
- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`: PostgreSQL 서비스 참조 변수
- `WIKI_INGEST_KEY`: 스냅샷 업로드 전용 키
- `WIKI_READ_KEY`: Vercel 서버 함수의 조회 전용 키
- `APP_CORS_ALLOWED_ORIGINS=https://iwaz-synapse.vercel.app`

상태 확인 경로는 `/actuator/health`입니다. 직접 Railway API를 조회하려면 `X-Wiki-Read-Key` 헤더가 필요하며, 업로드에는 `X-Wiki-Ingest-Key` 헤더가 필요합니다.

## Vercel

Vercel Production 환경에는 다음 서버 전용 변수를 등록합니다.

- `RAILWAY_API_BASE_URL`
- `WIKI_READ_KEY` (Sensitive)

두 변수 모두 `VITE_` 접두사를 사용하지 않으므로 브라우저 번들에 포함되지 않습니다. 변수를 변경한 뒤에는 새 운영 배포가 필요합니다.

## 배포 및 확인

```powershell
npm test -- --run
npm run build
npx vercel --prod --yes
```

배포 후 다음 경로를 확인합니다.

- `/api/wiki-data?resource=index`
- `/wiki`
- `/wiki/chat`

Railway API 자체는 키로 보호되지만 현재 프론트엔드에는 실제 사용자 인증이 없습니다. 사내 문서를 외부 비인가 사용자에게서 완전히 보호하려면 Vercel 애플리케이션 로그인과 API 세션 검증을 추가해야 합니다.
