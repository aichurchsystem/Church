/* 목회도구 스토어 — 연결 설정 한 곳
   · verifyEndpoint: 구독자 확인 Apps Script 웹앱 주소(/exec). 비워 두면 시안 모드로,
     '확인 중(접수)'까지만 남고 할인은 잡히지 않습니다.
   · 주소가 정해지면 이 한 줄만 바꾸면 verify.html과 주문서가 함께 따라옵니다.
   · 앱스크립트 주소·시트 ID는 공개 저장소에 올리지 않습니다. (배포 뒤 주석으로만 관리) */
window.MJ_STORE = window.MJ_STORE || { verifyEndpoint: 'https://script.google.com/macros/s/AKfycbwwDuv6FR03aUWF9qBEfRSUnidnydrZHoNF0lobUxXw4JIfObZLTBjwfjWq08um0nApBQ/exec' };
