# 사내 위키 데이터 관리

위키 원본은 `C:\Users\seo\Documents\workspace\wiki-data\prototype-wiki-data`에서 관리합니다.

```text
prototype-wiki-data/
  source/
    2024/
    2025/
    2026/
      문서명.pdf
      문서명.meta.json
  generated/
    index.json
    documentContents.json
    searchIndex.json
    extraction-cache.json
```

`source`만 사람이 수정합니다. `generated`와 프론트엔드의 `src/features/wiki/data`는 `npm run wiki:index`가 생성하므로 직접 편집하지 않습니다.

## 새 문서 추가

1. 해당 연도의 `source/<연도>` 폴더에 PDF를 추가합니다.
2. PDF와 같은 이름의 `.meta.json`을 추가합니다. 예를 들어 `재택근무_보안수칙_v1.0.pdf`에는 `재택근무_보안수칙_v1.0.meta.json`이 필요합니다.
3. 프론트엔드 폴더에서 `npm run wiki:index`를 실행합니다.
4. 생성 결과의 문서 수와 오류 메시지를 확인한 뒤 `npm test`와 `npm run build`를 실행합니다.

```json
{
  "title": "재택근무 보안수칙",
  "category": "사내 규정",
  "department": "정보보안팀",
  "version": "1.0",
  "publishedAt": "2026-08-01",
  "effectiveAt": "2026-08-10",
  "versionGroupId": "RULE-REMOTE",
  "supersedesId": null,
  "keywords": ["재택근무", "보안", "기기"]
}
```

`category`는 사내 공지, 사내 규정, 경영지원, 인프라·장비, 신입사원 안내, 업무 매뉴얼 중 하나여야 합니다. 새 버전은 같은 `versionGroupId`를 사용하고 `supersedesId`에 직전 문서 ID를 입력합니다.

문서 ID, 파일 경로, MIME 형식, 파일 크기, SHA-256, 페이지 수, 상태, 버전 그룹의 현재 문서, 추출 본문과 검색 청크는 자동 계산됩니다. PDF 해시가 바뀌지 않으면 기존 추출 캐시를 재사용합니다.

## 검증 명령

- `npm run wiki:index`: 실제 위키 데이터 검증 및 인덱싱
- `npm run wiki:test`: 신규 PDF 등록, 캐시, 누락 메타데이터, 잘못된 카테고리 검증
- `npm test`: 위키 검색·챗봇과 전체 프론트엔드 테스트
- `npm run build`: 타입 검사와 배포 빌드
