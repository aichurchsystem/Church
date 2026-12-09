/* 에스더 보고 일지 — 목회 일지 앱 안 화면 (2026-11-26 목사님 지시: 앱 하나로 합치기)
   데이터는 같은 저장소의 report/data/*.json 을 그대로 읽는다(아침 7시 예약이 갱신하는 구조 그대로).
   원칙: 화면 골격은 데이터 없이 먼저 그리고, 내용은 따로 채운다.
   네트워크가 끊겨도 마지막으로 받은 내용은 보여 준다(localStorage 보관). */
(function(){
var BASE='../report/data/';
var LS_IDX='mj.rp.idx', LS_DAY='mj.rp.day.', LS_LAT='mj.rp.latest';
var RP={dates:[],date:null,data:null,view:'done',filt:'',open:{},all:false,
        booted:false,req:0,err:'',stale:false,latest:null,
        cal:false,calM:null,
        /* 채널 관리(2026-12-05 목사님 지시) — 줄을 접었다 펼친 상태와 '더 보기' */
        chOpen:{},chMore:{}};
window.RP=RP;

function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}return null}
function jget(k){try{var s=ls(k);return s?JSON.parse(s):null}catch(e){return null}}

function fetchJSON(name){
  return fetch(BASE+name+'.json?t='+Date.now(),{cache:'no-store'}).then(function(r){
    if(!r.ok)throw new Error(name+' '+r.status);
    return r.json();
  });
}

/* ── 날짜 표기 ── */
function relDay(k){
  var t=App.todayKey();
  if(k===t)return '오늘';
  if(k===App.addDays(t,-1))return '어제';
  return '';
}
function md(k){var p=String(k||'').split('-');return p.length===3?((+p[1])+'월 '+(+p[2])+'일'):(k||'')}
function shortMd(k){var p=String(k||'').split('-');return p.length===3?((+p[1])+'/'+(+p[2])):(k||'')}
function dowOf(k){try{return App.DW[App.dow(k)]}catch(e){return ''}}
function chipLabel(k){
  var r=relDay(k);
  return r||(shortMd(k)+' '+dowOf(k));
}
/* 상태 나눔 (2026-11-26 목사님 지시로 확정)
   수행 = 끝낸 일 / 작업 진행 중 = 에스더가 하는 중 / 목사님 결재 대기 = 목사님 확인·사인을 기다리는 일
   나누는 기준은 담당(owner) 값이고, 목사님이 앱에서 '확인함'을 누르면 그 표시를 저장해 다음에도 지킨다. */
function rpMarks(){try{var s=ls('mj.rp.mark');return s?JSON.parse(s):{}}catch(e){return {}}}
function rpKey(it){return (RP.date||'')+'|'+(it&&it.title||'')}
function rpMark(it){return rpMarks()[rpKey(it)]||''}
function rpSetMark(it,v){
  var m=rpMarks(),k=rpKey(it);
  if(v)m[k]=v;else delete m[k];
  try{ls('mj.rp.mark',JSON.stringify(m))}catch(e){}
}
function splitPending(x){
  var p=(x&&x.pending)||[];
  var doing=[],hold=[],doneMarked=[];
  p.forEach(function(it){
    var mk=rpMark(it);
    if(mk==='done'){doneMarked.push(it);return}
    if(it.owner==='에스더')doing.push(it);else hold.push(it);
  });
  return {doing:doing,hold:hold,doneMarked:doneMarked};
}
function counts(x){
  x=x||{};
  var sp=splitPending(x);
  return {order:(x.ordered||[]).length,
          done:(x.done||[]).length+sp.doneMarked.length,
          doing:sp.doing.length,hold:sp.hold.length,
          holdList:sp.hold,doingList:sp.doing};
}

/* ── 데이터 ── */
function setLatest(x){
  if(!x)return;
  var c=counts(x);
  var mine=c.hold;
  RP.latest={date:x.date||RP.dates[0],label:x.label||'',order:c.order,done:c.done,
             doing:c.doing,hold:c.hold,mine:mine};
  ls(LS_LAT,JSON.stringify(RP.latest));
}
function boot(cb){
  if(RP.booted){if(cb)cb();return}
  RP.booted=true;
  var cached=jget(LS_IDX)||[];
  fetchJSON('index').then(function(list){
    RP.dates=(list||[]).slice().sort().reverse();
    ls(LS_IDX,JSON.stringify(RP.dates));
  }).catch(function(){
    RP.dates=cached.map(function(x){return x}).sort().reverse();
    RP.err=RP.dates.length?'':'index';
  }).then(fillGaps).then(function(){
    if(RP.data&&RP.date){renderReport();if(cb)cb();return}
    if(!RP.dates.length){RP.err=RP.err||'empty';renderReport();if(cb)cb();return}
    loadDay(RP.date||RP.dates[0],function(){primeLatest();if(cb)cb()});
  });
}
/* index.json에 아직 안 들어간 날(예약이 파일만 먼저 올린 경우)을 최근 31일 안에서 확인해 채운다.
   2026-11-27 추가 — 파일이 실제로 있는 날만 더하고, 없는 날은 만들지 않는다. */
function fillGaps(){
  if(RP.err)return Promise.resolve();
  var today=App.todayKey();
  var newest=RP.dates.length?RP.dates[0]:'';
  var probe=[];
  for(var i=0;i<31;i++){
    var k=App.addDays(today,-i);
    if(newest&&k<=newest)break;
    probe.push(k);
  }
  if(!probe.length)return Promise.resolve();
  return Promise.all(probe.map(function(k){
    return fetch(BASE+k+'.json?t='+Date.now(),{cache:'no-store'})
      .then(function(r){return r.ok?r.json():null})
      .then(function(x){return (x&&x.date===k)?k:null})
      .catch(function(){return null});
  })).then(function(found){
    var add=found.filter(Boolean);
    if(!add.length)return;
    add.forEach(function(k){if(RP.dates.indexOf(k)<0)RP.dates.push(k)});
    RP.dates.sort().reverse();
    ls(LS_IDX,JSON.stringify(RP.dates));
  });
}
/* 오늘처럼 보고 내용 없이 채널 기록만 있는 날을 열었을 때 — 메인 타일 숫자는 최근 보고 날 것으로 */
function primeLatest(){
  if(RP.err||hasReport(RP.data))return;
  var d=(RP.dates||[]).filter(function(k){return k!==RP.date})[0];
  if(!d)return;
  fetchJSON(d).then(function(x){if(hasReport(x))setLatest(x)}).catch(function(){});
}
function loadDay(d,cb){
  var req=++RP.req;
  fetchJSON(d).then(function(x){
    if(req!==RP.req)return;
    if(!x||!x.date)throw new Error('empty');
    RP.date=d;RP.data=x;RP.stale=false;RP.err='';RP.open={};RP.chMore={};
    ls(LS_DAY+d,JSON.stringify(x));
    /* 채널 기록만 있는 날(오늘)은 '최근 보고' 숫자로 쓰지 않는다 — 메인 타일이 0건으로 보이지 않게 */
    if(hasReport(x)&&(d===RP.dates[0]||!RP.latest))setLatest(x);
    renderReport();if(cb)cb();
  }).catch(function(){
    if(req!==RP.req)return;
    var c=jget(LS_DAY+d);
    RP.date=d;RP.data=c||null;RP.stale=!!c;RP.err=c?'stale':'day';RP.open={};
    if(c&&hasReport(c))setLatest(c);
    renderReport();if(cb)cb();
  });
}
function selectDate(d){
  if(!d||(d===RP.date&&RP.data))return;
  RP.req++;                       /* 늦게 도착한 응답은 무시 */
  RP.date=d;RP.open={};RP.all=false;RP.cal=false;RP.calM=d.slice(0,7);RP.chMore={};
  RP.data=jget(LS_DAY+d);RP.stale=!!RP.data;RP.err='';
  renderReport();
  window.scrollTo({top:0,behavior:'instant'});
  loadDay(d);
}

/* ── 화면 ── */
var ICON_REP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 17 21.5H7A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5Z"/><path d="M8.6 8.4h6.8M8.6 12h6.8M8.6 15.6h4"/></svg>';
var CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9.5 6 6 6-6"/></svg>';

function tabBtn(id,num,label,on){
  return '<button class="rp-tab'+(on?' on '+id:'')+'" type="button" data-action="rp-view" data-view="'+id+'">'
    +'<b>'+num+'</b><span>'+label+'</span></button>';
}
/* 매일 하는 일 — 앱 안에 두고 나중에 고칠 수 있습니다 */
var ROUTINE=[
  ['05:00','모닝콜 — 오늘 일정·메일 보고'],
  ['06:30','청소년 소식 수집·검증·초안'],
  ['07:00','아침 보고 일지 + 쇼츠 점검·승인 확인'],
  ['08:30','아침 쇼츠 한 편 업로드'],
  ['17:15','16:9 영상 순차 업로드'],
  ['19:00','저녁 쇼츠 한 편 업로드'],
  ['2시간마다','목회일지 ↔ 구글 캘린더 동기화'],
  ['월 09·10·20시','앱 소식 · 홈페이지 점검 · 영상 주간 보고'],
  ['화 09:00','기획 회의 — 다음에 할 일 세 가지'],
  ['매달 20·22일','미용실 정기 예약 확인'],
  ['메일','지메일·네이버 함께 · 학교·관공서는 꼭 확인']
];
function routineHTML(){
  var t=App.todayKey();
  var ev=0;
  try{ev=(App.D.events||[]).filter(function(e){return App.evDate(e)===t}).length}catch(e){}
  var g=window.GCal&&window.GCal.state;
  var syn=g&&g.last?(function(){var d=new Date(g.last);
    return (d.getMonth()+1)+'/'+d.getDate()+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')})():'확인 안 됨';
  var c=counts(RP.data||{});
  return '<section class="rp-routine">'
    +'<div class="rp-rh"><b>매일 하는 일</b><span>오늘 일정 '+ev+'건 · 캘린더 연동 '+App.esc(syn)+'</span></div>'
    +'<ul class="rp-rlist">'+ROUTINE.map(function(r){
        return '<li><b>'+App.esc(r[0])+'</b><span>'+App.esc(r[1])+'</span></li>'
      }).join('')+'</ul>'
    +'<div class="rp-cards">'
      +'<button class="rp-card done'+(RP.view==='done'?' on':'')+'" type="button" data-action="rp-view" data-view="done" data-filt="">'
        +'<b>'+c.done+'</b><span>수행</span><i>끝낸 일</i></button>'
      +'<button class="rp-card doing'+(RP.view==='doing'&&RP.filt!=='pastor'?' on':'')+'" type="button" data-action="rp-view" data-view="doing" data-filt="es">'
        +'<b>'+c.doing+'</b><span>작업 진행 중</span><i>에스더가 하는 중</i></button>'
      +'<button class="rp-card hold'+(RP.view==='doing'&&RP.filt==='pastor'?' on':'')+'" type="button" data-action="rp-view" data-view="doing" data-filt="pastor">'
        +'<b>'+c.hold+'</b><span>목사님 결재 대기</span><i>목사님 확인을 기다립니다</i></button>'
    +'</div></section>';
}
function headHTML(){
  var c=counts(RP.data);
  var day='불러오는 중';
  if(RP.date){
    var rel=relDay(RP.date);
    day=(rel?'<b>'+rel+'</b> ':'')+md(RP.date)+' '+dowOf(RP.date)+'요일';
  }
  return '<div class="rp-h">'
    +'<div class="rp-kicker">'+ICON_REP+'<span>에스더 보고 일지</span></div>'
    +'<div class="rp-dnav">'
      +'<button class="rp-nav" type="button" data-action="rp-step" data-dir="newer" aria-label="다음 날 보고">‹</button>'
      +'<button class="rp-day'+(RP.cal?' on':'')+'" type="button" data-action="rp-cal" aria-expanded="'+(RP.cal?'true':'false')+'" aria-label="날짜를 골라 보고 보기">'
        +day+'<i class="rp-chev">'+CHEV+'</i></button>'
      +'<button class="rp-nav" type="button" data-action="rp-step" data-dir="older" aria-label="이전 날 보고">›</button>'
    +'</div>'
  +'</div>'
  +(RP.cal?rpCalHTML():'')
  +(hasReport(RP.data)
    ?'<div class="rp-tabs">'
      +tabBtn('done',c.done,'수행한 일',RP.view==='done')
      +tabBtn('doing',c.doing+c.hold,'작업 진행 중',RP.view==='doing')
    +'</div>'
    :'');
}
/* 날짜 골라 보기 — 보고 자료가 있는 날만 고를 수 있는 월간 달력 (2026-11-27 목사님 지시) */
function rpCalHTML(){
  var m=RP.calM||(RP.date||App.todayKey()).slice(0,7);
  var have={};
  (RP.dates||[]).forEach(function(d){have[d]=1});
  var y=+m.slice(0,4), mo=+m.slice(5,7);
  var start=App.mondayOf(m+'-01');
  var today=App.todayKey();
  var cells='';
  for(var i=0;i<42;i++){
    var k=App.addDays(start,i);
    var ok=!!have[k], dow=App.dow(k);
    var cls='cell'+(App.inMonth(k,m)?'':' out')+(dow===0?' sun':(dow===6?' sat':''))
      +(k===today?' today':'')+(k===RP.date?' sel':'')+(ok?'':' no');
    var inner='<span class="dn">'+App.dateObj(k).getDate()+'</span>'
      +(ok?'<span class="dots"><i class="cdot" style="background:#ecc970"></i></span>':'');
    cells+= ok
      ? '<button class="'+cls+'" type="button" data-action="rp-date" data-date="'+k+'" aria-label="'+App.esc(App.fmtDate(k))+' 보고 보기">'+inner+'</button>'
      : '<button class="'+cls+'" type="button" disabled aria-label="'+App.esc(App.fmtDate(k))+' 보고 없음">'+inner+'</button>';
  }
  var n=(RP.dates||[]).length;
  var first=RP.dates&&RP.dates.length?RP.dates[RP.dates.length-1]:'';
  return '<div class="mini-cal rp-cal">'
    +'<div class="cal-h">'
      +'<button class="nav" type="button" data-action="rp-m" data-step="-1" aria-label="지난 달">‹</button>'
      +'<b>'+y+'년 '+mo+'월</b>'
      +'<button class="nav" type="button" data-action="rp-m" data-step="1" aria-label="다음 달">›</button>'
    +'</div>'
    +'<div class="cal">'
      +'<div class="cal-wd">'+['월','화','수','목','금','토','일'].map(function(d,i2){
        return '<div class="'+(i2===5?'sat':i2===6?'sun':'')+'">'+d+'</div>'}).join('')+'</div>'
      +'<div class="cal-grid">'+cells+'</div>'
    +'</div>'
    +'<p class="rp-canote">보고 자료가 있는 날 <b>'+n+'일</b>'
      +(first?' · '+md(first)+'부터':'')+' · 노란 점이 있는 날만 고를 수 있습니다.</p>'
  +'</div>';
}
function datesHTML(){
  /* 날짜가 하루뿐이어도 날짜는 고를 수 있어야 한다 — 칩은 최근 12일만 두고 나머지는 달력에서 고른다 */
  if(!RP.dates||!RP.dates.length)return '';
  var list=RP.dates.slice(0,12);
  var rest=RP.dates.length-list.length;
  return '<div class="rp-dates">'+list.map(function(d){
    return '<button class="rp-chip'+(d===RP.date?' on':'')+'" type="button" data-action="rp-date" data-date="'+App.esc(d)+'">'
      +App.esc(chipLabel(d))+'</button>';
  }).join('')
    +(rest>0?'<button class="rp-chip" type="button" data-action="rp-cal">＋'+rest+'일 더</button>':'')
  +'</div>';
}
/* ══════════════════════════════════════════════════════════════
   채널 관리 — 2026-12-05 목사님 지시
   "유튜브 채널에 올린 거, 쇼츠에 올린 거를 따로 한 페이지 … 내가 한눈에 볼 수 있도록"
   "거기에 줄 한 줄을 만들어서 … 청소년 성교육 홈페이지, 그리고 유튜브, 그다음에 쇼츠나 광고"
   → 에스더 보고 안에 세 줄로 둔다. 자료는 하루치 보고 JSON 의 channels 에 있고,
     같은 날짜를 고르면 보고 목록과 채널 목록이 함께 바뀐다. 기록이 없는 칸은 비운다. */
var RPC_CHAN=[['박재용 목사 설교','설교'],['AI 목회 도구','AI 목회 도구'],['청소년 나라','청소년 나라']];
function rpcChannels(){return (RP.data&&RP.data.channels)||null}
function rpcSec(len){
  var p=String(len||'').split(':').map(Number);
  if(p.length===2&&!isNaN(p[0])&&!isNaN(p[1]))return p[0]*60+p[1];
  if(p.length===1&&!isNaN(p[0]))return p[0];
  return 0;
}
function rpcState(s){
  if(s==='공개'||s==='게시')return 'ok';
  if(s==='대기'||s==='예약')return 'wait';
  if(s==='실패')return 'fail';
  return 'skip';
}
function rpcCounts(ch){
  ch=ch||{};
  var web=(ch.web&&ch.web.items)||[],yt=ch.yt||[],sh=ch.shorts||[],sn=ch.sns||[],ads=ch.ads||[];
  var chans={};
  yt.forEach(function(x){var k=x.ch||'박재용 목사 설교';chans[k]=(chans[k]||0)+1});
  var over=sh.filter(function(x){return rpcSec(x.len)>60}).length;
  var webState='';
  if(web.length)webState=web.some(function(x){return rpcState(x.state)==='ok'})?'게시':'대기';
  return {web:web.length,webState:webState,yt:yt.length,sh:sh.length,sn:sn.length,ads:ads.length,
          over:over,chans:chans};
}
function rpcItem(it,kind){
  var st=it.state||'';
  var meta=[];
  if(kind==='sns'&&it.platform)meta.push(it.platform);
  else if(kind!=='web'&&it.ch&&kind!=='shorts')meta.push(it.ch);
  if(it.len)meta.push(it.len);
  if(it.note)meta.push(it.note);
  var over=(kind==='shorts'&&rpcSec(it.len)>60)?'<em class="rpc-60">60초 초과</em>':'';
  var inner='<i class="rpc-t">'+App.esc(it.t||'')+'</i>'
    +'<span class="rpc-tt"><b>'+App.esc(it.title||'')+'</b>'
      +(meta.length?'<i>'+App.esc(meta.join(' · '))+'</i>':'')+'</span>'
    +over
    +(st?'<em class="rpc-b '+rpcState(st)+'">'+App.esc(st)+'</em>':'');
  return it.link
    ? '<li><a class="rpc-it" href="'+App.esc(it.link)+'" target="_blank" rel="noopener">'+inner+'</a></li>'
    : '<li><div class="rpc-it">'+inner+'</div></li>';
}
function rpcList(list,kind,key){
  list=list||[];
  if(!list.length)return '';
  var cap=2,more=!!RP.chMore[key];
  var shown=more?list:list.slice(0,cap);
  var h='<ul class="rpc-list">'+shown.map(function(x){return rpcItem(x,kind)}).join('')+'</ul>';
  if(list.length>cap){
    h+='<button class="rpc-more" type="button" data-action="rpc-more" data-k="'+key+'">'
      +(more?'접기':'＋'+(list.length-cap)+'편 더 보기')+'</button>';
  }
  return h;
}
function rpcGroup(id,no,title,note,right,body){
  var on=RP.chOpen[id]===undefined?true:!!RP.chOpen[id];
  return '<div class="rpc-g g-'+id+(on?' on':'')+'">'
    +'<button class="rpc-gh" type="button" data-action="rpc-g" data-g="'+id+'" aria-expanded="'+(on?'true':'false')+'"'
      +' aria-label="'+App.esc(title)+' '+(on?'접기':'펼치기')+'">'
      +'<i class="rpc-no">'+no+'</i>'
      +'<span class="rpc-gt"><b>'+title+'</b><i>'+note+'</i></span>'
      +'<em class="rpc-gc">'+right+'</em>'
      +'<i class="rpc-chev" aria-hidden="true">'+CHEV+'</i>'
    +'</button>'
    +(on?'<div class="rpc-gb">'+body+'</div>':'')+'</div>';
}
function rpcWebBody(ch){
  var d=ch.web||{},it=d.items||[];
  var h=rpcList(it,'web','web');
  if(!it.length)h='<p class="rpc-none">이 날 웹 게시 기록이 없습니다.</p>';
  h+='<div class="rpc-links">'
    +'<a href="https://gvmission.org/archive.html" target="_blank" rel="noopener">청소년 소식 보기</a>'
    +'<a href="https://gvmission.org/education.html" target="_blank" rel="noopener">교육·성교육 자료</a>'
    +'</div>';
  return h;
}
function rpcYtBody(ch){
  var it=(ch.yt||[]).slice().sort(function(a,b){return String(a.t||'').localeCompare(String(b.t||''))});
  var h='<div class="rpc-chans">'+RPC_CHAN.map(function(c){
    var n=it.filter(function(x){return (x.ch||'박재용 목사 설교')===c[0]}).length;
    return '<span class="'+(n?'on':'')+'"><i>'+App.esc(c[1])+'</i><b>'+n+'</b></span>';
  }).join('')+'</div>';
  h+=it.length?rpcList(it,'yt','yt'):'<p class="rpc-none">이 날 16:9 게시가 없습니다.</p>';
  if(ch.yt_note)h+='<p class="rpc-note">'+App.esc(ch.yt_note)+'</p>';
  return h;
}
function rpcSaBody(ch){
  var sh=ch.shorts||[],sn=ch.sns||[],ads=ch.ads||[];
  var over=sh.filter(function(x){return rpcSec(x.len)>60}).length;
  var h='<b class="rpc-sub">쇼츠 '+sh.length+'편'
    +(over?'<em class="rpc-60">60초 초과 '+over+'편</em>':'<em class="rpc-ok">60초 이내</em>')+'</b>';
  h+=sh.length?rpcList(sh,'shorts','shorts'):'<p class="rpc-none">이 날 쇼츠 게시가 없습니다.</p>';
  if(sn.length){
    h+='<b class="rpc-sub">SNS '+sn.length+'건</b>'+rpcList(sn,'sns','sns');
    h+=ads.length?('<b class="rpc-sub">광고</b>'+rpcList(ads,'ads','ads'))
      :'<p class="rpc-none">유료 광고 집행 기록은 없습니다.</p>';
  }else if(ads.length){
    h+='<b class="rpc-sub">광고</b>'+rpcList(ads,'ads','ads');
  }else{
    h+='<b class="rpc-sub">SNS·광고</b><p class="rpc-none">이 날 SNS·광고 게시 기록이 없습니다.</p>';
  }
  return h;
}
function rpcHTML(){
  var ch=rpcChannels();
  if(!ch)return '';
  var c=rpcCounts(ch);
  var day=RP.date?(relDay(RP.date)||md(RP.date)):'오늘';
  return '<section class="rpc" aria-label="채널 관리">'
    +'<div class="rpc-hd">'
      +'<span class="rpc-k">📺 채널 관리</span>'
      +'<span class="rpc-dy">'+App.esc(day)+'</span>'
      +(ch.updated?'<span class="rpc-upd">'+App.esc(ch.updated)+' 기준</span>':'<span class="rpc-upd"></span>')
    +'</div>'
    +'<div class="rpc-kpis">'
      +'<div class="rpc-kpi g-web'+(c.web?'':' zero')+'"><i>홈페이지</i><b>'+c.web+'</b><span>'+(c.webState||'기록 없음')+'</span></div>'
      +'<div class="rpc-kpi g-yt'+(c.yt?'':' zero')+'"><i>16:9</i><b>'+c.yt+'</b><span>'+(c.yt?'공개':'없음')+'</span></div>'
      +'<div class="rpc-kpi g-sa'+(c.sh?'':' zero')+'"><i>쇼츠</i><b>'+c.sh+'</b><span>'+(c.over?('60초 초과 '+c.over):'60초 이내')+'</span></div>'
      +'<div class="rpc-kpi g-sns'+((c.sn+c.ads)?'':' zero')+'"><i>SNS·광고</i><b>'+(c.sn+c.ads)+'</b><span>'+(c.sn?'게시':(c.ads?'광고':'없음'))+'</span></div>'
    +'</div>'
    +rpcGroup('web','①','홈페이지','청소년 성교육 홈페이지 · gvmission.org'
        ,c.web?(c.web+'건 '+(c.webState||'')):'기록 없음',rpcWebBody(ch))
    +rpcGroup('yt','②','유튜브 16:9','박재용 목사 설교 · AI 목회 도구 · 청소년 나라'
        ,c.yt?(c.yt+'편'):'없음',rpcYtBody(ch))
    +rpcGroup('sa','③','쇼츠 · 광고','쇼츠 · 릴스 · 카드뉴스 · 유료 광고'
        ,'쇼츠 '+c.sh+(c.sn?' · SNS '+c.sn:''),rpcSaBody(ch))
  +'</section>';
}

function detHTML(it){
  var rows=(it.detail||[]).slice();
  if(it.link&&!/^https?:\/\//i.test(String(it.result||'')))rows.push({k:'증빙·링크',v:it.link,link:1});
  if(!rows.length)return '';
  return '<dl class="rp-det">'+rows.map(function(x){
    var v=String(x.v==null?'':x.v);
    var body=x.link?'<a href="'+App.esc(v)+'" target="_blank" rel="noopener">'+App.esc(v)+'</a>':App.esc(v);
    return '<dt>'+App.esc(x.k)+'</dt><dd>'+body+'</dd>';
  }).join('')+'</dl>';
}
function doneLi(it,i){
  var open=RP.all||!!RP.open[i];
  return '<li class="rp-li done'+(open?' on':'')+'">'
    +'<button class="rp-row" type="button" data-action="rp-open" data-i="'+i+'" aria-expanded="'+(open?'true':'false')+'">'
      +'<span class="rp-rt"><b>'+(it.kind?'<span class="rp-kind">'+App.esc(it.kind)+'</span>':'')+App.esc(it.title)+'</b>'
        +(it.result?'<span class="rp-res">'+App.esc(it.result)+'</span>':'')+'</span>'
      +'<i class="rp-ch" aria-hidden="true">'+CHEV+'</i>'
    +'</button>'
    +(open?detHTML(it):'')
  +'</li>';
}
function orderLi(it){
  return '<li class="rp-li order">'
    +'<div class="rp-row static">'
      +'<span class="rp-time">'+App.esc(it.time||'')+'</span>'
      +'<span class="rp-rt"><b>'+App.esc(it.title)+'</b>'
        +(it.note?'<span class="rp-res">'+App.esc(it.note)+'</span>':'')+'</span>'
    +'</div></li>';
}
/* 작업 진행 중 목록의 한 줄 — 담당에 따라 배지가 달라진다 */
function pendingLi(it){
  var mine=it.owner==='에스더';
  return '<li class="rp-li '+(mine?'doing':'hold sign')+'">'
    +'<div class="rp-row static">'
      +'<span class="rp-rt"><b>'+App.esc(it.title)+'</b>'
        +(it.note?'<span class="rp-res">'+App.esc(it.note)+'</span>':'')+'</span>'
      +'<i class="rp-owner '+(mine?'me':'')+'">'+(mine?'진행 중':'목사님 보류 중')+'</i>'
      +'<button class="rp-ok" type="button" data-action="rp-mark" data-key="'+App.esc(rpKey(it))+'">확인함</button>'
    +'</div></li>';
}
function holdLi(it){
  var mine=false;   /* 이 목록은 결재 대기(목사님 담당)만 모은다 */
  return '<li class="rp-li hold sign">'
    +'<div class="rp-row static">'
      +'<span class="rp-rt"><b>'+App.esc(it.title)+'</b>'
        +(it.note?'<span class="rp-res">'+App.esc(it.note)+'</span>':'')+'</span>'
      +(it.owner?'<i class="rp-owner'+(mine?' me':'')+'">'+App.esc(it.owner)+'</i>':'')
    +'</div></li>';
}
function listHTML(){
  var d=RP.data;
  if(!d){
    if(RP.err==='empty')return '<div class="rp-none">아직 정리된 보고가 없습니다.<br><span>매일 아침 7시에 어제 하루를 정리해 올립니다.</span></div>';
    if(RP.err==='index')return '<div class="rp-none">보고 일지를 불러오지 못했습니다.<br><span>잠시 뒤 다시 열어 주세요.</span></div>';
    if(RP.err==='day')return '<div class="rp-none">이 날 보고 자료가 없습니다.<br><span>위 날짜를 눌러 노란 점이 있는 날을 골라 주세요.</span></div>';
    return '<div class="rp-none">불러오는 중…</div>';
  }
  var html='';
  var sp=splitPending(d);
  if(RP.view==='done'){
    html=(d.done||[]).map(doneLi).join('')
      +(sp.doneMarked||[]).map(function(it){
        return '<li class="rp-li done on"><div class="rp-row static">'
          +'<span class="rp-rt"><b><span class="rp-kind">확인함</span>'+App.esc(it.title)+'</b>'
          +(it.note?'<span class="rp-res">'+App.esc(it.note)+'</span>':'')+'</span>'
          +'<i class="rp-owner me">목사님 확인</i></div></li>'}).join('');
  }
  else{
    var list=(d.pending||[]).filter(function(it){return rpMark(it)!=='done'});
    if(RP.filt==='es')list=list.filter(function(it){return it.owner==='에스더'});
    else if(RP.filt==='pastor')list=list.filter(function(it){return it.owner!=='에스더'});
    html=list.map(pendingLi).join('');
  }
  if(!html)return '<div class="rp-none">해당하는 항목이 없습니다.</div>';
  return '<ul class="rp-list '+RP.view+'">'+html+'</ul>';
}
/* 「청소년 뉴스 활성화 방안」으로 가는 줄 — 2026-12-04 목사님 지시로 앱에 넣은 새 리포트.
   보고 일지와 나란히 보도록 화면 맨 위에 한 줄로 둔다(자료가 없어도 이 줄은 늘 보인다). */
function ynLinkHTML(){
  var ic='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="10.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg>';
  return '<button class="rp-yn" type="button" data-action="go-youthnews">'
    +'<span class="yn-ico">'+ic+'</span>'
    +'<span class="yn-tx"><b>청소년 뉴스 활성화 방안</b><i>「청소년 나라」 주 5편 · 원고 5편 · 정할 것 8건</i></span>'
    +'<em aria-hidden="true">›</em>'
  +'</button>';
}
/* 이 날 보고에 정리할 내용이 있는가 — 채널 기록만 있는 날(오늘)을 구분한다 */
function hasReport(d){
  if(!d)return false;
  return ((d.done||[]).length+(d.pending||[]).length+(d.ordered||[]).length)>0;
}
/* 정기 업로드 — 시키지 않아도 매일 올리는 일 (2026-12-09 목사님 지시)
   "정기적으로 오르는 항목들을 따로 만들고 … 한 줄로 전체 다 내가 한눈에 보고 있을 수 있도록"
   항목은 에스더가 실제로 거는 예약(scheduled-actions)과 같은 것만 적는다. */
window.RP_AULOAD=[
  {n:'새벽예배 설교 영상', w:'유튜브 「박재용 목사 설교」', c:'매일 06~07시'},
  {n:'설교 쇼츠 · 16:9', w:'유튜브 한 곳', c:'하루 4편 (오전 2·오후 2)'},
  {n:'청소년 나라 뉴스·영상', w:'유튜브 「청소년 나라」', c:'매일 (밀린 편 6편씩)'},
  {n:'성경이 답하다', w:'유튜브 · 페이스북 · 인스타그램', c:'매일 한 편'},
  {n:'릴스 세 편', w:'페이스북 · 인스타그램', c:'아침·점심·저녁'},
  {n:'카드뉴스 세 장', w:'페이스북·인스타그램·스레드·틱톡', c:'아침·점심·저녁'},
  {n:'컨퍼런스 홍보', w:'모든 채널', c:'행사 때까지 계속'}
];
function rpaHTML(){
  var L=window.RP_AULOAD||[];
  if(!L.length)return '';
  return '<section class="rpa" aria-label="정기 업로드">'
    +'<div class="rpa-hd"><span class="rpa-k">🔁 정기 업로드</span>'
      +'<span class="rpa-dy">시키지 않아도 매일</span></div>'
    +'<ul class="rpa-list">'+L.map(function(x){
      return '<li><b>'+App.esc(x.n)+'</b><em>'+App.esc(x.c)+'</em><i>'+App.esc(x.w)+'</i></li>';
    }).join('')+'</ul>'
  +'</section>';
}
function bodyHTML(){
  var d=RP.data,has=hasReport(d),ch=!!rpcChannels();
  var out=ynLinkHTML()+headHTML()+datesHTML();
  out+=rpaHTML();                     /* 정기 업로드 — 날짜와 상관없이 늘 보인다 */
  out+=rpcHTML();                     /* 채널 관리 — 날짜와 함께 바뀐다 */
  if(has)out+=routineHTML();
  if(d){
    if(d.summary)out+='<p class="rp-sum">'+App.esc(d.summary)+'</p>';
    if(RP.err==='stale')out+='<p class="rp-cau">네트워크가 없어 마지막으로 받은 내용을 보여 줍니다.</p>';
    if(has&&RP.view==='done'){
      out+='<div class="rp-tools"><b>'+(d.done||[]).length+'건</b>'
        +(RP.date!==App.todayKey()?'<span class="rp-when">'+relDay(RP.date)+' 정리</span>':'')
        +'<button type="button" data-action="rp-all">'+(RP.all?'모두 접기':'모두 펼치기')+'</button></div>';
    }
  }
  if(has)out+=listHTML();
  else if(ch){
    out+='<p class="rp-chonly">'
      +(d?'이 날 보고 일지는 내일 아침 7시에 정리해 올립니다.':'이 날은 보고 일지가 없고 채널 기록만 있습니다.')
      +'</p>';
  }
  else out+=listHTML();
  out+='<div class="rp-foot">에스더가 매일 아침 7시에 어제 하루를 정리해 올립니다.</div>';
  return out;
}
/* 채널 관리 — 목록을 다시 그리지 않고 이 부분만 새로 그린다 */
function renderChannels(){
  var el=document.getElementById('sc-report');
  if(!el)return;
  var old=el.querySelector('.rpc');
  if(!old){renderReport();return}
  var box=document.createElement('div');
  box.innerHTML=rpcHTML();
  old.parentNode.replaceChild(box.firstChild,old);
}

function renderReport(){
  var el=document.getElementById('sc-report');
  if(!el)return;
  el.innerHTML='<div class="rp">'+bodyHTML()+'</div>';
  if(!RP.booted)boot();
}

/* 기존 클릭 위임(App.ACT)에 보고 일지 동작을 더한다 */
App.ACT['rp-view']=function(el){
  var v=el.dataset.view;
  if(v==='order')v='doing';
  if(v==='hold')v='doing';
  if(!v)return;
  RP.view=v;RP.filt=el.dataset.filt||'';RP.all=false;
  renderReport();
};
/* 목사님이 '확인함'을 누르면 그 항목은 수행으로 넘어가고, 그 표시는 다음 보고에도 남는다 */
App.ACT['rp-mark']=function(el){
  var key=el.dataset.key;if(!key)return;
  var m=rpMarks();
  if(m[key]==='done')delete m[key];else m[key]='done';
  try{ls('mj.rp.mark',JSON.stringify(m))}catch(e){}
  renderReport();
  App.toast(m[key]==='done'?'확인함으로 표시했습니다':'되돌렸습니다');
};
App.ACT['rp-date']=function(el){selectDate(el.dataset.date)};
App.ACT['rp-cal']=function(){
  RP.cal=!RP.cal;
  if(RP.cal)RP.calM=(RP.date||App.todayKey()).slice(0,7);
  renderReport();
};
App.ACT['rp-m']=function(el){
  var m=RP.calM||(RP.date||App.todayKey()).slice(0,7);
  var y=+m.slice(0,4), mo=+m.slice(5,7);
  var d=new Date(y,mo-1+(+el.dataset.step||0),1);
  RP.calM=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
  renderReport();
};
/* ‹ › — 보고가 있는 날 사이로만 움직인다(없는 날을 지나치지 않는다) */
App.ACT['rp-step']=function(el){
  var ds=RP.dates||[];
  if(!ds.length||!RP.date)return;
  var i=ds.indexOf(RP.date);if(i<0)i=0;
  var j=i+(el.dataset.dir==='older'?1:-1);
  if(j<0||j>=ds.length){App.toast(el.dataset.dir==='older'?'가장 오래된 보고입니다':'가장 최근 보고입니다');return}
  selectDate(ds[j]);
};
App.ACT['rp-open']=function(el){
  var i=el.dataset.i;if(i==null)return;
  RP.open[i]=!RP.open[i];
  renderReport();
};
App.ACT['rp-all']=function(){RP.all=!RP.all;renderReport()};
App.ACT['rpc-g']=function(el){
  var g=el.dataset.g;if(!g)return;
  var on=RP.chOpen[g]===undefined?true:!!RP.chOpen[g];
  RP.chOpen[g]=on?0:1;
  renderChannels();
};
App.ACT['rpc-more']=function(el){
  var k=el.dataset.k;if(!k)return;
  RP.chMore[k]=!RP.chMore[k];
  renderChannels();
};

/* 메인 타일 부제 — 「오늘 · 수행 8건 · 보류 9건」 */
window.ReportPeek=function(cb){
  boot(function(){
    var L=RP.latest||jget(LS_LAT);
    var txt='명령·수행·보류 한눈에';
    if(L&&L.date){
      var rel=relDay(L.date)||('최근 '+shortMd(L.date));
      txt=rel+' · 수행 '+L.done+' · 진행 '+(L.doing||0)+' · 결재 '+(L.hold||0);
    }
    try{if(cb)cb(txt,L)}catch(e){}
  });
};
window.renderReport=renderReport;
})();
