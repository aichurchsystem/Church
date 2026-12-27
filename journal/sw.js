/* 2026-12-27 표지 — 유튜브 채널 네 줄 아래 「내 앱 바로가기」 한 줄(대나무 숲·목회 스토어·빛을 삼킨 소년·
   성경 일독 챌린지·강동노회 인명부)을 넣음(view-cover.js CV_APPS · styles.css .cv-apps): V=20261227d, CACHE=mj-v164
   2026-12-27 교회연혁 탭에 「학습·세례 명단」「교역자 부임·사임」 두 갈래 추가 — 홈페이지 「소개」 06·07 탭을 그대로
   옮긴 seed-church-records.js·data/church-records.json 을 담고, 연혁 140건을 홈페이지 기준으로 맞춤: V=20261227a, CACHE=mj-v161
   2026-12-23 운동 탭 — 에스더가 서버(wo-data/날짜.json)에 넣어 둔 운동 기록을 앱을 열 때 합침: V=20261223a, CACHE=mj-v159
   2026-12-13 메인 맨 위 「정기 업로드표」 — 인사 띠 아래·목회다이어리 위에 유튜브·쇼츠가
   언제 몇 편 올라가는지 한 항목 한 줄로(08:4x 목사님 지시 — 두 칸을 버리고 스크롤을 줄임). 옛 작은 「정기 업로드」 판은 이 표로 대체:
   V=20261213h, CACHE=mj-v156
   2026-12-12 차량 일지 자동 기록(seed-car.js) — 영수증·계기판을 주시면 앱이 열릴 때 스스로 차량 일지에 적는다: V=20261212a, CACHE=mj-v148
   2026-12-11 설교 노트 허브 — 「최근 노트 → 예배별 분류(감추기 버튼) → 강해 설교(구약 39권·신약 27권 66권 카드) → 새 노트 쓰기」,
   「히브리서 강의」를 강해 설교 안으로 옮기고 heb 분류를 없앰, 허브 카드 글씨가 잘리지 않게 함:
   X
   2026-12-11 하단 탭이 12개라 「운동」 글씨가 잘린 것을 가로 밀기(flex)로 고침: 같은 판(V=20261211Y)
   2026-12-11 낭독·강단 화면 아래 막대 버튼 글씨가 잘리던 것을 flex-wrap 으로 고침: 같은 판(V=20261211Y)
   2026-12-11 강단·낭독 화면에 FCF·그리스도 연결 표시: V=20261211W, CACHE=mj-v145
   2026-12-11 설교 노트 본문을 좌우 정렬(양쪽 여백 맞춤)로 바꿈: V=20261211V, CACHE=mj-v144
   2026-12-11 설교 노트 분류에 「히브리서 강의」(heb) 추가 — 히브리서 전권 강의 설교: V=20261211U, CACHE=mj-v143
   2026-12-11 설교 노트에 「설교 기본 구조」 안내 화면과 새 설교 골격(대지·FCF·그리스도 연결): V=20261211T, CACHE=mj-v142
   2026-12-11 타일 순서 바꾸기 — 꾹 누른 채 3초 있어야 끌리고, 그 전에 손가락이 움직이면 스크롤로 넘김: V=20261211h, CACHE=mj-v106
   2026-12-11 09:5x 설교 노트를 기기 사이에서 함께 보도록 서버 저장(파이어베이스 Firestore) 연결 —
     journal-sync.js 를 앱 셸에 넣음(노트 글자만 · 사진·녹음 본체는 이 기기에 그대로): V=20261211g, CACHE=mj-v105
   2026-12-11 표지 유튜브 채널 바로가기를 두 배로 키우고 그 아래 「이렇게 움직입니다」 —
   앱 구조·구글 캘린더 연동·서버 저장(파이어베이스 무료 한도)·녹음 받아쓰기 요금 안내: V=20261211f, CACHE=mj-v104
   목회 일지 서비스워커 — 앱 셸 캐시 + 새 버전 자동 반영
   2026-12-11 메인 타일·설교 노트 「예배별 분류」 카드를 길게 눌러 끌어 순서를 바꾸게 함
     (순서는 기기에 저장 — mj.tileOrder.v1 · mj.snCatOrder.v1): V=20261211d, CACHE=mj-v102 (강단 화면 — 새벽 본문·모든 설교 원고를 화면 가득 큰 글씨로)
   2026-12-09 17:2x 표지 유튜브 바로가기를 사진 위 오른쪽 쌓기에서 부제(직함) 아래 한 줄로 옮김
     — 오른쪽이 산만해 보인다는 목사님 지시: V=20261210c, CACHE=mj-v98
   2026-12-09 17:xx 표지 사진 오른쪽에 내 유튜브 채널 네 곳(AI 목회 도구·목사 설교·청소년 사역·청소년 나라)
     바로가기를 넣고, 메인 인사 띠에 있던 것은 뺐다(VM 강사 채널도 뺌): V=20261210b, CACHE=mj-v97
   2026-12-09 「설교 노트 > 예배별 분류」의 「새벽 예배」 편수 — 노트(D.snotes)만 세어 0편으로
     보이던 것을 매일성경 본문의 원포인트 설교문 70편(2026-10-01~12-09)과 날짜로 겹치지 않게
     합쳐 세도록 고침(countOf): V=20261209i, CACHE=mj-v92
   2026-12-09 시드 표시를 올려(SEED_VER_V 20261209w), 기기에 이미 309일 본문이 있어도 비어 있는
     개역개정·결단 제목·원포인트 설교문만 한 번 채우게 함(목사님이 고친 값은 건드리지 않는다): V=20261209w
   2026-12-09 08:xx 「설교 노트 > 새벽 예배」 칸 맨 위에 매일성경 본문·묵상을 날짜별로 전부 붙임
     (오늘 크게 · 지난 본문 · 앞으로 · 설교 원고 바로가기 · 개역개정 전문·설교문 펴기·설교문 제목): V=20261209h, CACHE=mj-v77
   2026-12-09 「대본」 탭 — 「청소년 상담」 세로 쇼츠 대본 읽기 화면(view-script.js).
     자료는 script/counsel/index.json·항목별 .md 를 그대로 읽기만 한다(캐시하지 않음 — 늘 새로 받는다):
     V=20261209b, CACHE=mj-v71
   2026-12-07 「교회연혁」 탭 — 피클 연혁 앱을 목회일지 안으로(138건 연도 타임라인·분류 거르개·찾기·
     사진 붙이기/크게 보기/순서/지우기·새 기록·「피클 연혁 앱에서 열기」), 사진은 기기 localStorage:
     V=20261208d, CACHE=mj-v69
   2026-12-06 다녀온 곳에 「행복한동상교회」 카드 1장을 더함 — 사진 없는 명소 카드, 방문일 2026-12-06,
     한 줄 평(장로 취임·임직 예배 참석 · 오후 3시 본당 2층), 1~4부 순서 메모: V=20261206a, CACHE=mj-v63
   2026-12-04 20:2x 「청소년 뉴스 활성화 방안」 리포트 화면 추가 — view-youthnews.js·youth-news.css,
     data/청소년-뉴스-활성화-방안.json(원고 5편·운영안·결정 8건). 메인 아래 줄과 보고 화면 위 줄로 들어감:
     V=20261204b, CACHE=mj-v61
   2026-12-03 17:2x 다녀온 곳에 자양동 「찜집」 카드 1장을 더함 — 가게·간판 사진(760×760 webp, 배경 흐림),
     방문일 2026-12-03 · 아구찜·해물찜·간장게장, 매일 11:00~23:00(점심특선 11:00~15:00), 02-444-0007,
     지도(네이버 place 38008278): V=20261203d, CACHE=mj-v59
   2026-12-03 13:2x 다녀온 곳에 하남 「산마루들밥」 카드 1장을 더함 — 간판 사진(760×760 webp),
     방문일 2026-12-03 · 한 줄 평(신동환 목사님 미팅), 한정식·가마솥밥 한상, 화~일 11:00~21:00(월 휴무),
     지도(카카오 place 349251178): V=20261203b, CACHE=mj-v57
   2026-12-02 14:0x 다녀온 곳에 명함 1장(평창 봉평 「메밀꽃향기」)을 더함 — 카드 사진(760×760 webp),
     방문일 2026-12-02 · 한 줄 평, 영업시간·대표 메뉴·지도(카카오 place 20435948): V=20261202b, CACHE=mj-v55
   2026-12-01 23:4x 구글 캘린더에서 빨강으로 지정한 일정(colorId 11)을 달력 칸 빨간 띠·흰 글자,
     날짜 상세·스케줄 목록 빨간 띠로 보이게 함(calendar.json 에 color 필드): V=20261201b, CACHE=mj-v53
   2026-11-30 09:0x 달력 아래 총회 출처 줄과 11월 안내문의 총회 표기를 걷어냄(pcd-foot·pcd-src 삭제),
     생성 스크립트·시드 머리의 교단·부서 이름도 정리: V=20261130e, CACHE=mj-v51
   2026-11-30 08:5x 달력 머리의 교단 주제 띠와 그 성경 구절을 빼고(시드 meta.theme 삭제),
     메인 인사 띠에 목사님 사진(assets/pastor-photo.jpg)을 되살림: V=20261130d, CACHE=mj-v50
   2026-11-30 07:xx 목회다이어리를 메인(홈)으로, 차량 다이어리는 차량관리 안으로 옮기고
     월간 달력의 요일 밀림(getDay 앞칸 계산)을 고침: V=20261130c, CACHE=mj-v49
   2026-11-30 「목회다이어리」 다시 만듦 — 월간 교회력·의전색·매일성서정과(seed-church-calendar.js)와
     구글 캘린더 일정을 한 달 달력에: V=20261130b, CACHE=mj-v48
   2026-11-29 20:xx 설교 노트를 노션식 블록 편집기·밝은 미리보기로, 교재·묵상 페이지(PDF·글 내려받기),
     녹음(설교 노트·상담, IndexedDB)·드라이브로 보내기를 더함: V=20261129w, CACHE=mj-v46
   2026-11-29 15:xx 「설교 준비」+「설교 노트」 통합(허브 기본·D-day·상태, 대상·키워드·설교 시간 칩, 장례식·결혼식·축하 분류, 목록 필터)과 「설교」 탭 가죽 성경 아이콘(icons/sermon-book.webp): V=20261129t, CACHE=mj-v43
   2026-11-29 15:1x 성구 사전 292주제(상황 100·대상 96·절기 96)·씨앗 병합(이름 바꾼·지운 주제 보존)·개역한글/개역개정 두 칸 나란히·?go=snote 주소: V=20261129q, CACHE=mj-v41
   2026-11-29 13:2x 「예배 일지」 이름 정정 「G/FOCUS 예배」·둘째·넷째 주 토요일 오전 10:00
   2026-11-29 13:0x 「예배 일지」(설교 화면 안 다이어리 달력) — view-sermon-diary.js·seed-sermons.js(주일 163편) 추가, 포커스 이름 「주일 포커스 예배」, 목록 D-day 함수 보완: V=20261129h, CACHE=mj-v35
   2026-11-29 02:5x 메인에 차량 다이어리(한 달 달력) 추가 — view-car-diary.js: V=20261129e, CACHE=mj-v32
   2026-11-29 02:5x 홈 화면에 추가(앱 설치)를 살림 — install.js 추가(설치 버튼·앱 안 브라우저 안내): V=20261129d, CACHE=mj-v31
   2026-11-29 02:4x 맛집 명함 4장(연자방아·시루항아리·선녀풍 2호점·포천 제례식순두부) 카드 추가: V=20261129c, CACHE=mj-v30
   2026-11-29 02:15 새벽예배 본문 자동 갱신(새 날짜·묵상): V=20261129b, CACHE=mj-v29
   2026-11-29 02:0x 새벽 예배 본문(매일성경 12월분) 채우기: seed-verses.js 추가, V=20261129b, CACHE=mj-v28
   2026-11-27 13:2x 차량 정보 링크(?car=) 채우기 추가: V=20261127L, CACHE=mj-v26
   2026-11-26: 네비게이션·앱 셸은 HTTP 캐시를 건너뛰고 늘 새로 받는다.
   (옛 화면이 남거나 304가 섞여 빈 화면이 되던 문제를 막는다) */
const V='20261227d';
const CACHE='mj-v164';
/* 성경 본문(개역한글 4.4MB)은 따로 담는다 — 이 덩어리가 실패해도 앱 화면 캐시는 그대로 남는다 */
const BIBLE_CACHE='mj-bible-v1';
const BIBLE_FILES=['./assets/bible/krv.json'];
const FILES=['./','./index.html','./styles.css?v='+V,'./core.js?v='+V,
  './install.js?v='+V,
  './text.js?v='+V,
  './icons.js?v='+V,'./gcal.js?v='+V,'./seed.js?v='+V,'./seed-restaurants.js?v='+V,'./seed-verses.js?v='+V,'./seed-church-calendar.js?v='+V,'./seed-sermons.js?v='+V,'./seed-car.js?v='+V,
  './view-cover.js?v='+V,'./view-home.js?v='+V,'./view-journal.js?v='+V,'./view-schedule.js?v='+V,
  './view-counsel.js?v='+V,'./view-script.js?v='+V,'./view-calendar.js?v='+V,'./view-notes.js?v='+V,
  './view-sermons.js?v='+V,'./view-sermon-diary.js?v='+V,
  './sermon-notes.css?v='+V,'./seed-topics.js?v='+V,'./view-sermon-notes.js?v='+V,
  './view-snote-blocks.js?v='+V,'./view-snote-study.js?v='+V,'./view-recorder.js?v='+V,
  './view-vehicle.js?v='+V,'./view-car-diary.js?v='+V,'./view-food.js?v='+V,'./view-report.js?v='+V,
  './view-youthnews.js?v='+V,'./youth-news.css?v='+V,'./data/청소년-뉴스-활성화-방안.json',
  './data/ai-series.json',
  './seed-church-history.js?v='+V,'./seed-church-records.js?v='+V,'./view-history.js?v='+V,'./church-history.css?v='+V,'./data/church-history.json','./data/church-records.json',
  './../church-history-sync.js?v='+V,
  './view-workout.js?v='+V,'./workout.css?v='+V,'./mjauto.js?v='+V,
  './view-admin.js?v='+V,'./journal-sync.js?v='+V,
  './manifest.json','./calendar.json',
  './assets/carnival.jpg','./assets/cover-stand.jpg','./assets/cover-desk.jpg','./assets/journal-mark.png','./assets/pastor-photo.jpg',
  './assets/sermon-notes-cover.webp',
  './icons/icon-192.png','./icons/icon-512.png','./icons/maskable-192.png','./icons/maskable-512.png',
  './icons/apple-180.png','./icons/favicon-32.png','./icons/sermon-book.webp',
  './assets/workout/barbell.png','./assets/workout/dumbbell.png','./assets/workout/bench.png',
  './assets/workout/incline.png','./assets/workout/rack.png','./assets/workout/cable.png',
  './assets/workout/latpull.png','./assets/workout/row.png','./assets/workout/legpress.png',
  './assets/workout/legcurl.png','./assets/workout/dip.png','./assets/workout/pullup.png',
  './assets/workout/machine.png','./assets/workout/treadmill.png','./assets/workout/bike.png',
  './assets/workout/rower.png','./assets/workout/bodyweight.png'];

self.addEventListener('install',e=>{
  /* 한 파일이 늦게 올라와 못 받아도 나머지는 담는다(addAll 은 하나만 실패해도 통째로 비었다) */
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>
    c.add(new Request(f,{cache:'reload'})).catch(()=>{})
  ))).then(()=>self.skipWaiting()));
  /* 성경 본문은 한 번 더 담아 둔다(오프라인 조회). 실패해도 설치는 계속된다. */
  e.waitUntil((async()=>{
    try{
      const c=await caches.open(BIBLE_CACHE);
      await c.addAll(BIBLE_FILES.map(u=>new Request(u,{cache:'reload'})));
    }catch(err){console.warn('[sw] 성경 본문 캐시',err)}
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const ks=await caches.keys();
    const old=ks.filter(k=>k!==CACHE&&k!==BIBLE_CACHE);
    await Promise.all(old.map(k=>caches.delete(k)));
    await self.clients.claim();
    const cs=await self.clients.matchAll({type:'window'});
    cs.forEach(c=>{try{c.postMessage({type:'mj-updated',cache:CACHE})}catch(err){}});
    /* 업그레이드로 새 버전이 자리 잡았을 때: 옛 화면이 떠 있는 창을 새 화면으로 한 번 바꾼다 */
    if(old.length){
      cs.forEach(c=>{try{c.navigate(c.url)}catch(err){}});
    }
  })());
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  const base=new URL(self.registration.scope).pathname;
  /* 두 앱이 함께 쓰는 서버 저장 코드는 이 폴더 밖(../)에 있다 — 오프라인에도 열리게 담아 둔다 */
  const isShared=url.pathname.endsWith('/church-history-sync.js');
  if(!url.pathname.startsWith(base)&&!isShared)return;
  const isNav=e.request.mode==='navigate';
  const isData=url.pathname.endsWith('/calendar.json');
  const isBible=url.pathname.indexOf('/assets/bible/')>=0;   /* 따로 담는 성경 본문은 CACHE에 겹쳐 넣지 않는다 */
  e.respondWith((async()=>{
    try{
      /* 늘 네트워크가 먼저. 브라우저 HTTP 캐시(옛 파일)는 쓰지 않는다. */
      const res=await fetch(e.request,{cache:'no-store'});
      if(res&&res.ok){
        const copy=res.clone();
        if(!isBible) caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});
        return res;
      }
      /* 304 등이 오면 캐시본으로 대신한다 (빈 응답을 화면에 넘기지 않는다) */
      const hit=await caches.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      if(isData)return new Response('{"events":[]}',{headers:{'Content-Type':'application/json'}});
      if(isNav)return caches.match('./index.html',{ignoreSearch:true})||res;
      return res;
    }catch(err){
      if(isNav)return (await caches.match('./index.html',{ignoreSearch:true}))||(await caches.match('./',{ignoreSearch:true}));
      const hit=await caches.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      if(isData)return new Response('{"events":[]}',{headers:{'Content-Type':'application/json'}});
      return new Response('',{status:504,statusText:'offline'});
    }
  })());
});
self.addEventListener('message',e=>{
  if(e.data==='skip-waiting')self.skipWaiting();
});
