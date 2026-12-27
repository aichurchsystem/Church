/* 메인 — 큰 타일 메뉴 (문서 발급 앱형 첫 화면)
   원칙: 화면 골격은 데이터 없이 먼저 그리고, 숫자는 항목별로 따로 채운다.
   그래서 데이터나 다른 스크립트 하나가 잘못돼도 메인은 절대 빈 화면이 되지 않는다. */
/* 2026-11-26 목사님 지시: 캘린더·메모 타일을 내리고, 그 자리에 운동일지를 넣었다 */
var MN_TILES=[
  /* 2026-11-30 목사님 지시 — 「목회다이어리」를 다시 만들어 맨 앞에 세운다 */
  {tab:'calendar',name:'목회다이어리', color:'#b79cff', icon:'calendar', hint:'한 달 교회력·일정'},
  {tab:'journal', name:'오늘 일지', color:'#57ce93', icon:'journal', hint:'오늘 한 일 한눈에'},
  {tab:'schedule',name:'스케줄',   color:'#82a9e6', icon:'schedule',hint:'앞으로의 일정'},
  {tab:'counsel', name:'상담 일지', color:'#6fd2d2', icon:'counsel', hint:'성도·심방 기록'},
  /* 2026-11-29 「설교 준비」·「설교 노트」를 한 화면으로 합쳤다 — 타일도 하나로,
     아이콘은 가죽 성경 표지 그림. 비워진 자리에는 예배 일지(한 달 달력)를 세운다. */
  {tab:'snote',   name:'설교 노트', color:'#d9a94b', icon:'sermons', img:'icons/sermon-book.webp',
    hint:'설교 준비·원고·현장 낭독', action:'snote'},
  {tab:'sermons', name:'예배 일지', color:'#82a9e6', icon:'calendar',
    hint:'한 달 예배·설교 달력', action:'sj-page'},
  {tab:'vehicle', name:'차량 관리', color:'#f0a86b', icon:'car',     hint:'주유·정비·보험'},
  {tab:'food',    name:'다녀온 곳', color:'#a9b6d4', icon:'food',    hint:'식당·숙소 기록'},
  /* 2026-12-07 목사님 지시 — 「교회연혁」 (홈페이지 연혁 + 주보로 정리한 1997~2026년 기록) */
  {tab:'history', name:'교회연혁',  color:'#e8b04b', icon:'history', hint:'1997~2026년 교회 기록'},
  {tab:'workout', name:'운동일지',  color:'#f0564a', icon:'dumbbell',hint:'종목·세트·무게'}
];

/* ── 타일 순서 (2026-12-11 목사님 지시 "그 칸을 누른 다음에 이동을 하면 순서를 바꾸게")
   타일을 길게(0.32초) 누른 채 끌어 옮기면 자리가 바뀌고, 그 순서를 이 기기에 저장한다.
   저장은 탭 이름 배열 하나뿐이라, 나중에 타일이 늘거나 줄어도 안전하게 합쳐 쓴다. */
var MN_ORDER_KEY='mj.tileOrder.v1';
function mnOrderLoad(){
  try{
    var raw=localStorage.getItem(MN_ORDER_KEY);
    if(!raw)return MN_TILES.slice();
    var list=JSON.parse(raw)||[], out=[];
    list.forEach(function(k){
      for(var i=0;i<MN_TILES.length;i++){
        if(MN_TILES[i].tab===k&&out.indexOf(MN_TILES[i])<0)out.push(MN_TILES[i]);
      }
    });
    MN_TILES.forEach(function(t){if(out.indexOf(t)<0)out.push(t)});
    return out.length?out:MN_TILES.slice();
  }catch(e){return MN_TILES.slice()}
}
function mnOrderSave(tabs){
  try{localStorage.setItem(MN_ORDER_KEY,JSON.stringify(tabs))}catch(e){}
}

function mnSafe(fn,alt){try{var v=fn();return (v===0||v)?v:alt}catch(e){return alt}}

/* 타일 이름·부제 — 관리자에서 고친 문구가 있으면 그것을 먼저 쓴다 */
function mnName(t){return mnSafe(function(){return App.tx('tile.'+t.tab+'.name',t.name)},t.name)}
function mnHint(t){return mnSafe(function(){return App.tx('tile.'+t.tab+'.hint',t.hint)},t.hint)}
function mnCustom(k){return mnSafe(function(){return App.txHas(k)?'1':''},'')}

/* 오늘 기준 숫자들 — 하나씩 따로 계산한다 */
function mnData(){
  var D=App.D||{}, today=App.todayKey(), out={};
  out.evToday=mnSafe(function(){return D.events.filter(function(e){return App.evDate(e)===today}).length},0);
  out.evWeek=mnSafe(function(){var n=0;for(var i=0;i<7;i++){var k=App.addDays(today,i);
    n+=D.events.filter(function(e){return App.evDate(e)===k}).length}return n},0);
  out.evMonth=mnSafe(function(){var m=today.slice(0,7);
    return D.events.filter(function(e){return App.inMonth(App.evDate(e),m)}).length},0);
  out.journalToday=mnSafe(function(){return D.journal.filter(function(j){return j.date===today}).length},0);
  out.journalMonth=mnSafe(function(){var m=today.slice(0,7);
    return D.journal.filter(function(j){return App.inMonth(j.date,m)}).length},0);
  out.money=mnSafe(function(){var m=today.slice(0,7);
    return D.journal.filter(function(j){return App.inMonth(j.date,m)}).reduce(function(a,j){return a+(+j.amount||0)},0)},0);
  out.people=mnSafe(function(){return D.people.length},0);
  out.records=mnSafe(function(){return D.records.length},0);
  out.sermons=mnSafe(function(){return D.sermons.length},0);
  out.snotes=mnSafe(function(){return (D.snotes||[]).length},0);
  out.notes=mnSafe(function(){return D.notes.length},0);
  out.food=mnSafe(function(){return D.restaurants.length},0);
  out.car=mnSafe(function(){var c=App.car&&App.car();return c&&(c.name||c.model)?(c.name||'내 차'):'등록 전'},'등록 전');
  out.wo=mnSafe(function(){
    var list=JSON.parse(localStorage.getItem('workoutlog.v1')||'[]')||[];
    var mon=App.mondayOf(today),end=App.addDays(mon,6);
    var days={};list.forEach(function(r){if(r&&r.date>=mon&&r.date<=end)days[r.date]=1});
    var n=Object.keys(days).length;
    return n?(n+'일 운동'):'기록 없음';
  },'기록하기');
  return out;
}
function mnNext(){
  return mnSafe(function(){
    var now=new Date();
    var list=App.D.events.filter(function(e){
      return e.start&&e.start.length>10&&new Date(e.start.replace(' ','T'))>now;});
    list.sort(function(a,b){return a.start.localeCompare(b.start)});
    return list[0]||null;
  },null);
}
function mnTime(start){
  if(!start)return '';
  return start.length<=10?'종일':start.slice(11,16);
}
function mnLeft(start){
  if(!start||start.length<=10)return '';
  var t=new Date(start.replace(' ','T'));
  var diff=Math.round((t-new Date())/60000);
  if(diff<-1)return '지난 일정';
  if(diff<=0)return '지금';
  if(diff<60)return diff+'분 후';
  var h=Math.floor(diff/60), m=diff%60;
  return m?(h+'시간 '+m+'분 후'):(h+'시간 후');
}
function mnTileSub(tab,d){
  switch(tab){
    case 'calendar':return d.evMonth?('이 달 일정 '+d.evMonth+'건'):'한 달 교회력·일정';
    case 'journal': return d.journalToday?('오늘 '+d.journalToday+'건 기록'):'오늘 기록 없음';
    case 'schedule':return d.evWeek?('앞으로 7일 '+d.evWeek+'건'):'앞으로 7일 한가함';
    case 'workout': return d.wo;
    case 'counsel': return d.people+'명 · '+d.records+'건';
    case 'sermons': return '한 달 예배·설교 달력';
    case 'snote':   return d.snotes+'편 설교';
    case 'vehicle': return d.car;
    case 'notes':   return d.notes+'개 메모';
    case 'food':    return d.food+'곳 등록';
    case 'report':  return '명령·수행·보류 한눈에';
    case 'history': return '1997~2026년 · 138건';
    default:        return '열기';
  }
}
function mnTileBadge(tab,d){
  if(tab==='journal'&&d.journalToday)return String(d.journalToday);
  return '';
}

function mnTileHTML(t){
  var icon=(App.ICON&&App.ICON[t.icon])||'';
  var mark = t.img ? '<img class="mt-img" src="'+t.img+'" alt="" width="26" height="26">' : icon;
  var wm = t.img ? ((App.CICON&&App.CICON[t.icon])||icon) : icon;
  var act=t.action?('data-action="'+t.action+'"'):('data-action="tab" data-tab="'+t.tab+'"');
  return '<button class="mtile" type="button" '+act+''
    +' style="--c:'+t.color+'" aria-label="'+App.esc(mnName(t))+'" data-edit="tile.'+t.tab+'">'
    +'<span class="mt-ico">'+mark+'</span>'
    +'<span class="mt-wm" aria-hidden="true">'+wm+'</span>'
    +'<b>'+App.esc(mnName(t))+'</b>'
    +'<span class="mt-sub">'+App.esc(mnHint(t))+'</span>'
    +'<i class="mt-arrow" aria-hidden="true">'
      +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 5.5 15 12l-6.5 6.5"/></svg>'
    +'</i>'
  +'</button>';
}

/* 에스더 보고 일지 — 8개 타일 위에 놓는 넓은 타일 (2026-11-26 목사님 지시로 앱 안에 합침) */
function mnReportHTML(){
  var icon=(App.ICON&&App.ICON.report)||'';
  return '<button class="mtile mtile-feature" type="button" data-action="tab" data-tab="report"'
    +' style="--c:#ecc970" aria-label="에스더 보고 일지">'
    +'<span class="mt-ico">'+icon+'</span>'
    +'<span class="mt-wm" aria-hidden="true">'+icon+'</span>'
    +'<span class="mtf-t">'
      +'<b>'+App.esc(App.tx('tile.report.name','에스더 보고 일지'))+'</b>'
      +'<span class="mt-sub" id="mtfSub">'+App.esc(App.tx('tile.report.hint','명령·수행·보류 한눈에'))+'</span>'
    +'</span>'
    +'<i class="mtf-badge" id="mtfBadge" hidden></i>'
    +'<i class="mt-arrow" aria-hidden="true">'
      +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 5.5 15 12l-6.5 6.5"/></svg>'
    +'</i>'
  +'</button>';
}

/* 지난 목회일지 — 메인에서 한 줄로 붙이는 보조 입구 (2026-11-27 목사님 지시)
   타일을 더 늘리면 메인이 길어지므로, 타일 아래 작은 줄 하나로 둔다. */
function mnPastHTML(){
  var icon=(App.ICON&&App.ICON.calendar)||'';
  return '<button class="mn-past" type="button" data-action="journal-cal">'
    +'<i class="mp-ico">'+icon+'</i>'
    +'<span>지난 목회일지 — 날짜 골라 보기</span>'
    +'<i class="mp-ar" aria-hidden="true">›</i>'
  +'</button>';
}

function mnHeroHTML(){
  /* 인사 띠 — 목사님 사진 + 인사말 (2026-11-30 목사님 지시 "메인에 내사진이 사라졌어")
     표지 사진(assets/cover-desk.jpg)에서 얼굴을 잘라 둔 assets/pastor-photo.jpg 를 작은 둥근 사각에 담아
     띠 높이는 늘리지 않는다. */
  return '<div class="mnh">'
    +'<img class="mnh-ph" src="assets/pastor-photo.jpg" alt="박재용 목사" width="68" height="68" fetchpriority="high">'
    +'<div class="mnh-tx">'
      +'<div class="mnh-top">'
        +'<div class="mnh-kicker">'+App.esc(App.tx('home.kicker','글로벌비전교회 · 목회 일지'))+'</div>'
        +'<button class="mnh-sync" type="button" data-action="gcal-sync" title="구글 캘린더 연동"><i></i><span id="mnhSync">연동</span></button>'
      +'</div>'
      +'<h2 class="mnh-hello" id="mnhHello">목사님, 오늘도 평안하시지요</h2>'
      +'<div class="mnh-now" id="mnhNow"><span class="lb">오늘</span><span class="tx">일정을 확인하고 있습니다</span></div>'
    +'</div>'
  +'</div>';
}

/* 목회다이어리 — 홈 인사 띠 아래 한 덩어리 (2026-11-30 목사님 지시)
   "교회력이 있는 목회다이어리를 지금 차량다이어리 있는 메인화면에 넣어줘"
   달력은 view-calendar.js 가 그리고, 여기서는 자리(#hmCal)만 잡아 둔다.
   이 블록 하나가 실패해도 홈 타일은 그대로 그려진다. */
function mnCalHTML(){
  return '<div class="hm-cal" id="hmCal"></div>';
}

/* 「청소년 뉴스 활성화 방안」 — 타일 아래 한 줄 입구 (2026-12-04)
   타일을 더 늘리면 메인이 길어지므로 지난 목회일지와 같은 보조 줄로 둔다. */
function mnYouthHTML(){
  var icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="10.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg>';
  return '<button class="mn-past mn-ynews" type="button" data-action="go-youthnews">'
    +'<i class="mp-ico">'+icon+'</i>'
    +'<span>청소년 뉴스 활성화 방안 — 원고 5편·운영안</span>'
    +'<i class="mp-ar" aria-hidden="true">›</i>'
  +'</button>';
}

/* ── 정기 업로드표 · AI 설교 시리즈 목록 (2026-12-13 목사님 지시) ──────────
   "유튜브하고 쇼츠 올라가는 게 정기적으로 언제 언제 올라가는지, 그리고 몇 편에 올라가는지
    내 목회 일지에 맨 위에 탭에다가 기록해 놔. 그래야 내가 컨트롤할 수 있을 것 같아."
   "한 줄로 내리지 말고 두 칸, 왼쪽은 매일 · 오른쪽은 매주로 나눠서."
   "AI 설교도 시리즈로 올리잖아. 그 시리즈 목록도 따로 만들어 놔서 내가 따로 이거 보게."
   → 인사 띠 바로 아래에 표 하나(왼쪽 매일·오른쪽 매주), 그 아래 AI 설교 시리즈 목록 카드.
     둘 다 읽기만 하는 카드다(예약을 바꾸는 기능은 두지 않는다).
   값은 scheduled-actions/ 파일(2026-12-13 08:1x~08:3x 수정본)과 대조한 현재 규칙만 적는다.
     · 매일 07:00  📤-새벽예배-영상-7시-업로드        (16:9 본편+9:16 쇼츠 → 유튜브 「박재용 목사 설교」, 쇼츠는 페이스북)
     · 매일 08:40  📣-카드뉴스-하루-세-장-네-계정-예약 (한 장 → 페이스북만, 2027-01-13까지)
     · 매일 20:00  📤-설명서-시리즈-하루-한-편-업로드  (16:9 1편 → 유튜브 「AI 목회 도구」, 02~04편 12-15까지)
     · 매일 20:00  🌅-매일-새벽예배-설교-영상-제작-게시(두 편 만들어 쌓기 — 게시 아님)
     · 월 07:30    📺-청소년-나라-매일-5편-제작-업로드 (16:9+9:16 쇼츠, 쇼츠는 페이스북 · 소식 고르기 월 06:30)
     · 목 10:00    🌿-성경이-답하다-하루-두-편-제작    (→ 금요일 아침 07:00 게시 1편: 16:9 유튜브, 9:16 쇼츠 유튜브·페이스북)
     · 화·금 08:30 📤-아침-쇼츠-한-편-업로드           (9:16 설교 쇼츠 1편)
   릴스·틱톡·스레드·인스타그램에는 올리지 않는다(세로는 페이스북에만). */
/* 2026-12-13 09:0x 목사님 지시 — "왼쪽은 매일, 오른쪽은 매주. 네 칸이 양쪽으로 나뉘고
   한 항목은 한 줄. 스크롤 안 내리게." → 좌우 2단(매일 | 매주), 각 항목은 한 줄. */
var MAU_COLS=[
  {sec:'매일', rows:[
    {t:'07:00', n:'새벽예배', d:'본편·쇼츠 · 쇼츠는 페북'},
    {t:'08:40', n:'카드뉴스', d:'페이스북 한 장'},
    {t:'20:00', n:'AI 비서', d:'12.13~16 한 편씩'},
    {t:'20:00', n:'AI 설명서', d:'12.17~19 한 편씩'},
    {t:'20:00', n:'설교 준비', d:'12.20~29 열 편'},
    {t:'20:00', n:'설교 제작', d:'쌓기 · 게시 아님'},
    {t:'05:00', n:'BTL', d:'1.4 오픈 · 연대기 통독'}
  ]},
  {sec:'매주', rows:[
    {t:'월 07:30', n:'청소년 나라', d:'본편·쇼츠 · 페북'},
    {t:'목 10:00', n:'성경이 답하다', d:'금 07:00 게시 1편'},
    {t:'화·금 08:30', n:'설교 쇼츠', d:'9:16 한 편'},
    {t:'화·금 19:30', n:'MCP·API', d:'AI 목회 도구 · 한 편'},
    {t:'토 09:00', n:'웨스트민스터', d:'107문 두 편'}
  ]}
];
var MAU_NO=0;
function mauRowHTML(x){
  MAU_NO++;
  return '<div class="mau-it">'
    +'<i class="mau-no">'+MAU_NO+'</i>'
    +'<span class="mau-t">'+App.esc(x.t)+'</span>'
    +'<b>'+App.esc(x.n)+'</b>'
    +'<em>'+App.esc(x.d)+'</em>'
  +'</div>';
}
function mnSchedHTML(){
  var cols=MAU_COLS.map(function(c){
    MAU_NO=0;
    var body=c.rows.map(mauRowHTML).join('');
    return '<div class="mau-col">'
      +'<div class="mau-cap"><b>'+App.esc(c.sec)+'</b></div>'
      +body
    +'</div>';
  });
  return '<section class="mau" id="mauCard" aria-label="정기 업로드표">'
    +'<div class="mau-hd">'
      +'<span class="mau-k">정기 업로드표</span>'
      +'<span class="mau-w">왼쪽 매일 · 오른쪽 매주</span>'
      +'<button class="mau-tg" type="button" data-action="mau-toggle" aria-expanded="1">감추기</button>'
    +'</div>'
    +'<div class="mau-body">'
      +'<div class="mau-grid">'
        +cols.join('')
      +'</div>'
      +'<div class="mau-sum">'
        +'<span><b>하루</b>유튜브 3편(새벽예배 2·AI 1) · 페이스북 2</span>'
        +'<span><b>연재</b>AI 비서 12.13~16 → AI 설명서 12.17~19 → 설교 준비 12.20~29</span>'
      +'</div>'
    +'</div>'
  +'</section>';
}

/* ── AI 설교 시리즈 목록 — 「AI 목회 도구」 유튜브의 설명서 연재 ───────────
   목록은 data/ai-series.json 이 정본이다(새 편을 올리는 스크립트가 그 파일에 한 줄을 더한다).
   여기서 값을 지어내지 않는다 — 못 읽으면 못 읽었다고 적는다. */
function masChip(e){
  var s=e.status||'';
  var cls=s==='공개'?'on':(s==='예정'?'soon':'work');
  return '<i class="mas-st '+cls+'">'+App.esc(s)+'</i>';
}
/* 2026-12-13 목사님 지시 — "3칸을 하면 글씨가 너무 크니까 뒤에 있는 소제목은 다 없애버려."
   긴 제목은 줄표(—) 앞까지만 쓴다. 자료(ai-series.json)의 제목은 그대로 둔다. */
function masShort(t){
  t=String(t||'');
  return t.split(' — ')[0].split(' - ')[0];
}
function masRowHTML(e){
  var no=String(e.no||'');if(no.length<2)no='0'+no;
  var meta=[];
  if(e.date)meta.push(App.esc(e.date)+(e.time?' '+App.esc(e.time):''));
  return '<li class="mas-it">'
    +'<div class="mas-l1">'
      +'<span class="mas-no">'+App.esc(no)+'</span>'
      +'<b>'+App.esc(masShort(e.title))+'</b>'
      +masChip(e)
    +'</div>'
    +'<div class="mas-l2">'
      +'<span class="mas-meta">'+meta.join(' · ')+'</span>'
      +(e.url?'<a class="mas-go" href="'+App.esc(e.url)+'" target="_blank" rel="noopener">유튜브로 보기 ↗</a>'
             :'<span class="mas-go off">'+(e.status==='제작 중'?'만드는 중':(e.status==='예정'?'저녁 8시 공개':'링크 없음'))+'</span>')
    +'</div>'
  +'</li>';
}
function mnSeriesHTML(){
  return '<section class="mas" id="masCard" aria-label="AI 설교 시리즈 목록">'
    +'<div class="mas-hd">'
      +'<span class="mas-k">AI 목회 도구 채널</span>'
      +'<span class="mas-w">@aichurchsystem · 16:9</span>'
      +'<button class="mas-tg" type="button" data-action="mas-toggle" aria-expanded="1">감추기</button>'
    +'</div>'
    +'<div class="mas-body">'
      +'<div class="mas-cols" id="masList"><div class="mas-none">목록을 불러오는 중…</div></div>'
      +'<div class="mas-foot">세 시리즈 · 새 편은 저녁 8시 공개</div>'
    +'</div>'
  +'</section>';
}
function masLoad(){
  var box=document.getElementById('masList');
  if(!box)return;
  fetch('./data/ai-series.json',{cache:'no-store'}).then(function(r){
    if(!r.ok)throw new Error('HTTP '+r.status);
    return r.json();
  }).then(function(j){
    var el=document.getElementById('masList');
    if(!el)return;
    /* 2026-12-13 목사님 지시 — "AI 비서 시리즈도 AI 설교 시리즈 옆에다가."
       자료는 seriesList(두 시리즈)이고, 옛 모양(episodes 하나)도 그대로 읽는다. */
    var list=(j&&j.seriesList)||(j&&j.episodes?[{series:j.series,episodes:j.episodes}]:[]);
    if(!list.length){el.innerHTML='<div class="mas-none">아직 목록이 비어 있습니다</div>';return;}
    el.innerHTML=list.map(function(ss){
      var eps=(ss&&ss.episodes)||[];
      return '<div class="mas-col">'
        +'<div class="mas-col-hd"><b>'+App.esc(ss.series||'')+'</b>'
          +'<span>'+App.esc(ss.span||'')+'</span></div>'
        +'<ul class="mas-list">'+(eps.length?eps.map(masRowHTML).join(''):'<li class="mas-none">아직 목록이 비어 있습니다</li>')+'</ul>'
      +'</div>';
    }).join('');
  }).catch(function(err){
    var el=document.getElementById('masList');
    if(el)el.innerHTML='<div class="mas-none">목록을 불러오지 못했습니다</div>';
    console.warn('[home] AI 설교 시리즈 목록',err);
  });
}


/* ── 카드 접기 — 2026-12-13 목사님 지시 ─────────────────────────────────
   "이거를 감추는 버튼을 만들어서. 숨기는 버튼을. 내가 필요할 때 열면 이게 다 보이게."
   헤더의 감추기/펼치기 버튼으로 본문만 접는다. 상태는 폰에 기억한다. */
var HM_FOLD='mj.hmFold.v1';
function hmFoldGet(){try{return JSON.parse(localStorage.getItem(HM_FOLD)||'{}')||{}}catch(e){return{}}}
function hmFoldApply(){
  var o=hmFoldGet();
  [['mauCard','mau','mau-toggle'],['masCard','mas','mas-toggle']].forEach(function(p){
    var card=document.getElementById(p[0]); if(!card)return;
    var closed=!!o[p[1]];
    card.classList.toggle('fold',closed);
    var b=card.querySelector('[data-action="'+p[2]+'"]');
    if(b){b.textContent=closed?'펼치기':'감추기';b.setAttribute('aria-expanded',closed?'0':'1')}
  });
}
function hmFoldToggle(btn){
  var card=btn.closest('.mau,.mas'); if(!card)return;
  var closed=card.classList.toggle('fold');
  btn.textContent=closed?'펼치기':'감추기';
  btn.setAttribute('aria-expanded',closed?'0':'1');
  var o=hmFoldGet(); o[card.classList.contains('mau')?'mau':'mas']=closed?1:0;
  try{localStorage.setItem(HM_FOLD,JSON.stringify(o))}catch(e){}
}
App.ACT['mau-toggle']=function(el){hmFoldToggle(el)};
App.ACT['mas-toggle']=function(el){hmFoldToggle(el)};

function mnShellHTML(){
  return '<div class="mnhome">'
    + mnHeroHTML()
    + mnSchedHTML()
    + mnSeriesHTML()
    + mnCalHTML()
    +'<div class="mntiles">'
      + mnReportHTML()
      + mnOrderLoad().map(mnTileHTML).join('')
    +'</div>'
    + mnPastHTML()
    + mnYouthHTML()
    +'<div class="mn-foot2">'+App.esc(App.tx('home.foot','박재용 목사 · 글로벌비전교회 담임 · GV청소년선교회 대표'))+'</div>'
  +'</div>';
}

/* 데이터가 들어오면 숫자만 다시 채운다 — 골격은 그대로 둔다 */
function mnRefresh(){
  var el=document.getElementById('sc-home');
  if(!el||!el.querySelector('.mntiles'))return;
  var d=mnData();
  Array.prototype.forEach.call(el.querySelectorAll('.mtile'),function(b){
    var tab=b.dataset.tab;
    var t=MN_TILES.filter(function(x){return x.tab===tab})[0];
    if(!t)return;
    var sub=b.querySelector('.mt-sub');
    if(sub&&!mnCustom('tile.'+tab+'.hint'))sub.textContent=mnSafe(function(){return mnTileSub(tab,d)},t.hint);
  });
  var hello=document.getElementById('mnhHello');
  if(hello)hello.innerHTML=mnSafe(function(){
    return d.evToday?('목사님, 오늘 일정 <b>'+d.evToday+'건</b>입니다'):'목사님, 오늘은 일정이 없는 하루입니다';
  },'목사님, 오늘도 평안하시지요');
  var now=document.getElementById('mnhNow');
  if(now)now.innerHTML=mnSafe(function(){
    var n=mnNext();
    if(n){
      var when=mnLeft(n.start);
      return '<span class="lb">다음</span><span class="tx"><b>'+App.esc(n.summary)+'</b>'
        +'<i>'+mnTime(n.start)+(when?' · '+when:'')+'</i></span>';
    }
    return '<span class="lb">오늘</span><span class="tx">오늘 일정은 모두 마쳤습니다'
      +'<i>이번 주 '+d.evWeek+'건</i></span>';
  },'<span class="lb">오늘</span><span class="tx">일정은 캘린더에서 볼 수 있습니다</span>');
  var sync=document.getElementById('mnhSync');
  if(sync)sync.textContent=mnSafe(function(){
    var s=window.GCal&&window.GCal.state;
    if(!s||!s.last)return '연동';
    return s.err?'연동 확인':'연동됨';
  },'연동');
  /* 보고 일지 타일 부제 — 오늘·어제 건수 (자료가 없으면 안내 문구 그대로) */
  var fs=document.getElementById('mtfSub');
  if(fs&&window.ReportPeek&&!mnCustom('tile.report.hint')){
    try{window.ReportPeek(function(txt,L){
      var cur=document.getElementById('mtfSub');
      if(cur&&txt)cur.textContent=txt;
      var bg=document.getElementById('mtfBadge');
      if(bg){ if(L&&L.mine>0){bg.textContent='결정 '+L.mine;bg.hidden=false}else bg.hidden=true }
    })}catch(e){}
  }
}

/* 타일 순서 바꾸기 — 길게 눌러 끌기 (core.js App.dragOrder에 맡긴다) */
function mnReorderInit(root){
  var box=root&&root.querySelector('.mntiles');
  if(!box||!App.dragOrder)return;
  /* 모든 타일이 움직이게 — 예배 일지·설교 노트처럼 data-tab 대신 data-action 을 쓰는 칸도 있다
     (2026-12-11 "예배 일지·다녀온 곳" 지적: 그 칸들만 끌리지 않았다) */
  App.dragOrder(box,'.mtile[data-edit]','edit',function(keys){
    mnOrderSave(keys.map(function(k){return String(k).replace(/^tile\./,'')}));
    try{
      if(!localStorage.getItem('mj.rgTip')){
        localStorage.setItem('mj.rgTip','1');
        if(App.toast)App.toast('끌어서 자리를 옮기면 순서가 바뀝니다');
      }
    }catch(e){}
  });
}

function renderHome(){
  var el=document.getElementById('sc-home');
  if(!el)return;
  el.innerHTML=mnShellHTML();   /* 1) 골격 먼저 — 무슨 일이 있어도 타일 8개가 그려진다 */
  try{mnReorderInit(el)}catch(e){console.warn('[home] 순서 바꾸기',e)}   /* 1-1) 길게 눌러 순서 바꾸기 */
  try{if(window.pcdHomeRender)window.pcdHomeRender()}catch(e){console.warn('[home] 목회다이어리',e)}  /* 2) 교회력 달력 */
  try{mnRefresh()}catch(e){console.warn('[home] 숫자 채우기',e)}  /* 3) 숫자는 따로 */
  try{masLoad()}catch(e){console.warn('[home] AI 설교 시리즈',e)}  /* 4) AI 설교 시리즈 목록 */
  try{hmFoldApply()}catch(e){console.warn('[home] 카드 접기',e)}
}

/* 메인 → 일지: 날짜 달력을 펼친 상태로 연다 */
App.ACT['journal-cal']=function(){
  try{
    var D=App.D;
    D.ui.jCal=true;
    D.ui.journalDate=D.ui.journalDate||App.todayKey();
    D.ui.jMonth=D.ui.journalDate.slice(0,7);
    App.save();
  }catch(e){}
  App.go('journal');
};

/* ── 관리자 화면에 올릴 메인 문구 등록 (2026-11-26: 타일 이름·부제도 고칠 수 있게) ── */
(function(){
  if(!window.App||!App.txDef)return;
  App.txSection('tiles','메인 타일','큰 타일 10개의 이름과 부제');
  MN_TILES.forEach(function(t){
    App.txDef('tile.'+t.tab+'.name',t.name,t.name+' · 이름','tiles');
    App.txDef('tile.'+t.tab+'.hint',t.hint,t.name+' · 부제','tiles');
  });
  App.txDef('tile.report.name','에스더 보고 일지','에스더 보고 · 이름','tiles');
  App.txDef('tile.report.hint','명령·수행·보류 한눈에','에스더 보고 · 부제','tiles');

  App.txSection('guide','안내 문구','인사 띠와 맨 아래 명함줄');
  App.txDef('home.kicker','글로벌비전교회 · 목회 일지','인사 띠 머리말','guide');
  App.txDef('home.foot','박재용 목사 · 글로벌비전교회 담임 · GV청소년선교회 대표','맨 아래 명함줄','guide');
})();
