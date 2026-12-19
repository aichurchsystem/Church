# 목회 스토어 — 다운로드 페이지 (2026-12-16 · 로컬 준비본)

> **2026-12-16 흑금2 테마로 확정 준비** — 목사님 지시("검은 게 낫겠지 … 테두리 금색을 짙게, 박스는 골드 바탕에 흰 글씨")로 라이트 테마를 끄고 검은 바탕·짙은 금 테두리로 되돌렸습니다. 라이트 테마 규칙은 `download.css` 맨 아래에 주석(`[꺼 둠 · 라이트 테마]`)으로 그대로 남겨 두었습니다. 금색 바탕(라이선스 코드 패널·비활성 카드 안내 박스·도움 박스·결제 안내 박스)은 흰 글씨가 4.5:1 이상 읽히도록 `#82621E → #695016` 으로 짙게 잡았습니다.

`https://aichurchsystem.github.io/Church/store/download/` 로 올릴 화면과 상품 zip 을 모아 둔 폴더입니다.
**2026-12-19 목사님 지시("지금까지 했던 것들을 전부 다 … 마스터 키 적용해가지고 올려줘")로 라이브에 올렸습니다.** zip 일곱 개를 최신 소스로 다시 만들고, 로그인·관리자 화면이 있는 다섯 앱(추첨기·성경 1년 1독·노회 인명부·교회 인명부·모자이크)에 마스터 열쇠를 넣었습니다. 자세한 것은 `work/스토어-배포갱신-20261219/` 의 검증 기록에 있습니다.

## 들어 있는 것

| 경로 | 하는 일 |
|---|---|
| `index.html` | 다운로드 페이지 — 라이선스 코드 칸 + 프로그램 카드 일곱 개 + 설치 안내 + FAQ |
| `download.css` | 다운로드·결제 화면 스타일 — 2026-12-16 흑금2 테마(검은 바탕·짙은 금 테두리·금 박스 흰 글씨). 맨 아래 주석에 라이트 테마 전환본 보관 |
| `codes.js` | 라이선스 코드 목록 **시험용 스텁** · 나중에 서버 확인으로 바꿀 자리 주석 |
| `download.js` | 코드 확인 → 카드 열림 · 기기 기억(localStorage `mokoe.download.v1`) · `?code=` 자동 확인 |
| `pay.html` / `pay.js` | **나이스페이 결제창** 연결 (2026-12-18) — 값은 `../pg-config.js` 한 곳, 승인·1회용 다운로드는 승인 서버(`work/나이스페이-결제서버/`)가 맡습니다. 지금은 `mode:'off'` 로 결제 닫힘 |
| `assets/01-roulette.svg` ~ `assets/07-presbytery.svg` | 카드 아이콘 일곱 개 — 짙은 흑갈색 타일(#1C1810→#2A2318) + 금색 선(#C9A74E 계열). 공용 `../assets/img/apps/` 의 흑금 아이콘은 그대로 둠 |
| `files/*.zip` | 상품별 zip 일곱 개 (맨 위 `index.html` + `설치안내.txt`) |
| `files/index.json` | zip 이름·용량·sha256·파일 수·버전 (빌드 결과) |
| `tools/build-files.py` | zip 다시 만드는 스크립트 |

밖에 새로 더한 파일

- `store/pg-config.js` — 나이스페이 설정 한 곳: `mode` · `apiBase` · `clientId` · `returnUrl` · `jsSdk` (모두 비어 있거나 off)
- `store/assets/css/download-entry.css` — `store/index.html` 상품 카드 ‘구매하기’ 옆 ‘다운로드’ 단추용 CSS (아직 안 씀)
- `store/index.html` — 상품 카드마다 `<!-- [픽스 뒤] … 다운로드 자리 → download/index.html#key -->` 주석만 추가 (화면 변화 없음)
- `store/shots-다운로드/` — 스크린샷

## 라이선스 코드 (지금 → 나중)

- 지금: `codes.js` 의 `window.MJ_DOWNLOAD_CODES` 목록을 `download.js` 가 그대로 읽습니다.
  시험용 코드 (대문자·하이픈은 달라도 됨):

  | 상품 | 코드 | 상품 | 코드 |
  |---|---|---|---|
  | 경품 추첨기 | `GV-RLT-7F3K` | 교회 인명부 | `GV-DIR-8C2P` |
  | 설교 노트 | `GV-SNT-2M8D` | 노회 인명부 | `GV-PRS-3W6H` |
  | 성경 골든벨 | `GV-GBL-9Q4R` | 모자이크 플레이어 | `GV-MOS-4L9S` |
  | 성경 1년 1독 | `GV-BIB-5T7N` | | |

  **시험용입니다.** 실제 판매 전에는 목록을 비우거나 지우고 서버 확인으로 바꿉니다.
  (정적 GitHub Pages 라서 zip 주소 자체는 공개입니다. 코드는 ‘받을 자격 확인’ 자리이고
   진짜 잠금은 아닙니다 — 필요하면 서버가 서명한 일회용 주소로 바꿉니다.)

- 나중: `pg-config.js` 의 `confirmEndpoint` 가 채워지면
  `download.js` 의 `verifyOnServer()` (주석 처리된 코드)를 살려
  `POST { action: 'download-code', code }` → `{ ok, product }` 로 확인합니다.
- 코드 형식: `GV-<상품>-XXXX` — RLT 추첨기 · SNT 설교 노트 · GBL 골든벨 · BIB 성경 1년 1독 · PRS 노회 인명부 · DIR 교회 인명부 · MOS 모자이크.

## 나이스페이(포스타트·베이직) 연결 — 2026-12-18 붙인 것

계약: 2026-12-18 11:00 나이스페이 베이직(포스타트) 전자계약 서명·접수. 키·MID 는 심사 뒤 발급.

```
pay.html ─ /pay/ready ─▶ 승인 서버(work/나이스페이-결제서버 · Cloudflare Worker)
   │  ◀─ 주문번호·금액·clientId·returnUrl
   ├─ AUTHNICE.requestPay(...)  ← 나이스페이 결제창(JS SDK v1)
   │      결제창이 returnUrl 로 **form POST** (tid·amount·ediDate·signature)
   ▼
승인 서버 /pay/return → 서명·금액 검증 → POST api.nicepay.co.kr/v1/payments/{tid} 승인
   → 1회용 내려받기 토큰(10분) → **302** → pay.html?result=paid&token=…
   ▼
pay.html 결과 화면 → 「지금 내려받기」 = {apiBase}/download/{token} (한 번만, 만료·취소 시 거절)
```

- 정적 GitHub Pages 는 POST 를 받지 못하므로 **returnUrl 은 반드시 승인 서버**입니다. 그래서 `/pay/return` 을 새로 만들었습니다.
- 결제 화면의 값은 `store/pg-config.js` 한 곳에서만 읽습니다. `mode` 를 `live` 로 바꾸고 `apiBase` 를 넣으면 결제가 열립니다. 지금은 `off`.
- 승인 서버 쪽 값(`NICEPAY_CLIENT_ID`·`NICEPAY_MERCHANT_SECRET`·`DOWNLOAD_TOKEN_SECRET`·`RETURN_URL`·`STORE_URL`)은 **환경변수/시크릿으로만**, `pg-config.js` 에는 넣지 않습니다.

### 남은 일 (심사·키 발급 뒤)

1. 나이스페이 관리자 > 개발정보에서 **clientId·secretKey** 확인 → 승인 서버 시크릿에 넣기
2. `pg-config.js` 에서 `mode:'live'`, `apiBase:'https://…workers.dev'`
3. 승인 서버 배포 + `RETURN_URL=https://…workers.dev/pay/return`, `STORE_URL=https://aichurchsystem.github.io/Church/store/download/pay.html`
4. **카드사 심사 뒤 실제 카드로 1건** 결제 → 승인 → 내려받기 1회 → 두 번째 403 확인 → 즉시 취소로 정산·취소 확인
5. 할인가(구독자·미자립)를 카드에도 적용하려면 서버가 쿠폰·구독 명단을 확인한 뒤 금액을 정해야 합니다 (지금은 정가만).
6. 코드 발급을 서버로 옮기면 `codes.js` 목록은 비웁니다 (무통장 입금용으로만 남겨도 됩니다).

## 스크린샷·검사 (로컬)

- `python3 work/Church/store/tools/shot-download-dark2.py` — 흑금2 테마 PC·모바일 잠김/열림 · 결제 껍데기 스크린샷을 `store/shots-다운로드/dark2-*.png` 6장으로 저장 (1440px·390px, 콘솔 오류 0·가로 넘침 0 확인)
- `python3 work/Church/store/tools/check-contrast-dark2.py` — 글자를 투명하게 지운 요소 캡처로 실제 배경 픽셀을 재어 WCAG 명도 대비(4.5:1)를 점검
- `python3 work/Church/store/tools/shot-download-light.py` — (꺼 둔) 라이트 테마 때 만든 스크린샷 `light-*.png` 용
- `python3 work/Church/store/tools/shot-download.py` — (처음 흑금 때 만든) `download-*.png`·`pay-*.png` 용. 세 스크린샷 묶음 모두 비교용으로 그대로 둠
- `python3 work/Church/store/tools/check-download.py` — `?code=` 자동 확인 · 틀린 코드 · zip 응답 · 결제 성공 주소 · 뽑은 zip 을 file:// 로 열기

## zip 다시 만들기

```
python3 work/Church/store/download/tools/build-files.py
```

- 소스는 `work/Church/roulette`, `work/Church/snote`, `work/gb-rev/goldenbell`, `work/gb-rev/bible2027`,
  `work/gb-rev/dongno-demo`, `work/gb-rev/apps/church-directory`, `work/gb-rev/mosaic-player` 입니다.
- 판매본으로 담으면서 임시 사본에서만 바꾸는 것:
  - **마스터 열쇠 (2026-12-19)** — 로그인·관리자 화면이 있는 다섯 앱에 `master-config.js`(솔트·해시) + `master-key.js`(확인 코드)를 넣고, 로그인 처리에 "비밀번호 칸에 마스터 열쇠"를 붙인다. 솔트·해시는 `private/인명부-마스터-해시.json` 에서 빌드할 때 읽는다(이 스크립트에는 안 적는다).
  - **배포본 개인정보 0건 정리** — 목사님 성함·우리 교회 이름(국·영문)·우리 교회 로고(`gv-mark.png` → `bell.webp`)를 넣지 않는다. 노회 인명부 데모의 잠근 자료(AES-GCM)도 풀어서 이름을 바꿔 다시 잠근다.
  - 경품 추첨기: 미리 정해 둔 배수(`SEED_RULES`)의 박재용·글로벌비전 항목 제거
  - 성경 1년 1독: 관리자 첫 암호 `Church0515` → `1004` (config.js 주석의 판매본 규칙)
  - 모자이크 플레이어: 실제 행사 사진 샘플 15장(`assets/photos/`) 제외 · `SAMPLE_FILES = []`
  - 교회 인명부: ES 모듈을 `js/bundle.js` 로 묶음(file:// 에서 열리게) · `tools/`·`README.md` 제외
- zip 을 다시 만들면 용량이 달라질 수 있습니다. `files/index.json` 값을 보고
  `index.html` 카드의 용량·파일 수를 맞춰 주세요.

## 배포할 때 함께 볼 것

- `store/sw.js` 의 `VERSION` 올리기 (지금 `store-v1.0.10`) — 새 CSS/JS 는 첫 방문에서 캐시된 뒤 캐시 우선으로 동작합니다.
- `store/download/*.html` · `pay.html` 은 그대로 올리면 됩니다 (서버 코드 없음).
- zip 은 `files/` 아래 그대로 (GitHub Pages 파일 크기 제한 안 — 모두 5MB 이하).
