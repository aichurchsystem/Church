/* 하나인소비자생활협동조합 — 서버 설정 (2026-12-22 · 앱스크립트 웹앱 모드)
 *
 * · 서버는 구글 앱스크립트 웹앱 + 구글 시트 한 벌(work/하나인-서버/appsscript-하나인-서버.gs)입니다.
 *   한 앱스크립트가 두 홈페이지(센터 'hanain-center' · 협동조합 'hinain-coop')를 site 코드로 나눠 처리합니다.
 * · 아래 apiUrl 에는 붙이는-순서.md 대로 웹앱을 배포한 뒤 받은 https://script.google.com/macros/s/…/exec 주소를 넣습니다.
 *   ★ 주소를 넣기 전(빈 값)에는 서버 없이 data/*.json 파일만으로 화면이 열립니다. ★
 * · site 는 이 기관(홈페이지)의 코드다. 기관마다 자기 코드의 자료만 읽고 쓴다.
 */
window.HN_CLOUD = {
  site: 'hinain-coop',
  siteName: '하나인 소비자생활협동조합',
  root: 'hanain',
  /* ★★★★★ 여기에 앱스크립트 웹앱 주소를 넣습니다 ★★★★★
     예) apiUrl: 'https://script.google.com/macros/s/XXXXXXXXXXXX/exec', */
  apiUrl: 'https://script.google.com/macros/s/AKfycbwqVA2S7hjkzRAnFwYesB3fs3wBlD9j5vK743DLbJl27sd9XOUmpy_HGDeWzBrnyjEX9Q/exec',
  /* 서버에서 덮어쓸 수 있는 data/*.json 키 (있으면 파일 대신 서버 내용을 쓴다) */
  dataKeys: ['posters','home','info','intro','greeting','org','history','biz','orgs','join','support','map','popups'],
  /* 게시판 — members/{k}.json */
  boards: [
    { k: 'notice', label: '공지사항' },
    { k: 'welfare', label: '복지뉴스' },
    { k: 'data', label: '자료실' },
    { k: 'gallery', label: '사진자료실' },
    { k: 'free', label: '자유게시판' },
    { k: 'donors', label: '후원/봉사게시판' },
    { k: 'videos', label: '영상자료실' }
  ],
  galleryCats: {
    daycare: '주간보호센터', gabern: '가버나움교회', relief: '구제부',
    lev: '레브쉐마', vol: '사회봉사센터', volt: '사회봉사단'
  },
  /* 글 비밀번호 → proof 계산용 — 서버(앱스크립트)와 같은 소금·횟수입니다.
     게시글 비밀번호만 이 소금으로 100,000번 늘여 해시한 64자리(PBKDF2)를 서버로 보냅니다. */
  master: { salt: '4z7n24m71tpMSxb09x5IFw==', iters: 100000 },
  /* 관리자·마스터 해시 규칙 — 2026-12-22 목사님 확정, 노회 인명부(church-directory)와 같은 꼴입니다.
     · 관리자: 아이디 Church / 처음 비밀번호 0000 → sha256(salt + ':' + 'Church' + ':' + 비밀번호)
     · 마스터: 아이디 없이 비밀번호 하나 → sha256(masterSalt + 대소문자·공백을 지운 비밀번호), 어느 사이트든 통과
     해시 값 자체는 서버(앱스크립트)에만 있고, 앱에는 마스터키를 바꾸는 기능이 없습니다. */
  auth: { salt: 'hanain-server:v1', adminId: 'Church', masterSalt: 'hanain-server:master:v1:' },
  theme: { main: '#d94f7a', deep: '#8f2948', acc: '#e9b949', bg: '#fdf3f6', card: '#ffffff', ink: '#2b1b22', mute: '#7a5b68', line: '#efd9e2' },
  support: { name: '목회지원센터 엔학고레', email: 'pjy53283683@gmail.com' }
};
