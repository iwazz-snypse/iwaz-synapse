# Vercel 배포

Next.js가 화면과 위키 조회·챗봇·업로드 API를 함께 실행합니다. 사내 위키 스냅샷은 Neon PostgreSQL의 `wiki_snapshot` 테이블에 저장합니다.

## Neon 설정과 기존 데이터 이관

1. 이 포털 전용 Neon 프로젝트를 만들고 Vercel의 `iwaz-synapse` 프로젝트에 연결합니다.
2. Vercel은 빌드와 테스트가 끝나면 `npm run wiki:db:setup`으로 `db/wiki_snapshot.sql`을 적용합니다. `DATABASE_URL_UNPOOLED`가 있으면 direct 연결을 사용합니다. 기존 Railway PostgreSQL에서 이관할 때는 `wiki_snapshot` 테이블만 백업해 Neon으로 가져옵니다. 샘플 데이터로 먼저 검증하세요.
3. Vercel의 서버 환경에 Neon의 pooled 연결 문자열을 `DATABASE_URL`로 등록합니다. 스냅샷 업로드를 사용할 경우 접속 계정에 테이블 조회·삽입·갱신 권한이 필요합니다.

기존 행을 새 테이블에 옮기는 예시입니다. 환경변수에 각 직접 연결 주소를 설정하고 운영 데이터에 접근할 수 있는 환경에서 실행합니다.

```powershell
psql $env:NEON_DIRECT_URL -v ON_ERROR_STOP=1 -f db/wiki_snapshot.sql
pg_dump --dbname=$env:SOURCE_DATABASE_URL --data-only --table=public.wiki_snapshot --no-owner --no-privileges --file=wiki-snapshot.sql
psql $env:NEON_DIRECT_URL -v ON_ERROR_STOP=1 --single-transaction -f wiki-snapshot.sql
```

이관용 파일에는 사내 위키 데이터가 포함됩니다. 저장소 밖의 접근 제한 경로에 보관합니다. 운영 덤프 대신 승인된 원본을 다시 인덱싱하여 업로드할 수도 있습니다.

## Vercel 환경변수

| 변수 | 용도 |
| --- | --- |
| `DATABASE_URL` | Neon pooled PostgreSQL 연결 |
| `WIKI_INGEST_KEY` | 인증된 스냅샷 업로드 |
| `WIKI_READ_KEY` | 운영 도구의 스냅샷 직접 조회 및 상태 확인 |
| `AI_GATEWAY_API_KEY`, `WIKI_CHAT_MODEL` | 선택 설정. 키 또는 Vercel OIDC를 사용할 수 없으면 문서 기반 답변을 반환합니다. |

위키 화면과 일반 위키 API에는 애플리케이션 로그인 기능이 없습니다. 실제 사내 스냅샷을 연결하기 전에 회사가 승인한 접근 제어로 대상 배포를 보호하세요. 업로드·직접 조회에 사용하는 키는 배포 접근 제어와 별도로 적용됩니다.

## 배포 검증

1. 로컬에서 `npm ci`, `npm test`, `npm run build`를 실행합니다.
2. Vercel Preview에서 `/wiki`, 문서 상세, 챗봇을 확인합니다. `/api/v1/system/health`는 Next.js 실행 상태를 확인합니다.
3. `X-Wiki-Read-Key`를 사용해 `/api/v1/wiki/status`의 문서 수·생성 시각·체크섬을 기존 값과 대조합니다.
4. 검증 후 `main`에 병합합니다. 운영 위키의 조회와 갱신을 확인한 뒤에 기존 Railway 서비스를 종료할 수 있습니다.

Vercel Functions의 요청·응답 본문 한도는 4.5MB입니다. 업로드 도구의 `--dry-run`에서 스냅샷 크기를 확인할 수 있습니다.
