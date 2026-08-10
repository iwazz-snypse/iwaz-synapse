# 사내 위키 데이터 관리

사내 위키 원본은 저장소 밖의 `C:\Users\seo\Documents\workspace\전사 공지`에서 관리합니다. 실제 원본 파일과 생성된 검색 인덱스는 Git에 포함하지 않습니다.

## 데이터 흐름

1. `npm run wiki:index`가 외부 원본을 읽어 `public/wiki-data`에 런타임 JSON을 생성합니다.
   - 기존 8개 `category`와 별도로 대상자 축인 `audiences`를 생성합니다.
   - `config/wiki/audience-overrides.json`의 문서 ID별 수동 판정이 자동 판정보다 우선합니다.
   - 자동 후보와 검토 근거는 Git에서 제외되는 `public/wiki-data/audience-candidates.json`에 기록됩니다.
2. `npm run wiki:upload`가 생성 결과를 인증된 Railway API로 전송합니다.
3. Railway Spring Boot API가 PostgreSQL에 현재 스냅샷을 저장합니다.
4. Vercel의 `/api/wiki-data`와 `/api/wiki-chat`만 읽기 키를 사용해 Railway를 호출합니다.
5. 브라우저에는 Railway 읽기 키가 전달되지 않습니다.

개발 모드에서는 `public/wiki-data`의 로컬 생성 결과를 사용하고, 운영 모드에서는 Vercel 서버 함수를 통해 Railway 데이터를 사용합니다.

`신입사원 안내`는 새 카테고리가 아니라 `audiences`에 `NEW_HIRE`가 지정된 문서를 찾는 UI 필터입니다. 재인덱싱 때도 추적 중인 수동 매핑을 다시 적용하므로 판정이 유지됩니다. 목록 페이지네이션은 필터와 정렬이 끝난 결과에만 적용되며 챗봇은 항상 전체 검색 인덱스를 사용합니다.

## 갱신 방법

```powershell
npm run wiki:index
npm run wiki:test
npm run wiki:publish
```

`wiki:publish`는 인덱스 생성 후 Railway 업로드까지 수행합니다. 다음 환경변수가 필요합니다.

- `IWAZ_WIKI_SOURCE_DIR`: 외부 위키 원본 경로
- `IWAZ_WIKI_API_BASE_URL`: Railway API HTTPS 주소
- `IWAZ_WIKI_INGEST_KEY` 또는 `WIKI_INGEST_KEY`: 업로드 전용 비밀 키

Railway CLI의 `railway run --service iwaz-synapse-api`를 사용하면 업로드 키를 로컬 파일에 저장하지 않고 실행할 수 있습니다.

## 검증

```powershell
npm run wiki:test
npm run wiki:upload:test
npm test -- --run
npm run build
```

현재 운영 스냅샷은 문서 81건과 검색 청크 234건으로 구성됩니다.
