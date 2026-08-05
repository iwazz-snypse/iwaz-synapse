# 배포 설정

## Vercel (프론트엔드)

- Framework Preset: Vite
- Root Directory: 저장소 루트
- Build Command: `npm run build`
- Output Directory: `dist`
- Node.js: 22.x
- Production 도메인: `https://iwaz-synapse.vercel.app`

필요할 때 `VITE_API_BASE_URL`을 Railway 서비스의 HTTPS 주소로 설정합니다. 값 변경 후에는 새 배포가 필요합니다.

## Railway (API)

이번 1차 개편은 프론트엔드만 수정하므로 Railway 서비스와 백엔드 코드는 변경하지 않습니다. 이후 API를 연결할 때 Railway의 공개 도메인, 시작 명령, 상태 확인 경로와 CORS 허용 도메인에 Vercel 주소가 포함되어 있는지 확인합니다.

## 배포 전 확인

```bash
npm run build
npm test -- --run
```

`vercel.json`은 SPA 경로를 `index.html`로 재작성하고 정적 자산 캐시 정책을 적용합니다.
