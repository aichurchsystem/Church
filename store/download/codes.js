/* 목회 스토어 다운로드 — 라이선스 코드 (지금은 시험용 스텁 · 2026-12-16)
   ────────────────────────────────────────────────────────────────
   · 코드 하나 = 프로그램 하나. 형식은 GV-<상품>-XXXX (예: GV-DIR-7K2M).
       GV-RLT  경품 추첨기      GV-SNT  설교 노트
       GV-GBL  성경 골든벨      GV-BIB  성경 1년 1독
       GV-PRS  노회 인명부      GV-DIR  교회 인명부
       GV-MOS  모자이크 플레이어
   · 지금은 이 파일에 적어 둔 코드를 download.js 가 그대로 읽습니다.
     (아직 결제 승인·발급 서버가 없어서 쓰는 시험용입니다. 실제 보호가 되지 않습니다.)

   ── 나중에 나이스페이 승인 서버·관리자 페이지와 연결할 자리 ──────────
   1) 코드 발급: 관리자(주문 확인·입금 확인) 화면에서 주문 1건이 확인되면
      그 주문의 상품 코드(prefix)로 GV-XXX-XXXX 를 만들어 주문 시트에 남긴다.
      (apps script / 시트의 ‘라이선스코드’ 열)
   2) 코드 확인: download.js 의 verifyCode() 가 이 파일 대신
      store/pg-config.js 의 confirmEndpoint 로
        POST { action: 'download-code', code: 'GV-DIR-7K2M' }
      을 보내 { ok: true, product: 'directory' } 를 받으면 열어 준다.
   3) 카드 결제: pay.html → 나이스페이 결제창 → 승인 서버(/pay/return) → 이 화면으로 302.
      카드로 결제한 분은 라이선스 코드 대신 승인 서버가 준 **1회용 내려받기 주소**를 바로 씁니다.
      (이 파일의 코드는 무통장 입금·수동 발급용으로 남깁니다)
   4) 실제 발급을 서버로 옮기면 이 파일의 목록은 비운다 (또는 지운다).
   ──────────────────────────────────────────────────────────────── */
window.MJ_DOWNLOAD_CODES = window.MJ_DOWNLOAD_CODES || {
  /* 시험용 코드 — 목사님 확인용입니다. 실제 판매 전에 지우거나 서버 확인으로 바꿉니다. */
  'GV-RLT-7F3K': { product: 'roulette',   memo: '경품 추첨기 시험 코드' },
  'GV-SNT-2M8D': { product: 'snote',      memo: '설교 노트 시험 코드' },
  'GV-GBL-9Q4R': { product: 'goldenbell', memo: '성경 골든벨 시험 코드' },
  'GV-BIB-5T7N': { product: 'bible2027',  memo: '성경 1년 1독 시험 코드' },
  'GV-PRS-3W6H': { product: 'presbytery', memo: '노회 인명부 시험 코드' },
  'GV-DIR-8C2P': { product: 'directory',  memo: '교회 인명부 시험 코드' },
  'GV-MOS-4L9S': { product: 'mosaic',     memo: '모자이크 플레이어 시험 코드' }
};
