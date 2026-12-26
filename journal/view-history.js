/* 교회연혁 — 글로벌비전교회 (2026-12-07 목사님 지시)
   피클 연혁 앱(work/Church/history-app/index.html)의 화면과 기능을 목회일지 안으로 그대로 옮겼다.
   · 연도별 연혁 · 분류 거르개 · 찾기 · 사진 붙인 기록만 보기
   · 사진 붙이기(여러 장) · 크게 보기 · 순서 바꾸기 · 지우기
   · 새 기록 추가
   · 「피클 연혁 앱에서 열기」 — 피클 미니앱(pickle://mini-app?id=622b8f07-...)으로 넘어가는 길

   자료 세 갈래 (2026-12-27 추가: 홈페이지 「소개」 06·07 탭을 그대로 옮긴 두 목록)
   · 원본 140건 : seed-church-history.js (홈페이지 「소개 — 교회 연혁」 그대로 · 앱을 새로 깔아도 남는다)
   · 학습·세례 명단 8건 · 교역자 부임·사임 22건 : seed-church-records.js (읽기 전용)
   · 새 기록·사진 : 이 기기 브라우저 localStorage 'mj_church_history_v1'
     사진은 긴 변 1200px · JPEG 품질 0.72 로 줄여 data URL 로 담는다. */

(function(){
'use strict';

var CATS=['선교','교육','교회행사','교역자'];
var CK={'선교':'mis','교육':'edu','교회행사':'evt','교역자':'per'};
/* 교회 기록 세 갈래 — 「교회 연혁」 옆에 홈페이지 「소개」 06·07 탭(학습·세례 명단 · 교역자 부임·사임)을 그대로 옮긴 두 목록 */
var SCOPES={
  history:{name:'교회 연혁',unit:'기록',tags:null,ph:'연도·내용·이름으로 찾기'},
  baptism:{name:'학습·세례 명단',unit:'명단',tags:['학습','세례','입교','유아세례'],ph:'연도·이름으로 찾기'},
  pastors:{name:'교역자 부임·사임',unit:'기록',tags:['부임','사임','임직'],ph:'연도·이름·직분으로 찾기'}
};
var LS='mj_church_history_v1';
var PKID='622b8f07-46fc-4568-bce3-64e3a7045515';
var PK='pickle://mini-app?id='+PKID;
var MAX_EDGE=1080,QUAL=0.7;      /* 사진은 긴 변 1080px·품질 0.70 으로 줄여 담는다 */
var MIN_EDGE=800,MIN_Q=0.6;        /* 기기 저장 자리가 모자라면 한 번 더 줄여 본다 */
var MAX_FILES=12;

var I={
  chev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.4"/><path d="M8 6l1.4-2h5.2L16 6"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>',
  fold:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 9l5-5 5 5M7 15l5 5 5-5"/></svg>',
  left:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m14 6-6 6 6 6"/></svg>',
  right:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m10 6 6 6-6 6"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
  church:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 21V10a6 6 0 0 1 12 0v11"/><path d="M12 4.2V21M6 13.6h12M9 21v-7.4M15 21v-7.4" stroke-width=".8" opacity=".65"/></svg>',
  photo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.4"/><path d="M8 6l1.4-2h5.2L16 6"/></svg>'
};

var S=null;          /* 저장된 것 {v, items, photos} */
var U={q:'',cat:'all',photosOnly:false,open:null,detail:null,sort:false,confirmDel:null,
       pending:null,editor:null,gal:{ids:[],i:0},scope:'history'};
var busy=false;
var urlScopeInit=false;

function $(id){return document.getElementById(id)}
function esc(s){return (window.App&&App.esc)?App.esc(s):String(s==null?'':s)}
function toast(m){if(window.App&&App.toast)App.toast(m)}

/* ── 저장 ─────────────────────────────────────────────── */
function load(){
  if(S)return S;
  S={v:1,items:[],photos:{}};
  try{
    var raw=localStorage.getItem(LS);
    if(raw){
      var p=JSON.parse(raw);
      if(p&&typeof p==='object'){
        S={v:p.v||1,
           items:Array.isArray(p.items)?p.items:[],
           photos:(p.photos&&typeof p.photos==='object')?p.photos:{}};
      }
    }
  }catch(e){console.warn('[ch] 읽기',e)}
  return S;
}
function save(){
  try{localStorage.setItem(LS,JSON.stringify(S));return true}
  catch(e){console.warn('[ch] 쓰기',e);return false}
}

/* ── 자료 ─────────────────────────────────────────────── */
function seed(){
  var d=window.SEED_CHURCH_HISTORY;
  return (d&&Array.isArray(d.items))?d.items:[];
}
/* 원본 기록에는 id 가 없어 날짜·제목으로 늘 같은 id 를 만든다 — 사진이 붙은 자리를 잃지 않게 */
function seedId(x){
  var s=String(x.date||'')+'|'+String(x.title||''),h=5381,i;
  for(i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;
  return 's'+h.toString(36);
}
function label(date){
  var p=String(date||'').split('-');
  if(p.length<3)return String(date||'');
  return p[0]+'. '+Number(p[1])+'. '+Number(p[2]);
}
function shortDate(it){
  var s=String(it.dateLabel||label(it.date)).replace(/^\d{4}\.\s*/,'').trim();
  if(/^\d{1,2}\.$/.test(s))s=s.replace('.','월');   /* 2010. 10. → 10월 */
  return s;
}
function catName(k){
  return k==='mis'?'선교':k==='edu'?'교육':k==='evt'?'교회행사':k==='per'?'교역자':'';
}
function items(){
  var st=load(),out=[];
  seed().forEach(function(x,i){
    out.push({id:seedId(x),date:x.date,dateLabel:x.dateLabel||label(x.date),category:x.category,
      title:x.title,note:x.note||'',source:x.source||'',seed:true,_i:i});
  });
  st.items.forEach(function(x,i){
    out.push({id:x.id,date:x.date,dateLabel:x.dateLabel||label(x.date),category:x.category,
      title:x.title,note:x.note||'',source:x.source||'',custom:true,_i:100000+i});
  });
  out.sort(function(a,b){return a.date===b.date?(a._i-b._i):(a.date<b.date?-1:1)});
  out.forEach(function(x){
    x.year=Number(String(x.date).slice(0,4))||0;
    x.photos=st.photos[x.id]||[];
  });
  return out;
}
function find(id){
  var a=items(),i;
  for(i=0;i<a.length;i++)if(a[i].id===id)return a[i];
  return null;
}
/* ── 학습·세례 명단 · 교역자 부임·사임 (홈페이지에서 옮긴 원본 기록·읽기 전용) ── */
function recGroup(key){
  var d=window.SEED_CHURCH_RECORDS;
  return (d&&d.groups&&d.groups[key])?d.groups[key]:null;
}
function scopeTags(){
  var m=SCOPES[U.scope];
  return (m&&m.tags)?m.tags.slice():CATS.slice();
}
function tagColor(t){
  if(U.scope==='baptism')return ({'학습':'var(--violet)','세례':'var(--teal)','입교':'var(--green)','유아세례':'var(--orange)'})[t]||'var(--teal)';
  if(U.scope==='pastors')return ({'부임':'var(--green)','사임':'#a9b7ca','임직':'var(--amber)'})[t]||'var(--amber)';
  return dotc(CK[t]||'')||'var(--green)';
}
function recItems(key){
  var g=recGroup(key);
  if(!g||!Array.isArray(g.items))return [];
  var out=g.items.map(function(x,i){
    return {id:seedId(x),date:x.date,dateLabel:x.dateLabel||label(x.date),category:x.category,
      tags:Array.isArray(x.tags)?x.tags:[],title:x.title,note:x.note||'',source:x.source||'',
      seed:true,rec:true,year:Number(String(x.date).slice(0,4))||0,photos:[],_i:i};
  });
  out.sort(function(a,b){return a.date===b.date?(a._i-b._i):(a.date<b.date?-1:1)});
  return out;
}
function scopeItems(){ return U.scope==='history'?items():recItems(U.scope); }
function scopeMatch(it){
  if(U.cat==='all')return true;
  if(U.scope==='history')return it.category===catName(U.cat);
  return !!(it.tags&&it.tags.indexOf(U.cat)>=0);
}
function recKind(it){
  if(U.scope==='baptism')return 'bap';
  if(it.category==='부임')return 'buim';
  if(it.category==='사임')return 'saim';
  return 'imjik';
}
function filtered(){
  var q=U.q.trim().toLowerCase();
  return scopeItems().filter(function(it){
    if(!scopeMatch(it))return false;
    if(U.scope==='history'&&U.photosOnly&&!(it.photos&&it.photos.length))return false;
    if(q){
      var hay=(it.dateLabel+' '+it.year+' '+it.category+' '+(it.tags||[]).join(' ')+' '+it.title+' '+it.note).toLowerCase();
      if(hay.indexOf(q)<0)return false;
    }
    return true;
  });
}
function stats(){
  var all=scopeItems(),c={},ph=0,wp=0,tags=scopeTags();
  tags.forEach(function(k){c[k]=0});
  all.forEach(function(x){
    if(U.scope==='history')c[x.category]=(c[x.category]||0)+1;
    else (x.tags||[]).forEach(function(t){if(c[t]!==undefined)c[t]++});
    var n=x.photos?x.photos.length:0;
    ph+=n;if(n)wp++;
  });
  return {total:all.length,c:c,photos:ph,withPhoto:wp,
    first:all.length?String(all[0].date).slice(0,4):'',
    last:all.length?String(all[all.length-1].date).slice(0,4):''};
}

/* ── 화면 상태(앱 안에 남긴다) ─────────────────────────── */
function uiLoad(){
  var ui=(window.App&&App.D&&App.D.ui)||{};
  if(ui.chScope&&SCOPES[ui.chScope])U.scope=ui.chScope;
  var c=ui.chCat;
  if(U.scope==='history')U.cat=(c==='all'||CATS.indexOf(catName(c))>=0)?c:'all';
  else U.cat=(c==='all'||SCOPES[U.scope].tags.indexOf(c)>=0)?c:'all';
  U.open=Array.isArray(ui.chOpen)?ui.chOpen.map(Number):null;
}
function uiSave(){
  try{
    if(!window.App||!App.D)return;
    App.D.ui=App.D.ui||{};
    App.D.ui.chScope=U.scope;
    App.D.ui.chCat=U.cat;
    App.D.ui.chOpen=U.open?U.open.map(Number):null;
    App.save();
  }catch(e){}
}

/* ── 목록 그리기 ───────────────────────────────────────── */
function chip(id,name){
  var on=U.cat===id;
  var dot=id==='all'?'':'<i class="d" style="background:'+(U.scope==='history'?dotc(id):tagColor(name))+'\"></i>';
  return '<button type="button" class="ch-pill'+(on?' on':'')+'" data-ch="cat" data-cat="'+esc(id)+'" aria-pressed="'+(on?'true':'false')+'">'+dot+esc(name)+'</button>';
}
function dotc(id){
  return id==='mis'?'var(--teal)':id==='edu'?'var(--violet)':id==='evt'?'var(--green)':'var(--orange)';
}
function shell(){
  var st=stats();
  var meta=SCOPES[U.scope]||SCOPES.history;
  var g=(U.scope==='history')?null:recGroup(U.scope);
  var h='<div class="ch-wrap">';
  h+='<section class="ch-hero"><div class="ch-frame">'
    +'<div class="ch-brand">'+I.church+'<span>글로벌비전교회</span></div>'
    +'<h2 class="ch-title">'+esc(meta.name)+'</h2>'
    +'<div class="ch-rule"></div>'
    +'<p class="ch-meta"><span>'+st.first+' — '+st.last+'</span> · '+esc(meta.unit)+' <b>'+st.total+'</b>건</p>'
    +'</div>';
  if(U.scope==='history'){
    h+='<div class="ch-acts">'
      +'<button type="button" class="ch-act main" data-ch="new">'+I.plus+'새 기록</button>'
      +'<button type="button" class="ch-act" data-ch="pickphoto">'+I.cam+'사진 붙이기</button>'
    +'</div>'
    +'<a class="ch-pkrow" href="'+PK+'">'+I.church+'피클 연혁 앱에서 열기'+I.right+'</a>';
  }
  h+='</section>';

  /* 갈래 탭 — 교회 연혁 · 학습·세례 명단 · 교역자 부임·사임 */
  var counts={history:seed().length,
    baptism:(recGroup('baptism')&&recGroup('baptism').count)||0,
    pastors:(recGroup('pastors')&&recGroup('pastors').count)||0};
  h+='<nav class="ch-scope" role="tablist" aria-label="교회 기록 갈래">'
    +['history','baptism','pastors'].map(function(k){
      var on=U.scope===k;
      return '<button type="button" class="ch-sctab'+(on?' on':'')+'" data-ch="scope" data-scope="'+k+'" role="tab" aria-selected="'+(on?'true':'false')+'">'
        +'<span>'+esc(SCOPES[k].name)+'</span><b>'+counts[k]+'</b></button>';
    }).join('')
    +'</nav>';

  var tags=scopeTags();
  h+='<div class="ch-stats'+(tags.length===3?' three':'')+'">'
    +tags.map(function(t){return catStat(t,st.c[t]||0)}).join('')
    +'</div>';

  if(U.scope==='history'){
    h+='<button type="button" class="ch-album" id="chAlbum" data-ch="photosonly" aria-pressed="false">'
      +'<span>사진 붙인 기록 <b id="chWithPhoto">'+st.withPhoto+'</b>건</span><i></i>'
      +'<span>사진 <b id="chPhotoCount">'+st.photos+'</b>장</span>'+I.photo+'</button>';
  }

  h+='<div class="ch-tools">'
    +'<label class="ch-search">'+I.search+'<input id="chQ" type="search" placeholder="'+esc(meta.ph)+'" autocomplete="off" value="'+esc(U.q)+'"></label>'
    +'<button type="button" class="ch-fold" id="chFold" data-ch="fold" aria-label="모두 펼치기" title="모두 펼치기">'+I.fold+'</button>'
    +'</div>';

  h+='<div class="ch-pills">'
    +chip('all','전체')
    +(U.scope==='history'
      ?chip('mis','선교')+chip('edu','교육')+chip('evt','교회행사')+chip('per','교역자')
      :tags.map(function(t){return chip(t,t)}).join(''))
    +'</div>';

  h+='<div class="ch-years" id="chList"></div>';

  if(U.scope==='history'){
    h+='<div class="ch-foot">'
      +'<b>자료</b> · 교회 홈페이지 「소개 — 교회 연혁」, 주보 아카이브 2016. 4. ~ 2026. 12.<br>'
      +'<b>사진·새 기록</b> · 서버(구글 파이어베이스)에 저장됩니다 — 사진은 긴 변 1080px로 줄여 담습니다. 설치판 「교회연혁」 앱과 같은 기록을 보며, 인터넷이 없어도 이 기기에 남아 있어 그대로 열립니다.<br>'
      +'<b>서버 저장</b> · <span class="ch-sync" data-ch-sync>연결하는 중…</span><br>'
      +'<b>비어 있는 해</b> · 1998~2004, 2006~2007 (자료에 기록이 없어 비워 두었습니다)'
      +'</div>';
  }else{
    var no=(U.scope==='baptism')?'06':'07';
    h+='<div class="ch-foot">'
      +'<b>자료</b> · 교회 홈페이지 「소개」 '+no+' 「'+esc(meta.name)+'」를 그대로 옮겼습니다. 날짜·분류·이름·비고를 한 글자도 바꾸지 않았습니다.<br>'
      +(g&&g.subtitle?'<b>갈래</b> · '+esc(g.subtitle)+'<br>':'')
      +'<b>새 기록·사진</b> · 이 목록은 홈페이지 원본이라 여기서는 고치지 않습니다. 새 기록과 사진은 「교회 연혁」 갈래에서 더합니다.<br>'
      +'<b>서버 저장</b> · <span class="ch-sync" data-ch-sync>연결하는 중…</span>'
      +'</div>';
  }
  h+='</div>';
  return h;
}
function catStat(name,n){
  var key=(U.scope==='history')?CK[name]:name;
  var on=U.cat===key?' on':'';
  var col=(U.scope==='history')?'':' style="color:'+tagColor(name)+'"';
  return '<button type="button" class="ch-stat'+on+'" data-ch="stat" data-cat="'+esc(name)+'" aria-pressed="'+(on?'true':'false')+'" data-key="'+esc(key)+'"><b'+col+'>'+n+'</b><span>'+esc(name)+'</span></button>';
}

function renderHistory(){
  var el=$('sc-history');
  if(!el)return;
  if(!seed().length){
    el.innerHTML='<div class="ch-wrap"><div class="ch-empty"><b>연혁 자료를 불러오지 못했습니다</b>앱을 한 번 새로 열어 주세요.</div></div>';
    return;
  }
  uiLoad();
  if(!urlScopeInit){
    urlScopeInit=true;
    try{
      var vq=new URLSearchParams(location.search).get('view');
      if(vq&&SCOPES[vq]){ U.scope=vq; U.cat='all'; U.photosOnly=false; U.open=null; uiSave(); }
    }catch(e){}
  }
  el.innerHTML=shell();
  var q=$('chQ');
  if(q)q.addEventListener('input',function(e){U.q=e.target.value;paintList()});
  paintList();
  /* 서버 저장 상태(연결됨·오프라인·마지막 동기화) — church-history-sync.js 가 글자를 채운다 */
  try{if(window.CHURCH_HISTORY_SYNC)CHURCH_HISTORY_SYNC.paint()}catch(e){}
}

function syncHead(){
  var st=stats();
  var wp=$('chWithPhoto'),pc=$('chPhotoCount');
  if(wp)wp.textContent=st.withPhoto;
  if(pc)pc.textContent=st.photos;
  var al=$('chAlbum');
  if(al){al.classList.toggle('on',U.photosOnly);al.setAttribute('aria-pressed',U.photosOnly?'true':'false')}
  var statsEl=document.querySelectorAll('#sc-history .ch-stat');
  Array.prototype.forEach.call(statsEl,function(b){
    var on=U.cat===b.getAttribute('data-key');
    b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');
    var n=b.querySelector('b');
    if(n)n.textContent=st.c[b.dataset.cat]||0;
  });
  var pills=document.querySelectorAll('#sc-history .ch-pill');
  Array.prototype.forEach.call(pills,function(p){
    var on=U.cat===p.dataset.cat;
    p.classList.toggle('on',on);p.setAttribute('aria-pressed',on?'true':'false');
  });
}

function paintList(){
  var box=$('chList');
  if(!box)return;
  var list=filtered();
  var auto=!!U.q.trim()||U.cat!=='all'||U.photosOnly;
  var byYear={},years=[];
  list.forEach(function(it){
    if(!byYear[it.year]){byYear[it.year]=[];years.push(it.year)}
    byYear[it.year].push(it);
  });
  years.sort(function(a,b){return b-a});
  var open=openSet(years);

  var h='';
  if(U.q.trim())h+='<div class="ch-found"><b>'+list.length+'</b>건 찾았습니다</div>';
  if(!list.length){
    h+='<div class="ch-empty"><b>'+(U.q.trim()?'찾는 기록이 없습니다':'보여 줄 기록이 없습니다')+'</b>'
      +(U.q.trim()?'다른 말로 찾아보세요.':'분류를 바꾸거나 사진 표시를 꺼 보세요.')+'</div>';
  }
  var allOpen=years.length>0;
  years.forEach(function(y){
    var its=byYear[y];
    var isOpen=auto||open.indexOf(y)>=0;
    if(!isOpen)allOpen=false;
    var dots=(U.scope==='history'
      ?CATS.filter(function(c){return its.some(function(i){return i.category===c})})
          .map(function(c){return '<i style="background:'+dotc(CK[c])+'"></i>'})
      :scopeTags().filter(function(t){return its.some(function(i){return i.tags&&i.tags.indexOf(t)>=0})})
          .map(function(t){return '<i style="background:'+tagColor(t)+'"></i>'})).join('');
    h+='<section class="ch-yr'+(isOpen?' open':'')+'">'
      +'<button type="button" class="ch-yhead" data-ch="year" data-year="'+y+'" aria-expanded="'+(isOpen?'true':'false')+'">'
        +'<span class="ch-yyear">'+y+'</span>'
        +'<span class="ch-ymeta">'+its.length+'건</span>'
        +'<span class="ch-ydots">'+dots+'</span>'
        +'<span class="ch-chev">'+I.chev+'</span>'
      +'</button>'
      +'<div class="ch-tbody">'+its.map(itemHTML).join('')+'</div>'
      +'</section>';
  });
  box.innerHTML=h;

  var fold=$('chFold');
  if(fold){
    var on=years.length>0&&allOpen;
    fold.classList.toggle('on',on);
    fold.setAttribute('aria-label',on?'모두 접기':'모두 펼치기');
    fold.setAttribute('title',on?'모두 접기':'모두 펼치기');
  }
  syncHead();
}

function openSet(years){
  if(U.open&&U.open.length!==undefined)return U.open;
  return years.length?[years[0]]:[];
}

function itemHTML(it){
  if(it.rec){
    return '<article class="ch-it c-'+recKind(it)+' rec">'
      +'<div class="ch-ihead"><span class="ch-idate">'+esc(shortDate(it))+'</span>'
      +'<span class="ch-tag">'+esc(it.category)+'</span></div>'
      +'<h3 class="ch-ititle">'+esc(it.title)+'</h3>'
      +(it.note?'<p class="ch-inote">'+esc(it.note)+'</p>':'')
      +'</article>';
  }
  var k=CK[it.category]||'evt';
  var n=it.photos?it.photos.length:0;
  var h='<article class="ch-it c-'+k+'" data-ch="open" data-id="'+it.id+'" tabindex="0">'
    +'<div class="ch-ihead"><span class="ch-idate">'+esc(shortDate(it))+'</span>'
    +'<span class="ch-tag">'+esc(it.category)+'</span>'
    +'<button type="button" class="ch-cam'+(n?' has':'')+'" data-ch="cam" data-id="'+it.id+'" aria-label="사진 붙이기">'
    +I.cam+(n?n+'장':'사진')+'</button></div>'
    +'<h3 class="ch-ititle">'+esc(it.title)+'</h3>'
    +(it.note?'<p class="ch-inote">'+esc(it.note)+'</p>':'');
  if(n&&it.photos){
    var show=it.photos.slice(0,3),rest=n-show.length;
    h+='<div class="ch-thumbs">'
      +show.map(function(p){return '<img src="'+p.d+'" alt="" loading="lazy">'}).join('')
      +(rest>0?'<span class="ch-more">+'+rest+'</span>':'')
      +'</div>';
  }
  return h+'</article>';
}

/* ── 판(오버레이) 만들기 ───────────────────────────────── */
function ensureDom(){
  if($('chDetail'))return;
  var box=document.createElement('div');
  box.id='chLayers';
  box.innerHTML=
   '<div class="ch-sheet" id="chDetail" role="dialog" aria-modal="true" aria-label="연혁 기록">'
    +'<div id="chDStage"></div>'
    +'<div class="ch-sbody"><div class="ch-dbody" id="chDBody"></div></div>'
    +'<div class="ch-sfoot" id="chDFoot"></div>'
   +'</div>'
   +'<div class="ch-sheet" id="chEdit" role="dialog" aria-modal="true" aria-label="새 기록">'
    +'<div class="ch-sbar"><h2>새 기록</h2><button type="button" class="ch-x" data-ch="close" data-target="chEdit" aria-label="닫기">'+I.x+'</button></div>'
    +'<div class="ch-sbody"><div class="ch-form">'
      +'<div class="ch-field"><label class="ch-label" for="chFDate">날짜</label>'
        +'<div class="ch-datebox"><span id="chFDateKo">오늘</span>'+I.cal
        +'<input id="chFDate" type="date"></div></div>'
      +'<div class="ch-field"><span class="ch-label">분류</span>'
        +'<div class="ch-catgrid" id="chFCat">'
        +CATS.map(function(c){return '<button type="button" class="ch-catbtn" data-ch="fcat" data-cat="'+c+'"><i class="d" style="background:'+dotc(CK[c])+'"></i>'+c+'</button>'}).join('')
        +'</div></div>'
      +'<div class="ch-field"><label class="ch-label" for="chFTitle">제목</label>'
        +'<input class="ch-input" id="chFTitle" type="text" maxlength="120" placeholder="예) 교육원 헌당예배"></div>'
      +'<div class="ch-field"><label class="ch-label" for="chFNote">설명 (없어도 됩니다)</label>'
        +'<textarea class="ch-area" id="chFNote" maxlength="400" placeholder="그날의 일을 한두 줄로 적어 두세요"></textarea></div>'
      +'<div class="ch-field"><span class="ch-label">사진</span>'
        +'<div class="ch-pickrow" id="chFPicks"></div>'
        +'<p class="ch-hint">사진은 여러 장 고를 수 있습니다. 권장 긴 변 1,080px · 최소 600px · 올리면 긴 변 1,080px로 줄여 담습니다. 나중에 기록에서 더 붙일 수 있습니다.</p></div>'
    +'</div></div>'
    +'<div class="ch-sfoot"><button type="button" class="ch-btn main" data-ch="save">저장</button></div>'
   +'</div>'
   +'<div class="ch-sheet" id="chPick" role="dialog" aria-modal="true" aria-label="사진 붙일 기록 고르기">'
    +'<div class="ch-sbar"><h2>사진 붙일 기록 고르기</h2><button type="button" class="ch-x" data-ch="close" data-target="chPick" aria-label="닫기">'+I.x+'</button></div>'
    +'<div class="ch-sbody">'
      +'<div style="padding:10px 14px 4px"><label class="ch-search">'+I.search+'<input id="chPQ" type="search" placeholder="기록 찾기" autocomplete="off"></label></div>'
      +'<div class="ch-picklist" id="chPickList"></div>'
    +'</div>'
   +'</div>'
   +'<div class="ch-viewer" id="chViewer">'
    +'<div class="ch-vtop"><span id="chVCount">1 / 1</span>'
      +'<button type="button" class="ch-x" data-ch="vclose" aria-label="닫기">'+I.x+'</button></div>'
    +'<div class="ch-vstage"><img id="chVImg" alt=""></div>'
    +'<div class="ch-vnav"><button type="button" data-ch="vprev">← 이전</button><button type="button" data-ch="vnext">다음 →</button></div>'
   +'</div>'
   +'<div class="ch-busy" id="chBusy"><div class="ch-busycard"><div class="ch-spin"></div><p id="chBusyText">사진 넣는 중</p></div></div>'
   +'<input type="file" id="chFileAttach" accept="image/*" multiple hidden>'
   +'<input type="file" id="chFileEdit" accept="image/*" multiple hidden>';
  document.body.appendChild(box);

  $('chFDate').addEventListener('change',function(){
    if(U.editor)U.editor.date=$('chFDate').value;
    $('chFDateKo').textContent=koDate($('chFDate').value);
  });
  $('chFileEdit').addEventListener('change',function(e){
    var fs=[].slice.call(e.target.files||[]);
    if(!U.editor||!fs.length)return;
    U.editor.files=U.editor.files.concat(fs).slice(0,MAX_FILES);
    drawPicks();
  });
  $('chFileAttach').addEventListener('change',function(e){
    var fs=[].slice.call(e.target.files||[]);
    e.target.value='';
    if(!fs.length)return;
    attachTo(U.pending,fs);
  });
  $('chPQ').addEventListener('input',drawPickList);
}

function isOpen(id){var e=$(id);return !!(e&&e.classList.contains('open'))}
function anyOpen(){return isOpen('chDetail')||isOpen('chEdit')||isOpen('chPick')||isOpen('chViewer')}
function open(id){
  ensureDom();
  $(id).classList.add('open');
  document.body.classList.add('ch-lock');
}
function blurField(){
  /* 판을 닫을 때 검색칸에 커서가 남아 있으면 폰의 자판이 계속 떠 있으므로 내린다 */
  try{
    var a=document.activeElement;
    if(a&&a.blur&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))a.blur();
  }catch(e){}
}
function close(id){
  ensureDom();
  $(id).classList.remove('open');
  if(!anyOpen())document.body.classList.remove('ch-lock');
  if(id==='chDetail'){U.detail=null;U.sort=false;U.confirmDel=null}
  blurField();
}
function closeAll(){
  ['chDetail','chEdit','chPick','chViewer'].forEach(function(id){
    var e=$(id);if(e)e.classList.remove('open');
  });
  document.body.classList.remove('ch-lock');
  U.detail=null;U.sort=false;U.confirmDel=null;U.pending=null;
  blurField();
}

/* ── 기록 자세히 ───────────────────────────────────────── */
function openDetail(id){
  ensureDom();
  U.detail=id;U.sort=false;U.confirmDel=null;
  drawDetail();
  open('chDetail');
  var b=document.querySelector('#chDetail .ch-sbody');
  if(b)b.scrollTop=0;
  var g=$('chDStage');
  if(g&&g.querySelector('.ch-gal'))g.querySelector('.ch-gal').scrollLeft=0;
}

function drawDetail(){
  ensureDom();
  var it=find(U.detail);
  if(!it){close('chDetail');return}
  var photos=it.photos||[];
  var stage=$('chDStage');

  if(photos.length){
    stage.className='';
    stage.innerHTML='<div class="ch-stage"><div class="ch-gal">'
      +photos.map(function(p){return '<figure><img src="'+p.d+'" alt=""></figure>'}).join('')
      +'</div>'
      +(photos.length>1?'<span class="ch-count">1 / '+photos.length+'</span>':'')
      +'<button type="button" class="ch-x" data-ch="close" data-target="chDetail" aria-label="닫기">'+I.x+'</button></div>';
    var gal=stage.querySelector('.ch-gal'),cnt=stage.querySelector('.ch-count');
    if(gal&&cnt){
      gal.addEventListener('scroll',function(){
        var i=Math.round(gal.scrollLeft/Math.max(1,gal.clientWidth))+1;
        cnt.textContent=i+' / '+photos.length;
      },{passive:true});
    }
  }else{
    stage.className='';
    stage.innerHTML='<div class="ch-stage-empty"><div><div class="ph">'+I.cam+'</div>'
      +'<p>아직 사진이 없습니다.<br>그날의 사진을 붙여 두세요.</p></div>'
      +'<button type="button" class="ch-x" data-ch="close" data-target="chDetail" aria-label="닫기">'+I.x+'</button></div>';
  }

  var k=CK[it.category]||'evt';
  var h='<div class="ch-dmeta"><span>'+esc(it.dateLabel)+'</span>'
    +'<span class="ch-tag" style="color:'+dotc(k)+';background:rgba(255,255,255,.08)">'+esc(it.category)+'</span>'
    +(photos.length?'<span style="color:var(--ink-3)">사진 '+photos.length+'장</span>':'')
    +'</div>'
    +'<h3>'+esc(it.title)+'</h3>'
    +(it.note?'<p class="ch-dnote">'+esc(it.note)+'</p>':'')
    +(it.source?'<p class="ch-dsrc">출처 · '+esc(it.source)+'</p>':'');

  if(photos.length){
    h+='<div class="ch-strip">'+photos.map(function(p,n){
      return '<button type="button" class="'+(n===0?'on':'')+'" data-ch="shot" data-n="'+n+'"><img src="'+p.d+'" alt=""></button>';
    }).join('')+'</div>'
    +'<p class="ch-hint">사진을 누르면 크게 볼 수 있습니다.</p>';
  }

  if(U.sort&&photos.length){
    h+='<div style="margin-top:15px"><span class="ch-label">사진 순서와 지우기</span><div class="ch-sortgrid">'
      +photos.map(function(p,n){
        return '<div class="ch-sortcell"><img src="'+p.d+'" alt="">'
          +'<button type="button" class="ch-del" data-ch="del" data-id="'+p.id+'" aria-label="지우기">'+I.x+'</button>'
          +'<div class="ch-sortops">'
          +'<button type="button" data-ch="left" data-id="'+p.id+'" aria-label="앞으로"'+(n===0?' disabled':'')+'>'+I.left+'</button>'
          +'<span class="ch-sortnum">'+(n+1)+'</span>'
          +'<button type="button" data-ch="right" data-id="'+p.id+'" aria-label="뒤로"'+(n===photos.length-1?' disabled':'')+'>'+I.right+'</button>'
          +'</div></div>';
      }).join('')
      +'</div></div>';
  }

  if(U.confirmDel){
    h+='<div class="ch-confirm"><span>이 사진을 지울까요?</span><span class="sp">'
      +'<button type="button" data-ch="delcancel">취소</button>'
      +'<button type="button" class="yes" data-ch="delyes">지우기</button></span></div>';
  }

  var seq=filtered(),at=-1,i;
  for(i=0;i<seq.length;i++)if(seq[i].id===it.id){at=i;break}
  var inYear=seq.filter(function(x){return x.year===it.year});
  var nth=0;
  for(i=0;i<inYear.length;i++)if(inYear[i].id===it.id)nth=i+1;

  h+='<div class="ch-dfoot">'
    +'<button type="button" data-ch="nav" data-step="-1"'+(at<=0?' disabled':'')+'>← 앞 기록</button>'
    +'<button type="button" data-ch="nav" data-step="1"'+(at<0||at>=seq.length-1?' disabled':'')+'>다음 기록 →</button>'
    +'</div>'
    +'<p class="ch-mark">글로벌비전교회 연혁 · <b>'+it.year+'년</b>의 '+nth+'번째 기록</p>';

  $('chDBody').innerHTML=h;

  var foot=$('chDFoot');
  if(U.sort){
    foot.innerHTML='<button type="button" class="ch-btn main" data-ch="sortdone">정리 끝</button>';
  }else{
    foot.innerHTML='<button type="button" class="ch-btn main" data-ch="cam" data-id="'+it.id+'">'+I.cam+' 사진 추가</button>'
      +'<button type="button" class="ch-btn ghost" data-ch="sort"'+(photos.length?'':' disabled')+'>사진 정리</button>';
  }
}

/* ── 사진 크게 ─────────────────────────────────────────── */
function openViewer(ids,i){
  U.gal={ids:ids||[],i:i||0};
  drawViewer();
  open('chViewer');
}
function drawViewer(){
  var g=U.gal;
  if(!g.ids.length){close('chViewer');return}
  var it=find(U.detail);
  var p=(it&&it.photos)?it.photos.filter(function(x){return x.id===g.ids[g.i]})[0]:null;
  $('chVImg').src=p?p.d:'';
  $('chVCount').textContent=(g.i+1)+' / '+g.ids.length;
  var pv=document.querySelector('#chViewer [data-ch="vprev"]'),nx=document.querySelector('#chViewer [data-ch="vnext"]');
  if(pv)pv.style.opacity=g.i===0?.35:1;
  if(nx)nx.style.opacity=g.i===g.ids.length-1?.35:1;
}

/* ── 새 기록 ───────────────────────────────────────────── */
function koDate(v){
  if(!v)return '오늘';
  var p=v.split('-');
  if(p.length<3)return v;
  return p[0]+'년 '+Number(p[1])+'월 '+Number(p[2])+'일';
}
function todayISO(){
  var d=new Date();
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function openEditor(){
  ensureDom();
  var iso=todayISO();
  U.editor={date:iso,cat:'',files:[]};
  $('chFDate').value=iso;
  $('chFDateKo').textContent=koDate(iso);
  $('chFTitle').value='';
  $('chFNote').value='';
  Array.prototype.forEach.call(document.querySelectorAll('#chFCat .ch-catbtn'),function(b){b.classList.remove('on')});
  drawPicks();
  open('chEdit');
}
function drawPicks(){
  var box=$('chFPicks');
  if(!box||!U.editor)return;
  var h=U.editor.files.map(function(f,n){
    if(!f.__u)f.__u=URL.createObjectURL(f);
    return '<div class="ch-picked"><img src="'+f.__u+'" alt=""><button type="button" data-ch="unpick" data-n="'+n+'" aria-label="빼기">'+I.x+'</button></div>';
  }).join('');
  h+='<button type="button" class="ch-pick" data-ch="pickmore">'+I.plus+'<span>사진</span></button>';
  box.innerHTML=h;
}

async function saveRecord(){
  if(busy)return;
  var e=U.editor;
  if(!e)return;
  var date=$('chFDate').value;
  if(!date){toast('날짜를 골라 주세요.');return}
  if(!e.cat){toast('분류를 골라 주세요.');return}
  var title=$('chFTitle').value.trim();
  if(!title){toast('제목을 적어 주세요.');$('chFTitle').focus();return}
  var note=$('chFNote').value.trim();

  busy=true;setBusy(true,'기록을 넣는 중');
  try{
    var st=load();
    var rec={id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
      date:date,dateLabel:label(date),category:e.cat,title:title,note:note,source:'',
      createdAt:new Date().toISOString()};
    st.items.push(rec);
    if(!save()){
      st.items.pop();
      throw new Error('저장 공간이 부족합니다. 쓰지 않던 기록·사진을 정리한 뒤 다시 해 보세요.');
    }
    if(e.files.length)await addPhotos(rec.id,e.files.slice(0,MAX_FILES));
    setBusy(false);busy=false;
    close('chEdit');
    U.open=null;uiSave();
    renderHistory();
    U.open=[Number(String(date).slice(0,4))];
    uiSave();
    paintList();
    toast(e.files.length?'기록과 사진을 넣었습니다.':'기록을 넣었습니다.');
    setTimeout(function(){openDetail(rec.id)},120);
  }catch(err){
    setBusy(false);busy=false;
    toast(err&&err.message?err.message:'기록을 넣지 못했습니다.');
  }
}

/* ── 사진 붙일 기록 고르기 ─────────────────────────────── */
function drawPickList(){
  var box=$('chPickList');
  if(!box)return;
  var q=($('chPQ')&&$('chPQ').value||'').trim().toLowerCase();
  var list=items().filter(function(it){
    if(!q)return true;
    return (it.dateLabel+' '+it.title+' '+it.note).toLowerCase().indexOf(q)>=0;
  }).sort(function(a,b){return a.date<b.date?1:-1});
  box.innerHTML=list.map(function(it){
    var n=it.photos?it.photos.length:0;
    return '<button type="button" class="ch-pickitem" data-ch="pickitem" data-id="'+it.id+'">'
      +'<span class="d">'+esc(shortDate(it))+'</span>'
      +'<span class="t">'+esc(it.title)+'</span>'
      +(n?'<span class="n">사진 '+n+'</span>':'')
      +'</button>';
  }).join('')||'<div class="ch-empty">찾는 기록이 없습니다.</div>';
}

/* ── 사진 줄이기·넣기 ──────────────────────────────────── */
function decode(file){
  if(window.createImageBitmap){
    return createImageBitmap(file,{imageOrientation:'from-image'}).catch(function(){
      return createImageBitmap(file);
    });
  }
  return new Promise(function(res,rej){
    var img=new Image();
    img.onload=function(){res(img)};
    img.onerror=function(){rej(new Error('이 사진은 열지 못했습니다.'))};
    img.src=URL.createObjectURL(file);
  });
}
function shrink(file,maxEdge,q){
  return decode(file).then(function(src){
    var w0=src.width||src.naturalWidth,h0=src.height||src.naturalHeight;
    if(!w0||!h0)throw new Error('이 사진은 열지 못했습니다.');
    var k=Math.min(1,maxEdge/Math.max(w0,h0));
    var w=Math.max(1,Math.round(w0*k)),h=Math.max(1,Math.round(h0*k));
    var c=document.createElement('canvas');c.width=w;c.height=h;
    var ctx=c.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
    ctx.drawImage(src,0,0,w,h);
    try{if(src.close)src.close()}catch(e){}
    return {d:c.toDataURL('image/jpeg',q),w:w,h:h};
  });
}
async function addPhotos(itemId,files){
  var st=load();
  var arr=st.photos[itemId]||(st.photos[itemId]=[]);
  var n=0,i;
  for(i=0;i<files.length;i++){
    setBusy(true,'사진 넣는 중 '+(i+1)+' / '+files.length);
    var pid='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    var r=await shrink(files[i],MAX_EDGE,QUAL);
    arr.push({id:pid,d:r.d,w:r.w,h:r.h});
    if(!save()){
      /* 자리가 모자라면 한 번 더 줄여서 다시 넣어 본다 */
      arr.pop();
      var r2=await shrink(files[i],MIN_EDGE,MIN_Q);
      arr.push({id:pid,d:r2.d,w:r2.w,h:r2.h});
      if(!save()){
        arr.pop();
        throw new Error('저장 공간이 부족합니다. 사진 몇 장을 지운 뒤 다시 해 보세요.');
      }
    }
    n++;
  }
  setBusy(false);
  return n;
}
async function attachTo(itemId,files){
  if(!itemId||!files||!files.length)return;
  busy=true;
  var n=0;
  try{
    n=await addPhotos(itemId,files.slice(0,MAX_FILES));
    renderHistory();
    if(U.detail===itemId)drawDetail();
    toast(n+'장의 사진을 붙였습니다.');
  }catch(e){
    setBusy(false);
    if(n){renderHistory();if(U.detail===itemId)drawDetail()}
    toast(e&&e.message?e.message:'사진을 붙이지 못했습니다.');
  }finally{
    busy=false;U.pending=null;
  }
}
function pickFiles(itemId){
  ensureDom();
  U.pending=itemId;
  var f=$('chFileAttach');
  f.value='';
  f.click();
}
function setBusy(on,text){
  ensureDom();
  $('chBusyText').textContent=text||'사진 넣는 중';
  $('chBusy').classList.toggle('on',!!on);
}

/* ── 사진 순서·지우기 ──────────────────────────────────── */
function movePhoto(pid,d){
  var it=find(U.detail);
  if(!it||!it.photos)return;
  var ids=it.photos.map(function(p){return p.id});
  var i=ids.indexOf(pid),j=i+d;
  if(i<0||j<0||j>=ids.length)return;
  var t=it.photos[i];it.photos[i]=it.photos[j];it.photos[j]=t;
  if(!save()){var a=it.photos[i];it.photos[i]=it.photos[j];it.photos[j]=a;toast('저장하지 못했습니다.');return}
  drawDetail();
}
function deletePhoto(pid){
  var it=find(U.detail),st=load();
  if(!it||!pid)return;
  var arr=st.photos[it.id]||[];
  var i=-1,k;
  for(k=0;k<arr.length;k++)if(arr[k].id===pid){i=k;break}
  if(i<0)return;
  var back=arr.splice(i,1)[0];
  U.confirmDel=null;
  if(!save()){
    arr.splice(i,0,back);
    toast('지우지 못했습니다.');
    drawDetail();
    return;
  }
  drawDetail();
  renderHistory();
  toast('사진을 지웠습니다.');
}

/* ── 누르는 일 ─────────────────────────────────────────── */
function onClick(ev){
  var t=ev.target.closest('[data-ch]');
  if(!t)return;
  var act=t.getAttribute('data-ch');

  if(act==='open'){
    openDetail(t.getAttribute('data-id'));
    return;
  }
  if(act==='cam'){
    ev.stopPropagation();
    pickFiles(t.getAttribute('data-id'));
    return;
  }
  if(act==='close'){
    close(t.getAttribute('data-target')||'chDetail');
    return;
  }
  if(act==='new'){openEditor();return}
  if(act==='scope'){
    var sc=t.getAttribute('data-scope');
    if(!sc||!SCOPES[sc]||sc===U.scope)return;
    U.scope=sc;U.cat='all';U.q='';U.photosOnly=false;U.open=null;
    uiSave();
    renderHistory();
    window.scrollTo(0,0);
    return;
  }
  if(act==='pickphoto'){
    ensureDom();
    var pq=$('chPQ');if(pq)pq.value='';
    drawPickList();
    open('chPick');
    return;
  }
  if(act==='year'){
    var y=Number(t.getAttribute('data-year'));
    var list=filtered(),years=[];
    list.forEach(function(x){if(years.indexOf(x.year)<0)years.push(x.year)});
    years.sort(function(a,b){return b-a});
    var cur=openSet(years).slice();
    var i=cur.indexOf(y);
    if(i>=0)cur.splice(i,1);else cur.push(y);
    U.open=cur;uiSave();
    paintList();
    return;
  }
  if(act==='cat'||act==='stat'){
    var key=(U.scope==='history')
      ?((act==='stat')?CK[t.getAttribute('data-cat')]:t.getAttribute('data-cat'))
      :t.getAttribute('data-cat');
    U.cat=(!key||key==='all')?'all':(U.cat===key?'all':key);
    U.open=null;uiSave();
    paintList();
    return;
  }
  if(act==='fold'){
    var l=filtered(),ys=[];
    l.forEach(function(x){if(ys.indexOf(x.year)<0)ys.push(x.year)});
    var openNow=openSet(ys);
    var allOpen=ys.length>0&&ys.every(function(v){return openNow.indexOf(v)>=0});
    U.open=allOpen?[]:ys.slice();
    uiSave();
    paintList();
    return;
  }
  if(act==='photosonly'){
    U.photosOnly=!U.photosOnly;
    U.open=null;uiSave();
    paintList();
    return;
  }
  if(act==='shot'){
    var it=find(U.detail);
    if(!it||!it.photos)return;
    openViewer(it.photos.map(function(p){return p.id}),Number(t.getAttribute('data-n')));
    return;
  }
  if(act==='nav'){
    var seq=filtered(),at=-1,k;
    for(k=0;k<seq.length;k++)if(seq[k].id===U.detail){at=k;break}
    var to=seq[at+Number(t.getAttribute('data-step'))];
    if(to){
      U.sort=false;U.confirmDel=null;
      openDetail(to.id);
    }
    return;
  }
  if(act==='sort'){U.sort=true;drawDetail();return}
  if(act==='sortdone'){U.sort=false;U.confirmDel=null;drawDetail();return}
  if(act==='left'||act==='right'){
    movePhoto(t.getAttribute('data-id'),act==='left'?-1:1);
    return;
  }
  if(act==='del'){U.confirmDel=t.getAttribute('data-id');drawDetail();return}
  if(act==='delcancel'){U.confirmDel=null;drawDetail();return}
  if(act==='delyes'){deletePhoto(U.confirmDel);return}
  if(act==='fcat'){
    if(!U.editor)return;
    U.editor.cat=t.getAttribute('data-cat');
    Array.prototype.forEach.call(document.querySelectorAll('#chFCat .ch-catbtn'),function(b){
      b.classList.toggle('on',b===t);
    });
    return;
  }
  if(act==='unpick'){
    if(!U.editor)return;
    U.editor.files.splice(Number(t.getAttribute('data-n')),1);
    drawPicks();
    return;
  }
  if(act==='pickmore'){
    var f=$('chFileEdit');f.value='';f.click();
    return;
  }
  if(act==='pickitem'){
    var id=t.getAttribute('data-id');
    pickFiles(id);          /* 누른 그 자리에서 바로 사진 고르기를 연다 */
    close('chPick');
    return;
  }
  if(act==='save'){saveRecord();return}
  if(act==='vclose'){close('chViewer');return}
  if(act==='vprev'){if(U.gal.i>0){U.gal.i--;drawViewer()}return}
  if(act==='vnext'){
    if(U.gal.i<U.gal.ids.length-1){U.gal.i++;drawViewer()}
    return;
  }
}
document.addEventListener('click',onClick);

/* 카드 안 아무 곳이나 눌러도 열리게(카메라 단추는 위에서 먼저 가로챈다) */
document.addEventListener('keydown',function(ev){
  if(ev.key==='Escape'){
    if(isOpen('chViewer')){close('chViewer');return}
    if(isOpen('chDetail')){close('chDetail');return}
    if(isOpen('chEdit')){close('chEdit');return}
    if(isOpen('chPick')){close('chPick');return}
  }
  if((ev.key==='Enter'||ev.key===' ')&&ev.target&&ev.target.classList&&ev.target.classList.contains('ch-it')){
    ev.preventDefault();
    openDetail(ev.target.getAttribute('data-id'));
  }
});

/* 다른 탭으로 넘어가면 판을 닫는다 */
(function(){
  if(!window.App||App.__chPatched)return;
  App.__chPatched=true;
  var orig=App.render;
  App.render=function(){
    try{
      var tab=App.D&&App.D.ui&&App.D.ui.tab;
      if(tab!=='history')closeAll();
    }catch(e){}
    return orig.apply(App,arguments);
  };
})();

/* 탭 아이콘 — 연표(세로 점선과 점) 그림 */
if(window.App){
  App.CICON=App.CICON||{};
  if(!App.CICON.history){
    App.CICON.history='<svg viewBox="0 0 24 24" width="22" height="22">'
      +'<rect x="3.4" y="2.8" width="17.2" height="18.4" rx="3" fill="#e8b04b"/>'
      +'<rect x="6.4" y="7.4" width="1.7" height="11" rx=".85" fill="#8a5c10"/>'
      +'<circle cx="7.25" cy="8.6" r="1.5" fill="#fff8e6"/><circle cx="7.25" cy="12.6" r="1.5" fill="#fff8e6"/>'
      +'<circle cx="7.25" cy="16.6" r="1.5" fill="#fff8e6"/>'
      +'<rect x="10.4" y="7.9" width="7.2" height="1.5" rx=".75" fill="#6b4709"/>'
      +'<rect x="10.4" y="11.9" width="7.2" height="1.5" rx=".75" fill="#6b4709"/>'
      +'<rect x="10.4" y="15.9" width="5" height="1.5" rx=".75" fill="#6b4709"/></svg>';
  }
  App.ICON=App.ICON||{};
  if(!App.ICON.history){
    App.ICON.history='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
      +'<rect x="4" y="3.5" width="16" height="17" rx="2.4"/><path d="M8 7.5v10"/>'
      +'<circle cx="8" cy="9" r="1.1"/><circle cx="8" cy="12.6" r="1.1"/><circle cx="8" cy="16.2" r="1.1"/>'
      +'<path d="M11.4 9h5M11.4 12.6h5M11.4 16.2h3.4"/></svg>';
  }
}

/* ── 교회연혁 설치판과 저절로 맞추기 (2026-12-08 목사님 지시) ──────────
   두 앱은 같은 저장 자리(localStorage 'mj_church_history_v1')를 함께 쓴다.
   설치판에서 기록·사진을 넣거나 고치면, 목회일지를 꺼다 켜지 않아도
   바로 여기에 나타나게 저장 자리를 지켜보고 스스로 다시 읽는다. */
var lastRaw=null;
function rawNow(){try{return localStorage.getItem(LS)||''}catch(e){return ''}}
function refreshFromStore(){
  var raw=rawNow();
  if(raw===lastRaw)return;
  lastRaw=raw;
  S=null;
  if(anyOpen())return;                    /* 창이 떠 있으면 방해하지 않는다 */
  var el=$('sc-history');
  if(!el||!el.innerHTML.trim())return;    /* 연혁 화면을 아직 열지 않았으면 그냥 둔다 */
  var y=window.scrollY||document.documentElement.scrollTop||0;
  try{load();renderHistory();}catch(e){console.warn('[ch] 새로 읽기',e);return}
  window.scrollTo(0,y);
}
try{lastRaw=rawNow()}catch(e){}
window.addEventListener('storage',function(e){if(e.key===LS||e.key===null)refreshFromStore()});
document.addEventListener('visibilitychange',function(){if(!document.hidden)refreshFromStore()});
window.addEventListener('focus',refreshFromStore);
setInterval(function(){if(!document.hidden)refreshFromStore()},2500);
/* 서버에서 내려온 기록이 이 기기에 담기면 바로 화면에 반영한다(church-history-sync.js) */
window.addEventListener('church-history:changed',function(){lastRaw=null;refreshFromStore()});

window.renderHistory=renderHistory;
})();
