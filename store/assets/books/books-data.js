/* ══════════════════════════════════════════════════════════════
   목회도구 스토어 — 서재(책) 데이터
   책의 제목·부제·쪽수·판형·상태·가격·소개·차례는 모두 이 파일에서만 읽습니다.
   화면(index.html)은 이 배열을 그대로 그리므로, 값을 고칠 때는 여기만 고치면 됩니다.

   · 표지 파일 이름은 책 id로 고정했습니다 → assets/books/{id}.jpg
     재출간으로 표지가 바뀌면 같은 이름의 파일만 덮어쓰고, 아래 cover 주소의
     ?v= 날짜를 오늘 날짜로 올리면 폰에 남은 옛 표지 캐시까지 바로 바뀝니다.
   · ISBN은 넣지 않았습니다. 재출간 뒤 새 번호가 나오면 그때 이 파일에 항목을 더합니다.
   · 가격은 확정된 책만 적습니다. 확정 전에는 '가격 미정'.
   마지막 정리: 2026-12-09 (표지 4권을 work/책-표지-픽스/의 픽스본으로 교체 —
   하나님의 창·하나님의 빅 픽처·21세기 미운 오리 새끼·380년의 지혜.
   AI 시대의 설교자는 2026-12-07 픽스본 그대로 둠)
   ══════════════════════════════════════════════════════════════ */
window.MOKOE_BOOKS = [
  {
    id: 'window-of-god',
    title: '하나님의 창',
    subtitle: 'The Window of God — 알기 쉬운 조직신학',
    cover: 'assets/books/window-of-god.jpg?v=20261209',
    coverW: 704, coverH: 1000,
    status: '개정판 준비 중', statusKind: 'rev',
    pages: '416쪽', format: 'A5 148×210', price: '가격 미정',
    blurb: '조직신학을 청소년과 새신자 눈높이로 풀어 쓴 책입니다. 성경이 가르치는 신앙의 기초를 8부 30장으로 따라가고, 각 장 끝에 ‘함께 생각해보는 질문’과 요약을 두었습니다. 권말에는 청소년이 실제로 묻는 신앙 질문 50문에 50답을 붙였습니다.',
    tocTitle: '차례 · 8부 30장',
    toc: [
      { k: 'Ⅰ', t: '잘못된 첫 단추' },
      { k: 'Ⅱ', t: '믿음의 기초' },
      { k: 'Ⅲ', t: '하나님을 알아가는 여정' },
      { k: 'Ⅳ', t: '인간과 하나님의 관계' },
      { k: 'Ⅴ', t: '예수님' },
      { k: 'Ⅵ', t: '구원' },
      { k: 'Ⅶ', t: '교회' },
      { k: 'Ⅷ', t: '영원한 소망' }
    ],
    tocNote: '각 장 끝에 ‘함께 생각해보는 질문’과 ‘요약정리’, 권말에 ‘청소년 신앙 질문 50문 50답’.'
  },
  {
    id: 'ugly-duckling',
    title: '21세기 미운 오리 새끼',
    subtitle: '오리인 줄 알았는데, 하나님의 백조였어',
    cover: 'assets/books/ugly-duckling.jpg?v=20261209',
    coverW: 704, coverH: 1000,
    status: '출간 예정', statusKind: 'soon',
    pages: '320쪽', format: 'A5 148×210', price: '15,000원', priceStrong: true,
    blurb: '“세월이 약이야”라는 말이 위로가 되지 않는 사람을 위한 책입니다. 아버지의 폭력과 가난, 열일곱의 가출, 야간고등학교에서 삼 년 동안 이어진 조롱을 지나온 목회자가 자기 상처를 정직하게 열어 놓았습니다. 1부 상처에서 5부 사랑과 사명까지, 상처를 보고 낙심을 숨기지 않은 뒤 은혜 안에서 용서에 이르는 길을 따라갑니다.',
    tocTitle: '차례 · 5부 17장',
    toc: [
      { k: '1부', t: '상처' },
      { k: '2부', t: '낙심' },
      { k: '3부', t: '은혜' },
      { k: '4부', t: '용서' },
      { k: '5부', t: '사랑과 사명' }
    ],
    tocNote: '1장 눈물은 기록된다 · 5장 세월은 약이 아니다 · 13장 용서는 힘이다 · 17장 상처가 무기가 될 때.'
  },
  {
    id: 'wisdom-380',
    title: '380년의 지혜, 오늘을 답하다',
    subtitle: 'Westminster Shorter Catechism',
    cover: 'assets/books/wisdom-380.jpg?v=20261209',
    coverW: 704, coverH: 1000,
    status: '판매 중', statusKind: 'on',
    pages: '443쪽', format: 'A5 148×210', price: '가격 미정',
    blurb: '웨스트민스터 소요리문답 107문을 8부 51과로 풀어 쓴 교재입니다. 1643년 웨스트민스터 총회에서 나온 문답을 따라가며, 380년 전의 고백이 오늘의 삶에 어떻게 답이 되는지 묻습니다. 신론·인간론·기독론·구원론·기독교 윤리·은혜의 방도·기도를 문답 순서대로 지나갑니다.',
    tocTitle: '차례 · 8부 51과',
    toc: [
      { k: '1부', t: '인간의 서론과 신앙의 표준' },
      { k: '2부', t: '신론 — 하나님의 본질과 작정' },
      { k: '3부', t: '인간론 — 창조와 타락' },
      { k: '4부', t: '기독론 — 구속자 그리스도' },
      { k: '5부', t: '구원론 — 구원의 적용' },
      { k: '6부', t: '기독교 윤리 — 십계명' },
      { k: '7부', t: '은혜의 통상적 방도' },
      { k: '8부', t: '예배와 교제 — 기도' }
    ]
  },
  {
    id: 'big-picture',
    title: '하나님의 빅 픽처',
    subtitle: '단숨에 꿰뚫는 스토리 성경 내비게이션',
    cover: 'assets/books/big-picture.jpg?v=20261209',
    coverW: 704, coverH: 1000,
    status: '판매 중', statusKind: 'on',
    pages: '185쪽', format: 'A5 148×210', price: '가격 미정',
    blurb: '성경 66권을 장르가 아니라 사건의 시간 순서로 다시 세워, 창세기에서 요한계시록까지 한 편의 이야기로 읽게 하는 안내서입니다. 구약 7장과 ‘침묵의 400년’ 다리, 신약 5장으로 이어지고, 권말에 성경 연대표를 붙였습니다.',
    tocTitle: '차례 · 2부 12장',
    toc: [
      { k: 'PART 1', t: '구약 — 오실 왕을 기다리며 (7장)' },
      { k: 'BRIDGE', t: '신구약 중간기 — 침묵의 400년' },
      { k: 'PART 2', t: '신약 — 오신 왕, 다시 오실 왕 (5장)' }
    ],
    tocNote: '1장 창조와 타락 · 5장 통일 왕국 · 8장 복음서 · 12장 종말과 완성 · 권말 성경 연대표.'
  },
  {
    id: 'boy-who-swallowed-light',
    title: '빛을 삼킨 소년',
    subtitle: 'The Boy Who Swallowed the Light — 장편 판타지 소설',
    cover: 'assets/books/boy-who-swallowed-light.jpg',
    coverW: 704, coverH: 1000,
    status: '판매 중', statusKind: 'on',
    pages: '386쪽', format: 'A5 148×210', price: '가격 미정',
    blurb: '빛과 어둠이 충돌하는 세계를 그린 장편 판타지 소설입니다. 표지에 적은 대로 ‘빛과 어둠의 충돌, 복음의 파노라마’를 386쪽에 담았습니다.'
  },
  {
    id: 'youth-health',
    title: '청소년 건강백서',
    subtitle: '',
    cover: 'assets/books/youth-health.jpg',
    coverW: 704, coverH: 1000,
    status: '판매 중', statusKind: 'on',
    pages: '172쪽', format: 'B6 128×188', price: '가격 미정',
    blurb: '청소년의 몸과 생활을 다루는 건강 안내서입니다. B6 판형 172쪽으로 2024년 12월에 펴냈습니다.'
  },
  {
    id: 'ai-preacher',
    title: 'AI 시대의 설교자',
    subtitle: 'The Preacher in the Age of AI',
    cover: 'assets/books/ai-preacher.jpg?v=20261207',
    coverW: 704, coverH: 1000,
    status: '시리즈 확인 중', statusKind: 'prep',
    pages: '미정', format: '미정', price: '가격 미정',
    blurb: '프롬프트에서 에이전트까지, AI 시대에 무엇을 맡기고 무엇을 지킬 것인가를 다루는 책입니다. 표지에 적은 대로 ‘AI에게는 입을 막고, 설교자는 소명을 쥐다’가 이 책의 자리입니다. 판형·쪽수·정가는 출간과 함께 확정됩니다.'
  }
];
