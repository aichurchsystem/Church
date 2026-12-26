/* 글로벌비전교회 연혁 — 폰 설치판(PWA) · 2026-12-08 (2026-12-27 세 갈래)
   목회일지 앱(Church/journal)의 「교회연혁」 탭과 **같은 자료·같은 저장 자리**를 쓴다.
   · 세 갈래 : 「교회 연혁」 140건 · 「학습·세례 명단」 8건 · 「교역자 부임·사임」 22건
   · 원본 140건 : seed-church-history.js (= data/church-history.json, 홈페이지 「소개 — 교회 연혁」 그대로)
   · 새 두 갈래 : seed-church-records.js (= data/church-records.json, 홈페이지 「소개」 06·07 탭 그대로 · 읽기 전용)
       기준 원본 work/gvch-home-bg/about.html → python3 work/Church/tools/sync-about-to-apps.py 로 다시 맞춘다.
   · 새 기록·사진 : localStorage 'mj_church_history_v1'
       두 앱이 같은 출처(aichurchsystem.github.io) 아래 있어 이 자리를 함께 본다.
       저장 모양도 목회일지와 같다 → {v, items:[{id,date,dateLabel,category,title,note,source}],
                                          photos:{기록id:[{id,d,w,h}]}}
       기록 id 는 날짜|제목 해시(seedId)를 그대로 써서, 한쪽에서 붙인 사진이 다른 쪽에서도 붙어 보인다.
   · 사진은 긴 변 1080px · JPEG 0.70 (자리가 모자라면 800px·0.60) data URL 로 담는다. */
(function(){
'use strict';

var CATS=['선교','교육','교회행사','교역자'];
var CATKEY={'선교':'mission','교육':'edu','교회행사':'event','교역자':'worker'};
/* 교회 기록 세 갈래 — 「교회 연혁」 옆에 홈페이지 「소개」 06·07 탭을 그대로 옮긴 두 목록 */
var SCOPES={
  history:{name:'교회 연혁',unit:'기록',tags:null,ph:'연도·내용·이름으로 찾기'},
  baptism:{name:'학습·세례 명단',unit:'명단',tags:['학습','세례','입교','유아세례'],ph:'연도·이름으로 찾기'},
  pastors:{name:'교역자 부임·사임',unit:'기록',tags:['부임','사임','임직'],ph:'연도·이름·직분으로 찾기'}
};
var LS='mj_church_history_v1';
var MINE='yh_mine_v1';        /* 이 앱에서 넣은 기록의 보관본 — 목회일지가 옛 화면을 그대로 저장해 덮어써도 되살린다 */
var UIKEY='yunhyeok_ui_v1';
var MAX_EDGE=1080, QUAL=0.70;
var MIN_EDGE=800,  MIN_Q=0.60;
var MAX_FILES=12;

var $ = function(s){ return document.querySelector(s); };
var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
  return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); };

var STORE=null;
var ui={q:'',cat:'전체',photosOnly:false,open:new Set(),inited:false,detailId:null,sort:false,confirmDel:null,scope:'history'};
var editor={date:'',cat:'',files:[]};
var pendingItem=null;
var gallery={ids:[],i:0};
var busy=false;

/* ── 저장 자리 ─────────────────────────────────────── */
function read(){
  var st={v:1,items:[],photos:{}};
  try{
    var raw=localStorage.getItem(LS);
    if(raw){
      var p=JSON.parse(raw);
      if(p&&typeof p==='object'){
        st.v=p.v||1;
        st.items=Array.isArray(p.items)?p.items:[];
        st.photos=(p.photos&&typeof p.photos==='object')?p.photos:{};
        /* 목회일지 쪽이 뒤에 더한 칸이 있으면 그대로 지킨다 */
        for(var k in p) if(k!=='items'&&k!=='photos'&&k!=='v') st[k]=p[k];
      }
    }
  }catch(e){ console.warn('[yh] 읽기',e); }
  return st;
}
function store(){ if(!STORE) STORE=read(); return STORE; }
function write(st){
  try{ localStorage.setItem(LS,JSON.stringify(st)); STORE=st; return true; }
  catch(e){ console.warn('[yh] 쓰기',e); return false; }
}
/* 고칠 때는 늘 저장된 최신 것을 다시 읽어 고친다 — 다른 쪽(목회일지)이 그새 넣은 기록을 잃지 않게 */
function update(fn){
  var st=read();
  if(fn(st)===false){ STORE=st; return false; }
  return write(st);
}

/* ── 보관본(거울) ──────────────────────────────────── */
function readMine(){
  try{
    var p=JSON.parse(localStorage.getItem(MINE)||'null');
    if(p&&Array.isArray(p.items)) return {v:1,items:p.items,photos:(p.photos&&typeof p.photos==='object')?p.photos:{}};
  }catch(e){}
  return {v:1,items:[],photos:{}};
}
function writeMine(m){
  try{ localStorage.setItem(MINE,JSON.stringify(m)); return true; }
  catch(e){ console.warn('[yh] 보관본',e); return false; }
}
/* ① 공용 자리에서 내 기록이 사라졌으면 되살린다(사진은 자리를 아끼려 보관본에 담지 않는다)
   ② 새로 넣은 내 기록은 보관본에 담는다 */
function mirrorSync(){
  var st=store(), m=readMine(), known={}, restored=0;
  m.items.forEach(function(r){ known[r.id]=1; });
  m.items.forEach(function(r){
    var hit=false,i;
    for(i=0;i<st.items.length;i++) if(st.items[i].id===r.id){ hit=true; break; }
    if(!hit){ st.items.push(r); restored++; }
  });
  if(restored) write(st);
  st.items.forEach(function(x){
    if(String(x.id).charAt(0)!=='n'||known[x.id]) return;
    m.items.push(x); known[x.id]=1;
  });
  writeMine({v:1,items:m.items,photos:{}});
  return restored;
}
/* 사진 한 장을 담는다 — 그새 다른 쪽이 저장했어도 잃지 않게 매번 최신 것을 읽어 붙인다 */
function appendPhoto(itemId,obj,small){
  return update(function(st){
    var arr=st.photos[itemId]||(st.photos[itemId]=[]);
    arr.push(obj);
    if(write(st)) return true;
    arr.pop();
    if(!small) return false;
    arr.push(small);
    if(write(st)) return true;
    arr.pop();
    return false;
  });
}

/* ── 자료 ─────────────────────────────────────────── */
function seed(){
  var d=window.SEED_CHURCH_HISTORY;
  return (d&&Array.isArray(d.items))?d.items:[];
}
/* 원본 기록에는 id 가 없다 — 날짜·제목으로 늘 같은 id 를 만든다(목회일지와 같은 셈법) */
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
function items(){
  var st=store(),out=[];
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
function findItem(id){
  var a=items(),i;
  for(i=0;i<a.length;i++) if(a[i].id===id) return a[i];
  return null;
}
/* ── 학습·세례 명단 · 교역자 부임·사임 (홈페이지에서 옮긴 원본 기록) ── */
function recGroup(key){
  var d=window.SEED_CHURCH_RECORDS;
  return (d&&d.groups&&d.groups[key])?d.groups[key]:null;
}
function recItems(key){
  var g=recGroup(key);
  if(!g||!Array.isArray(g.items)) return [];
  var out=g.items.map(function(x,i){
    return {id:seedId(x),date:x.date,dateLabel:x.dateLabel||label(x.date),category:x.category,
      tags:Array.isArray(x.tags)?x.tags:[],title:x.title,note:x.note||'',source:x.source||'',
      seed:true,rec:true,year:Number(String(x.date).slice(0,4))||0,photos:[],_i:i};
  });
  out.sort(function(a,b){return a.date===b.date?(a._i-b._i):(a.date<b.date?-1:1)});
  return out;
}
function scopeItems(){ return ui.scope==='history'?items():recItems(ui.scope); }
function scopeTags(){
  var m=SCOPES[ui.scope];
  return (m&&m.tags)?m.tags.slice():CATS.slice();
}
function tagColor(t){
  if(ui.scope==='baptism') return ({'학습':'var(--c-edu)','세례':'var(--c-bap)','입교':'var(--c-event)','유아세례':'var(--c-imjik)'})[t]||'var(--c-bap)';
  if(ui.scope==='pastors') return ({'부임':'var(--c-buim)','사임':'var(--c-saim)','임직':'var(--c-imjik)'})[t]||'var(--c-imjik)';
  return ({'선교':'var(--c-mission)','교육':'var(--c-edu)','교회행사':'var(--c-event)','교역자':'var(--c-worker)'})[t]||'var(--c-event)';
}
function scopeMatch(it){
  if(ui.cat==='전체') return true;
  if(ui.scope==='history') return it.category===ui.cat;
  return !!(it.tags&&it.tags.indexOf(ui.cat)>=0);
}
function recKind(it){
  if(ui.scope==='baptism') return 'bap';
  if(it.category==='부임') return 'buim';
  if(it.category==='사임') return 'saim';
  return 'imjik';
}
function filtered(){
  var q=ui.q.trim().toLowerCase();
  return scopeItems().filter(function(it){
    if(!scopeMatch(it)) return false;
    if(ui.scope==='history'&&ui.photosOnly&&!(it.photos&&it.photos.length)) return false;
    if(q){
      var hay=(it.dateLabel+' '+it.year+' '+it.category+' '+(it.tags||[]).join(' ')+' '+it.title+' '+it.note).toLowerCase();
      if(hay.indexOf(q)<0) return false;
    }
    return true;
  });
}
function stats(){
  var all=scopeItems(),c={},ph=0,wp=0,tags=scopeTags();
  tags.forEach(function(k){c[k]=0});
  all.forEach(function(x){
    if(ui.scope==='history') c[x.category]=(c[x.category]||0)+1;
    else (x.tags||[]).forEach(function(t){ if(c[t]!==undefined) c[t]++; });
    var n=x.photos?x.photos.length:0;
    ph+=n; if(n) wp++;
  });
  return {total:all.length,c:c,photos:ph,withPhoto:wp,
    first:all.length?String(all[0].date).slice(0,4):'',
    last:all.length?String(all[all.length-1].date).slice(0,4):''};
}

/* ── 화면 상태 남기기 ──────────────────────────────── */
function uiLoad(){
  try{
    var raw=localStorage.getItem(UIKEY);
    if(!raw) return;
    var p=JSON.parse(raw);
    if(p&&typeof p==='object'){
      if(typeof p.scope==='string'&&SCOPES[p.scope]) ui.scope=p.scope;
      var ok=['전체'].concat(CATS);
      if(SCOPES[ui.scope].tags) ok=ok.concat(SCOPES[ui.scope].tags);
      if(typeof p.cat==='string'&&ok.indexOf(p.cat)>=0) ui.cat=p.cat;
      if(Array.isArray(p.open)) ui.open=new Set(p.open.map(Number));
    }
  }catch(e){}
}
function uiSave(){
  try{ localStorage.setItem(UIKEY,JSON.stringify({cat:ui.cat,open:[].concat(Array.from(ui.open)),scope:ui.scope})); }catch(e){}
}

/* ── 그리기 ───────────────────────────────────────── */
function shortDate(it){
  return String(it.dateLabel||'').replace(/^\d{4}\.\s*/,'').trim();
}
function shortKo(it){
  var s=shortDate(it);
  if(/^\d{1,2}\.$/.test(s)) s=s.replace('.','월');
  return s;
}
function thumbHTML(it){
  if(!it.photos||!it.photos.length) return '';
  var show=it.photos.slice(0,3), rest=it.photos.length-show.length, h='<div class="thumbs">';
  show.forEach(function(p){ h+='<img src="'+p.d+'" alt="" loading="lazy">'; });
  if(rest>0) h+='<span class="more">+'+rest+'</span>';
  return h+'</div>';
}
function itemHTML(it){
  if(it.rec){
    return '<article class="it it-'+recKind(it)+' rec">'
      + '<div class="it-head"><span class="it-date">'+esc(shortKo(it))+'</span>'
      + '<span class="tag">'+esc(it.category)+'</span></div>'
      + '<h3 class="it-title">'+esc(it.title)+'</h3>'
      + (it.note?'<p class="it-note">'+esc(it.note)+'</p>':'')
      + '</article>';
  }
  var k=CATKEY[it.category]||'event';
  var n=it.photos?it.photos.length:0;
  return '<article class="it it-'+k+'" data-id="'+it.id+'" tabindex="0">'
    + '<div class="it-head"><span class="it-date">'+esc(shortKo(it))+'</span>'
    + '<span class="tag">'+esc(it.category)+'</span>'
    + '<button class="cam'+(n?' has':'')+'" data-act="camera" data-id="'+it.id+'" aria-label="사진 붙이기">'
    + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.4"/><path d="M8 6l1.4-2h5.2L16 6"/></svg>'
    + (n?n+'장':'사진') + '</button></div>'
    + '<h3 class="it-title">'+esc(it.title)+'</h3>'
    + (it.note?'<p class="it-note">'+esc(it.note)+'</p>':'')
    + thumbHTML(it) + '</article>';
}
function paintStats(){
  var st=stats();
  $('#statTotal').textContent=st.total;
  document.querySelectorAll('.stat b[data-n]').forEach(function(b){
    b.textContent=st.c[b.dataset.n]||0;
  });
  if(st.first&&st.last) $('#yearRange').textContent=st.first+' — '+st.last;
  $('#withPhoto').textContent=st.withPhoto;
  $('#photoCount').textContent=st.photos;
  document.querySelectorAll('.stat').forEach(function(b){ b.classList.toggle('on', ui.cat===b.dataset.c); });
  document.querySelectorAll('.pill').forEach(function(p){ if(p.dataset.cat) p.classList.toggle('on', p.dataset.cat===ui.cat); });
  var al=$('#photoOnly');
  al.classList.toggle('on', ui.photosOnly);
  al.setAttribute('aria-pressed', ui.photosOnly?'true':'false');
}
/* ── 갈래 탭·통계 띠·칩·바닥글을 갈래에 맞게 ──────────── */
function buildStats(){
  var tags=scopeTags();
  $('#stats').className='stats'+(tags.length===3?' three':'');
  $('#stats').innerHTML=tags.map(function(t){
    return '<button class="stat" data-c="'+esc(t)+'"><b data-n="'+esc(t)+'" style="color:'+tagColor(t)+'">0</b><span>'+esc(t)+'</span></button>';
  }).join('');
}
function buildPills(){
  var h='<button class="pill" data-cat="전체">전체</button>';
  scopeTags().forEach(function(t){
    h+='<button class="pill" data-cat="'+esc(t)+'"><i class="dot" style="background:'+tagColor(t)+'"></i>'+esc(t)+'</button>';
  });
  $('#pills').innerHTML=h;
}
function footHTML(){
  var sync='<b>서버 저장</b> · <span class="syncin" data-ch-sync>연결하는 중…</span>';
  if(ui.scope==='history'){
    return '<b>자료</b> · 교회 홈페이지 「소개 — 교회 연혁」, 주보 아카이브 2016. 4. ~ 2026. 12.<br>'
      + '<b>목회일지와 연동</b> · 새 기록과 사진은 목회일지 앱(<a href="https://aichurchsystem.github.io/Church/journal/?tab=history">Church/journal</a>)의 연혁과 같은 <b>서버 자리</b>에 담겨, 두 앱과 다른 기기가 같은 기록을 봅니다.<br>'
      + '<b>보관</b> · 사진은 긴 변 1080px로 줄여 담고, 서버(구글 파이어베이스)에 올린 뒤 이 기기에도 남깁니다 — 인터넷이 없어도 그대로 열립니다.<br>'
      + sync;
  }
  var g=recGroup(ui.scope);
  var nm=g?g.title:SCOPES[ui.scope].name;
  var no=(ui.scope==='baptism')?'06':'07';
  return '<b>자료</b> · 교회 홈페이지 「소개」 '+no+' 「'+esc(nm)+'」를 그대로 옮겼습니다. 날짜·분류·이름·비고를 한 글자도 바꾸지 않았습니다.<br>'
    + (g&&g.subtitle?'<b>갈래</b> · '+esc(g.subtitle)+'<br>':'')
    + '<b>새 기록·사진</b> · 이 목록은 홈페이지 원본이라 여기서는 고치지 않습니다. 새 기록과 사진은 「교회 연혁」 갈래에서 더합니다.<br>'
    + sync;
}
function paintCounts(){
  var a=$('#cnt-history'), b=$('#cnt-baptism'), c=$('#cnt-pastors');
  if(a) a.textContent=seed().length;
  if(b){ var g=recGroup('baptism'); b.textContent=(g&&g.count)||0; }
  if(c){ var g2=recGroup('pastors'); c.textContent=(g2&&g2.count)||0; }
}
function applyScope(){
  var meta=SCOPES[ui.scope]||SCOPES.history;
  document.body.setAttribute('data-scope',ui.scope);
  $('#coverTitle').textContent=meta.name;
  $('#metaLabel').textContent=meta.unit;
  document.querySelectorAll('#scope .scbtn').forEach(function(b){
    var on=b.dataset.scope===ui.scope;
    b.classList.toggle('on',on);
    b.setAttribute('aria-selected',on?'true':'false');
  });
  buildStats(); buildPills();
  var duo=document.querySelector('.duo'); if(duo) duo.hidden=(ui.scope!=='history');
  var bot=document.querySelector('.bottom'); if(bot) bot.classList.toggle('off', ui.scope!=='history');
  var q=$('#q'); if(q) q.placeholder=meta.ph;
  $('#foot').innerHTML=footHTML();
  try{ if(window.CHURCH_HISTORY_SYNC) CHURCH_HISTORY_SYNC.paint(); }catch(e){}
  paintCounts();
}
function setScope(s){
  if(!SCOPES[s]||s===ui.scope) return;
  ui.scope=s; ui.cat='전체'; ui.q=''; ui.photosOnly=false; ui.open=new Set(); ui.inited=false;
  ui.detailId=null; ui.sort=false; ui.confirmDel=null;
  var q=$('#q'); if(q) q.value='';
  uiSave(); applyScope(); paint();
  try{
    var u=new URL(location.href);
    if(s==='history') u.searchParams.delete('view'); else u.searchParams.set('view',s);
    history.replaceState(null,'',u.pathname+(u.search?'?'+u.searchParams.toString():'')+u.hash);
  }catch(e){}
  window.scrollTo(0,0);
}
function paint(){
  var list=filtered();
  var autoOpen=!!ui.q.trim()||ui.cat!=='전체'||ui.photosOnly;
  var byYear=new Map();
  list.forEach(function(it){
    if(!byYear.has(it.year)) byYear.set(it.year,[]);
    byYear.get(it.year).push(it);
  });
  var years=Array.from(byYear.keys()).sort(function(a,b){return b-a});
  if(!ui.inited&&years.length){ ui.open.add(years[0]); ui.inited=true; }

  var h='';
  if(ui.q.trim()) h+='<div class="found"><b>'+list.length+'</b>건 찾았습니다</div>';
  if(!list.length){
    h+='<div class="empty-note">'+(ui.q.trim()?'찾는 기록이 없습니다.<br>다른 말로 찾아보세요.':'보여 줄 기록이 없습니다.')+'</div>';
  }
  var allOpen=true;
  years.forEach(function(y){
    var ys=byYear.get(y);
    var open=autoOpen||ui.open.has(y);
    if(!open) allOpen=false;
    var dots=ui.scope==='history'
      ? CATS.filter(function(c){return ys.some(function(i){return i.category===c})})
          .map(function(c){return '<i style="background:var(--c-'+CATKEY[c]+')"></i>'}).join('')
      : scopeTags().filter(function(t){return ys.some(function(i){return i.tags&&i.tags.indexOf(t)>=0})})
          .map(function(t){return '<i style="background:'+tagColor(t)+'"></i>'}).join('');
    h+='<section class="yr'+(open?' open':'')+'" data-year="'+y+'">'
      + '<button class="yrhead" data-act="year" data-year="'+y+'" aria-expanded="'+open+'">'
      + '<span class="yryear">'+y+'</span>'
      + '<span class="yrmeta">'+ys.length+'건</span>'
      + '<span class="yrdots">'+dots+'</span>'
      + '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>'
      + '</button><div class="tbody">'+ys.map(itemHTML).join('')+'</div></section>';
  });
  $('#list').innerHTML=h;
  var fold=$('#foldAll');
  var on=years.length>0&&allOpen;
  fold.classList.toggle('on',on);
  fold.setAttribute('aria-label',on?'모두 접기':'모두 펼치기');
  fold.setAttribute('title',on?'모두 접기':'모두 펼치기');
  paintStats();
}

/* ── 알림 ─────────────────────────────────────────── */
var toastTimer=null;
function toast(msg){
  var t=$('#toast');
  t.textContent=msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){t.classList.remove('on')},2600);
}
function setBusy(on,text){
  busy=on;
  $('#busyText').textContent=text||'사진 넣는 중';
  $('#busy').classList.toggle('on',on);
}

/* ── 시트 ─────────────────────────────────────────── */
function openSheet(id){
  $(id).classList.add('open');
  document.body.style.overflow='hidden';
}
function closeSheet(id){
  $(id).classList.remove('open');
  if(!$('.sheet.open')&&!$('#viewer').classList.contains('open')) document.body.style.overflow='';
}

/* ── 사진 줄이기 ───────────────────────────────────── */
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
    if(!w0||!h0) throw new Error('이 사진은 열지 못했습니다.');
    var k=Math.min(1,maxEdge/Math.max(w0,h0));
    var w=Math.max(1,Math.round(w0*k)),h=Math.max(1,Math.round(h0*k));
    var c=document.createElement('canvas');
    c.width=w;c.height=h;
    var ctx=c.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
    ctx.drawImage(src,0,0,w,h);
    try{ if(src.close) src.close(); }catch(e){}
    return {d:c.toDataURL('image/jpeg',q),w:w,h:h};
  });
}
function addPhotos(itemId,files){
  var i=0;
  function step(){
    if(i>=files.length) return Promise.resolve(i);
    var n=i, f=files[i];
    setBusy(true,'사진 넣는 중 '+(n+1)+' / '+files.length);
    return shrink(f,MAX_EDGE,QUAL).then(function(r){
      var pid='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      var big={id:pid,d:r.d,w:r.w,h:r.h};
      if(appendPhoto(itemId,big)){ mirrorSync(); i++; return step(); }
      return shrink(f,MIN_EDGE,MIN_Q).then(function(r2){
        var small={id:pid,d:r2.d,w:r2.w,h:r2.h};
        if(!appendPhoto(itemId,big,small)) throw new Error('저장 자리가 모자랍니다. 사진 몇 장을 지운 뒤 다시 해 보세요.');
        mirrorSync(); i++; return step();
      });
    });
  }
  return step().then(function(n){ setBusy(false); return n; });
}

/* ── 기록 자세히 ───────────────────────────────────── */
function openDetail(id){
  if(!findItem(id)) return;
  ui.detailId=id; ui.sort=false; ui.confirmDel=null;
  drawDetail();
  openSheet('#detailSheet');
  $('#detailSheet .sheet-body').scrollTop=0;
  var gal=$('#dStage .gal'); if(gal) gal.scrollLeft=0;
}
function drawDetail(){
  var it=findItem(ui.detailId);
  if(!it){ closeSheet('#detailSheet'); return; }
  var photos=it.photos||[];
  var stage=$('#dStage');
  if(photos.length){
    stage.className='stage';
    stage.innerHTML='<div class="gal">'
      + photos.map(function(p){return '<figure><img src="'+p.d+'" alt=""></figure>'}).join('')
      + '</div>'
      + (photos.length>1?'<span class="count">1 / '+photos.length+'</span>':'')
      + '<button class="xbtn" data-close="detail" aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
    var gal=stage.querySelector('.gal'), cnt=stage.querySelector('.count');
    if(gal&&cnt){
      gal.addEventListener('scroll',function(){
        var i=Math.round(gal.scrollLeft/Math.max(1,gal.clientWidth))+1;
        cnt.textContent=i+' / '+photos.length;
      },{passive:true});
    }
  }else{
    stage.className='stage-empty';
    stage.innerHTML='<div><div class="ph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.4"/><path d="M8 6l1.4-2h5.2L16 6"/></svg></div>'
      + '<p>아직 사진이 없습니다.<br>그날의 사진을 붙여 두세요.</p></div>'
      + '<button class="xbtn" data-close="detail" aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
  }

  var k=CATKEY[it.category]||'event';
  var body='<div class="detail-meta"><span>'+esc(it.dateLabel)+'</span>'
    + '<span class="tag" style="color:var(--c-'+k+');background:var(--bg-'+k+')">'+esc(it.category)+'</span>'
    + (photos.length?'<span style="color:var(--ink3)">사진 '+photos.length+'장</span>':'')
    + (it.custom?'<span style="color:var(--ink3)">이 기기에서 넣은 기록</span>':'')
    + '</div>'
    + '<h3>'+esc(it.title)+'</h3>'
    + (it.note?'<p class="detail-note">'+esc(it.note)+'</p>':'')
    + (it.source?'<p class="detail-src">출처 · '+esc(it.source)+'</p>':'');

  if(photos.length){
    body+='<div class="strip">'+photos.map(function(p,n){
      return '<button data-act="shot" data-n="'+n+'" class="'+(n===0?'on':'')+'"><img src="'+p.d+'" alt=""></button>';
    }).join('')+'</div><p class="hint" style="margin-top:9px">사진을 누르면 크게 볼 수 있습니다.</p>';
  }

  if(ui.sort&&photos.length){
    body+='<div style="margin-top:16px"><span class="label">사진 순서와 지우기</span><div class="sortgrid">'
      + photos.map(function(p,n){
        return '<div class="sortcell"><img src="'+p.d+'" alt="">'
          + '<button class="sortdel" data-act="del" data-id="'+p.id+'" aria-label="지우기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'
          + '<div class="sortops">'
          + '<button data-act="left" data-id="'+p.id+'" aria-label="앞으로"'+(n===0?' disabled style="opacity:.35"':'')+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m14 6-6 6 6 6"/></svg></button>'
          + '<span class="sortnum">'+(n+1)+'</span>'
          + '<button data-act="right" data-id="'+p.id+'" aria-label="뒤로"'+(n===photos.length-1?' disabled style="opacity:.35"':'')+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m10 6 6 6-6 6"/></svg></button>'
          + '</div></div>';
      }).join('')+'</div></div>';
  }

  if(ui.confirmDel){
    body+='<div class="confirm"><span>이 사진을 지울까요?</span><span class="sp">'
      + '<button data-act="delcancel">취소</button>'
      + '<button class="yes" data-act="delyes">지우기</button></span></div>';
  }

  var seq=filtered();
  var at=seq.findIndex(function(x){return x.id===it.id});
  var inYear=seq.filter(function(x){return x.year===it.year});
  var nth=inYear.findIndex(function(x){return x.id===it.id})+1;
  body+='<div class="detail-foot">'
    + '<button data-act="nav" data-step="-1"'+(at<=0?' disabled':'')+'>← 앞 기록</button>'
    + '<button data-act="nav" data-step="1"'+(at<0||at>=seq.length-1?' disabled':'')+'>다음 기록 →</button>'
    + '</div>'
    + '<p class="detail-mark">글로벌비전교회 연혁 · <b>'+it.year+'년</b>의 '+nth+'번째 기록</p>';

  $('#dBody').innerHTML=body;

  var photosN=photos.length;
  $('#dFoot').innerHTML=ui.sort
    ? '<button class="btn btn-main" id="btnSortDone" style="width:100%">정리 끝</button>'
    : '<button class="btn btn-main" id="btnAddPhoto" style="flex:1">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.4"/><path d="M8 6l1.4-2h5.2L16 6"/></svg> 사진 추가</button>'
      + '<button class="btn btn-ghost" id="btnSort" style="width:96px'+(photosN?'':';opacity:.45')+'"'+(photosN?'':' disabled')+'>사진 정리</button>';
}

/* ── 사진 크게 보기 ────────────────────────────────── */
function openViewer(ids,i){
  gallery={ids:ids,i:i||0};
  drawViewer();
  $('#viewer').classList.add('open');
  document.body.style.overflow='hidden';
}
function closeViewer(){
  $('#viewer').classList.remove('open');
  if(!$('.sheet.open')) document.body.style.overflow='';
}
function drawViewer(){
  var it=findItem(ui.detailId);
  var p=null;
  if(it&&it.photos) p=it.photos.filter(function(x){return x.id===gallery.ids[gallery.i]})[0];
  $('#vImg').src=p?p.d:'';
  $('#vCount').textContent=(gallery.i+1)+' / '+gallery.ids.length;
  $('#vPrev').style.opacity=gallery.i===0?.35:1;
  $('#vNext').style.opacity=gallery.i===gallery.ids.length-1?.35:1;
}

/* ── 새 기록 ───────────────────────────────────────── */
function koDate(v){
  if(!v) return '오늘';
  var p=v.split('-');
  if(p.length<3) return v;
  return p[0]+'년 '+Number(p[1])+'월 '+Number(p[2])+'일';
}
function todayISO(){
  var d=new Date();
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function openEditor(){
  var iso=todayISO();
  editor={date:iso,cat:'',files:[]};
  $('#fDate').value=iso;
  $('#fDateKo').textContent=koDate(iso);
  $('#fTitle').value='';
  $('#fNote').value='';
  document.querySelectorAll('#fCat .catbtn').forEach(function(b){b.classList.remove('on')});
  drawPicks();
  openSheet('#editSheet');
}
function drawPicks(){
  var box=$('#fPicks');
  var h=editor.files.map(function(f,n){
    var u=f.__url||(f.__url=URL.createObjectURL(f));
    return '<div class="picked"><img src="'+u+'" alt=""><button data-act="unpick" data-n="'+n+'" aria-label="빼기">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>';
  }).join('');
  h+='<button class="pick" data-act="pickmore"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 6v12M6 12h12"/></svg><span>사진</span></button>';
  box.innerHTML=h;
}
function saveRecord(){
  if(busy) return;
  var date=$('#fDate').value;
  if(!date){ toast('날짜를 골라 주세요.'); return; }
  if(!editor.cat){ toast('분류를 골라 주세요.'); return; }
  var title=$('#fTitle').value.trim();
  if(!title){ toast('제목을 적어 주세요.'); $('#fTitle').focus(); return; }
  var note=$('#fNote').value.trim();

  var rec={id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    date:date,dateLabel:label(date),category:editor.cat,title:title,note:note,source:'',
    createdAt:new Date().toISOString()};
  var ok=update(function(st){ st.items.push(rec); });
  if(!ok){
    toast('저장 자리가 모자랍니다. 쓰지 않던 기록·사진을 정리한 뒤 다시 해 보세요.');
    return;
  }
  mirrorSync();
  var files=editor.files.slice(0,MAX_FILES);
  var done=function(){
    closeSheet('#editSheet');
    ui.open=new Set([Number(String(date).slice(0,4))]);
    ui.q=''; $('#q').value='';
    uiSave();
    paint();
    toast(files.length?'기록과 사진을 넣었습니다.':'기록을 넣었습니다.');
    setTimeout(function(){ openDetail(rec.id); },120);
    editor.files=[];
  };
  busy=true; setBusy(true,'기록을 넣는 중');
  var p=files.length?addPhotos(rec.id,files):Promise.resolve(0);
  p.then(function(){ busy=false; setBusy(false); done(); })
   .catch(function(e){ busy=false; setBusy(false); paint(); toast(e&&e.message?e.message:'사진을 넣지 못했습니다.'); });
}

/* ── 기록 고르기 ───────────────────────────────────── */
function drawPickList(){
  var q=($('#pq').value||'').trim().toLowerCase();
  var list=items().filter(function(it){
    return !q||(it.dateLabel+' '+it.title+' '+it.note).toLowerCase().indexOf(q)>=0;
  }).sort(function(a,b){return a.date<b.date?1:-1});
  $('#pickList').innerHTML=list.map(function(it){
    var n=it.photos?it.photos.length:0;
    return '<button class="pickitem" data-act="pickitem" data-id="'+it.id+'">'
      + '<span class="d">'+esc(shortKo(it))+'</span>'
      + '<span class="t">'+esc(it.title)+'</span>'
      + (n?'<span class="n">사진 '+n+'</span>':'')+'</button>';
  }).join('')||'<div class="empty-note">찾는 기록이 없습니다.</div>';
}

/* ── 사진 붙이기 ───────────────────────────────────── */
function startPhotoPick(itemId){
  pendingItem=itemId;
  var f=$('#filePick');
  f.value='';
  f.click();
}
function onFilesPicked(files){
  if(!pendingItem||!files.length) return;
  var itemId=pendingItem;
  busy=true;
  addPhotos(itemId,files.slice(0,MAX_FILES))
    .then(function(n){
      busy=false;
      if(ui.detailId===itemId) drawDetail();
      paint();
      toast(n+'장의 사진을 붙였습니다.');
    })
    .catch(function(e){
      busy=false; setBusy(false);
      paint(); if(ui.detailId===itemId) drawDetail();
      toast(e&&e.message?e.message:'사진을 붙이지 못했습니다.');
    })
    .then(function(){ pendingItem=null; });
}
function movePhoto(pid,d){
  var it=findItem(ui.detailId);
  if(!it||!it.photos) return;
  var ok=update(function(st){
    var arr=st.photos[it.id]||[];
    var i=-1,k;
    for(k=0;k<arr.length;k++) if(arr[k].id===pid){ i=k; break; }
    var j=i+d;
    if(i<0||j<0||j>=arr.length) return false;
    var t=arr[i]; arr[i]=arr[j]; arr[j]=t;
  });
  if(!ok){ toast('옮기지 못했습니다.'); return; }
  mirrorSync(); drawDetail(); paint();
}
function deletePhoto(pid){
  var it=findItem(ui.detailId);
  if(!it||!pid) return;
  ui.confirmDel=null;
  var ok=update(function(st){
    var arr=st.photos[it.id]||[];
    var i=-1,k;
    for(k=0;k<arr.length;k++) if(arr[k].id===pid){ i=k; break; }
    if(i<0) return false;
    arr.splice(i,1);
  });
  if(!ok){ toast('지우지 못했습니다.'); drawDetail(); return; }
  mirrorSync(); drawDetail(); paint();
  toast('사진을 지웠습니다.');
}

/* ── 누르는 일 ─────────────────────────────────────── */
document.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-act],[data-close]');
  if(!t) return;

  if(t.dataset.close){
    ev.stopPropagation();
    var which=t.dataset.close;
    closeSheet('#'+which+'Sheet');
    if(which==='detail'){ ui.detailId=null; ui.sort=false; ui.confirmDel=null; }
    return;
  }
  var act=t.dataset.act;
  if(act==='year'){
    var y=Number(t.dataset.year);
    if(ui.open.has(y)) ui.open.delete(y); else ui.open.add(y);
    uiSave(); paint(); return;
  }
  if(act==='camera'){
    ev.stopPropagation(); startPhotoPick(t.dataset.id); return;
  }
  if(act==='left'||act==='right'){
    ev.stopPropagation(); movePhoto(t.dataset.id,act==='left'?-1:1); return;
  }
  if(act==='shot'){
    ev.stopPropagation();
    var it=findItem(ui.detailId);
    if(it) openViewer((it.photos||[]).map(function(p){return p.id}),Number(t.dataset.n));
    return;
  }
  if(act==='nav'){
    var seq=filtered();
    var at=seq.findIndex(function(x){return x.id===ui.detailId});
    var to=seq[at+Number(t.dataset.step)];
    if(to){ ui.sort=false; ui.confirmDel=null; openDetail(to.id); }
    return;
  }
  if(act==='del'){ ev.stopPropagation(); ui.confirmDel=t.dataset.id; drawDetail(); return; }
  if(act==='delcancel'){ ui.confirmDel=null; drawDetail(); return; }
  if(act==='delyes'){ deletePhoto(ui.confirmDel); return; }
  if(act==='unpick'){ editor.files.splice(Number(t.dataset.n),1); drawPicks(); return; }
  if(act==='pickmore'){ var f=$('#fileEdit'); f.value=''; f.click(); return; }
  if(act==='pickitem'){
    var id=t.dataset.id;
    closeSheet('#pickSheet');
    setTimeout(function(){ startPhotoPick(id); },220);
    return;
  }
});

$('#list').addEventListener('click',function(ev){
  if(ev.target.closest('[data-act="camera"]')) return;
  var art=ev.target.closest('.it');
  if(art&&!art.classList.contains('rec')) openDetail(art.dataset.id);
});
$('#list').addEventListener('keydown',function(ev){
  if((ev.key==='Enter'||ev.key===' ')&&ev.target.classList&&ev.target.classList.contains('it')&&!ev.target.classList.contains('rec')){
    ev.preventDefault(); openDetail(ev.target.dataset.id);
  }
});
$('#scope').addEventListener('click',function(ev){
  var b=ev.target.closest('.scbtn'); if(!b) return;
  setScope(b.dataset.scope);
});

$('#stats').addEventListener('click',function(ev){
  var b=ev.target.closest('.stat'); if(!b) return;
  ui.cat=(ui.cat===b.dataset.c)?'전체':b.dataset.c;
  ui.open=new Set(); uiSave(); paint();
});
$('#pills').addEventListener('click',function(ev){
  var b=ev.target.closest('.pill'); if(!b) return;
  ui.cat=b.dataset.cat; ui.open=new Set(); uiSave(); paint();
});
$('#photoOnly').addEventListener('click',function(){
  ui.photosOnly=!ui.photosOnly; paint();
});
$('#q').addEventListener('input',function(ev){ ui.q=ev.target.value; paint(); });
$('#foldAll').addEventListener('click',function(){
  var years=Array.from(new Set(filtered().map(function(i){return i.year})));
  var allOpen=years.length&&years.every(function(y){return ui.open.has(y)});
  ui.open=allOpen?new Set():new Set(years);
  uiSave(); paint();
});

$('#dFoot').addEventListener('click',function(ev){
  if(ev.target.closest('#btnAddPhoto')){ startPhotoPick(ui.detailId); return; }
  if(ev.target.closest('#btnSort')){ ui.sort=true; drawDetail(); return; }
  if(ev.target.closest('#btnSortDone')){ ui.sort=false; ui.confirmDel=null; drawDetail(); return; }
});

$('#btnNew').addEventListener('click',openEditor);
$('#btnSave').addEventListener('click',saveRecord);
$('#btnPickPhoto').addEventListener('click',function(){ drawPickList(); openSheet('#pickSheet'); });
$('#pq').addEventListener('input',drawPickList);
$('#fCat').addEventListener('click',function(ev){
  var b=ev.target.closest('.catbtn'); if(!b) return;
  editor.cat=b.dataset.cat;
  document.querySelectorAll('#fCat .catbtn').forEach(function(x){x.classList.toggle('on',x===b)});
});
$('#fDate').addEventListener('change',function(){
  editor.date=$('#fDate').value;
  $('#fDateKo').textContent=koDate($('#fDate').value);
});
$('#fileEdit').addEventListener('change',function(ev){
  var fs=Array.prototype.slice.call(ev.target.files||[]);
  editor.files=editor.files.concat(fs).slice(0,MAX_FILES);
  drawPicks();
});
$('#filePick').addEventListener('change',function(ev){
  var fs=Array.prototype.slice.call(ev.target.files||[]);
  ev.target.value='';
  onFilesPicked(fs);
});
$('#vClose').addEventListener('click',closeViewer);
$('#vPrev').addEventListener('click',function(){ if(gallery.i>0){gallery.i--;drawViewer();} });
$('#vNext').addEventListener('click',function(){ if(gallery.i<gallery.ids.length-1){gallery.i++;drawViewer();} });

document.addEventListener('keydown',function(ev){
  if(ev.key!=='Escape') return;
  if($('#viewer').classList.contains('open')){ closeViewer(); return; }
  if($('#detailSheet').classList.contains('open')){ closeSheet('#detailSheet'); ui.detailId=null; return; }
  if($('#editSheet').classList.contains('open')){ closeSheet('#editSheet'); return; }
  if($('#pickSheet').classList.contains('open')){ closeSheet('#pickSheet'); return; }
});

/* ── 목회일지 쪽에서 넣은 기록 받아오기 ─────────────── */
function reread(){
  if(busy) return;
  STORE=null;
  var back=0;
  try{ back=mirrorSync(); }catch(e){ console.warn('[yh] 보관본',e); }
  paint();
  if(back) toast('목회일지 쪽 저장으로 사라졌던 기록 '+back+'건을 되살렸습니다.');
  if(ui.detailId&&$('#detailSheet').classList.contains('open')){
    if(findItem(ui.detailId)) drawDetail(); else { closeSheet('#detailSheet'); ui.detailId=null; }
  }
}
window.addEventListener('storage',function(ev){
  if(ev.key===LS||ev.key===null) reread();
});
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='visible') reread();
});
window.addEventListener('focus',function(){ reread(); });
/* 서버에서 내려온 기록이 담기면 바로 화면에 반영한다(church-history-sync.js) */
window.addEventListener('church-history:changed',function(){ reread(); });

/* ── 설치 ─────────────────────────────────────────── */
(function install(){
  var card=$('#installCard'), btn=$('#btnInstall'), state=$('#insState');
  var standalone=window.matchMedia('(display-mode: standalone)').matches
    || window.matchMedia('(display-mode: minimal-ui)').matches
    || window.navigator.standalone===true;
  if(standalone){ card.hidden=true; return; }
  card.hidden=false;

  var ua=navigator.userAgent||'';
  var isIOS=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  var isAndroid=/Android/.test(ua);
  if(isIOS) state.textContent='사파리 공유 버튼 → 「홈 화면에 추가」를 눌러 주세요';
  else if(isAndroid) state.textContent='크롬 ⋮ → 「앱 설치」를 눌러 주세요';

  var deferred=null;
  window.addEventListener('beforeinstallprompt',function(e){
    e.preventDefault();
    deferred=e;
    btn.hidden=false;
  });
  btn.addEventListener('click',function(){
    if(!deferred){ toast('브라우저 메뉴에서 「앱 설치」를 눌러 주세요.'); return; }
    btn.disabled=true;
    deferred.prompt();
    deferred.userChoice.then(function(r){
      deferred=null; btn.disabled=false; btn.hidden=true;
      if(r&&r.outcome==='accepted'){ card.hidden=true; toast('설치했습니다. 홈 화면에서 열어 주세요.'); }
      else { btn.hidden=false; }
    }).catch(function(){ deferred=null; btn.disabled=false; });
  });
  window.addEventListener('appinstalled',function(){
    card.hidden=true;
    toast('홈 화면에 설치했습니다.');
  });
})();

/* ── 시작 ─────────────────────────────────────────── */
(function boot(){
  uiLoad();
  try{
    var v=new URLSearchParams(location.search).get('view');
    if(v&&SCOPES[v]){ ui.scope=v; ui.cat='전체'; ui.open=new Set(); ui.inited=false; }
  }catch(e){}
  try{ mirrorSync(); }catch(e){ console.warn('[yh] 보관본',e); }
  applyScope();
  paint();
  if(!seed().length){
    $('#list').innerHTML='<div class="empty-note">연혁 자료를 불러오지 못했습니다.<br>인터넷이 되는 곳에서 한 번 열어 주세요.</div>';
  }
  if('serviceWorker' in navigator){
    window.addEventListener('load',function(){
      navigator.serviceWorker.register('sw.js').catch(function(e){ console.warn('[yh] sw',e); });
    });
  }
  if(window.CHURCH_HISTORY_SYNC){ try{ window.CHURCH_HISTORY_SYNC.paint(); }catch(e){} }
})();

})();
