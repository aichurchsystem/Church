# 스토어 여섯 프로그램 — 단계별 설치 안내서 (2026-12-18)

목사님 지시(2026-12-18 19:46 통화): "모든 프로그램은 다운로드 방법이나 설치 방법을 PDF 파일로 만들어서 옆에다가 첨부해줘."
구성: "단계별 안내서" — A4 세로 3장, 실제 화면 캡처, 어르신도 읽게 큰 글씨.

**아직 커밋·푸시·배포하지 않았습니다.** (로컬 준비본)

## 들어 있는 PDF (A4 3장 · 모두 3MB 이하)

| 상품 페이지 | 안내서 PDF | 장수 | 용량 | 미리보기 JPG |
|---|---|---|---|---|
| `../../roulette.html` 경품 추첨기 | `경품-추첨기-설치안내서.pdf` | 3 | 670 KB | `미리보기/roulette-설치안내서-p1~p3.jpg` |
| `../../snote.html` 설교 노트 | `설교-노트-설치안내서.pdf` | 3 | 585 KB | `미리보기/snote-설치안내서-p1~p3.jpg` |
| `../../goldenbell.html` 성경 골든벨 | `성경-골든벨-설치안내서.pdf` | 3 | 694 KB | `미리보기/goldenbell-설치안내서-p1~p3.jpg` |
| `../../bible2027.html` 성경 1년 1독 | `성경-1년-1독-설치안내서.pdf` | 3 | 714 KB | `미리보기/bible2027-설치안내서-p1~p3.jpg` |
| `../../directory.html` 교회 인명부 | `교회-인명부-설치안내서.pdf` | 3 | 588 KB | `미리보기/directory-설치안내서-p1~p3.jpg` |
| `../../mosaic.html` 모자이크 플레이어 | `모자이크-플레이어-설치안내서.pdf` | 3 | 490 KB | `미리보기/mosaic-설치안내서-p1~p3.jpg` |

- 1장(표지): 프로그램 이름 · 한 줄 소개 · "이 안내서만 따라 하시면 됩니다." · 실제 첫 화면 캡처 · 차례
- 2장: 01 스토어에서 내려받기 · 02 압축 풀기(윈도우·안드로이드 폰) · 03 실행하기
  - 서버형이 있는 세 상품(성경 골든벨·성경 1년 1독·교회 인명부)은 01에 **서버형 / 파일형** 두 갈래를 먼저 보여 줌
- 3장: 04 홈 화면에 추가(크롬 ⋮ · 사파리 공유 · PC 설치 아이콘, 휴대폰 화면 캡처) · 05 안 될 때(하얀 화면 · 인터넷 없이도 되나요 · 파일이 안 열릴 때) · 이 프로그램의 첫 계정 · 상품 페이지의 [설치 안내서] 단추 그림

## 상품 페이지에 붙인 것

여섯 상품 페이지의 **가격 칸과 이용 조건 칸 사이**에 `id="install-guide"` 칸을 넣었다.
- 제목: `설치 안내서` / 안내: 이름 + "내려받기부터 압축 풀기·실행·홈 화면 추가까지 … (A4 3장)"
- 단추: `경품 추첨기 설치 안내서(PDF)` → `downloads/00-설치안내서/경품-추첨기-설치안내서.pdf`, `target="_blank" rel="noopener"` (새 창으로 PDF 열기)
- 높이 48px (44px 이상), 360px 폭에서는 단추가 한 줄 전체(294px) — `assets/css/store-play.css` 맨 아래 `.pl-guide-dl` 규칙

## 실제 화면 캡처 (`캡쳐/`)

로컬 http 서버로 스토어 페이지·다운로드 페이지를 띄워 찍었고, zip 을 푼 앱도 로컬 http 로 열어 찍었다.
- `store-<key>-상품.png` — 상품 페이지 hero(title·가격·[구매] 단추)
- `store-<key>-안내서버튼.png` — 상품 페이지의 [설치 안내서] 단추 칸
- `download-<key>-코드.png`, `download-<key>-카드.png` — 다운로드 페이지에서 라이선스 코드를 넣은 뒤 열린 카드
  (시험용 코드가 그대로 보이지 않게 코드 칸 글자를 캡처 직전 `받으신 코드`로 바꿔 둠 — 화면 구도·문구는 그대로)
- `app-<key>-pc.png`, `app-<key>-phone.png` — zip 을 푼 앱의 첫 화면 (1280×800 · 390×844)
  - `bible2027` 은 로컬 http 로 띄워 찍음(파일 주소로는 Firestore 자료를 못 불러옴). `goldenbell` 은 로컬 http.
  - 캡처 스크립트: `_work/capture.py`, `_work/capture2.py`, `_work/capture3.py`

## 다시 만들기

```bash
cd /workspace/work/Church/store/downloads/00-설치안내서/_work
FONTCONFIG_FILE=/workspace/tools/render-chrome/fonts/fonts.conf \
LD_LIBRARY_PATH=/workspace/tools/render-chrome/libs/usr/lib/x86_64-linux-gnu \
python3 build_pdfs.py            # html/ → PDF 6개 + 미리보기 JPG
python3 verify.py                # 360px·1440px 배치, 링크 200·PDF 장수 확인
```

- 글감·조판: `_work/build_pdfs.py` (상품별 문구는 `ITEMS`), HTML: `_work/html/<key>.html`
- 스크린샷 원본: `캡쳐/` (PNG), PDF 에 넣는 축소 JPG: `_work/img/`
- 결과 점검: `_work/build-report.json`(장수·용량·3장 넘침 0), `_work/verify/verify.json`(링크·360px)

## 알아 둘 것 (보고용)

- 이 폴더 이름은 지시대로 `store/downloads/00-설치안내서/` 로 새로 만들었다. 기존 다운로드 페이지·zip 이 있는 폴더는 `store/download/`(s 없음)라서 **s 가 붙은 폴더와 s 없는 폴더가 나란히** 있다. 배포 전에 한쪽으로 합칠지 정한다.
- `download/files/교회-인명부.zip` 안의 `설치안내.txt` 는 "관리자 아이디 1004 / 비밀번호 0000" 으로 적혀 있으나, 안내서는 확정값인 **관리자 0000 / 0000, 교인 입장 번호 천사(숫자 1004)** 로 적었다. zip 안내문도 맞춰 고쳐야 한다.
- `download/files/성경-1년-1독.zip` 의 `설치안내.txt` 는 "index.html 을 두 번 누르면 열립니다" 라고 하지만, 실제로는 `file://` 에서 `plan.json` 을 fetch 하지 못해 "자료를 불러오지 못했습니다" 화면이 나온다. 안내서에는 "파일형은 웹 호스팅(깃허브 페이지 등) 주소나 서버형 전용 주소로 열어 주세요" 로 적었다.
- `store/sw.js` 캐시 버전은 건드리지 않았다. 배포할 때 올려야 새 CSS(`store-play.css`)가 새로 내려간다.
