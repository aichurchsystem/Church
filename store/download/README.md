# 목회 스토어 — 유료방 (다운로드 페이지)

`https://aichurchsystem.github.io/Church/store/download/` 는 **입금이 확인된 주문만** 유료 상품 파일을 받는 화면입니다.

## 2026-12-23 유료방·무료 나눔 분리

- **유료 상품 zip 7종은 이 공개 저장소에 없습니다.** 드라이브의 비공개 폴더 `목회 스토어 — 유료 상품 파일`에만 두고, 공유 권한은 주인 한 사람(비공개)입니다.
- 흐름: 주문번호 입력 → Apps Script `downloadOpen`(입금 확인된 주문만) → 10분짜리 **1회용 토큰** → `downloadFile` 이 base64 로 파일을 돌려주고 브라우저가 zip 으로 저장.
- 열기 전에는 화면에 "입금 확인 후 열립니다"만 보이고, 상품 이름·zip 이름·경로는 나오지 않습니다.
- 무료 나눔 자료(`free/`)는 이 화면이 아니라 스토어의 「무료 나눔」(`../index.html#free`)에서 받습니다.
- 옛 라이선스 코드 스텁(`codes.js`)·`download.js` 는 지웠습니다(2026-12-23). 현재 스크립트는 `paid.js` 하나입니다.

## 파일

| 경로 | 하는 일 |
|---|---|
| `index.html` | 유료방 — 주문번호 입력 · 입금 확인 · 파일 받기 |
| `paid.js` | `downloadOpen` → 토큰 → `downloadFile` → base64 → zip 저장 |
| `download.css` | 예전 다운로드 화면 스타일(유료방에서도 불러옵니다) |
| `pay.html` / `pay.js` | 나이스페이 카드 결제 시험 화면(가맹 심사 전 `mode:'off'`) |

## 서버 쪽 (Apps Script, `2026-12-23-유료방`)

- `downloadOpen` — 입금 확인(paid/issued)된 주문이면 `token`(10분, 1회용)·`fileName` 을 함께 줍니다.
- `downloadFile` — 토큰을 한 번만 받아 드라이브 비공개 파일을 base64 로 돌려줍니다. 이미 쓴 토큰은 `expired`.
- `adminLogin` — 관리자 비밀번호를 서버가 확인해 12시간 세션 토큰을 줍니다(공개 JS에 비밀번호 문자열 없음).
- 관리자 키(`key`)는 32자리 서버 키 또는 그 세션 토큰입니다.
