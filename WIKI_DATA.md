# 사내 위키 데이터 관리

전사 공지 원본과 생성 인덱스는 저장소에 포함하지 않습니다. `IWAZ_WIKI_SOURCE_DIR`로 접근을 승인받은 원본 디렉터리를 지정합니다.

1. `npm run wiki:index`를 실행하면 프로젝트의 비공개 로컬 경로 `.wiki-data/`에 인덱스가 생성됩니다.
2. `npm run dev`는 `DATABASE_URL`이 없을 때 로컬 인덱스를 위키 API로 읽습니다.
3. `npm run wiki:upload`는 Next.js의 인증된 스냅샷 API로 인덱스를 업로드합니다. 운영 위키와 챗봇은 Neon에 저장된 스냅샷을 사용합니다.

업로드 명령을 실행하는 환경에서 `IWAZ_WIKI_API_BASE_URL`에 배포 주소를 지정하고 `IWAZ_WIKI_INGEST_KEY` 또는 `WIKI_INGEST_KEY`에 서버와 같은 업로드 키를 설정합니다. `npm run wiki:publish`는 생성과 업로드를 연달아 실행합니다. 기존 로컬 인덱스가 `public/wiki-data`에 있다면 해당 디렉터리를 사이트의 공개 경로에서 제거하고 새 위치에 인덱스를 다시 생성합니다.

`신입사원 안내`는 `audiences`에 `NEW_HIRE`가 지정된 문서를 찾는 필터입니다. 재인덱싱 시 `config/wiki/audience-overrides.json`의 수동 판정이 자동 판정보다 우선합니다. 자동 판정 검토 근거는 `.wiki-data/audience-candidates.json`에 생성됩니다.

`npm run wiki:ingest:test`와 `npm run wiki:upload:test`는 원본 없이 실행할 수 있습니다. `npm run wiki:chat:evaluate`는 `.wiki-data/`의 승인된 로컬 인덱스를 사용합니다.
