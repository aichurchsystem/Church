# 설교 노트 — 독립 앱 (판매용)

주소: **https://aichurchsystem.github.io/Church/snote/**
(2026-12-05 목사님 지시로 목회일지(`../journal/`)에서 설교 노트 화면만 떼어 낸 앱. 그전에는
`snote/index.html`이 `../journal/?go=snote`로 넘기기만 했다.)

## 무엇이 들어 있나
| 파일 | 하는 일 |
|---|---|
| `index.html` | 앱 셸 — 머리줄(뒤로·백업·설치), 화면 하나(`#sc-sermons`), 서비스워커 등록 |
| `core.js` | 바탕 스크립트 — 저장(`sn.v1`)·날짜·시트·토스트·버튼 위임·설치 안내·이관 |
| `view-sermon-notes.js` | 설교 노트 본체(허브·목록·원고 편집·미리보기·낭독·성경·성구 사전·백업) |
| `view-snote-blocks.js` | 블록 편집기·미리보기 |
| `view-snote-study.js` | 교재·묵상 페이지(PDF·TXT) |
| `view-recorder.js` | 녹음(IndexedDB `snRec`) |
| `seed-topics.js` | 성구 사전 씨앗 292주제 |
| `sermon-notes.css` / `base.css` | 설교 노트 화면 스타일 / 공통 바탕(목회일지와 같은 색·글꼴 값) |
| `assets/bible/krv.json` | 개역한글 66권(공개 배포본, 1961) |
| `manifest.json` · `sw.js` | PWA 설치·오프라인(캐시 `sn-v1`, 성경 `sn-bible-v1`) |

## 목회일지와 갈라 둔 선
- 저장은 **`sn.v1` 하나**. 목회일지의 `mj.v1`·`mj.*` 키는 읽지도 쓰지도 않는다.
  (같은 주소라 localStorage 를 함께 쓰므로 이름공간을 나눠야 자료가 섞이지 않는다.)
- 예외는 **첫 실행 이관 한 번**: `mj.v1` 안의 설교 노트(`snotes`·`snSeasons`·`snBible`·
  `snChipCustom`·`snTopics`·`recs`)과 `mj.snRead`·`mj.snPos`·`mj.snbFont`·`mj.snbInfo`를
  `sn.*` 로 **복사**한다. 목회일지 쪽은 지우지 않고, 새 앱에 이미 노트가 있으면 덮지 않는다.
  `sn.migrated` 표시로 한 번만 한다. 구매자 기기에는 `mj.v1` 이 없어 아무 일도 없다.
- 목사님 개인 자료(목회일지·상담·인명부·차량·맛집·개인 일정·주일설교 163편 시드)는
  코드·시드·저장소 어디에도 넣지 않았다. `sermons`(예배 일지 기록) 배열 자체를 두지 않는다.
- 판매용 앱에는 **예배 일지가 없다**. 목회일지 안의 예배 일지(`journal/view-sermon-diary.js`)는
  그대로 목회일지에서 돈다.

## 고칠 때
- 화면·동작은 목회일지의 같은 이름 파일과 거의 같다. 목회일지 쪽을 고쳤다면 여기에도 같은 수정을
  옮겨야 두 앱이 같은 화면을 유지한다.
- 판을 올릴 때: `index.html` 의 `app-version`·`APP_VERSION`, `core.js` 의 `App.VERSION`,
  `sw.js` 의 `V`·`CACHE`(예: `sn-v2`)를 함께 올린다. 그래야 옛 화면이 캐시에 남지 않는다.
- 개인 이름·교회 이름이 새로 들어가지 않았는지 커밋 전에 확인한다:
  `grep -rn "박재용\|글로벌비전\|GV청소년" .`
