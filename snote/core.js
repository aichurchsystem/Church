/* 설교 노트 — core (독립 앱)
   ─ 목회일지(journal/)에서 설교 노트 화면만 떼어 낸 앱의 바탕 스크립트.
   ─ 저장 이름공간은 sn.* 하나뿐이다. 목회일지의 mj.* 키는 읽지도 쓰지도 않는다
     (첫 실행 이관에서만, 같은 주소에 이미 있던 설교 노트를 한 번 복사해 온다 — 지우지 않는다).
   ─ 화면은 하나(#sc-sermons)다. 탭바 없이 설교 노트 안에서만 오간다. */
(function(){
const KEY='sn.v1';
const App={};
window.App=App;
App.VERSION='20261205b';
/* 구매자 기기에서 옛 판 화면이 남지 않게, index.html 의 <meta name="app-version"> 과 맞춘다 */

/* ── 상태 이름 ─────────────────────────────────────────────── */
App.SSTATUS={
  prep:{label:'준비중',color:'#82a9e6'},
  done:{label:'완성',color:'#57ce93'},
  hold:{label:'보류',color:'#e8b04b'}
};

/* ── 날짜·수 ───────────────────────────────────────────────── */
function pad(n){return String(n).padStart(2,'0')}
App.todayKey=function(d){d=d||new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
App.dateObj=function(k){const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
App.addDays=function(k,n){const d=App.dateObj(k);d.setDate(d.getDate()+n);return App.todayKey(d)};
App.DW=['일','월','화','수','목','금','토'];
App.dow=function(k){return App.dateObj(k).getDay()};
App.fmtDate=function(k,withYear){const d=App.dateObj(k);return `${withYear?d.getFullYear()+'년 ':''}${d.getMonth()+1}월 ${d.getDate()}일`};
App.fmtDateLong=function(k){const d=App.dateObj(k);return `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${App.DW[d.getDay()]}요일`};
App.mondayOf=function(k){const d=App.dateObj(k);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return App.todayKey(d)};
App.uid=function(p){return p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)};
App.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))};
App.nl=function(s){return App.esc(s).replace(/\n/g,'<br>')};

/* ── 저장 자료 ─────────────────────────────────────────────────
   nodes: 노트 · 절기 · 붙여넣은 본문 · 칩 · 성구 사전 · 녹음 목록.
   설교 일지(목회일지)의 sermons 같은 다른 앱 자료는 두지 않는다. */
function blank(){
  return {
    v:1,
    snotes:[], snSeasons:[], snBible:{},
    snChipCustom:{aud:[],tag:[]},
    snTopics:{v:'',items:[],recent:[],del:[]},
    recs:[],
    ui:{tab:'sermons', sermonPage:'hub', snoteCat:'sun', snSeason:'', snQ:'', snAllQ:'', snSub:'',
        snAud:[], snTag:[], snMin:[]}
  };
}
let D=null;
App.load=function(){
  try{
    const raw=localStorage.getItem(KEY);
    if(raw){
      const p=JSON.parse(raw);
      D=Object.assign(blank(),p);
      D.ui=Object.assign(blank().ui,p.ui||{});
      if(!Array.isArray(D.snotes))D.snotes=[];
      if(!Array.isArray(D.snSeasons))D.snSeasons=[];
      if(!Array.isArray(D.recs))D.recs=[];
    }else{D=blank()}
  }catch(e){console.warn(e);D=blank()}
  App.D=D;
  D.ui.tab='sermons';
  return D;
};
App.save=function(){
  try{localStorage.setItem(KEY,JSON.stringify(D))}
  catch(e){App.toast('저장 공간이 부족합니다 — 백업을 내려받고 오래된 노트를 정리해 주세요')}
};

/* ── 목회일지에서 한 번만 옮겨 오기 ────────────────────────────
   같은 주소(aichurchsystem.github.io)라 localStorage 를 함께 쓴다. 설교 노트를
   이미 쓰던 기기라면 mj.v1 안의 설교 노트만 sn.v1 으로 한 번 복사한다.
   · 목회일지 기록은 그대로 둔다(지우지 않는다).
   · 새 앱에 이미 노트가 있으면 손대지 않는다(덮어쓰지 않는다).
   · 구매자 기기에는 mj.v1 이 없으므로 아무 일도 일어나지 않는다. */
App.migrate=function(){
  try{
    if(localStorage.getItem('sn.migrated'))return false;
    const raw=localStorage.getItem('mj.v1');
    if(!raw){localStorage.setItem('sn.migrated','1');return false}
    const src=JSON.parse(raw)||{};
    let moved=0;
    if(!(D.snotes||[]).length&&Array.isArray(src.snotes)&&src.snotes.length){
      D.snotes=src.snotes.map(n=>Object.assign({},n));
      moved+=D.snotes.length;
    }
    if(!(D.snSeasons||[]).length&&Array.isArray(src.snSeasons))D.snSeasons=src.snSeasons.map(s=>Object.assign({},s));
    if(typeof src.snBible==='object'&&src.snBible&&!Object.keys(D.snBible||{}).length)D.snBible=JSON.parse(JSON.stringify(src.snBible));
    if(src.snChipCustom&&typeof src.snChipCustom==='object')D.snChipCustom=src.snChipCustom;
    if(src.snTopics&&typeof src.snTopics==='object'&&!(D.snTopics&&(D.snTopics.items||[]).length))D.snTopics=src.snTopics;
    if(Array.isArray(src.recs)&&!(D.recs||[]).length)D.recs=src.recs.map(r=>Object.assign({},r));
    if(src.ui){
      ['snoteCat','snSeason','snSub'].forEach(k=>{if(src.ui[k]!==undefined&&!D.ui[k])D.ui[k]=src.ui[k]});
    }
    /* 읽기 설정·블록 글꼴·정보 칸 펴짐도 함께 (mj.* → sn.*) */
    const pairs=[['mj.snRead','sn.read'],['mj.snPos','sn.pos'],['mj.snbFont','sn.bkFont'],['mj.snbInfo','sn.bkInfo']];
    pairs.forEach(([a,b])=>{try{const v=localStorage.getItem(a);if(v&&!localStorage.getItem(b))localStorage.setItem(b,v)}catch(e){}});
    if(moved){
      /* 저장 공간이 모자라면(설교 노트가 아주 많을 때) 옮기지 않고 그대로 둔다 —
         목회일지 쪽 기록은 손대지 않았으니 잃는 것은 없다. 다음에 열 때 다시 시도한다. */
      try{ localStorage.setItem(KEY,JSON.stringify(D)) }
      catch(e){
        D=blank(); App.D=D;
        setTimeout(function(){
          App.toast('설교 노트가 많아 이 기기 저장 공간에 한 번에 담지 못했습니다. 목회일지의 노트는 그대로 있습니다.');
        },900);
        return false;
      }
    }
    localStorage.setItem('sn.migrated','1');
    return moved>0;
  }catch(e){console.warn('[migrate]',e);try{localStorage.setItem('sn.migrated','1')}catch(_){};return false}
};

/* ── dom helpers ───────────────────────────────────────────── */
App.$=s=>document.querySelector(s);
App.$$=s=>Array.from(document.querySelectorAll(s));
App.toast=function(msg){
  let t=document.getElementById('toast');
  t.textContent=msg;t.classList.add('on');
  clearTimeout(App._tt);App._tt=setTimeout(()=>t.classList.remove('on'),2100);
};
App.sheet=function({title,body,footer}){
  const sc=document.getElementById('scrim');
  sc.innerHTML=`<div class="sheet" role="dialog" aria-modal="true">
    <div class="sheet-h"><h3>${App.esc(title)}</h3><button class="x" data-x aria-label="닫기">✕</button></div>
    <div class="sheet-b">${body||''}</div>
    ${footer?`<div class="sheet-f">${footer}</div>`:''}
  </div>`;
  sc.classList.add('on');
  sc.querySelector('[data-x]').onclick=App.closeSheet;
  sc.onclick=e=>{if(e.target===sc)App.closeSheet()};
  document.body.style.overflow='hidden';
  return sc.querySelector('.sheet');
};
App.closeSheet=function(){
  const sc=document.getElementById('scrim');sc.classList.remove('on');sc.innerHTML='';
  document.body.style.overflow='';
};
App.ask=function(msg,okLabel){
  return new Promise(res=>{
    App.sheet({title:'확인',body:`<p style="margin:0;font-size:14.5px;line-height:1.6">${App.nl(msg)}</p>`,
      footer:`<button class="btn" data-no>취소</button><button class="btn danger" data-yes>${App.esc(okLabel||'삭제')}</button>`});
    document.querySelector('[data-no]').onclick=()=>{App.closeSheet();res(false)};
    document.querySelector('[data-yes]').onclick=()=>{App.closeSheet();res(true)};
  });
};
App.empty=function(title,sub,icon){
  return `<div class="empty">${icon||''}<b>${App.esc(title)}</b><span>${sub||''}</span></div>`;
};
App.download=function(name,text,type){
  const blob=new Blob([text],{type:type||'application/json;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};

/* ── 아이콘 (선 아이콘 몇 개만) ────────────────────────────── */
App.ICON={
  plus:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5.5v13M5.5 12h13"/></svg>',
  mic:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.8" width="6" height="10" rx="3"/><path d="M5.8 11.2a6.2 6.2 0 0 0 12.4 0M12 17.6V21M9 21h6"/></svg>',
  back:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
  check:'<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 6.5"/></svg>'
};
App.icon=function(name){try{return App.ICON[name]||''}catch(e){return ''}};

/* ── 화면 ─────────────────────────────────────────────────── */
/* 이 앱의 화면은 설교 노트 하나다. 다른 앱의 화면 이름이 와도 설교 노트로 돌린다. */
App.SCREEN='sermons';
App.isScreen=function(t){return t===App.SCREEN};
App.go=function(tab){
  if(App.D&&App.D.ui)App.D.ui.tab=App.SCREEN;
  App.$$('.screen').forEach(s=>s.classList.toggle('on',s.id==='sc-'+App.SCREEN));
  document.body.classList.remove('is-home','is-cover','is-admin');
  App.render();
  window.scrollTo({top:0,behavior:'instant'});
};
/* 설교 노트 메인에서는 뒤로 버튼을 흐리게 — 목록·원고 안에서만 쓸 일이 있다 */
App.syncBack=function(){
  var bb=document.getElementById('btnBack');
  if(!bb)return;
  var hub=((App.D&&App.D.ui&&App.D.ui.sermonPage)||'hub')==='hub';
  bb.classList.toggle('off',hub);
  bb.setAttribute('aria-disabled',hub?'true':'false');
};
App.render=function(){
  try{
    if(window.SNOTE&&SNOTE.render)SNOTE.render();
    else throw new Error('설교 노트 스크립트를 불러오지 못했습니다');
    App.syncBack();
  }catch(e){
    console.error('[render]',e);
    const el=document.getElementById('sc-'+App.SCREEN);
    if(el&&!el.innerHTML.trim()){
      el.innerHTML=`<div class="mn-boot"><b>화면을 그리지 못했습니다</b>
        <span>잠시 뒤 다시 열어 주세요. 계속 이러면 앱을 한 번 새로 열면 해결됩니다.</span>
        <div class="mn-boot-b"><button class="btn sm primary" data-action="reload">다시 열기</button></div></div>`;
    }
  }
};

/* ── 이벤트 위임 — 화면을 다시 그려도 핸들러가 사라지지 않는다 ── */
App.ACT={
  tab:()=>App.go(App.SCREEN),
  'sheet-close':()=>App.closeSheet(),
  reload:()=>location.reload(),
  'install-guide':()=>{App.closeSheet();App.installGuide()},
  'install-app':()=>{App.installNow()}
};
document.addEventListener('click',function(e){
  const el=e.target.closest('[data-action]');
  if(!el)return;
  const fn=App.ACT[el.dataset.action];
  if(!fn){console.info('[action] 없음 —',el.dataset.action);return}
  if(el.tagName==='BUTTON'||el.tagName==='A')e.preventDefault();
  try{fn(el)}catch(err){console.error('[action]',el.dataset.action,err)}
});

/* ── 홈 화면에 추가 ───────────────────────────────────────── */
App.standalone=function(){
  return (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||window.navigator.standalone===true;
};
App.installNow=function(){
  const p=window.__snBIP;
  if(!p){App.installGuide();return}
  try{
    p.prompt();
    p.userChoice.then(()=>{window.__snBIP=null;document.getElementById('btnInstall').hidden=true}).catch(()=>{});
  }catch(e){App.installGuide()}
};
App.installGuide=function(){
  App.sheet({title:'홈 화면에 추가',body:`
    <div class="iguide">
      <div class="ig-row"><b>안드로이드 · 크롬</b><span>오른쪽 위 ⋮ 메뉴 → <b>앱 설치</b>(또는 홈 화면에 추가)를 누르면 바탕화면에 아이콘이 생깁니다.</span></div>
      <div class="ig-row"><b>아이폰 · 아이패드 · 사파리</b><span>아래 <b>공유</b> 버튼 → <b>홈 화면에 추가</b> → 추가. 아이콘을 누르면 앱처럼 열립니다.</span></div>
      <div class="ig-row"><b>태블릿 · PC</b><span>크롬 주소창의 <b>설치</b> 아이콘을 누르거나 메뉴에서 앱 설치를 고릅니다.</span></div>
      <p class="muted" style="margin:10px 0 0">같은 주소를 열면 폰·태블릿·PC 어디서나 같은 노트를 씁니다.</p>
    </div>`,footer:`<button class="btn primary" data-action="sheet-close">확인</button>`});
};

/* ── boot ────────────────────────────────────────────────── */
App.init=function(){
  App.load();
  /* 설교 노트 화면이 스스로 다시 그릴 때도 뒤로 버튼 상태를 맞춘다 */
  if(window.SNOTE&&SNOTE.render&&!SNOTE.__wrapped){
    var _r=SNOTE.render;
    SNOTE.render=function(){ _r.apply(this,arguments); App.syncBack() };
    SNOTE.__wrapped=1;
  }
  try{App.migrate()}catch(e){console.warn('[boot] migrate',e)}
  App.go(App.SCREEN);
  const d=new Date();
  const bar=document.getElementById('barDate');
  if(bar)bar.textContent=`${d.getMonth()+1}월 ${d.getDate()}일 ${App.DW[d.getDay()]}요일`;
  document.addEventListener('keydown',e=>{if(e.key==='Escape')App.closeSheet()});
  document.documentElement.classList.add('ready');
  window.__snBooted=true;
};
/* 옛 index.html 이 캐시에 남아 있으면(버전 불일치) 한 번만 새로 연다 */
App.versionCheck=function(){
  try{
    const meta=document.querySelector('meta[name="app-version"]');
    const htmlV=(window.APP_VERSION||(meta&&meta.content)||'').trim();
    if(!htmlV||htmlV===App.VERSION)return false;
    const k='sn.reload.'+App.VERSION;
    if(sessionStorage.getItem(k))return false;
    sessionStorage.setItem(k,'1');
    const q=new URLSearchParams(location.search);
    q.set('v',App.VERSION);q.set('t',Date.now());
    location.replace(location.pathname+'?'+q.toString()+(location.hash||''));
    return true;
  }catch(e){return false}
};
document.addEventListener('DOMContentLoaded',function(){
  if(App.versionCheck())return;
  App.init();
});
})();
