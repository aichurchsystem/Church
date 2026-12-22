/* 하나인장애인주간보호센터 — 서버 설정 (2026-12-22 · 앱스크립트 웹앱 모드)
 *
 * · 서버는 구글 앱스크립트 웹앱 + 구글 시트 한 벌(work/하나인-서버/appsscript-하나인-서버.gs)입니다.
 *   한 앱스크립트가 두 홈페이지(센터 'hanain-center' · 협동조합 'hinain-coop')를 site 코드로 나눠 처리합니다.
 * · 아래 apiUrl 에는 붙이는-순서.md 대로 웹앱을 배포한 뒤 받은 https://script.google.com/macros/s/…/exec 주소를 넣습니다.
 *   ★ 주소를 넣기 전(빈 값)에는 서버 없이 data/*.json 파일만으로 화면이 열립니다. ★
 * · site 는 이 기관(홈페이지)의 코드다. 기관마다 자기 코드의 자료만 읽고 쓴다.
 */
window.HN_CLOUD = {
  site: 'hanain-center',
  siteName: '하나인장애인주간보호센터',
  root: 'hanain',
  /* ★★★★★ 여기에 앱스크립트 웹앱 주소를 넣습니다 ★★★★★
     예) apiUrl: 'https://script.google.com/macros/s/XXXXXXXXXXXX/exec', */
  apiUrl: 'https://script.google.com/macros/s/AKfycbwqVA2S7hjkzRAnFwYesB3fs3wBlD9j5vK743DLbJl27sd9XOUmpy_HGDeWzBrnyjEX9Q/exec',
  /* 서버에서 덮어쓸 수 있는 data/*.json 키 (있으면 파일 대신 서버 내용을 쓴다) */
  dataKeys: ['posters','home','info','greeting','purpose','org','facility','guide','map','support','volunteer','biz','popups'],
  /* 게시판 — members/{k}.json */
  boards: [
    { k: 'notice', label: '공지사항' },
    { k: 'news', label: '센터소식' },
    { k: 'gallery', label: '활동갤러리' },
    { k: 'free', label: '자유게시판' },
    { k: 'report', label: '후원금 사용내역' },
    { k: 'donors', label: '후원자 소식' },
    { k: 'letter', label: '소식지' },
    { k: 'videos', label: '영상자료' },
    { k: 'meal', label: '식단표' },
    { k: 'plan', label: '월간계획표' }
  ],
  galleryCats: {
    daily: '일상생활지원', leisure: '여가활동지원', edu: '교육/훈련지원', comm: '지역사회적응활동지원',
    special: '특별활동지원', family: '가족지원', rights: '역량강화 및 권익옹호지원', proj: '외부공모사업 및 특화사업'
  },
  /* 글 비밀번호 → proof 계산용 — 서버(앱스크립트)와 같은 소금·횟수입니다.
     게시글 비밀번호만 이 소금으로 100,000번 늘여 해시한 64자리(PBKDF2)를 서버로 보냅니다. */
  master: { salt: '4z7n24m71tpMSxb09x5IFw==', iters: 100000 },
  /* 관리자·마스터 해시 규칙 — 2026-12-22 목사님 확정, 노회 인명부(church-directory)와 같은 꼴입니다.
     · 관리자: 아이디 Church / 처음 비밀번호 0000 → sha256(salt + ':' + 'Church' + ':' + 비밀번호)
     · 마스터: 아이디 없이 비밀번호 하나 → sha256(masterSalt + 대소문자·공백을 지운 비밀번호), 어느 사이트든 통과
     해시 값 자체는 서버(앱스크립트)에만 있고, 앱에는 마스터키를 바꾸는 기능이 없습니다. */
  auth: { salt: 'hanain-server:v1', adminId: 'Church', masterSalt: 'hanain-server:master:v1:' },
  theme: { main: '#2f8a5a', deep: '#1d5a3c', acc: '#ffc93c', bg: '#f4faf6', card: '#ffffff', ink: '#22302a', mute: '#5f7268', line: '#dfeae2' },
  support: { name: '목회지원센터 엔학고레', email: 'pjy53283683@gmail.com' }
};
