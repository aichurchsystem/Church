/* ◎ 설교 노트 — 예배 종류별 원고 작성 · 설교 현장 낭독 (2026-11-29 목사님 지시)
   "설교 노트를 하나 만들고 싶은데, 내 설교 원고를 집어넣고 그걸 탭에서 확인한 다음에,
    내가 설교 현장에서 설교 원고를 안 가지고 올라가고 거기서 바로 할 수 있는 설교 원고."
    "그걸 전체 설교 페이지에서 내가 선택 가능하게 해 줘. 그래서 원고에는 본문 제목, 대상을, 그리고 본문."
    "본문 내용을 클릭을 하면, 내가 그 원고가 다 보여서 원고를 드래그하면서 설교를 할 수 있게끔."
    "빨간 글씨나 중요한 글씨는 … 아니면 그 글씨만 확대 키울 수 있는 그런 편집 기능도 원고 안에."
    "설교 노트도 메인 페이지를 따로 만들어 줘." / "메인 페이지에는 성경을 표지로 했으면 좋을 것 같아."
    "절기 설교 카테고리는 내가 정하게 해. 설교를 넣을 수 있도록 했으면 좋겠고."

   원칙
   · 새 화면 파일 하나(view-sermon-notes.js)와 스타일 하나(sermon-notes.css)로 끝낸다.
     하단 탭 9개와 다른 화면은 건드리지 않는다 — 「설교」 화면 안에서만 오간다.
   · 자료는 App.D.snotes(노트)·App.D.snSeasons(절기)·App.D.snBible(붙여넣은 개역개정)에 둔다.
     이미 있는 주일설교 163편(App.D.sermons, seed-sermons.js)은 고치지 않고 '사본'을 만들어 쓴다.
   · 없는 본문을 지어내지 않는다. 내장 성경은 공개된 개역한글만 쓰고, 개역개정은 목사님이 붙여넣은 것만.
*/
(function(){
'use strict';

var SN = window.SNOTE = window.SNOTE || {};

/* ── 분류 12가지 (이름·순서를 여기서만 고친다) ───────────────── */
var CATS = [
  {id:'dawn',  name:'새벽 예배',        color:'#e8b04b'},
  {id:'sun',   name:'주일 11시 예배',    color:'#57ce93'},
  {id:'dream', name:'꿈이 있는 예배',    color:'#f08ba8'},
  {id:'staff', name:'화요 간사 예배',    color:'#6fd2d2'},
  {id:'wed',   name:'수요 예배',        color:'#82a9e6'},
  {id:'night', name:'철야 예배',        color:'#b79cff'},
  {id:'focus', name:'G/FOCUS 예배',     color:'#bcd35f'},
  {id:'bible', name:'바이블 컨퍼런스',   color:'#d9a94b'},
  {id:'vision',name:'비전 컨퍼런스',     color:'#8fb6ea'},
  {id:'step',  name:'스텝 예배',        color:'#f0a86b'},
  {id:'ext',   name:'외부 설교',        color:'#9aa8bd'},
  /* 2026-11-29 목사님 지시 — 장례식·결혼식 설교는 형식이 달라 따로 고른다 */
  {id:'funeral', name:'장례식 설교', color:'#a49a92'},
  {id:'wedding', name:'결혼식 설교', color:'#c2a0b4'},
  /* 「축하」는 하위로 권면·축사를 둔다 (목사님 지시) */
  {id:'celebrate', name:'축하', color:'#9bc4b0'},
  {id:'season',name:'절기 설교',        color:'#c9a227'},
  /* 2026-12-11 목사님 지시 — 분류에 「강해 설교」 추가, 그 안에 성경 66권을 하위 항목으로
     ("히브리서 강의를 강해 설교 안에 넣고, 강해 설교 안에다가 항목을 넣으면 안 돼? 소제목을?")
     「히브리서 강의」는 따로 두지 않고 「강해 설교 › 히브리서」로 옮겼다 */
  {id:'expo',  name:'강해 설교',        color:'#c58fd6'},
  /* 2026-12-11 목사님 지시 — 「사업장예배」 폴더 하나 더 (주일·수요·새벽과 별개) */
  {id:'site',  name:'사업장예배',        color:'#7fb2a0'}
];
SN.CATS = CATS;
var CATBY = {}; CATS.forEach(function(c){CATBY[c.id]=c});
SN.CAT = function(id){return CATBY[id]||CATS[0]};

/* ── 예배별 분류 카드 순서 (2026-12-11 목사님 지시 "설교 노트 들어가서도 이렇게")
   카드를 길게 눌러 끌어 옮기면 허브 화면의 자리가 바뀌고, 그 순서를 이 기기에 저장한다. */
var CAT_ORDER_KEY = 'mj.snCatOrder.v1';
/* 「예배별 분류」 접기/펼치기 — 이 기기에 기억한다 ('1'이면 감춤) 2026-12-11 목사님 지시 */
var CAT_HIDE_KEY = 'mj.snCatsHide.v1';
function catsOrdered(){
  try{
    var raw = localStorage.getItem(CAT_ORDER_KEY);
    if(!raw) return CATS;
    var list = JSON.parse(raw)||[], out = [];
    list.forEach(function(id){
      CATS.forEach(function(c){ if(c.id===id && out.indexOf(c)<0) out.push(c) });
    });
    CATS.forEach(function(c){ if(out.indexOf(c)<0) out.push(c) });
    return out.length ? out : CATS;
  }catch(e){ return CATS }
}

/* 하위 항목 — 「축하」 안의 권면·축사 (없는 분류에는 선택 줄이 나오지 않는다) */
/* 강해 설교 — 구약 39권·신약 27권을 하위 항목으로 (2026-12-11 목사님 지시) */
var BOOK_OT = ['창세기','출애굽기','레위기','민수기','신명기','여호수아','사사기','룻기','사무엘상','사무엘하','열왕기상','열왕기하','역대상','역대하','에스라','느헤미야','에스더','욥기','시편','잠언','전도서','아가','이사야','예레미야','예레미야애가','에스겔','다니엘','호세아','요엘','아모스','오바댜','요나','미가','나훔','하박국','스바냐','학개','스가랴','말라기'];
var BOOK_NT = ['마태복음','마가복음','누가복음','요한복음','사도행전','로마서','고린도전서','고린도후서','갈라디아서','에베소서','빌립보서','골로새서','데살로니가전서','데살로니가후서','디모데전서','디모데후서','디도서','빌레몬서','히브리서','야고보서','베드로전서','베드로후서','요한1서','요한2서','요한3서','유다서','요한계시록'];
SN.BOOKS = {ot:BOOK_OT, nt:BOOK_NT};
SN.bookTest = function(name){ return BOOK_NT.indexOf(name)>=0 ? 'nt' : (BOOK_OT.indexOf(name)>=0 ? 'ot' : '') };
var SUBS = {celebrate:['권면','축사'], expo:BOOK_OT.concat(BOOK_NT)};
SN.SUBS = SUBS;

/* ── 대상 대분류 · 핵심 키워드 (2026-11-29 목사님 지시) ─────────────
   "설교를 할 때마다 항목을 선택할 수 있도록 … 추후에 찾을 수 있을 때
    그 키워드를 가지고 찾을 수 있도록" — 편집 화면에서 칩으로 고르고, 목록에서 걸러 본다.
   목록에 없는 값은 직접 더해 기기에 둔다(d.snChipCustom). */
var AUD_BASE = ['중고등부','주일학교','남전도회','여전도회','성인','청소년','청년'];
var TAG_BASE = ['헌신','비전','결단','축복','권면','위로','상담','강의','헌신 예배'];
/* 설교 시간 — 10분부터 120분까지 (목사님 지시) */
var MIN_PRESET = [10,15,20,25,30,40,45,50,60,75,90,100,120];
SN.AUD_BASE = AUD_BASE; SN.TAG_BASE = TAG_BASE; SN.MIN_PRESET = MIN_PRESET;

var SEED_V = '20261129a';          /* 163편 사본을 심은 표시 */
var NOTE_SEED_DATE = '2026-11-29T00:00:00.000Z';

/* ── 「설교 준비」 통합 (2026-11-29 목사님 지시) ─────────────────────
   "이게 복잡하니까 이걸 그냥 합칠 수 없어?" — 「설교 준비」와 「설교 노트」를
   한 화면(이 파일)으로 합쳤다. 이제 노트 한 편이 곧 설교 한 편이다.
   · 노트(D.snotes)가 설교 날짜·시간·장소·상태(date·time·place·status)를 함께 가진다.
   · 예배 일지가 읽는 D.sermons(163편)는 그대로 두고, 노트와 sermonId 로 잇는다.
   · 어느 쪽에서 고쳐도 다른 쪽에 함께 반영된다(같은 설교를 두 번 적지 않게).
   · 통합 전 자료는 기기에 그대로 남겨 두고(SN.restorePreMerge) 되돌릴 수 있다. */
var MERGE_V = '20261129m1';
var MERGE_BK = 'mj.snoteMergeBackup';        /* 통합 직전 sermons·snotes 사본 */
var CAT2THEME = {dawn:'dawn',sun:'sun',dream:'dream',staff:'staff',wed:'wed',night:'night',
  focus:'focus',ext:'ext',bible:'ext',vision:'ext',step:'ext',funeral:'ext',wedding:'ext',celebrate:'ext',season:'ext',expo:'ext',site:'ext'};
var THEME2CAT = {dawn:'dawn',sun:'sun',dream:'dream',staff:'staff',wed:'wed',night:'night',focus:'focus',ext:'ext'};
var SLOT_IDS = {dawn:1,sun:1,wed:1,night:1,staff:1,focus:1};

/* ── 상태 ─────────────────────────────────────────────────── */
function D(){return App.D}
function ensure(){
  var d = App.D; if(!d) return null;
  if(!Array.isArray(d.snotes)) d.snotes = [];
  if(!Array.isArray(d.snSeasons)) d.snSeasons = [];
  if(!d.snBible || typeof d.snBible!=='object') d.snBible = {};
  d.ui = d.ui || {};
  if(!CATBY[d.ui.snoteCat]) d.ui.snoteCat = 'sun';
  /* 「설교」 탭을 누르면 곧바로 설교 노트 허브가 뜬다 — 설교 준비 화면은 없앴다 */
  if(['hub','list','diary','struct'].indexOf(d.ui.sermonPage) < 0) d.ui.sermonPage = 'hub';
  if(!d.ui.snSeason) d.ui.snSeason = '';
  if(!d.ui.snQ) d.ui.snQ = '';
  return d;
}
function today(){return App.todayKey()}
function pad(n){return String(n).padStart(2,'0')}
function esc(s){return App.esc(s)}
function uid(p){return App.uid(p||'sn')}

/* 노트 하나의 빈 골격 — 항목 순서: 제목·대상·본문 구절·빅 아이디어·핵심 문장·성경 말씀·본문 */
function newRec(cat, preset){
  var r = {id:uid('sn'), cat:cat||'sun', date:today(), time:'', place:'', status:'prep',
    theme:'', title:'', audience:'', audiences:[], tags:[], minutes:null, sub:'', passage:'',
    big:'', key:'', scripture:'', body:'', seasons:[], ref:'', created:new Date().toISOString(), updatedAt:''};
  r.theme = themeOfCat(r.cat);
  if(preset) Object.assign(r,preset);
  return r;
}

/* ── 대상 · 핵심 키워드 · 설교 시간 (2026-11-29 목사님 지시) ──────────
   목록에 없는 값은 목사님이 직접 더해 기기에 두고, 다음에도 칩으로 나온다. */
function customChips(kind){
  var d = ensure(); if(!d) return [];
  if(!d.snChipCustom || typeof d.snChipCustom !== 'object') d.snChipCustom = {aud:[], tag:[]};
  var key = kind === 'tag' ? 'tag' : 'aud';
  if(!Array.isArray(d.snChipCustom[key])) d.snChipCustom[key] = [];
  return d.snChipCustom[key];
}
function chipList(kind, extra){
  var base = (kind === 'tag' ? TAG_BASE : AUD_BASE).slice();
  customChips(kind).forEach(function(v){ if(v && base.indexOf(v) < 0) base.push(v) });
  (extra || []).forEach(function(v){ if(v && base.indexOf(v) < 0) base.push(v) });
  return base;
}
function splitTokens(s){
  return String(s || '').split(/[,·\/、]/).map(function(x){ return x.trim() }).filter(Boolean);
}
/* 기존 노트의 audience 문자열은 지우지 않고 배열과 함께 보여 준다 */
function audOfNote(n){
  var out = (n && Array.isArray(n.audiences)) ? n.audiences.slice() : [];
  splitTokens(n && n.audience).forEach(function(t){ if(out.indexOf(t) < 0) out.push(t) });
  return out;
}
function tagsOfNote(n){ return (n && Array.isArray(n.tags)) ? n.tags.slice() : [] }
function minOf(n){ var v = +(n && n.minutes); return (v >= 10 && v <= 120) ? Math.round(v) : 0 }
function minText(v){ return v ? v + '분' : '' }
function field(n,k){return String((n&&n[k])||'')}

/* ── 163편 사본 심기 (처음 한 번만) ─────────────────────────── */
function seed(){
  var d = ensure(); if(!d) return;
  var flag=''; try{flag = localStorage.getItem('mj.seedSNotes')||''}catch(e){}
  if(flag === SEED_V) return;
  var src = window.SEED_SUN_SERMONS || [];
  var haveRef = {}, haveId = {};
  d.snotes.forEach(function(n){ if(n&&n.ref) haveRef[n.ref]=1; if(n&&n.id) haveId[n.id]=1; });
  var byName = {};
  d.snSeasons.forEach(function(s){ if(s&&s.name) byName[s.name]=s; });
  var added = 0;
  src.forEach(function(x){
    if(!x || !x.date) return;
    var ref = 'ssun_' + String(x.date).replace(/-/g,'');
    if(haveRef[ref]) return;
    var rec = newRec('sun', {
      id: haveId['sn_'+ref] ? uid('sn') : 'sn_'+ref,
      ref: ref, date: x.date, title: x.title||'', passage: x.passage||'',
      created: NOTE_SEED_DATE
    });
    if(x.preacher) rec.preacher = x.preacher;
    if(x.youtubeId) rec.youtubeId = x.youtubeId;
    if(x.season){
      var s = byName[x.season];
      if(!s){ s = {id:'ss_'+String(x.season).replace(/\s+/g,''), name:x.season, created:NOTE_SEED_DATE}; d.snSeasons.push(s); byName[x.season]=s; }
      rec.seasons = [s.id];
    }
    d.snotes.push(rec); haveRef[ref]=1; added++;
  });
  try{ localStorage.setItem('mj.seedSNotes', SEED_V) }catch(e){}
  if(added) try{ App.save() }catch(e){}
}

/* ── 분류 ↔ 예배 테마 ──────────────────────────────────────── */
function catOfTheme(t){ return THEME2CAT[t] || 'ext' }
function themeOfCat(c){ return CAT2THEME[c] || 'ext' }

/* ── 통합 전 자료 보관 · 되돌리기 ───────────────────────────────
   처음 한 번만, 통합하기 전의 D.sermons·D.snotes·D.snSeasons 를 통째로 뜨다.
   기기 저장 공간(5MB) 안에서 넉넉한 크기(150KB 남짓)이고, 실패해도 통합은 계속한다. */
function saveMergeBackup(d){
  try{
    var raw = localStorage.getItem(MERGE_BK);
    if(raw){ var old = JSON.parse(raw); if(old && old.at) return old.at }
  }catch(e){}
  var pack = {at:new Date().toISOString(), v:MERGE_V,
    sermons:(d.sermons||[]).map(function(s){ return Object.assign({}, s) }),
    snotes:(d.snotes||[]).map(function(n){ return Object.assign({}, n) }),
    seasons:(d.snSeasons||[]).map(function(s){ return Object.assign({}, s) }),
    sermonCount:(d.sermons||[]).length, noteCount:(d.snotes||[]).length};
  try{ localStorage.setItem(MERGE_BK, JSON.stringify(pack)) }catch(e){ console.warn('[snote] 통합 전 보관', e) }
  return pack.at;
}
SN.mergeBackupInfo = function(){
  try{
    var p = JSON.parse(localStorage.getItem(MERGE_BK)||'null');
    if(!p || !p.at) return null;
    return {at:p.at, sermons:(p.sermons||[]).length, notes:(p.snotes||[]).length};
  }catch(e){ return null }
};

/* ── 설교 기록 → 노트 하나 ─────────────────────────────────── */
function seasonIdByName(name){
  var d = ensure();
  if(!name) return '';
  var hit = (d.snSeasons||[]).filter(function(s){ return s && s.name === name })[0];
  if(hit) return hit.id;
  var rec = {id:'ss_'+String(name).replace(/\s+/g,''), name:name, created:NOTE_SEED_DATE};
  d.snSeasons.push(rec);
  return rec.id;
}
function noteFromSermon(s){
  var n = newRec(catOfTheme(s.theme), {});
  n.id = 'sn_' + String(s.id||uid()).replace(/[^a-zA-Z0-9_]/g,'_') + '_m';
  n.date = s.date || '';
  n.time = s.time || '';
  n.place = s.place || '';
  n.status = s.status || 'prep';
  n.title = s.title || '';
  n.passage = s.passage || '';
  n.audience = s.audience || '';
  n.theme = s.theme || themeOfCat(n.cat);
  n.sermonId = s.id;
  n.ref = s.id;
  n.refs = s.refs || '';
  if(s.outline) n.outline = s.outline;
  ['preacher','youtube','youtubeId'].forEach(function(k){ if(s[k]) n[k] = s[k] });
  if(s.season){ var sid = seasonIdByName(s.season); if(sid) n.seasons = [sid] }
  n.created = s.created || n.created;
  return n;
}
/* 빈 칸만 설교 기록에서 채운다 — 목사님이 노트에 적은 값은 덮지 않는다 */
function linkNote(n, s){
  if(!n || !s) return;
  n.sermonId = s.id;
  if(!n.ref) n.ref = s.id;
  if(!n.theme) n.theme = s.theme || themeOfCat(n.cat);
  if(!n.status) n.status = s.status || 'prep';
  if(!n.time && s.time) n.time = s.time;
  if(!n.place && s.place) n.place = s.place;
  if(!n.date && s.date) n.date = s.date;
}

/* ── 통합 (한 번만) ─────────────────────────────────────────── */
function mergeNotes(){
  var d = ensure(); if(!d) return false;
  if(d.snMerge === 'skip' || d.snMerge === MERGE_V) return false;
  saveMergeBackup(d);
  var byId = {}, bySid = {}, byRef = {};
  (d.snotes||[]).forEach(function(n){
    if(!n) return;
    if(n.id) byId[n.id] = n;
    if(n.sermonId) bySid[n.sermonId] = n;
    /* 「설교 노트」가 처음에 심은 163편은 ref('ssun_20221127')로 설교 기록과 짝이 된다 */
    if(n.ref) byRef[n.ref] = n;
  });
  var made = 0, filled = 0;
  (d.sermons||[]).forEach(function(s){
    if(!s || !s.id) return;
    var n = bySid[s.id] || byId[s.id] || byRef[s.id];
    if(!n){
      n = noteFromSermon(s);
      d.snotes.push(n); bySid[s.id] = n; byId[n.id] = n; made++;
      return;
    }
    if(!n.status || !n.time || !n.place || !n.theme || !n.sermonId) filled++;
    /* 처음 잇는 노트(status·sermonId 가 없던 것)는 설교 기록의 값을 그대로 가져온다.
       163편은 예전 화면에서 모두 '완성'이었으므로 통계도 그대로 유지된다. */
    if(!n.sermonId && s.status) n.status = s.status;
    linkNote(n, s);
  });
  d.snMerge = MERGE_V;
  try{ App.save() }catch(e){}
  if(made || filled) console.info('[snote] 통합 — 새 노트 '+made+'편 · 설교 기록으로 채움 '+filled+'편');
  return true;
}
SN.merge = mergeNotes;

/* ── 노트 → 설교 기록 (예배 일지·D-day가 같은 값을 보게) ────── */
function sermonOfNote(n){
  var d = ensure(); if(!n) return null;
  var hit = (d.sermons||[]).filter(function(x){ return x && (x.id === n.sermonId || x.id === n.ref) })[0];
  if(hit && !n.sermonId) n.sermonId = hit.id;
  return hit || null;
}
function pushToSermon(n){
  var d = ensure(); if(!n) return null;
  var theme = n.theme || themeOfCat(n.cat);
  var s = sermonOfNote(n);
  if(!s){
    if(!n.date) return null;          /* 날짜가 없으면 예배 일지에 놓을 자리가 없다 */
    s = {id:uid('s'), theme:theme, slot:SLOT_IDS[theme] ? theme : '', date:n.date,
      title:n.title||'', passage:n.passage||'', place:n.place||'', audience:n.audience||'',
      time:n.time||'', status:n.status||'prep', refs:n.refs||'',
      outline:n.outline||{intro:'',points:[{t:'',b:''},{t:'',b:''},{t:'',b:''}],apply:''},
      created:new Date().toISOString()};
    if(n.preacher) s.preacher = n.preacher;
    if(n.youtubeId){ s.youtubeId = n.youtubeId; s.youtube = 'https://youtu.be/'+n.youtubeId }
    d.sermons.push(s);
    n.sermonId = s.id;
    return s;
  }
  s.theme = theme;
  if(SLOT_IDS[theme]) s.slot = theme;
  ['title','passage','date','time','place','audience','status'].forEach(function(k){
    if(n[k] !== undefined && s[k] !== n[k]) s[k] = n[k];
  });
  if(!s.outline && n.outline) s.outline = n.outline;
  return s;
}
SN.pushToSermon = pushToSermon;

/* ── 설교 기록 → 노트 (예배 일지에서 고쳤을 때) ─────────────── */
SN.fromSermon = function(s){
  if(!s || !s.id) return null;
  var d = ensure();
  var n = (d.snotes||[]).filter(function(x){ return x && (x.sermonId === s.id || x.id === s.id) })[0];
  if(!n){ n = noteFromSermon(s); d.snotes.push(n); }
  if(s.title) n.title = s.title;
  if(s.passage !== undefined && s.passage !== '') n.passage = s.passage;
  if(s.date) n.date = s.date;
  if(s.time !== undefined) n.time = s.time || '';
  if(s.place !== undefined) n.place = s.place || '';
  if(s.audience !== undefined) n.audience = s.audience || '';
  if(s.status) n.status = s.status;
  if(s.theme){ n.theme = s.theme; if(n.cat !== 'season') n.cat = catOfTheme(s.theme) }
  n.sermonId = s.id;
  if(!n.ref) n.ref = s.id;
  if(n.seasons && !n.seasons.length && s.season){
    var sid = seasonIdByName(s.season); if(sid) n.seasons = [sid];
  }
  n.updatedAt = new Date().toISOString();
  try{ App.save() }catch(e){}
  return n;
};

/* 예배 일지에서 설교 기록을 지웠을 때 — 노트도 함께 */
SN.dropSermon = function(id){
  var d = ensure(); if(!d || !id) return;
  d.snotes = (d.snotes||[]).filter(function(n){ return n && n.sermonId !== id && n.ref !== id });
  try{ App.save() }catch(e){}
};

/* ── 정렬·조회 ─────────────────────────────────────────────── */
function byDateDesc(a,b){
  var da = a.date||'', db = b.date||'';
  if(da !== db) return db.localeCompare(da);
  return String(b.created||'').localeCompare(String(a.created||''));
}
function notesOf(cat){
  var d = ensure();
  if(cat === 'season') return d.snotes.filter(function(n){return (n.seasons||[]).length}).sort(byDateDesc);
  return d.snotes.filter(function(n){return (n.cat||'sun') === cat}).sort(byDateDesc);
}
function countOf(cat){
  try{
    var list = notesOf(cat);
    if(cat !== 'dawn') return list.length;
    /* 새벽 예배 편수 (2026-12-09 목사님 지시) — 「새벽 예배」 칸이 0편으로 보이던 문제.
       목사님이 쓴 노트(D.snotes)만 세면 0이 되는데, 새벽 설교문 70편은 매일성경 본문
       (seed-verses.js → dawnVerses() 의 sermon)에 들어 있다. 둘을 날짜로 겹치지 않게 합쳐 센다. */
    var have = {}, n = 0;
    list.forEach(function(x){ if(x && x.date) have[x.date] = 1; n++ });
    dawnVerses().forEach(function(v){
      if(!v || !String(v.sermon || '').trim()) return;
      if(v.date && have[v.date]) return;          /* 같은 날짜의 노트가 있으면 한 편으로 */
      if(v.date) have[v.date] = 1;
      n++;
    });
    return n;
  }catch(e){ return 0 }
}
function findNote(id){
  var d = ensure();
  return (d.snotes||[]).filter(function(n){return n.id===id})[0] || null;
}
function recentNotes(n){
  var d = ensure();
  var list = d.snotes.slice().sort(function(a,b){
    var ua = a.updatedAt || '', ub = b.updatedAt || '';
    if(ua !== ub) return ub.localeCompare(ua);
    return byDateDesc(a,b);
  });
  return list.slice(0, n||4);
}
function seasonOf(id){
  var d = ensure();
  return (d.snSeasons||[]).filter(function(s){return s.id===id})[0] || null;
}
function seasonName(id){ var s=seasonOf(id); return s ? s.name : ''; }
function hasBody(n){
  if(!n) return false;
  if(Array.isArray(n.blocks) && n.blocks.length){
    return n.blocks.some(function(b){
      /* 기본 구조 골격(소제목)만 있는 새 노트는 「원고 비어 있음」으로 본다 */
      if(!b || !b.type || b.tpl) return false;
      if(b.type === 'hr') return true;
      if(b.type === 'scr') return !!(b.ref || String(b.text||'').replace(/<[^>]*>/g,'').trim());
      return !!String(b.text||'').replace(/<[^>]*>/g,'').trim();
    });
  }
  return !!String(n.body||'').replace(/<[^>]*>/g,'').trim();
}

/* ── 「히브리서 강의」 → 「강해 설교 › 히브리서」 (2026-12-11 목사님 지시) ─────
   "히브리서 강의를 강해 설교 안에 넣고" — 분류에서 heb 를 없앴으므로, 예전 기기에 아직
   cat:'heb' 으로 남아 있는 노트도 서버를 기다리지 않고 바로 강해 설교로 읽게 한다.
   (여러 번 불려도 같은 결과라 안전하다. 바뀔 때만 기기에 저장한다.) */
function migrateHeb(){
  var d = ensure(); if(!d) return 0;
  var ch = 0;
  (d.snotes||[]).forEach(function(n){
    if(!n || n.cat !== 'heb') return;
    n.cat = 'expo';
    if(!n.sub) n.sub = '히브리서';
    if(!n.theme) n.theme = 'ext';
    ch++;
  });
  if(ch) try{ App.save() }catch(e){}
  return ch;
}
SN.migrateHeb = migrateHeb;

/* ══════════════════════════════════════════════════════════
   화면 — 설교 화면 안의 「설교 노트」 구역 / 허브 / 분류 목록
   ══════════════════════════════════════════════════════════ */

/* 설교 화면(기존)에 끼우는 구역 */
SN.sectionHTML = function(){
  var d = ensure(); if(!d) return '';
  try{
    return '<section class="sn-sec">'
      + '<div class="sn-sec-h">'
        + '<span class="tt">설교 노트<i>원고를 쓰고 그 자리에서 읽기</i></span>'
        + '<button class="go" type="button" data-action="sn-hub">메인 ›</button>'
      + '</div>'
      + '<div class="sn-cats">' + CATS.map(function(c){
          var n = countOf(c.id);
          return '<button class="sn-cat'+(d.ui.snoteCat===c.id?' sel':'')+'" type="button" style="--c:'+c.color+'" data-action="sn-cat" data-cat="'+c.id+'">'
            + '<span class="dt"></span><b>'+esc(c.name)+'</b><em>'+(n||'')+'</em></button>';
        }).join('') + '</div>'
    + '</section>';
  }catch(e){ console.warn('[snote] section', e); return '' }
};

/* 설교 화면에서 분기를 맡는 함수 */
SN.render = function(){
  var d = ensure(); if(!d) return;
  try{ migrateHeb() }catch(e){ console.warn('[snote] 히브리서 옮김', e) }
  try{ seed() }catch(e){ console.warn('[snote] seed', e) }
  try{ mergeNotes() }catch(e){ console.warn('[snote] merge', e) }
  if(d.ui.sermonPage === 'struct') return renderStruct();
  if(d.ui.sermonPage === 'hub') return renderHub();
  return renderList();
};

/* ── 다음 설교 · D-day ─────────────────────────────────────── */
function nextOf(catId){
  var t = today(), best = null;
  notesOf(catId).forEach(function(n){
    if(!n || !n.date || n.date < t) return;
    if(!best || n.date < best.date || (n.date === best.date && String(n.time||'') < String(best.time||''))) best = n;
  });
  return best;
}
function ddText(k){
  if(!k) return '미정';
  var t = today();
  if(k === t) return '오늘';
  var n = Math.round((App.dateObj(k) - App.dateObj(t)) / 86400000);
  return n > 0 ? 'D-' + n : 'D+' + (-n);
}
function whenText(n){
  if(!n) return '';
  var out = [];
  if(n.date) out.push(App.fmtDate(n.date) + ' (' + App.DW[App.dow(n.date)] + ')');
  if(n.time) out.push(n.time);
  return out.join(' · ');
}

function hubSearchHTML(q){
  var d = ensure();
  var v = String(q || '').trim().toLowerCase();
  if(!v) return '';
  var hit = (d.snotes||[]).filter(function(n){ return noteSearchText(n).toLowerCase().indexOf(v) >= 0 })
    .sort(byDateDesc).slice(0, 40);
  if(!hit.length) return App.empty('찾는 설교가 없습니다', '제목·대상·키워드·설교 시간·본문으로 찾습니다.');
  return '<div class="sn-hq-n">'+hit.length+'편</div>' + hit.map(function(n){ return noteCard(n, true) }).join('');
}

function renderHub(){
  var d = ensure();
  var el = document.getElementById('sc-sermons'); if(!el) return;
  try{ if(window.JOURNAL_SYNC)JOURNAL_SYNC.paint() }catch(e){}
  var rec = recentNotes(4);
  var html = ''
    + '<div class="sn-hubbar">'
      + '<button class="sn-back" type="button" data-action="sj-page">예배 일지</button>'
      + '<button class="sn-back" type="button" data-action="sn-bible">본문 검색</button>'
      + '<button class="sn-back" type="button" data-action="sn-topic">성구 사전</button>'
      + '<button class="sn-back" type="button" data-action="sn-backup">백업</button>'
      + '<span class="pb">' + (d.snotes.length) + '편</span>'
    + '</div>'
    + '<div class="sn-hero">'
      + '<img src="assets/sermon-notes-cover.webp" alt="가죽 성경 표지" loading="eager">'
      + '<div class="tt"><span class="kick">SERMON NOTES</span><h2>설교 노트</h2>'
        + '<span class="sub">박재용 목사 · 설교 준비부터 현장 낭독까지 한 곳에서</span></div>'
      + '<span class="rule"></span>'
    + '</div>'
    /* 설교 기본 구조 — 여섯 단계 안내로 가는 한 줄 (2026-12-11 목사님 지시) */
    + '<button class="sn-structrow" type="button" data-action="sn-struct">'
      + '<span class="n">6</span>'
      + '<span class="tx"><b>설교 기본 구조</b><i>단락 → 대지 → FCF → 그리스도 연결, 여섯 단계</i></span>'
      + '<span class="go">보기 ›</span>'
    + '</button>'
    /* 서버 저장 상태 — 폰에서 쓴 설교문이 태블릿·PC 에도 맞춰지는지 (journal-sync.js 가 글자를 채운다) */
    + '<div class="sn-syncrow"><span data-jsync data-state="idle"></span></div>'
    /* 전체 찾기 — 대상·키워드·시간·제목으로 모든 분류에서 찾는다 */
    + '<input class="sn-search" id="snHubQ" type="search" placeholder="대상 · 키워드 · 설교 시간으로 전체 찾기" value="'+esc(d.ui.snAllQ||'')+'">'
    + '<div id="snHubRest">';

  /* 최근에 쓴 노트 */
  if(rec.length){
    html += '<div class="sn-h2">최근 노트</div><div class="sn-recent">';
    rec.forEach(function(n){
      var c = SN.CAT(n.cat);
      html += '<button class="sn-rrow" type="button" data-action="sn-open" data-id="'+n.id+'">'
        + '<span class="lb" style="color:'+c.color+'">'+esc(shortCat(n))+'</span>'
        + '<span class="tx"><b>'+esc(field(n,'title')||'제목 없음')+'</b>'
          + '<i>'+esc((n.date?whenText(n):'') + (audOfNote(n).length?' · '+audOfNote(n).join(', '):''))+(hasBody(n)?'':' · 원고 비어 있음')+'</i></span>'
        + '<span class="ps">'+esc(field(n,'passage'))+'</span>'
      + '</button>';
    });
    html += '</div>';
  }

  /* 분류 · 편수 · 다음 설교 D-day를 함께 — 제목 줄에 「감추기」 버튼 (2026-12-11 목사님 지시)
     "대제목이 최근 노트, 그다음에 예배별 분류, 그리고 예배별 분류는 감추는 버튼." */
  var catsHidden = false;
  try{ catsHidden = localStorage.getItem(CAT_HIDE_KEY) === '1' }catch(e){}
  html += '<div class="sn-h2">예배별 분류 <span class="more">'+CATS.length+'가지</span>'
    + '<button class="sn-fold'+(catsHidden?' off':'')+'" type="button" data-action="sn-cats-fold">'
      + (catsHidden ? '보기' : '감추기') + '</button></div>'
    + '<div class="sn-grid"'+(catsHidden?' hidden':'')+'>';
  catsOrdered().forEach(function(c){
    var n = countOf(c.id);
    var nx = nextOf(c.id);
    html += '<button class="sn-gcard" type="button" style="--c:'+c.color+'" data-action="sn-cat" data-cat="'+c.id+'">'
      + '<span class="dot"></span>'
      + '<span class="nm">'+esc(c.name)+'</span>'
      + '<span class="ft"><span class="ct"><b>'+n+'</b>편</span>'
        + (nx ? '<span class="dd">다음 '+ddText(nx.date)+'</span>' : '')
      + '</span>'
    + '</button>';
  });
  html += '</div>';

  /* ── 강해 설교 — 구약 39권 · 신약 27권에서 책을 골라 들어간다 (2026-12-11 목사님 지시)
     "그 세 번째 항목에다가 강해 설교, 한 다음에 누르면 구약 39권, 신약 27권 해가지고,
      그 권수를 다 만들어 줘. 그럼 거기 안에서 내가 강해 설교를 찾아가게."
     · 고른 범위는 d.ui.snHubTest('' 또는 'ot'/'nt')에 두어 다시 들어와도 유지된다.
     · 책마다 그 책의 강해 설교 편수를 함께 보여 주고, 0편인 책도 흐리게 두어 목록에 남긴다. */
  var hbTest = (d.ui.snHubTest === 'ot' || d.ui.snHubTest === 'nt') ? d.ui.snHubTest : '';
  var hbBooks = hbTest ? SN.BOOKS[hbTest] : SN.BOOKS.ot.concat(SN.BOOKS.nt);
  var hbCnt = {};
  (d.snotes||[]).forEach(function(n){
    if(n && n.cat === 'expo' && n.sub) hbCnt[n.sub] = (hbCnt[n.sub]||0) + 1;
  });
  var hbLabel = hbTest === 'ot' ? '구약 39권' : (hbTest === 'nt' ? '신약 27권' : '전체 66권');
  var hbBtn = function(k, label){
    return '<button class="sn-sub'+(hbTest===k?' sel':'')+'" type="button" data-action="sn-expo-test" data-v="'+k+'">'+label+'</button>';
  };
  html += '<div class="sn-h2 sn-h2-expo">강해 설교 <span class="more">'+hbLabel+'</span></div>'
    + '<div class="sn-subs">' + hbBtn('', '전체') + hbBtn('ot', '구약 39권') + hbBtn('nt', '신약 27권') + '</div>'
    + '<div class="sn-bgrid">'
      + hbBooks.map(function(b){
          var bn = hbCnt[b] || 0;
          return '<button class="sn-bcard'+(bn?'':' zero')+'" type="button" data-action="sn-expo-book" data-book="'+esc(b)+'">'
            + '<span class="nm">'+esc(b)+'</span>'
            + '<span class="ct">'+bn+'편</span>'
          + '</button>';
        }).join('')
    + '</div>';

  html += '<div class="sn-newwrap">'
    + '<button class="sn-newbtn" type="button" data-action="sn-new" data-cat="'+d.ui.snoteCat+'">'
      + App.icon('plus') + ' 새 노트 쓰기</button>'
    + '</div>';

  html += '</div>';
  html += '<div class="sn-notes" id="snHubAll"'+(d.ui.snAllQ ? '' : ' hidden')+'>'+hubSearchHTML(d.ui.snAllQ)+'</div>';

  el.innerHTML = html;

  var q = document.getElementById('snHubQ');
  if(q){
    var apply = function(){
      var v = q.value.trim();
      d.ui.snAllQ = q.value;
      var box = document.getElementById('snHubAll');
      var rest = document.getElementById('snHubRest');
      if(box){ box.innerHTML = hubSearchHTML(v); box.hidden = !v }
      if(rest) rest.style.display = v ? 'none' : '';
    };
    q.addEventListener('input', apply);
    if(q.value) apply();
  }

  /* 분류 카드 순서 바꾸기 — 길게 눌러 끌기 (감춘 상태에서는 걸지 않는다) */
  try{
    var grid = el.querySelector('.sn-grid');
    if(grid && !grid.hidden && App.dragOrder){
      App.dragOrder(grid, '.sn-gcard[data-cat]', 'cat', function(list){
        try{ localStorage.setItem(CAT_ORDER_KEY, JSON.stringify(list)) }catch(e){}
      });
    }
  }catch(e){ console.warn('[snote] 카드 순서', e) }
}

function shortCat(n){
  var c = SN.CAT(n.cat);
  if(c.id === 'sun') return '주일 11시';
  if(c.id === 'staff') return '화요 간사';
  if(c.id === 'focus') return 'G/FOCUS';
  if(c.id === 'season') return '절기';
  return c.name.replace(/\s*예배$/, '');
}

/* ── 새벽 예배 본문·묵상 (2026-12-09 목사님 지시) ─────────────────
   "「새벽 예배」 칸을 눌러도 아무것도 안 나온다 — 이거 다 뜨게 하고."
   매일성경 본문·묵상(seed-verses.js → App.D.verses)을 「새벽 예배」 칸 맨 위에
   날짜별로 전부 보여 준다. 오늘을 맨 위에 크게, 그 아래 «지난 본문», 그 아래 «앞으로».
   · 본문·묵상 자료는 읽기만 한다 — 새로 쓰거나 고치지 않는다.
   · 지난것도 접지 않는다(목사님 지시). 대신 위의 바로가기로 오늘·지난·앞으로·원고로 건너뛴다.
   · 목사님이 쓴 새벽예배 설교 원고 목록은 이 묶음 아래에 그대로 이어진다. */
function dawnVerses(){
  var d = ensure(); if(!d) return [];
  var arr = Array.isArray(d.verses) ? d.verses : [];
  if(!arr.length && window.SEED_VERSES) arr = window.SEED_VERSES;   /* 심기 전 첫 화면 */
  return arr.filter(function(v){ return v && v.date && v.passage });
}
function dvDayText(k){
  var o = App.dateObj(k), t = App.dateObj(today());
  return (o.getFullYear() !== t.getFullYear() ? o.getFullYear() + '년 ' : '')
    + (o.getMonth()+1) + '월 ' + o.getDate() + '일 (' + App.DW[o.getDay()] + ')';
}
/* 본문 한 날 — ① 날짜 ② 본문 구절 ③ 개역개정 전문(gae) ④ 묵상(배경·묵상) ⑤ 설교문(sermon)
   · gae·sermon 은 다른 작업이 seed-verses.js 에 채워 주는 필드다. 없으면 그 줄만 빠진다.
   · 오늘은 개역개정 본문을 펼쳐 두고, 다른 날짜는 「본문 전문 보기」로 펴게 한다.
   · 설교문은 폰에서 길어 늘 접어 두고 「설교문 보기」로 펴게 한다. */
function dvItem(v, cls){
  var isOn = cls === 'on';
  var note = String(v.note || '').trim();
  var gae = String(v.gae || '').trim();
  var sermon = String(v.sermon || '').trim();
  var stitle = String(v.title || '').trim();

  var body = '';
  if(note){
    body = note.split(/\r?\n/).map(function(line){
      return esc(line).replace(/^(배경|묵상)\s*·\s*/, function(m, k){ return '<b>' + k + ' ·</b> ' });
    }).join('<br>');
  }

  /* 개역개정 — 절마다 한 줄, "1 야곱의 집이여…" 의 절 번호를 앞에 따로 세운다 */
  var gaeHTML = '';
  if(gae){
    gaeHTML = gae.split(/\r?\n/).map(function(line){
      var t = line.trim(); if(!t) return '';
      var m = t.match(/^(\d+)\s+([\s\S]+)$/);
      return '<div class="gv">'
        + (m ? '<b>' + esc(m[1]) + '</b><span>' + esc(m[2]) + '</span>'
             : '<span>' + esc(t) + '</span>')
      + '</div>';
    }).join('');
  }

  /* 설교문 — '### 소제목' 줄은 소제목, 나머지는 문단 (마크다운 렌더러를 쓰지 않는다) */
  var serHTML = '';
  if(sermon){
    serHTML = sermon.split(/\r?\n/).map(function(line){
      var t = line.trim(); if(!t) return '';
      if(t.indexOf('### ') === 0) return '<div class="sh">' + esc(t.slice(4).trim()) + '</div>';
      if(t.indexOf('## ') === 0) return '<div class="sh">' + esc(t.slice(3).trim()) + '</div>';
      if(t.indexOf('# ') === 0) return '<div class="sh">' + esc(t.slice(2).trim()) + '</div>';
      return '<p class="sp">' + esc(t) + '</p>';
    }).join('');
  }

  var toggles = '';
  if(gae) toggles += '<button class="sn-dv-tg" type="button" data-dvfold="gae"'
    + ' data-lb-closed="본문 전문 보기" data-lb-open="본문 접기">'
    + (isOn ? '본문 접기' : '본문 전문 보기') + '</button>';
  if(sermon) toggles += '<button class="sn-dv-tg' + (isOn ? ' main' : '') + '" type="button" data-dvfold="sermon"'
    + ' data-lb-closed="설교문 보기" data-lb-open="설교문 접기">설교문 보기</button>';
  /* 강단 화면 — 화면 가득 큰 글씨로 원고를 띄운다 (2026-12-11 목사님 지시) */
  if(sermon || gae) toggles += '<button class="sn-dv-tg pulpit" type="button" data-pulpit="' + esc(v.date) + '">강단 화면</button>';

  return '<div class="sn-dv-it ' + cls + '">'
    + '<div class="dh"><b>' + esc(dvDayText(v.date)) + '</b>'
      + (isOn ? '<i class="now">오늘</i>' : '')
    + '</div>'
    + '<div class="p">' + esc(v.passage || '') + '</div>'
    + (gaeHTML ? '<div class="fold gae' + (isOn ? ' open' : '') + '" data-dv="gae">' + gaeHTML + '</div>' : '')
    + (body ? '<div class="n">' + body + '</div>' : '<div class="n none">묵상이 아직 없습니다.</div>')
    /* 설교문 제목 — 설교문 본문 안에는 제목이 없어 따로 "설교문 · 제목" 줄로 세운다 */
    + (serHTML ? '<div class="sttl"><i>설교문</i>'
        + (stitle ? '<b>' + esc(stitle) + '</b>' : '') + '</div>' : '')
    + (serHTML ? '<div class="fold sermon" data-dv="sermon">' + serHTML + '</div>' : '')
    + (toggles ? '<div class="tgrow">' + toggles + '</div>' : '')
  + '</div>';
}
function dawnBlockHTML(){
  var all = dawnVerses();
  if(!all.length) return '';
  var t = today(), tod = null, past = [], fut = [];
  all.slice().sort(function(a,b){ return String(a.date).localeCompare(String(b.date)) }).forEach(function(v){
    if(v.date === t) tod = v;
    else if(v.date < t) past.push(v);
    else fut.push(v);
  });
  past.reverse();          /* 최근 것부터 */

  var html = '<div class="sn-dv" id="snDv">'
    + '<div class="sn-dv-h"><span class="tt">새벽 예배 본문</span>'
      + '<span class="ct">매일성경 · ' + all.length + '일</span></div>'
    + '<div class="sn-dv-jump">'
      + '<button class="on" type="button" data-vj="today">오늘</button>'
      + '<button type="button" data-vj="past">지난 본문 ' + past.length + '</button>'
      + '<button type="button" data-vj="future">앞으로 ' + fut.length + '</button>'
      + '<button type="button" data-vj="notes">설교 원고</button>'
    + '</div>'
    + '<div class="sn-dv-grp" id="snDv_today">'
      + (tod ? dvItem(tod, 'on')
             : '<div class="sn-dv-none">오늘(' + esc(dvDayText(t)) + ') 본문은 아직 없습니다. 아침 6시 자동 업데이트에서 채워집니다.</div>')
    + '</div>';

  if(past.length){
    html += '<div class="sn-dv-grp" id="snDv_past">'
      + '<div class="gh"><b>지난 본문</b><i>' + past.length + '일 · 최근 것부터</i></div>'
      + past.map(function(v){ return dvItem(v, 'past') }).join('')
    + '</div>';
  }
  if(fut.length){
    html += '<div class="sn-dv-grp" id="snDv_future">'
      + '<div class="gh"><b>앞으로</b><i>' + fut.length + '일 · 가까운 날부터</i></div>'
      + fut.map(function(v){ return dvItem(v, 'future') }).join('')
    + '</div>';
  }
  return html + '</div>';
}
/* 바로가기 — 오늘·지난·앞으로·설교 원고 자리로만 스크롤한다(접거나 숨기지 않는다) */
function bindDawn(el){
  Array.prototype.forEach.call(el.querySelectorAll('[data-vj]'), function(b){
    b.addEventListener('click', function(){
      var t = document.getElementById('snDv_' + b.getAttribute('data-vj'));
      if(t) t.scrollIntoView({behavior:'smooth', block:'start'});
    });
  });
  /* 본문 전문·설교문 펴기/접기 — 목록을 다시 그려도 한 번만 걸리게 el 에 표시를 둔다 */
  if(el._dvFold) return;
  el._dvFold = function(e){
    var b = e.target && e.target.closest ? e.target.closest('[data-dvfold]') : null;
    if(!b) return;
    var it = b.closest('.sn-dv-it'); if(!it) return;
    var box = it.querySelector('[data-dv="' + b.getAttribute('data-dvfold') + '"]');
    if(!box) return;
    var open = !box.classList.contains('open');
    box.classList.toggle('open', open);
    var closed = b.getAttribute('data-lb-closed') || '펴기';
    var opened = b.getAttribute('data-lb-open') || '접기';
    b.textContent = open ? opened : closed;
  };
  el.addEventListener('click', el._dvFold);
  bindPulpit(el);
}

/* ── 강단 화면 (2026-12-11) ─────────────────────────────────────────
   설교 노트의 「설교문 보기」는 폰에서 글씨가 작아 강단에 들고 갈 수 없다.
   그래서 그 원고를 화면 가득 큰 글씨로 띄우는 화면을 따로 둔다.
   · 위 도구줄: 닫기 · 글씨 크기(가− 가+) · 본문/설교문 바꾸기
   · 아래: 이전/다음 쪽으로 넘기는 큰 버튼 (한 번에 화면만큼)
   · 글씨 크기는 폰에 기억한다 (mj.pulpitFont.v1) */
var SP_MAX = 44, SP_MIN = 16;
function spFont(){
  var v = 0;
  try{ v = parseInt(localStorage.getItem('mj.pulpitFont.v1'), 10) }catch(e){}
  return (!v || v < SP_MIN || v > SP_MAX) ? 27 : v;
}
function spSetFont(px){
  px = Math.max(SP_MIN, Math.min(SP_MAX, px));
  try{ localStorage.setItem('mj.pulpitFont.v1', String(px)) }catch(e){}
  var b = document.getElementById('spBody');
  if(b) b.style.fontSize = px + 'px';
  var n = document.getElementById('spSize');
  if(n) n.textContent = Math.round(px * 0.75) + 'pt';
}
function spFind(date){
  var arr = dawnVerses();
  for(var i=0;i<arr.length;i++) if(arr[i].date === date) return arr[i];
  return null;
}
/* 원고 한 줄 한 줄을 강단용으로 — 소제목은 크게, 문단은 그대로 */
function spSermonHTML(v){
  var t = String(v.sermon || '').trim();
  if(!t) return '<div class="sp-none">이 날 설교문이 아직 없습니다.</div>';
  return t.split(/\r?\n/).map(function(line){
    var s = line.trim(); if(!s) return '';
    if(/^#{1,3}\s/.test(s)) return '<div class="sp-h">' + esc(s.replace(/^#{1,3}\s+/, '')) + '</div>';
    return '<p class="sp-p">' + esc(s) + '</p>';
  }).join('');
}
function spBodyHTML(v){
  var t = String(v.gae || '').trim();
  if(!t) return '<div class="sp-none">이 날 본문 전문이 아직 없습니다.</div>';
  return t.split(/\r?\n/).map(function(line){
    var s = line.trim(); if(!s) return '';
    var m = s.match(/^(\d+)\s+([\s\S]+)$/);
    return m ? '<p class="sp-p"><b class="sp-vn">' + esc(m[1]) + '</b>' + esc(m[2]) + '</p>'
             : '<p class="sp-p">' + esc(s) + '</p>';
  }).join('');
}
function spRender(v, mode){
  var box = document.getElementById('spBody'); if(!box) return;
  box.setAttribute('data-mode', mode);
  box.innerHTML = mode === 'gae' ? spBodyHTML(v) : spSermonHTML(v);
  box.scrollTop = 0;
  var tb = document.getElementById('spMode');
  if(tb) tb.textContent = mode === 'gae' ? '설교문' : '본문';
  Array.prototype.forEach.call(document.querySelectorAll('[data-sp-page]'), function(b){ b.style.display = 'flex' });
  spSetFont(spFont());
}
function spOpen(date){
  var v = spFind(date); if(!v) return;
  var old = document.getElementById('snPulpit'); if(old) old.parentNode.removeChild(old);
  var d = App.dateObj(date);
  var html = '<div class="sn-pulpit" id="snPulpit">'
    + '<div class="sp-top">'
      + '<button class="sp-x" type="button" data-sp="close" aria-label="닫기">×</button>'
      + '<div class="sp-meta"><b>' + esc(String(v.passage || '')) + '</b>'
        + '<i>' + esc(dvDayText(date)) + (String(v.title||'').trim() ? ' · ' + esc(String(v.title).trim()) : '') + '</i></div>'
      + '<div class="sp-tool">'
        + '<button type="button" data-sp="minus" aria-label="글씨 작게">가−</button>'
        + '<span id="spSize">' + Math.round(spFont()*0.75) + 'pt</span>'
        + '<button type="button" data-sp="plus" aria-label="글씨 크게">가+</button>'
        + '<button type="button" id="spMode" data-sp="mode">' + (v.sermon ? '본문' : '설교문') + '</button>'
      + '</div>'
    + '</div>'
    + '<div class="sp-body" id="spBody"></div>'
    + '<button class="sp-page up" type="button" data-sp-page="-1" aria-label="위로">▲</button>'
    + '<button class="sp-page dn" type="button" data-sp-page="1" aria-label="아래로">▼</button>'
  + '</div>';
  var wrap = document.createElement('div');
  wrap.innerHTML = html;
  var ov = wrap.firstChild;
  document.body.appendChild(ov);
  document.documentElement.classList.add('sp-lock');
  spRender(v, v.sermon ? 'sermon' : 'gae');
  ov.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('[data-sp],[data-sp-page]') : null;
    if(!b){ return }
    var pg = b.getAttribute('data-sp-page');
    if(pg){
      var box = document.getElementById('spBody');
      if(box) box.scrollBy({top: (box.clientHeight - 40) * (+pg), behavior: 'smooth'});
      return;
    }
    var k = b.getAttribute('data-sp');
    if(k === 'close') { spClose(); return }
    if(k === 'minus') { spSetFont(spFont() - 2); return }
    if(k === 'plus')  { spSetFont(spFont() + 2); return }
    if(k === 'mode')  { spRender(v, document.getElementById('spBody').getAttribute('data-mode') === 'gae' ? 'sermon' : 'gae'); return }
  });
  /* 화면 꺼짐 방지 — 강단에서는 손대지 않고 세워 둔다 */
  try{
    if(navigator.wakeLock && navigator.wakeLock.request){
      navigator.wakeLock.request('screen').then(function(l){ ov._wl = l }).catch(function(){});
    }
  }catch(e){}
}
function spClose(){
  var ov = document.getElementById('snPulpit');
  if(ov){
    try{ if(ov._wl) ov._wl.release() }catch(e){}
    ov.parentNode.removeChild(ov);
  }
  document.documentElement.classList.remove('sp-lock');
}
function bindPulpit(){
  if(window._spBound) return;
  window._spBound = true;
  document.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('[data-pulpit]') : null;
    if(!b) return;
    e.preventDefault();
    spOpen(b.getAttribute('data-pulpit'));
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape') spClose();
  });
}

function renderList(){
  var d = ensure();
  var el = document.getElementById('sc-sermons'); if(!el) return;
  var catId = d.ui.snoteCat, cat = SN.CAT(catId);
  var all = notesOf(catId);
  var isSeason = catId === 'season';
  var sid = d.ui.snSeason || '';
  var list = all;
  if(isSeason && sid) list = all.filter(function(n){return (n.seasons||[]).indexOf(sid) >= 0});

  /* 하위 항목 — 「축하」의 권면·축사 (하위가 없는 분류에는 이 줄이 없다) */
  var subs = SUBS[catId] || null;
  var isExpo = catId === 'expo';
  var testSel = isExpo ? (d.ui.snTest || '') : '';
  var subSel = subs ? (d.ui.snSub || '') : '';
  if(subs && subSel && subs.indexOf(subSel) < 0) subSel = '';
  if(subSel) list = list.filter(function(n){ return (n.sub || '') === subSel });
  else if(isExpo && testSel) list = list.filter(function(n){ return SN.bookTest(n.sub || '') === testSel });

  /* ── 대상 · 키워드 · 설교 시간 칩으로 걸러 보기 (2026-11-29 목사님 지시) ──
     이 분류에 실제로 있는 값만 칩으로 내보낸다 — 빈 줄이 생겨 목록이 길어지지 않게. */
  var audSel = Array.isArray(d.ui.snAud) ? d.ui.snAud : [];
  var tagSel = Array.isArray(d.ui.snTag) ? d.ui.snTag : [];
  var minSel = Array.isArray(d.ui.snMin) ? d.ui.snMin : [];
  var audVals = [], tagVals = [], minVals = [];
  list.forEach(function(n){
    audOfNote(n).forEach(function(v){ if(audVals.indexOf(v) < 0) audVals.push(v) });
    tagsOfNote(n).forEach(function(v){ if(tagVals.indexOf(v) < 0) tagVals.push(v) });
    var mm = minOf(n); if(mm && minVals.indexOf(mm) < 0) minVals.push(mm);
  });
  minVals.sort(function(a,b){ return a - b });
  audSel.forEach(function(v){ if(audVals.indexOf(v) < 0) audVals.push(v) });
  tagSel.forEach(function(v){ if(tagVals.indexOf(v) < 0) tagVals.push(v) });
  minSel.forEach(function(v){ if(minVals.indexOf(+v) < 0) minVals.push(+v) });
  if(audSel.length) list = list.filter(function(n){ var a = audOfNote(n); return audSel.some(function(v){ return a.indexOf(v) >= 0 }) });
  if(tagSel.length) list = list.filter(function(n){ var t = tagsOfNote(n); return tagSel.some(function(v){ return t.indexOf(v) >= 0 }) });
  if(minSel.length) list = list.filter(function(n){ return minSel.some(function(v){ return minOf(n) === +v }) });

  /* 완성·준비중·보류 — 보이는 목록 기준 */
  var cnt = {done:0, prep:0, hold:0};
  list.forEach(function(n){ var k = n.status || 'prep'; cnt[k] = (cnt[k] || 0) + 1 });
  /* 다음 설교 (D-day 카드) */
  var t = today(), nx = null;
  list.forEach(function(n){
    if(!n.date || n.date < t) return;
    if(!nx || n.date < nx.date || (n.date === nx.date && String(n.time||'') < String(nx.time||''))) nx = n;
  });

  var html = ''
    + '<div class="sn-hubbar">'
      + '<button class="sn-back" type="button" data-action="sn-back">‹ 설교 노트</button>'
      + '<span class="pb">'+(catId === 'dawn' ? countOf(catId) : all.length)+'편</span>'
    + '</div>'
    + '<div class="sn-listhead">'
      + '<span class="tt" style="color:'+cat.color+'">'+esc(cat.name)+'</span>'
      + '<span class="ct">'+(catId === 'dawn' ? countOf(catId)+'편 원고' : list.length+'편')+'</span>'
      + '<button class="sn-back add" type="button" data-action="sn-new" data-cat="'+catId+'">＋ 설교 준비 추가</button>'
    + '</div>'

    /* 새벽 예배 — 매일성경 본문·묵상을 이 칸 맨 위에 전부 (2026-12-09) */
    + (catId === 'dawn' ? dawnBlockHTML() : '')
    + (catId === 'dawn' ? '<div class="sn-dv-sep" id="snDv_notes"><span>설교 원고</span><i>'+countOf('dawn')+'편</i></div>' : '')

    /* 다음 설교 D-day 카드 — 설교 준비 화면에서 옮겨 왔다 */
    + (nx ? '<div class="next-card mb12">'
        + '<div class="lb">다음 '+esc(cat.name)+'</div>'
        + '<div class="tt">'+esc(nx.title||'제목 없음')+'</div>'
        + (nx.passage?'<div class="mt" style="color:#f7d189;font-weight:600">'+esc(nx.passage)+'</div>':'')
        + '<div class="mt">'+[nx.date?App.fmtDate(nx.date,true):'',nx.time,nx.place].filter(Boolean).map(esc).join(' · ')+'</div>'
        + '<div class="mt" style="margin-top:9px"><span class="dday">'+ddText(nx.date)+'</span></div>'
      + '</div>'
      : '')

    /* 통계 — 완성·준비중·보류 */
    + '<div class="mini-stats mb12">'
      + '<div><b>'+cnt.done+'</b><span>완성</span></div>'
      + '<div><b>'+cnt.prep+'</b><span>준비중</span></div>'
      + '<div><b>'+cnt.hold+'</b><span>보류</span></div>'
    + '</div>'

    /* 분류 칩 — 여기서 바로 다른 분류로 */
    + '<div class="sn-cats" style="padding:0 0 10px">' + CATS.map(function(c){
        return '<button class="sn-cat'+(c.id===catId?' sel':'')+'" type="button" style="--c:'+c.color+'" data-action="sn-cat" data-cat="'+c.id+'">'
          + '<span class="dt"></span>'+esc(c.name)+'</button>';
      }).join('') + '</div>';

  /* 하위 항목 선택 — 전체 · 권면 · 축사 / 강해 설교는 구약·신약 다음에 책 66권 */
  if(subs){
    if(isExpo){
      var tBtn = function(k, label){
        return '<button class="sn-sub'+(testSel===k?' sel':'')+'" type="button" data-action="sn-test" data-v="'+k+'">'+label+'</button>';
      };
      html += '<div class="sn-subs">'
        + tBtn('', '전체') + tBtn('ot', '구약 39권') + tBtn('nt', '신약 27권')
      + '</div>';
      if(testSel){
        html += '<div class="sn-books">'
          + '<button class="sn-sub'+(subSel?'':' sel')+'" type="button" data-action="sn-sub" data-v="">권 전체</button>'
          + SN.BOOKS[testSel].map(function(v){
              return '<button class="sn-sub'+(subSel===v?' sel':'')+'" type="button" data-action="sn-sub" data-v="'+esc(v)+'">'+esc(v)+'</button>';
            }).join('')
        + '</div>';
      }
    } else {
      html += '<div class="sn-subs">'
        + '<button class="sn-sub'+(subSel?'':' sel')+'" type="button" data-action="sn-sub" data-v="">전체</button>'
        + subs.map(function(v){
            return '<button class="sn-sub'+(subSel===v?' sel':'')+'" type="button" data-action="sn-sub" data-v="'+esc(v)+'">'+esc(v)+'</button>';
          }).join('')
      + '</div>';
    }
  }

  if(isSeason) html += seasonBar(all, sid);

  html += '<input class="sn-search" id="snQ" type="search" placeholder="제목 · 대상 · 키워드 · 본문 구절로 찾기" value="'+esc(d.ui.snQ||'')+'">';

  /* 필터 줄 — 칩을 누르면 그 값을 가진 설교만 */
  var anySel = audSel.length || tagSel.length || minSel.length;
  if(audVals.length || tagVals.length || minVals.length || anySel){
    var frow = function(kind, label, vals, sel){
      if(!vals.length && !sel.length) return '';
      return '<div class="sn-frow"><span class="lb">'+label+'</span>'
        + vals.map(function(v){
            var on = sel.map(String).indexOf(String(v)) >= 0;
            return '<button class="sn-fc'+(on?' on':'')+'" type="button" data-action="sn-f'+kind+'" data-v="'+esc(v)+'">'
              + esc(kind === 'min' ? v+'분' : v)+'</button>';
          }).join('')
        + '</div>';
    };
    html += '<div class="sn-filters">'
      + frow('aud','대상',audVals,audSel)
      + frow('tag','키워드',tagVals,tagSel)
      + frow('min','시간',minVals,minSel)
      + (anySel ? '<button class="sn-fclear" type="button" data-action="sn-fclear">필터 지우기</button>' : '')
      + '</div>';
  }

  html += '<div class="sn-notes" id="snNotes">';
  if(!list.length && catId === 'dawn' && countOf('dawn')){
    /* 새벽 예배 — 노트는 없어도 매일성경 본문에 설교문이 들어 있다. 위 묶음을 가리킨다 */
    html += '<div class="sn-dv-none" style="margin:10px 14px 4px">새벽 예배 설교문은 위 「새벽 예배 본문」에 날짜별로 있습니다 — 날짜를 찾아 「설교문 보기」를 누르시면 원고가 펴집니다.</div>';
  }else if(!list.length){
    html += App.empty(isSeason&&sid ? '이 절기에 아직 노트가 없습니다' : '아직 설교가 없습니다',
      isSeason ? '절기를 골라 그 안에 설교를 넣어 보세요.' : cat.name+' 설교를 새로 써 보세요.') ;
  }else{
    list.forEach(function(n){ html += noteCard(n, isSeason) });
  }
  html += '</div>';

  el.innerHTML = html;
  if(catId === 'dawn') bindDawn(el);

  var q = document.getElementById('snQ');
  if(q){
    var apply = function(){
      var v = q.value.trim().toLowerCase();
      d.ui.snQ = q.value;
      Array.prototype.forEach.call(document.querySelectorAll('#snNotes .sn-note'), function(card){
        var hay = card.getAttribute('data-q') || '';
        card.style.display = (!v || hay.indexOf(v) >= 0) ? '' : 'none';
      });
    };
    q.addEventListener('input', apply);
    if(q.value) apply();
  }
}

function seasonBar(all, sid){
  var d = ensure();
  var list = d.snSeasons.slice();
  var html = '<div class="sn-seasons">'
    + '<button class="sn-season'+(sid?'':' sel')+'" type="button" data-action="sn-season-pick" data-sid="">전체 <em>'+all.length+'</em></button>';
  list.forEach(function(s){
    var n = all.filter(function(x){return (x.seasons||[]).indexOf(s.id)>=0}).length;
    html += '<button class="sn-season'+(sid===s.id?' sel':'')+'" type="button" data-action="sn-season-pick" data-sid="'+s.id+'">'
      + esc(s.name)+' <em>'+n+'</em></button>';
  });
  html += '</div>';
  html += '<div class="sn-seastools">'
    + '<button class="sn-tool" type="button" data-action="sn-season-new">＋ 새 절기</button>'
    + (sid ? '<button class="sn-tool" type="button" data-action="sn-season-rename" data-sid="'+sid+'">이름 바꾸기</button>'
           + '<button class="sn-tool warn" type="button" data-action="sn-season-del" data-sid="'+sid+'">절기 지우기</button>' : '')
    + '<button class="sn-tool" type="button" data-action="sn-new" data-cat="season">이 절기에 설교 쓰기</button>'
    + (sid ? '<button class="sn-tool" type="button" data-action="sn-season-link" data-sid="'+sid+'">기존 노트 넣기</button>' : '')
  + '</div>';
  return html;
}

/* 찾기 — 제목·본문 구절·대상·키워드·시간·원고를 한 글자로 모아 둔다 */
var _audCache = null;
function noteSearchText(n){
  if(!n) return '';
  return [n.title, n.passage, n.audience, (n.audiences||[]).join(' '), (n.tags||[]).join(' '), n.sub,
    n.minutes ? n.minutes + '분' : '', n.big, n.key, n.place,
    String(n.body||'').replace(/<[^>]*>/g,' '),
    (n.blocks||[]).map(function(b){ return (b.ref ? b.ref + ' ' : '') + String(b.text||'').replace(/<[^>]*>/g,' ') }).join(' ')]
    .join(' ').replace(/\s+/g,' ');
}

function noteCard(n, showSeason){
  var c = SN.CAT(n.cat);
  var badges = '';
  var sids = (n.seasons||[]);
  if(showSeason || sids.length){
    badges = '<div class="badges">' + sids.map(function(id){
      var nm = seasonName(id);
      return nm ? '<span class="sn-badge">'+esc(nm)+'</span>' : '';
    }).join('') + '</div>';
  }
  /* 상태 — 준비중·완성·보류 (노트 안에서 바로 바꿀 수 있다) */
  var sk = n.status || 'prep';
  if(!App.SSTATUS[sk]) sk = 'prep';
  var stv = App.SSTATUS[sk];
  var stCls = sk === 'prep' ? 'st-plan' : 'st-' + sk;
  var q = noteSearchText(n).toLowerCase();
  var auds = audOfNote(n), kws = tagsOfNote(n), mins = minOf(n);
  var tagsHTML = '';
  if(auds.length || kws.length || mins || n.sub){
    var shown = auds.slice(0,3).concat(kws.slice(0,3));
    var over = (auds.length - Math.min(3, auds.length)) + (kws.length - Math.min(3, kws.length));
    tagsHTML = '<div class="sn-tags">'
      + (n.sub ? '<span class="sn-tg sub">'+esc(n.sub)+'</span>' : '')
      + auds.slice(0,3).map(function(v){ return '<span class="sn-tg aud">'+esc(v)+'</span>' }).join('')
      + kws.slice(0,3).map(function(v){ return '<span class="sn-tg kw">'+esc(v)+'</span>' }).join('')
      + (mins ? '<span class="sn-tg min">'+mins+'분</span>' : '')
      + (over > 0 ? '<span class="sn-tg more">+' + over + '</span>' : '')
    + '</div>';
  }
  return '<div class="sn-note" role="button" tabindex="0" data-action="sn-open" data-id="'+n.id+'" data-q="'+esc(q)+'">'
    + '<div class="top">'
      + '<span class="tt'+(field(n,'title')?'':' muted')+'">'+esc(field(n,'title')||'제목 없음')+'</span>'
      + '<span class="date">'+esc(whenText(n))+'</span>'
    + '</div>'
    + '<div class="meta">'
      + (n.place ? '<span class="pl">'+esc(n.place)+'</span>' : '')
      + (n.passage ? '<span class="ps">'+esc(n.passage)+'</span>' : '')
    + '</div>'
    + (n.big ? '<div class="big">'+esc(n.big)+'</div>' : '')
    + tagsHTML
    + badges
    + '<div class="foot">'
      + '<span class="chip '+stCls+' sn-stc"><span class="pt"></span>'+esc(stv.label)+'</span>'
      + '<span class="sn-flag'+(hasBody(n)?' body':'')+'">'+(hasBody(n)?'원고 있음':(c.id==='season'?'원고 비어 있음':'원고를 써 넣으세요'))+'</span>'
      + '<button class="ed" type="button" data-action="sn-edit" data-id="'+n.id+'">편집</button>'
    + '</div>'
  + '</div>';
}

/* ══════════════════════════════════════════════════════════
   낭독 화면
   ══════════════════════════════════════════════════════════ */
var RS_KEY = 'mj.snRead';
var RS = {size:19, font:'serif', theme:'dark', lines:1, auto:0, speed:1};
function readSettings(){
  try{
    var raw = localStorage.getItem(RS_KEY);
    if(raw){ var p = JSON.parse(raw); Object.keys(RS).forEach(function(k){ if(p[k]!==undefined) RS[k]=p[k] }) }
  }catch(e){}
  return RS;
}
function saveSettings(){ try{ localStorage.setItem(RS_KEY, JSON.stringify(RS)) }catch(e){} }
function readEl(){
  var el = document.getElementById('snRead');
  if(!el){
    el = document.createElement('div');
    el.id = 'snRead'; el.className = 'sn-ov sn-read dark'; el.hidden = true;
    document.body.appendChild(el);
  }
  return el;
}
/* 2026-12-11 목사님 지시 — 모든 예배 설교도 새벽예배처럼 강단 화면으로 열린다.
   처음 열 때부터 강단 모드(pulp=1)로 크게 띄우고, 아래 「강단」 버튼으로 끄면 원래 크기로 돌아간다. */
var CUR = {note:null, pos:{}, auto:0, wake:null, focus:false, lastTap:0, pulp:1};

SN.openRead = function(id, opt){
  var n = findNote(id); if(!n) return;
  opt = opt || {};
  readSettings();
  var el = readEl();
  CUR.note = n;
  CUR.focus = false;
  var c = SN.CAT(n.cat);
  var base = RS.size;
  var sids = (n.seasons||[]).map(seasonName).filter(Boolean);
  var bodyHTML = (Array.isArray(n.blocks) && n.blocks.length)
    ? SNBK.readBody(n, RS.lines)
    : renderBody(field(n,'body'), RS.lines);

  el.className = 'sn-ov sn-read ' + (RS.theme==='light'?'light':'dark') + (CUR.pulp?' pulpit':'');
  el.innerHTML = ''
    + '<div class="sn-ov-h">'
      + '<button class="sn-ov-btn" type="button" data-action="sn-read-exit">✕</button>'
      + '<span class="tt">'+esc(c.name)+(sids.length?' · '+esc(sids[0]):'')+'</span>'
      + '<button class="sn-ov-btn strong" type="button" data-action="sn-edit" data-id="'+n.id+'">편집</button>'
    + '</div>'
    + '<span class="sn-auto-dot" id="snAutoDot">자동 ▼</span>'
    + '<div class="sn-r-scroll" id="snRScroll">'
      + '<div class="sn-r-doc" id="snRDoc" style="font-size:'+(CUR.pulp?spFont():base)+'px">'
        + '<span class="sn-r-cat" style="color:'+c.color+'">'+esc(c.name)+'</span>'
        + '<h1>'+esc(field(n,'title')||'제목 없음')+'</h1>'
        + '<div class="sn-r-meta">'
          + (n.audience ? '<span class="aud">'+esc(n.audience)+'</span>' : '')
          + '<span>'+esc((n.date?App.fmtDateLong(n.date):'') + (n.time?' '+n.time:''))+'</span>'
          + (n.place ? '<span>'+esc(n.place)+'</span>' : '')
          + (n.passage ? '<span class="ps">'+esc(n.passage)+'</span>' : '')
        + '</div>'
        + (n.big ? '<div class="sn-r-big"><span class="lb">빅 아이디어</span>'+esc(n.big)+'</div>' : '')
        + (n.key ? '<div class="sn-r-key"><span class="lb">핵심 문장</span>'+esc(n.key)+'</div>' : '')
        /* 2026-12-11 목사님 지시 — 강단 화면에도 FCF·그리스도 연결을 보이게 */
        + (n.fcf ? '<div class="sn-r-big"><span class="lb">FCF · 타락한 상태의 초점</span>'+esc(n.fcf)+'</div>' : '')
        + (n.christ ? '<div class="sn-r-key"><span class="lb">그리스도 연결</span>'+esc(n.christ)+'</div>' : '')
        + scriptureHTML(n)
        + '<div class="sn-r-body sn-body sn-doc'+(RS.font==='sans'?' sans':' serif')+'">'
          + (bodyHTML || '<div class="sn-r-empty">아직 원고가 없습니다.<br>오른쪽 위 <b>편집</b>을 눌러 써 넣으세요.</div>')
        + '</div>'
        + '<div class="sn-r-end"></div>'
      + '</div>'
    + '</div>'
    + '<div class="sn-r-tools">'
      + '<button class="sn-tbtn back" type="button" data-action="sn-read-exit">← 뒤로</button>'
      + '<span class="sn-tdiv"></span>'
      + '<button class="sn-tbtn sz" type="button" data-action="sn-size" data-d="-1">가−</button>'
      + '<span class="sn-tsize" id="snSizeLb">'+(CUR.pulp?spFont():base)+'</span>'
      + '<button class="sn-tbtn sz" type="button" data-action="sn-size" data-d="1">가+</button>'
      + '<span class="sn-tdiv"></span>'
      + '<button class="sn-tbtn" type="button" data-action="sn-font">'+(RS.font==='serif'?'명조':'고딕')+'</button>'
      + '<button class="sn-tbtn" type="button" data-action="sn-theme">'+(RS.theme==='light'?'어둡게':'밝게')+'</button>'
      + '<button class="sn-tbtn'+(RS.lines?' on':'')+'" type="button" data-action="sn-lines">줄 표시</button>'
      + '<button class="sn-tbtn'+(RS.auto?' on':'')+'" type="button" data-action="sn-auto">자동</button>'
      + '<span class="sn-tdiv"></span>'
      + '<button class="sn-tbtn'+(CUR.pulp?' on':'')+'" type="button" data-action="sn-pulpit">강단</button>'
    + '</div>';

  el.hidden = false;
  document.body.style.overflow = 'hidden';

  var sc = document.getElementById('snRScroll');
  var saved = CUR.pos[n.id]!==undefined ? CUR.pos[n.id] : (function(){
    try{ var p=JSON.parse(localStorage.getItem('mj.snPos')||'{}'); return +p[n.id]||0 }catch(e){ return 0 }
  })();
  sc.scrollTop = saved || 0;

  bindReadGestures(sc);
  /* 성경 본문이 아직 없으면 받아 놓고 이 화면을 다시 그린다 */
  if(!BIBLE.krv && noteRefs(n).length){
    loadKRV(function(){
      if(el.hidden || !CUR.note || CUR.note.id !== n.id) return;
      var y = sc.scrollTop;
      SN.openRead(n.id);
      var sc2 = document.getElementById('snRScroll');
      if(sc2) sc2.scrollTop = y;
    });
  }
  if(RS.auto) startAuto();
  wakeOn();
};

/**
 * 낭독 화면의 본문 블록 — 담긴 구절이면 개역한글·개역개정 두 칸으로
 */
function scriptureHTML(n){
  if(!n) return '';
  var txt = String(n.scripture || '');
  if(!txt.trim()) return '';
  var refs = noteRefs(n);
  if(!refs.length) return '<div class="sn-r-scr">' + esc(txt) + '</div>';
  var extra = scrExtra(txt);
  return '<div class="sn-r-scr sn-r-scr-dual">'
    + refs.map(function(k){ return dualHTML(k, {label:k, cls:'in-read', src:false}) }).join('')
    + (extra.length ? '<div class="sn-r-extra">' + extra.map(esc).join('<br>') + '</div>' : '')
    + '<div class="sn-bib-src">개역한글 — 개역한글판(대한성서공회, 1961) · 개역개정은 저작권이 있어 앱에 담지 않고 목사님이 이 기기에 붙여넣어 저장한 본문만 보입니다</div>'
    + '</div>';
}

function renderBody(html, lines){
  var box = document.createElement('div');
  box.innerHTML = sanitize(html);
  /* 문단 단위 — 첫 문단부터 번갈아 옅게 */
  var kids = Array.prototype.slice.call(box.childNodes);
  var idx = 0;
  kids.forEach(function(node){
    if(node.nodeType === 3){
      if(!node.nodeValue || !node.nodeValue.trim()) return;
      var d = document.createElement('div');
      box.replaceChild(d, node);
      d.appendChild(node);
      node = d;
    }
    if(node.nodeType !== 1) return;
    node.classList.remove('sn-dim');
    if(lines && idx % 2 === 0) node.classList.add('sn-dim');
    idx++;
  });
  return box.innerHTML;
}

function bindReadGestures(sc){
  var y0=0, t0=0, moved=false;
  sc.addEventListener('touchstart', function(e){
    y0 = e.touches[0].clientY; t0 = Date.now(); moved = false;
    stopAuto(true);
  }, {passive:true});
  sc.addEventListener('touchmove', function(e){
    if(Math.abs(e.touches[0].clientY - y0) > 6) moved = true;
  }, {passive:true});
  sc.addEventListener('touchend', function(e){
    if(moved || Date.now()-t0 > 420) { savePos(); return }
    if(e.target && e.target.closest && e.target.closest('button,a,textarea,input')) { savePos(); return }
    toggleFocus();
    savePos();
  }, {passive:true});
  sc.addEventListener('click', function(e){
    if(e.target && e.target.closest && e.target.closest('button,a')) return;
    if(CUR.focus) {/* 위를 다시 누르면 돌아온다 */}
    savePos();
  });
  sc.addEventListener('scroll', function(){ if(!CUR._sv) { CUR._sv = 1; setTimeout(function(){ CUR._sv=0 }, 300) } }, {passive:true});
}

function toggleFocus(){
  var el = document.getElementById('snRead'); if(!el) return;
  CUR.focus = !CUR.focus;
  el.classList.toggle('focus', CUR.focus);
}
function savePos(){
  var sc = document.getElementById('snRScroll');
  if(!sc || !CUR.note) return;
  CUR.pos[CUR.note.id] = sc.scrollTop;
  try{
    var p = JSON.parse(localStorage.getItem('mj.snPos')||'{}');
    p[CUR.note.id] = sc.scrollTop;
    /* 기기에 너무 많이 쌓이지 않게 최근 60편만 */
    var keys = Object.keys(p);
    if(keys.length > 60){ keys.slice(0, keys.length-60).forEach(function(k){ delete p[k] }) }
    localStorage.setItem('mj.snPos', JSON.stringify(p));
  }catch(e){}
}

SN.closeRead = function(){
  var el = document.getElementById('snRead'); if(!el) return;
  savePos(); stopAuto(true); wakeOff();
  el.hidden = true; el.innerHTML = '';
  document.body.style.overflow = '';
  CUR.note = null; CUR.focus = false;
};

/* 자동 스크롤 */
function startAuto(){
  var sc = document.getElementById('snRScroll'); if(!sc) return;
  stopAuto(true);
  var step = 0.32 * (RS.speed||1);
  var tick = function(){
    if(!document.getElementById('snRScroll')) return;
    var max = sc.scrollHeight - sc.clientHeight;
    if(sc.scrollTop >= max - 1){ stopAuto(); return }
    sc.scrollTop = sc.scrollTop + step;
    CUR.auto = requestAnimationFrame(tick);
  };
  CUR.auto = requestAnimationFrame(tick);
  var el = document.getElementById('snRead'); if(el) el.classList.add('auto');
  var btn = document.querySelector('[data-action="sn-auto"]'); if(btn) btn.classList.add('on');
  RS.auto = 1; saveSettings();
}
function stopAuto(quiet){
  if(CUR.auto){ try{cancelAnimationFrame(CUR.auto)}catch(e){} CUR.auto = 0 }
  var el = document.getElementById('snRead'); if(el) el.classList.remove('auto');
  if(!quiet){
    var btn = document.querySelector('[data-action="sn-auto"]'); if(btn) btn.classList.remove('on');
    RS.auto = 0; saveSettings();
  }
}

/* 화면 자동 꺼짐 방지 — 지원하지 않는 브라우저는 조용히 넘어간다 */
function wakeOn(){
  try{
    if(!navigator.wakeLock || !navigator.wakeLock.request) return;
    navigator.wakeLock.request('screen').then(function(s){ CUR.wake = s }).catch(function(){});
  }catch(e){}
}
function wakeOff(){
  try{ if(CUR.wake && CUR.wake.release) CUR.wake.release(); }catch(e){}
  CUR.wake = null;
}
document.addEventListener('visibilitychange', function(){
  if(document.visibilityState === 'visible' && !document.getElementById('snRead').hidden) wakeOn();
});

/* ══════════════════════════════════════════════════════════
   원고 HTML 다듬기 — 서식은 살리고 위험한 것은 버린다
   ══════════════════════════════════════════════════════════ */
var COLORCLASS = {
  '#ff6b6b':'sn-c-red', '#e53935':'sn-c-red', '#ff5252':'sn-c-red', 'red':'sn-c-red',
  '#ffab40':'sn-c-orange', '#f5a623':'sn-c-orange', '#ff9800':'sn-c-orange', 'orange':'sn-c-orange',
  '#63b3ff':'sn-c-blue', '#1e88e5':'sn-c-blue', '#4aa3ff':'sn-c-blue', 'blue':'sn-c-blue',
  '#5fd39b':'sn-c-green', '#43a047':'sn-c-green', '#35d07f':'sn-c-green', 'green':'sn-c-green'
};
var OKTAGS = {B:1,STRONG:1,I:1,EM:1,U:1,S:1,STRIKE:1,BR:1,DIV:1,P:1,SPAN:1,FONT:1,MARK:1,
  BLOCKQUOTE:1,UL:1,OL:1,LI:1,H1:1,H2:1,H3:1,H4:1,SMALL:1,BIG:1};
var BADTAGS = {SCRIPT:1,STYLE:1,IFRAME:1,OBJECT:1,EMBED:1,LINK:1,META:1,IMG:1,SVG:1,
  VIDEO:1,AUDIO:1,FORM:1,INPUT:1,BUTTON:1,TEXTAREA:1,SELECT:1,NOSCRIPT:1,TEMPLATE:1,BASE:1};

function colorClass(v){
  if(!v) return '';
  var k = String(v).trim().toLowerCase();
  return COLORCLASS[k] || '';
}
function sanitize(html){
  var tpl = document.createElement('template');
  tpl.innerHTML = String(html||'');
  var root = tpl.content;
  walk(root);
  return tpl.innerHTML;

  function walk(node){
    Array.prototype.slice.call(node.childNodes).forEach(function(n){
      if(n.nodeType === 8){ n.parentNode.removeChild(n); return }   /* 주석 */
      if(n.nodeType !== 1) return;
      var tag = n.tagName;
      if(BADTAGS[tag]){ n.parentNode.removeChild(n); return }
      walk(n);
      if(!OKTAGS[tag]){
        var frag = document.createDocumentFragment();
        while(n.firstChild) frag.appendChild(n.firstChild);
        n.parentNode.replaceChild(frag, n);
        return;
      }
      var cls = '';
      if(tag === 'FONT'){
        cls = colorClass(n.getAttribute('color'));
      }else if(tag === 'SPAN'){
        var st = n.getAttribute('style')||'';
        var m = /color\s*:\s*([^;]+)/i.exec(st);
        if(m) cls = colorClass(m[1]);
        else{
          var old = n.getAttribute('class')||'';
          if(/sn-c-(red|orange|blue|green)/.test(old)) cls = (old.match(/sn-c-(red|orange|blue|green)/)||[''])[0];
        }
      }
      var size = tag === 'FONT' ? (n.getAttribute('size')||'') : '';
      Array.prototype.slice.call(n.attributes).forEach(function(a){ n.removeAttribute(a.name) });
      if(cls) n.className = cls;
      if(size && /^[1-7]$/.test(size)) n.setAttribute('size', size);
    });
  }
}

/* 편집 중 색을 곧바로 class 로 바꿔 둔다(테마에 따라 톤이 바뀌게) */
function normalizeColors(box){
  Array.prototype.slice.call(box.querySelectorAll('font[color]')).forEach(function(f){
    var cls = colorClass(f.getAttribute('color'));
    if(!cls) return;
    var sp = document.createElement('span');
    sp.className = cls;
    while(f.firstChild) sp.appendChild(f.firstChild);
    f.parentNode.replaceChild(sp, f);
  });
  Array.prototype.slice.call(box.querySelectorAll('span[style*="color"]')).forEach(function(sp){
    var m = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(sp.getAttribute('style')||'');
    var cls = m ? colorClass(m[1]) : '';
    if(!cls) return;
    sp.className = cls; sp.removeAttribute('style');
  });
}

/* ══════════════════════════════════════════════════════════
   편집 화면
   ══════════════════════════════════════════════════════════ */
var ED = {rec:null, isNew:false, dirty:false};

function editEl(){
  var el = document.getElementById('snEdit');
  if(!el){
    el = document.createElement('div');
    el.id = 'snEdit'; el.className = 'sn-ov'; el.hidden = true;
    document.body.appendChild(el);
  }
  return el;
}

SN.newNote = function(cat, preset){
  var d = ensure();
  var rec = newRec(cat || d.ui.snoteCat, preset||{});
  structSkeleton(rec);
  d.snotes.push(rec);
  App.save();
  SN.openEditor(rec.id, {isNew:true});
  return rec;
};

SN.openEditor = function(id, opt){
  var n = findNote(id); if(!n) return;
  opt = opt || {};
  /* 옛 노트의 audience 문자열을 칩 상태로 한 번 올려 둔다(문자열은 그대로 남긴다) */
  if(!Array.isArray(n.audiences)) n.audiences = splitTokens(n.audience);
  if(!Array.isArray(n.tags)) n.tags = [];
  readSettings();
  ED.rec = n; ED.isNew = !!opt.isNew; ED.dirty = false;
  var el = editEl();
  el.className = 'sn-ov snb-light';
  document.body.appendChild(el);    /* 나중에 연 화면이 위로 오게 */
  var hadBlocks = Array.isArray(n.blocks);
  el.innerHTML = SNBK.editorHTML(n, {isNew:opt.isNew});
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  /* 옛 원고(body HTML)를 블록으로 옮긴 것을 바로 저장해 둔다 */
  if(!hadBlocks) App.save();
  SNBK.bindEditor();
  refreshEdDual(true);
  /* 성경 본문이 아직 없으면 받아 놓고 구절 블록까지 다시 그린다 */
  var needKrv = !BIBLE.krv && ((noteRefs(n).length) || (n.blocks||[]).some(function(b){ return b && b.type === 'scr' }));
  if(needKrv) loadKRV(function(){
    refreshEdDual(true);
    try{ SNBK.rerender() }catch(e){}
  });
  if(opt.focusBody) setTimeout(function(){
    var b = document.querySelector('#snbBlocks .bk-t'); if(b) b.focus();
  }, 90);
};

/* ── 칩 고르기 — 대상·핵심 키워드·설교 시간 ─────────────────── */
function chipPickHTML(kind, note, label, hint){
  var cur, list, isMin = kind === 'min';
  if(isMin){
    var m = minOf(note);
    cur = m ? [String(m)] : [];
    list = MIN_PRESET.map(String);
  }else{
    cur = kind === 'tag' ? tagsOfNote(note) : audOfNote(note);
    list = chipList(kind, cur).map(String);
  }
  /* 직접 더한 값이 기본 목록에 없으면 함께 보여 준다 */
  list = list.concat(cur.filter(function(v){ return list.indexOf(v) < 0 }));
  return '<div class="sn-cg">'
    + '<div class="sn-lb">'+esc(label)+(hint ? ' <i>'+esc(hint)+'</i>' : '')+'</div>'
    + '<div class="sn-pick" data-kind="'+kind+'" data-label="'+esc(label)+'" data-hint="'+esc(hint||'')+'">'
      + list.map(function(v){
          var on = cur.indexOf(v) >= 0;
          return '<button class="sn-pk'+(on?' on':'')+'" type="button" data-action="sn-ed-chip" data-kind="'+kind+'" data-v="'+esc(v)+'">'
            + esc(isMin ? v+'분' : v)+'</button>';
        }).join('')
      + (isMin
          ? '<button class="sn-pk add" type="button" data-action="sn-ed-minset">직접</button>'
          : '<button class="sn-pk add" type="button" data-action="sn-ed-chip-add" data-kind="'+kind+'">＋ 추가</button>')
    + '</div></div>';
}
function repaintChips(kind){
  var pick = document.querySelector('.sn-pick[data-kind="'+kind+'"]');
  if(!pick || !ED.rec) return;
  var cg = pick.parentNode;
  var box = document.createElement('div');
  box.innerHTML = chipPickHTML(kind, ED.rec, pick.getAttribute('data-label')||'', pick.getAttribute('data-hint')||'');
  if(box.firstChild) cg.parentNode.replaceChild(box.firstChild, cg);
}

/* 장소 자동 채우기 — 그동안 적어 둔 장소 */
function placeOptions(){
  var d = ensure(), seen = {}, out = [];
  (d.snotes||[]).forEach(function(n){
    var p = String((n && n.place) || '').trim();
    if(p && !seen[p]){ seen[p] = 1; out.push(p) }
  });
  return out.slice(-14).map(function(p){ return '<option value="'+esc(p)+'">' }).join('');
}

function seasonPickHTML(n){
  var d = ensure();
  var cur = (n.seasons||[])[0] || '';
  return '<div class="fld" style="margin-top:8px"><label class="sn-lb">절기</label>'
    + '<div class="sn-seasons" style="margin:0">'
      + d.snSeasons.map(function(s){
          return '<button class="sn-season'+(s.id===cur?' sel':'')+'" type="button" data-action="sn-ed-season" data-sid="'+s.id+'">'+esc(s.name)+'</button>';
        }).join('')
      + '<button class="sn-season" type="button" data-action="sn-season-new" data-for="edit">＋ 새 절기</button>'
    + '</div></div>';
}

var saveTimer = 0;
function queueSave(){
  clearTimeout(saveTimer);
  saveTimer = setTimeout(function(){ SN.saveEditor(true) }, 700);
}
SN.saveEditor = function(quiet){
  var n = ED.rec; if(!n) return;
  /* 칸이 화면에 없을 때(다른 화면에서 부른 경우)는 값을 건드리지 않는다 */
  var g = function(id){ var e = document.getElementById(id); return e ? e.value : null };
  var t = g('snETitle'); if(t !== null) n.title = t.trim();
  /* ② 대상 — 칩으로 고른 값과 직접 적은 값을 함께 살린다(옛 audience 문자열도 계속 채운다) */
  var typed = g('snEAud');
  if(typed !== null) typed = typed.trim();
  var audArr = Array.isArray(n.audiences) ? n.audiences.slice() : splitTokens(n.audience);
  if(typed) splitTokens(typed).forEach(function(x){ if(audArr.indexOf(x) < 0) audArr.push(x) });
  n.audiences = audArr;
  n.audience = (typed !== null && typed) ? typed : (audArr.join(', ') || n.audience || '');
  if(!Array.isArray(n.tags)) n.tags = [];
  n.minutes = minOf(n) || null;
  var v;
  if((v = g('snEPass')) !== null) n.passage = v.trim();
  if((v = g('snEBig')) !== null) n.big = v.trim();
  if((v = g('snEKey')) !== null) n.key = v.trim();
  /* 설교 기본 구조 — FCF · 그리스도 연결 (2026-12-11 목사님 지시) */
  if((v = g('snEFcf')) !== null) n.fcf = v.trim();
  if((v = g('snEChrist')) !== null) n.christ = v.trim();
  /* 설교 준비에서 옮겨 온 값 — 같은 설교가 예배 일지·D-day에도 반영된다 */
  if((v = g('snEDate')) !== null) n.date = v || n.date || '';
  if((v = g('snETime')) !== null) n.time = v || '';
  if((v = g('snEPlace')) !== null) n.place = v.trim();
  if(!n.status) n.status = 'prep';
  if((v = g('snEScr')) !== null) n.scripture = v;
  /* ⑦ 원고 — 블록이 있으면 블록에서, 없으면 옛 편집기에서 */
  if(window.SNBK && document.getElementById('snbBlocks')){
    SNBK.commit();
    n.blocks = ED.blocks;
    n.body = SNBK.bodyHTML(n.blocks, {plain:true});
  }else{
    var bodyEl = document.getElementById('snEBody');
    if(bodyEl){
      normalizeColors(bodyEl);
      var text = bodyEl.textContent.replace(/\u200b/g,'').trim();
      n.body = text ? sanitize(bodyEl.innerHTML) : '';
    }
  }
  n.updatedAt = new Date().toISOString();
  try{ pushToSermon(n) }catch(e){ console.warn('[snote] 설교 기록 반영', e) }
  App.save();
  try{ refreshEdDual() }catch(e){}
  var st = document.getElementById('snSaveState');
  if(st) st.textContent = '저장됨';
};
SN.saveEditorNow = function(){ clearTimeout(saveTimer); SN.saveEditor(true) };

SN.closeEditor = function(opt){
  opt = opt || {};
  var n = ED.rec;
  clearTimeout(saveTimer);
  if(n){
    if(!opt.discard) SN.saveEditor(true);
    var empty = !n.title && !n.audience && !n.passage && !n.big && !n.key &&
                !String(n.fcf||'').trim() && !String(n.christ||'').trim() &&
                !String(n.scripture||'').trim() &&
                (!String(n.body||'').trim() || onlySkeleton(n));
    if(ED.isNew && empty){
      var d = ensure();
      d.snotes = d.snotes.filter(function(x){ return x.id !== n.id });
      App.save();
    }
  }
  ED.rec = null; ED.isNew = false;
  var el = document.getElementById('snEdit');
  if(el){ el.hidden = true; el.innerHTML = '' }
  document.body.style.overflow = '';
  if(window.SNOTE) SN.renderSafe();
};

SN.renderSafe = function(){
  try{
    if((App.D.ui.tab||'') !== 'sermons') return;
    SN.render();
  }catch(e){ console.warn('[snote] render', e) }
};

/* 서식 명령 */
var lastRange = null;
document.addEventListener('selectionchange', function(){
  var ed = document.getElementById('snEBody');
  if(!ed) return;
  var sel = window.getSelection();
  if(sel && sel.rangeCount && ed.contains(sel.anchorNode)) lastRange = sel.getRangeAt(0).cloneRange();
});

function applyFormat(btn){
  var ed = document.getElementById('snEBody'); if(!ed) return;
  var kind = btn.getAttribute('data-fmt'), v = btn.getAttribute('data-v');
  ed.focus();
  var sel = window.getSelection();
  if((!sel || !sel.rangeCount) && lastRange){
    try{ sel.removeAllRanges(); sel.addRange(lastRange); }catch(e){}
  }
  try{ document.execCommand('styleWithCSS', false, false) }catch(e){}
  if(kind === 'bold') document.execCommand('bold', false, null);
  else if(kind === 'italic') document.execCommand('italic', false, null);
  else if(kind === 'underline') document.execCommand('underline', false, null);
  else if(kind === 'color') document.execCommand('foreColor', false, v);
  else if(kind === 'size') document.execCommand('fontSize', false, v);
  else if(kind === 'clear') document.execCommand('removeFormat', false, null);
  normalizeColors(ed);
  ED.dirty = true; queueSave();
}

/* ══════════════════════════════════════════════════════════
   절기 관리
   ══════════════════════════════════════════════════════════ */
function askText(title, value, okLabel, hint){
  return new Promise(function(res){
    App.sheet({
      title: title,
      body: '<label class="fld"><span>'+(hint||'이름')+'</span>'
        + '<input id="snAskT" value="'+esc(value||'')+'" placeholder="예: 추수감사주일"></label>',
      footer: '<button class="btn" data-no>취소</button><button class="btn primary" data-yes>'+esc(okLabel||'저장')+'</button>'
    });
    var inp = document.getElementById('snAskT');
    if(inp){ setTimeout(function(){ inp.focus(); inp.select() }, 80) }
    document.querySelector('[data-no]').onclick = function(){ App.closeSheet(); res(null) };
    document.querySelector('[data-yes]').onclick = function(){
      var v = (document.getElementById('snAskT').value||'').trim();
      App.closeSheet();
      res(v || null);
    };
  });
}

SN.seasonNew = async function(forEdit){
  var d = ensure();
  var name = await askText('새 절기', '', '만들기', '절기 이름');
  if(!name) return;
  var s = {id:uid('ss'), name:name, created:new Date().toISOString()};
  d.snSeasons.push(s);
  App.save();
  if(forEdit && ED.rec){
    ED.rec.seasons = [s.id];
    App.save();
    SN.openEditor(ED.rec.id, {isNew:ED.isNew});
    App.toast('절기 「'+name+'」에 넣었습니다');
    return;
  }
  d.ui.snSeason = s.id;
  SN.renderSafe();
  App.toast('절기 「'+name+'」을 만들었습니다');
};

SN.seasonRename = async function(sid){
  var s = seasonOf(sid); if(!s) return;
  var name = await askText('절기 이름 바꾸기', s.name, '저장');
  if(!name || name === s.name) return;
  s.name = name; App.save(); SN.renderSafe(); App.toast('이름을 바꿨습니다');
};

SN.seasonDel = async function(sid){
  var s = seasonOf(sid); if(!s) return;
  var d = ensure();
  var n = d.snotes.filter(function(x){ return (x.seasons||[]).indexOf(sid) >= 0 }).length;
  var ok = await App.ask('절기 「'+s.name+'」을 지울까요?\n\n노트 '+n+'편은 지워지지 않고, 이 절기 연결만 풀립니다.', '절기 지우기');
  if(!ok) return;
  d.snSeasons = d.snSeasons.filter(function(x){ return x.id !== sid });
  d.snotes.forEach(function(x){
    if((x.seasons||[]).indexOf(sid) >= 0) x.seasons = x.seasons.filter(function(v){ return v !== sid });
  });
  if(d.ui.snSeason === sid) d.ui.snSeason = '';
  App.save(); SN.renderSafe(); App.toast('절기를 지웠습니다');
};

SN.seasonLink = function(sid){
  var s = seasonOf(sid); if(!s) return;
  var d = ensure();
  var list = d.snotes.filter(function(n){ return (n.seasons||[]).indexOf(sid) < 0 });
  list.sort(byDateDesc);
  var body = '<p class="muted" style="margin:0 0 8px">「'+esc(s.name)+'」에 넣을 노트를 고르세요. 노트 원본은 그대로 남습니다.</p>'
    + '<input class="sn-search" id="snPickQ" placeholder="제목 · 본문 구절로 찾기" style="margin-bottom:8px">'
    + '<div style="max-height:52vh;overflow:auto;display:flex;flex-direction:column;gap:6px" id="snPickList">'
    + list.map(function(n){
        return '<button class="sn-rrow" type="button" data-action="sn-season-add" data-sid="'+sid+'" data-id="'+n.id+'" data-q="'+esc((n.title+' '+n.passage+' '+n.audience).toLowerCase())+'">'
          + '<span class="lb" style="color:'+SN.CAT(n.cat).color+'">'+esc(shortCat(n))+'</span>'
          + '<span class="tx"><b>'+esc(n.title||'제목 없음')+'</b><i>'+esc((n.date?App.fmtDate(n.date):'')+(n.passage?' · '+n.passage:''))+'</i></span>'
        + '</button>';
      }).join('') || '<p class="muted" style="font-size:12px">넣을 노트가 없습니다.</p>'
    + '</div>';
  App.sheet({title:'기존 노트를 절기에 넣기', body:body, footer:'<button class="btn" data-action="sheet-close">닫기</button>'});
  var q = document.getElementById('snPickQ');
  if(q) q.addEventListener('input', function(){
    var v = q.value.trim().toLowerCase();
    Array.prototype.forEach.call(document.querySelectorAll('#snPickList [data-action]'), function(b){
      b.style.display = (!v || (b.getAttribute('data-q')||'').indexOf(v)>=0) ? '' : 'none';
    });
  });
};

/* ══════════════════════════════════════════════════════════
   백업 (노트 전체 JSON)
   ══════════════════════════════════════════════════════════ */
SN.backupSheet = function(){
  var d = ensure();
  var recsN = ((d.recs||[])).length;
  var mi = SN.mergeBackupInfo();
  var body = '<div class="sn-bk">'
    + '<p style="margin:0 0 6px">설교 <b>'+d.snotes.length+'편</b> · 절기 <b>'+d.snSeasons.length+'개</b>를 파일로 내려받거나, 붙여넣어 되살릴 수 있습니다.</p>'
    + '<div class="row">'
      + '<button class="btn primary" data-action="sn-backup-save">파일로 내려받기</button>'
      + '<button class="btn" data-action="sn-backup-copy">텍스트로 복사</button>'
    + '</div>'
    + '<p class="sn-bk-note">녹음 파일은 백업에 포함되지 않습니다 — 기기로 내려받아 보관하세요.'
      + (recsN ? ' (녹음 '+recsN+'개)' : '') + '</p>'
    + '<div class="row"><button class="btn" data-action="sn-backup-share">드라이브로 보내기</button></div>'
    + '<p class="sn-bk-hint">공유 시트에서 드라이브를 고르시면 됩니다.</p>'
    + '<p style="margin:14px 0 0"><b>되살리기</b> — 백업 파일의 내용을 붙여넣고 눌러 주세요.</p>'
    + '<textarea id="snBkText" placeholder="여기에 백업 JSON을 붙여넣으세요"></textarea>'
    + '<div class="row"><button class="btn" data-action="sn-backup-load">붙여넣은 내용으로 되살리기</button></div>'
    + (mi ? '<p style="margin:16px 0 0"><b>통합 전 자료</b> — '+esc(mi.at.slice(0,10))+' 보관'
        + '<br>설교 기록 '+mi.sermons+'편 · 노트 '+mi.notes+'편은 기기에 그대로 남아 있습니다.</p>'
        + '<div class="row">'
          + '<button class="btn" data-action="sn-merge-backup">통합 전 자료 내려받기</button>'
          + '<button class="btn" data-action="sn-merge-restore">통합 전으로 되돌리기</button>'
        + '</div>' : '')
    + '</div>';
  App.sheet({title:'설교 노트 백업', body:body, footer:'<button class="btn" data-action="sheet-close">닫기</button>'});
};

/* 통합 전 자료 — 내려받기 / 되돌리기 */
SN.downloadMergeSnapshot = function(){
  try{
    var raw = localStorage.getItem(MERGE_BK); if(!raw){ App.toast('보관된 자료가 없습니다'); return }
    App.download('설교노트-통합전-보관-'+today()+'.json', raw);
    App.toast('통합 전 자료를 내려받았습니다');
  }catch(e){ App.toast('내려받지 못했습니다') }
};
SN.restorePreMerge = async function(){
  var info = SN.mergeBackupInfo();
  if(!info){ App.toast('보관된 자료가 없습니다'); return }
  var ok = await App.ask('통합 전('+info.at.slice(0,10)+')의 설교 기록 '+info.sermons+'편으로 되돌릴까요?\n\n그 뒤에 쓴 노트와 원고는 그대로 남습니다. 되돌린 뒤에는 통합을 다시 하지 않습니다.', '되돌리기');
  if(!ok) return;
  var d = ensure();
  var p = null;
  try{ p = JSON.parse(localStorage.getItem(MERGE_BK)||'null') }catch(e){}
  if(!p){ App.toast('보관된 자료를 읽지 못했습니다'); return }
  var oldIds = {};
  (p.sermons||[]).forEach(function(s){ if(s && s.id) oldIds[s.id] = 1 });
  /* 통합 뒤에 새로 만든 설교 기록은 남기고, 통합 전 163편은 그 모습 그대로 */
  var newer = (d.sermons||[]).filter(function(s){ return s && !oldIds[s.id] });
  d.sermons = (p.sermons||[]).map(function(s){ return Object.assign({}, s) }).concat(newer);
  if(Array.isArray(p.seasons)){
    var have = {};
    d.snSeasons.forEach(function(s){ have[s.id] = 1 });
    p.seasons.forEach(function(s){ if(s && !have[s.id]) d.snSeasons.push(s) });
  }
  d.snMerge = 'skip';              /* 자동으로 다시 합치지 않는다 */
  App.save(); App.closeSheet(); SN.renderSafe();
  App.toast('통합 전 설교 기록으로 되돌렸습니다');
};

function backupData(){
  var d = ensure();
  /* 녹음은 목록만 — 소리 파일(Blob)은 IndexedDB 에 있고 백업 JSON 에는 넣지 않는다 */
  var recs = (d.recs||[]).map(function(r){
    return {id:r.id, kind:r.kind, ownerId:r.ownerId, title:r.title, date:r.date, dur:r.dur||0, at:r.at||''};
  });
  return {kind:'sermon-notes', v:3, exportedAt:new Date().toISOString(),
    notes:d.snotes, seasons:d.snSeasons, bible:d.snBible, chips:d.snChipCustom||{aud:[],tag:[]}, recs:recs};
}
SN.backupSave = function(){
  try{
    App.download('설교노트-백업-'+today()+'.json', JSON.stringify(backupData(), null, 1));
    App.toast('백업 파일을 내려받았습니다');
  }catch(e){ App.toast('내려받지 못했습니다') }
};
SN.backupShare = function(){
  try{
    var txt = JSON.stringify(backupData(), null, 1);
    var blob = new Blob([txt], {type:'application/json'});
    var name = '설교노트-백업-'+today()+'.json';
    REC.shareFile(blob, name, {title:'설교 노트 백업'}).then(function(how){
      App.toast(how === 'shared' ? '공유 시트로 보냈습니다' : (how === 'cancel' ? '보내기를 취소했습니다' : '백업 파일을 내려받았습니다'));
    });
  }catch(e){ App.toast('백업 파일을 만들지 못했습니다') }
};
SN.backupCopy = function(){
  var txt = JSON.stringify(backupData());
  var done = function(){ App.toast('복사했습니다') };
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(done, function(){ fallback() });
    }else fallback();
  }catch(e){ fallback() }
  function fallback(){
    var ta = document.getElementById('snBkText');
    if(ta){ ta.value = txt; ta.select(); }
    try{ document.execCommand('copy'); done() }catch(e){ App.toast('복사하지 못했습니다 — 상자에서 직접 복사해 주세요') }
  }
};
SN.backupLoad = function(){
  var ta = document.getElementById('snBkText');
  var raw = ta ? ta.value.trim() : '';
  if(!raw){ App.toast('붙여넣은 내용이 없습니다'); return }
  var p = null;
  try{ p = JSON.parse(raw) }catch(e){ App.toast('JSON을 읽을 수 없습니다'); return }
  var notes = p.notes || (Array.isArray(p) ? p : null);
  if(!notes || !Array.isArray(notes)){ App.toast('설교 노트 백업 파일이 아닙니다'); return }
  var d = ensure();
  var byId = {};
  d.snotes.forEach(function(n){ byId[n.id] = n });
  var add = 0, upd = 0;
  notes.forEach(function(n){
    if(!n || !n.id) return;
    if(byId[n.id]){
      /* 기존 노트 — 비어 있는 항목만 채운다(덮어쓰지 않음) */
      Object.keys(n).forEach(function(k){
        if(k === 'id') return;
        if(byId[n.id][k] === undefined || byId[n.id][k] === '' ||
           (Array.isArray(byId[n.id][k]) && !byId[n.id][k].length)) { byId[n.id][k] = n[k]; upd++ }
      });
    }else{
      d.snotes.push(n); byId[n.id] = n; add++;
    }
  });
  (p.seasons||[]).forEach(function(s){
    if(!s || !s.id) return;
    if(!d.snSeasons.some(function(x){ return x.id === s.id })) d.snSeasons.push(s);
  });
  if(p.bible && typeof p.bible === 'object'){
    Object.keys(p.bible).forEach(function(k){ if(!d.snBible[k]) d.snBible[k] = p.bible[k] });
  }
  /* 녹음 목록(제목·날짜·길이)도 함께 — 소리 파일은 이 기기에 있는 것만 남는다 */
  if(Array.isArray(p.recs)){
    var have = {};
    (d.recs||[]).forEach(function(r){ if(r && r.id) have[r.id] = 1 });
    p.recs.forEach(function(r){ if(r && r.id && !have[r.id]) d.recs.push(r) });
  }
  /* 직접 더한 대상·키워드도 함께 되살린다 */
  if(p.chips && typeof p.chips === 'object'){
    var cu = customChips('aud'), ct = customChips('tag');
    (p.chips.aud||[]).forEach(function(v){ if(v && cu.indexOf(v) < 0) cu.push(v) });
    (p.chips.tag||[]).forEach(function(v){ if(v && ct.indexOf(v) < 0) ct.push(v) });
  }
  App.save(); App.closeSheet(); SN.renderSafe();
  App.toast('노트 '+add+'편 추가 · '+upd+'항목 채움');
};

/* ══════════════════════════════════════════════════════════
   성경 본문 — 개역한글 내장 / 개역개정 붙여넣기
   ══════════════════════════════════════════════════════════ */
var BIBLE = {krv:null, loading:false, cbs:[]};
var BOOKS = [
  {n:'창세기', a:['창세기','창']}, {n:'출애굽기', a:['출애굽기','출']}, {n:'레위기', a:['레위기','레']},
  {n:'민수기', a:['민수기','민']}, {n:'신명기', a:['신명기','신']}, {n:'여호수아', a:['여호수아','수']},
  {n:'사사기', a:['사사기','삿']}, {n:'룻기', a:['룻기','룻']}, {n:'사무엘상', a:['사무엘상','삼상']},
  {n:'사무엘하', a:['사무엘하','삼하']}, {n:'열왕기상', a:['열왕기상','왕상']}, {n:'열왕기하', a:['열왕기하','왕하']},
  {n:'역대상', a:['역대상','대상']}, {n:'역대하', a:['역대하','대하']}, {n:'에스라', a:['에스라','스']},
  {n:'느헤미야', a:['느헤미야','느']}, {n:'에스더', a:['에스더','에']}, {n:'욥기', a:['욥기','욥']},
  {n:'시편', a:['시편','시']}, {n:'잠언', a:['잠언','잠']}, {n:'전도서', a:['전도서','전']},
  {n:'아가', a:['아가','아']}, {n:'이사야', a:['이사야','사']}, {n:'예레미야', a:['예레미야','렘']},
  {n:'예레미야애가', a:['예레미야애가','애가','애']}, {n:'에스겔', a:['에스겔','겔']}, {n:'다니엘', a:['다니엘','단']},
  {n:'호세아', a:['호세아','호']}, {n:'요엘', a:['요엘','욜']}, {n:'아모스', a:['아모스','암']},
  {n:'오바댜', a:['오바댜','옵']}, {n:'요나', a:['요나','욘']}, {n:'미가', a:['미가','미']},
  {n:'나훔', a:['나훔','나']}, {n:'하박국', a:['하박국','합']}, {n:'스바냐', a:['스바냐','습']},
  {n:'학개', a:['학개','학']}, {n:'스가랴', a:['스가랴','슥']}, {n:'말라기', a:['말라기','말']},
  {n:'마태복음', a:['마태복음','마태','마']}, {n:'마가복음', a:['마가복음','마가','막']}, {n:'누가복음', a:['누가복음','누가','눅']},
  {n:'요한복음', a:['요한복음','요한복음','요']}, {n:'사도행전', a:['사도행전','행']}, {n:'로마서', a:['로마서','롬']},
  {n:'고린도전서', a:['고린도전서','고전']}, {n:'고린도후서', a:['고린도후서','고후']}, {n:'갈라디아서', a:['갈라디아서','갈']},
  {n:'에베소서', a:['에베소서','엡']}, {n:'빌립보서', a:['빌립보서','빌']}, {n:'골로새서', a:['골로새서','골']},
  {n:'데살로니가전서', a:['데살로니가전서','살전']}, {n:'데살로니가후서', a:['데살로니가후서','살후']},
  {n:'디모데전서', a:['디모데전서','딤전']}, {n:'디모데후서', a:['디모데후서','딤후']},
  {n:'디도서', a:['디도서','딛']}, {n:'빌레몬서', a:['빌레몬서','몬']}, {n:'히브리서', a:['히브리서','히']},
  {n:'야고보서', a:['야고보서','약']}, {n:'베드로전서', a:['베드로전서','벧전']}, {n:'베드로후서', a:['베드로후서','벧후']},
  {n:'요한일서', a:['요한일서','요일']}, {n:'요한이서', a:['요한이서','요이']}, {n:'요한삼서', a:['요한삼서','요삼']},
  {n:'유다서', a:['유다서','유']}, {n:'요한계시록', a:['요한계시록','계시록','계']}
];
var ALIAS = [];
BOOKS.forEach(function(b,i){
  b.a.forEach(function(x){ ALIAS.push({k:x, i:i}) });
  ALIAS.push({k:b.n, i:i});
});
ALIAS.sort(function(a,b){ return b.k.length - a.k.length });

function parseRef(q){
  var s = String(q||'').replace(/\s+/g,'').replace(/[~〜]/g,'-').replace(/–/g,'-');
  if(!s) return null;
  var hit = null;
  for(var i=0;i<ALIAS.length;i++){
    if(s.indexOf(ALIAS[i].k) === 0){ hit = ALIAS[i]; break }
  }
  if(!hit) return null;
  var rest = s.slice(hit.k.length);
  rest = rest.replace(/장/g,':').replace(/편/g,':').replace(/절/g,'');
  rest = rest.replace(/^:+/, ':').replace(/:+$/, '');
  var m = /^(\d+)(?::(\d+)(?:-(\d+))?)?$/.exec(rest);
  if(!m) return null;
  var ch = +m[1], v1 = m[2] ? +m[2] : 0, v2 = m[3] ? +m[3] : v1;
  if(!ch) return null;
  if(v1 && v2 && v2 < v1){ var t = v1; v1 = v2; v2 = t }
  return {bi:hit.i, book:BOOKS[hit.i].n, ch:ch, v1:v1, v2:v2, text:q.trim()};
}
SN.parseRef = parseRef;

function refKey(r){
  return r.book+' '+r.ch+(r.v1?':'+r.v1+(r.v2&&r.v2!==r.v1?'-'+r.v2:''):'');
}
function loadKRV(cb){
  if(BIBLE.krv) return cb(BIBLE.krv);
  BIBLE.cbs.push(cb);
  if(BIBLE.loading) return;
  BIBLE.loading = true;
  fetch('assets/bible/krv.json', {cache:'force-cache'}).then(function(r){ return r.json() }).then(function(j){
    BIBLE.krv = j; BIBLE.loading = false;
    var q = BIBLE.cbs; BIBLE.cbs = []; q.forEach(function(f){ try{f(j)}catch(e){} });
  }).catch(function(e){
    BIBLE.loading = false;
    var q = BIBLE.cbs; BIBLE.cbs = [];
    q.forEach(function(f){ try{f(null)}catch(err){} });
  });
}

/* ══════════════════════════════════════════════════════════
   두 본문 나란히 — 개역한글(앱에 담은 본문) · 개역개정(붙여넣어 기기에 저장한 본문)
   개역개정은 저작권(2068년까지) 때문에 앱에 담거나 받아오지 않는다.
   목사님이 붙여넣어 둔 구절만 그 자리에서 불러와 왼쪽·오른쪽 두 칸으로 함께 보인다.
   ══════════════════════════════════════════════════════════ */
var DUAL = {open:''};       /* 지금 붙여넣기 칸이 열린 구절 키 */

function kr2Of(key){
  var rec = ((ensure().snBible || {})[key] || {}).kr2;
  return rec && String(rec.text || '').trim() ? rec : null;
}
function kr2LineList(rec){
  if(!rec) return [];
  return String(rec.text || '').split(/\n+/).map(function(l){ return l.replace(/\s+$/, '') })
    .filter(function(l){ return l.trim() });
}
/* "1 태초에…"처럼 절 번호를 붙여 넣어도 줄을 맞춘다 */
function kr2LineInfo(l){
  var m = /^\s*(\d{1,3})[.)]?\s+(.*)$/.exec(l);
  return m ? {v:+m[1], t:m[2]} : {v:0, t:String(l).replace(/^\s+/, '')};
}

function dualHTML(ref, opt){
  opt = opt || {};
  var r = typeof ref === 'string' ? parseRef(ref) : ref;
  if(!r) return '<div class="sn-bib-note">구절 표기를 알아보지 못했습니다.</div>';
  var key = refKey(r);
  var vs = versesOfRef(key);
  var rec = kr2Of(key);
  var open = DUAL.open && DUAL.open === key;

  var krv = '<div class="sn-dual-col">'
    + '<div class="sn-dual-h">개역한글<i>1961</i></div>'
    + (vs && vs.length
        ? '<ul class="sn-verses">' + vs.map(function(o, k){
            return '<li class="' + (k % 2 === 0 ? 'sn-dim' : '') + '"><span class="vno">' + o.v + '</span><span>' + esc(o.t) + '</span></li>';
          }).join('') + '</ul>'
        : '<div class="sn-dual-none">' + (BIBLE.krv ? '이 구절의 본문을 찾지 못했습니다.' : '본문을 불러오는 중입니다…') + '</div>')
    + '</div>';

  var kr2head = '<div class="sn-dual-h">개역개정'
    + (rec && ! open ? '<button class="sn-dual-re" type="button" data-action="sn-kr2-open" data-key="' + esc(key) + '">다시</button>' : '')
    + '</div>';
  var kr2body;
  if(open){
    kr2body = '<textarea class="sn-paste" id="snKr2Ta" data-key="' + esc(key) + '" placeholder="개역개정 본문을 여기에 붙여넣으세요">' + esc(rec ? rec.text : '') + '</textarea>'
      + '<div class="sn-dual-acts">'
        + '<button class="sn-tool on" type="button" data-action="sn-kr2-save" data-key="' + esc(key) + '">저장</button>'
        + '<button class="sn-tool" type="button" data-action="sn-kr2-cancel">닫기</button>'
      + '</div>';
  } else if(rec){
    var lines = kr2LineList(rec).map(kr2LineInfo);
    kr2body = '<ul class="sn-verses kr2">' + lines.map(function(o, k){
      return '<li class="' + (k % 2 === 0 ? 'sn-dim' : '') + '"><span class="vno">' + (o.v || '') + '</span><span>' + esc(o.t) + '</span></li>';
    }).join('') + '</ul>';
  } else {
    kr2body = '<button class="sn-dual-empty" type="button" data-action="sn-kr2-open" data-key="' + esc(key) + '">'
      + '개역개정 — 눌러서 붙여넣기</button>';
  }
  var kr2 = '<div class="sn-dual-col kr2">' + kr2head + kr2body + '</div>';

  return '<div class="sn-dual' + (opt.cls ? ' ' + opt.cls : '') + '" data-ref="' + esc(key) + '">'
    + (opt.label ? '<div class="sn-dual-lb">' + esc(opt.label) + '</div>' : '')
    + '<div class="sn-dual-grid">' + krv + kr2 + '</div>'
    + (opt.actions || '')
    + (opt.src === false ? ''
        : '<div class="sn-bib-src">' + (opt.src === 'short'
            ? '개역한글 — 개역한글판(대한성서공회, 1961) · 개역개정은 목사님이 이 기기에 붙여넣어 저장한 본문'
            : '개역한글 — 성경전서 개역한글판(대한성서공회, 1961) · 공개 배포본을 앱에 담았습니다'
              + '<br>개역개정 — 저작권이 있어 앱에 담지 않았습니다 · 목사님이 이 기기에 붙여넣어 저장한 본문입니다')
          + '</div>')
    + '</div>';
}

/* 붙여넣기 저장 뒤에 열려 있는 화면을 다시 그린다 */
function drawDualViews(){
  var e;
  if((e = document.getElementById('snBib')) && !e.hidden){ drawBible(); return }
  if((e = document.getElementById('snTopic')) && !e.hidden){ drawTopics(); return }
  if((e = document.getElementById('snEdit')) && !e.hidden){
    refreshEdDual(true);
    try{ SNBK.rerender() }catch(err){}
    return;
  }
  if((e = document.getElementById('snPrev')) && !e.hidden){ SNBK.refreshScripture(); return }
  if((e = document.getElementById('snRead')) && !e.hidden && CUR.note){ SN.openRead(CUR.note.id); return }
}

/* 노트에 담긴 구절 — "[개역한글] 시 23:1-4" 줄에서 구절을 걷어낸다 */
function scrRefs(txt){
  var out = [], seen = {};
  String(txt||'').split(/\n+/).forEach(function(l){
    var m = /^\s*\[(개역한글|개역개정)\]\s*(.+?)\s*$/.exec(l);
    if(!m) return;
    var p = parseRef(m[2]);
    if(!p) return;
    var k = refKey(p);
    if(seen[k]) return; seen[k] = 1; out.push(k);
  });
  return out;
}
/* 구절 표기·절 번호 줄이 아닌, 목사님이 직접 적은 줄 */
function scrExtra(txt){
  var extra = [];
  String(txt||'').split(/\n+/).forEach(function(l){
    if(!l.trim()) return;
    if(/^\s*\[(개역한글|개역개정)\]/.test(l)) return;
    if(/^\s*\d{1,3}\s+\S/.test(l)) return;
    extra.push(l.trim());
  });
  return extra;
}
function noteRefs(n){
  var refs = scrRefs(n && n.scripture);
  if(!refs.length){ var p = parseRef((n && n.passage) || ''); if(p) refs = [refKey(p)]; }
  return refs;
}

/* 편집 화면 ⑥ 성경 말씀 밑에 붙는 두 칸 */
function edScriptureDualHTML(n){
  var refs = noteRefs(n);
  if(!refs.length){
    return '<div class="sn-bib-note" style="margin-top:7px">본문 구절(③)을 적으면 여기에 개역한글과 개역개정이 나란히 나옵니다. '
      + '개역개정은 붙여넣어 두면 다음부터 저절로 붙어 나옵니다.</div>';
  }
  return refs.map(function(k){ return dualHTML(k, {label:k, cls:'in-ed', src:'short'}) }).join('');
}
function refreshEdDual(force){
  var box = document.getElementById('snEScrDual');
  var n = ED.rec;
  if(!box || !n) return;
  var refs = noteRefs(n);
  if(DUAL.open && refs.indexOf(DUAL.open) < 0) DUAL.open = '';
  var sig = refs.join(',') + '|' + DUAL.open + '|' + refs.map(function(k){ var r = kr2Of(k); return r ? String(r.at || 'y') : '' }).join(',');
  if(!force && box._sig === sig) return;
  box._sig = sig;
  box.innerHTML = edScriptureDualHTML(n);
}

var BIB = {q:'', ref:null, cache:{}};

SN.openBible = function(opts){
  var el = document.getElementById('snBib');
  if(!el){
    el = document.createElement('div');
    el.id = 'snBib'; el.className = 'sn-ov'; el.hidden = true;
    document.body.appendChild(el);
  }
  BIB.for = opts || {};             /* {noteId} — 없으면 새 노트로 */
  document.body.appendChild(el);    /* 나중에 연 화면이 위로 오게 */
  var pre = '';
  if(BIB.for.noteId){
    var n = findNote(BIB.for.noteId);
    if(n && n.passage) pre = n.passage;
  }
  BIB.q = pre || BIB.q || '';
  BIB.ref = pre ? parseRef(pre) : null;
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  drawBible();
  if(!BIBLE.krv) loadKRV(function(){ var e2 = document.getElementById('snBib'); if(e2 && !e2.hidden) drawBible() });
  setTimeout(function(){ var i = document.getElementById('snBibQ'); if(i){ i.focus(); i.select() } }, 80);
};

function drawBible(){
  var el = document.getElementById('snBib'); if(!el) return;
  el.innerHTML = ''
    + '<div class="sn-ov-h">'
      + '<button class="sn-ov-btn" type="button" data-action="sn-bib-close">닫기</button>'
      + '<span class="tt">본문 검색</span>'
      + '<span style="width:44px"></span>'
    + '</div>'
    + '<div class="sn-bib-b">'
      + '<div class="sn-bib-q">'
        + '<input id="snBibQ" type="search" value="'+esc(BIB.q)+'" placeholder="창 1:1-5 · 롬 8:28 · 시 23" autocomplete="off">'
        + '<button type="button" data-action="sn-bib-go">찾기</button>'
      + '</div>'
      + '<div class="sn-bib-pane" id="snBibPane">' + biblePaneHTML() + '</div>'
    + '</div>';
  var i = document.getElementById('snBibQ');
  if(i){
    i.addEventListener('input', function(){ BIB.q = i.value });
    i.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); SN.bibGo() } });
  }
}

function biblePaneHTML(){
  var r = BIB.ref;
  if(!r){
    return '<div class="sn-bib-note">구절을 적고 <b>찾기</b>를 눌러 주세요. 예: <b>창 1:1-5</b> · <b>롬 8:28</b> · <b>시 23</b>'
      + '<br>구절 표기를 알아보지 못하면 지어내지 않고 여기서 멈춥니다.</div>';
  }
  var key = refKey(r);
  return (BIBLE.krv ? '' : '')
    + dualHTML(key, {label:key})
    + '<div class="sn-bib-actions">'
      + '<button class="btn primary" type="button" data-action="sn-bib-insert">원고에 「성경 말씀」로 넣기</button>'
    + '</div>';
}

SN.bibGo = function(){
  var i = document.getElementById('snBibQ');
  if(i) BIB.q = i.value;
  var r = parseRef(BIB.q);
  if(!r){
    BIB.ref = null;
    var pane = document.getElementById('snBibPane');
    if(pane) pane.innerHTML = '<div class="sn-bib-note">「'+esc(BIB.q)+'」 — 구절 표기를 알아보지 못했습니다.<br>'
      + '책 이름과 장·절을 이렇게 적어 주세요: <b>창 1:1-5</b> · <b>롬 8:28</b> · <b>시 23</b></div>';
    App.toast('구절 표기를 확인해 주세요');
    return;
  }
  BIB.ref = r;
  if(!BIBLE.krv){
    loadKRV(function(){ var p = document.getElementById('snBibPane'); if(p && !DUAL.open) p.innerHTML = biblePaneHTML() });
  }
  var pane = document.getElementById('snBibPane');
  if(pane) pane.innerHTML = biblePaneHTML();
};

/* 한 구절을 「성경 말씀」에 넣을 때 — 두 본문을 다 넣어 낭독 화면에서도 같이 보이게 */
function refBlockText(ref){
  var r = typeof ref === 'string' ? parseRef(ref) : ref;
  if(!r) return '';
  var key = refKey(r);
  var parts = [];
  var vs = versesOfRef(key);
  if(vs && vs.length) parts.push('[개역한글] '+key+'\n'+vs.map(function(o){ return o.v+' '+o.t }).join('\n'));
  var rec = kr2Of(key);
  if(rec){
    var lines = kr2LineList(rec).map(kr2LineInfo);
    parts.push('[개역개정] '+key+'\n'+lines.map(function(o){ return (o.v ? o.v+' ' : '')+o.t }).join('\n'));
  }
  return parts.join('\n\n');
}
SN.refBlockText = refBlockText;

SN.bibInsert = function(){
  var r = BIB.ref; if(!r){ App.toast('먼저 구절을 찾아 주세요'); return }
  var key = refKey(r);
  /* 블록 편집기에서 고른 성경 구절 블록에 넣는다 */
  if(BIB.for && BIB.for.blockId){
    var bk = (ED.blocks||[]).filter(function(b){ return b.id === BIB.for.blockId })[0];
    if(bk){
      bk.ref = key; bk.type = 'scr';
      try{ A['sn-bib-close']() }catch(e){}
      ED.dirty = true; queueSave();
      SNBK.render(bk.id, 'end');
      App.toast('「'+key+'」를 구절 블록에 넣었습니다');
      return;
    }
  }
  var block = refBlockText(r);
  if(!block){ App.toast('넣을 본문이 없습니다'); return }
  if(BIB.for && BIB.for.noteId){
    var n = findNote(BIB.for.noteId);
    if(n){
      n.scripture = (n.scripture ? String(n.scripture).replace(/\s+$/,'')+'\n\n' : '') + block;
      n.updatedAt = new Date().toISOString();
      App.save();
      var ta = document.getElementById('snEScr');
      if(ta && ED.rec === n) ta.value = n.scripture;
      if(ED.rec === n) refreshEdDual(true);
      try{ A['sn-bib-close']() }catch(e){}
      App.toast('「성경 말씀」에 넣었습니다');
      return;
    }
  }
  /* 편집 중이 아니면 — 그 본문으로 새 노트를 열어 둔다 */
  var d = ensure();
  var rec = SN.newNote(d.ui.snoteCat, {scripture:block});
  App.toast('새 노트에 넣었습니다 · 제목을 적어 주세요');
};

/* ══════════════════════════════════════════════════════════
   설교 기본 구조 — 안내 화면 · 새 설교 골격 (2026-12-11 목사님 지시)
   "그 구조를 내 설교 노트에 기본 구조로 잡고, 그 구조에 대한 이야기를
    설명을 해주고, 난 이 구조로 설교를 썼다."
   기준 문서: work/52주-강해설교/설교-기본구조.md (2026-12-11 확정)
   ─ 여섯 단계와 체크리스트는 그 문서를 그대로 옮겼다.
   ─ 새 설교에는 여섯 칸 소제목(서론·본문 강해·복음·적용·결론)을 미리 넣는다(tpl).
     기존 설교의 원고·필드는 건드리지 않는다 — 빈 새 노트에만. */
var STRUCT = {
  head:'그레이다너스의 본문 구분과 그리스도 중심 틀 위에, 로빈슨의 ‘대지 하나’와 채펠의 ‘FCF’를 얹었습니다. 모든 강해 설교는 이 구조로 씁니다.',
  steps:[
    { t:'본문 단락 정하기', tag:'그레이다너스',
      p:['절 수가 아니라 <b>단락(pericope)</b> 단위로 나눕니다. 서사는 장면에서 끊습니다 — 장면 전환 · 인물 이동 · 대화의 시작.',
         '한 단락이 한 편의 설교입니다. 52주 편성표에서 미리 정해 둡니다 — 창세기는 평균 한 장에 한 주 꼴, 원시사는 더 짧게.'] },
    { t:'대지 하나 잡기', tag:'로빈슨',
      p:['본문에서 <b>하나의 대지</b>를 뽑습니다. 대지는 ‘본문이 말하는 주어 + 그 주어에 대해 말하는 술어’ 한 문장입니다.',
         '소제목은 모두 이 대지를 받치도록만 둡니다. 대지가 둘이면 설교를 나누거나 단락을 자릅니다.'] },
    { t:'타락한 상태의 초점 — FCF', tag:'채펠',
      p:['이 본문이 겨누는 <b>인간의 깨어진 상태와 필요</b>를 한 문장으로 적습니다. “이 본문이 없으면 무너지는 것은 무엇인가.”',
         '적용은 여기서 출발합니다. 교훈적인 ‘더 잘하라’로 끝나지 않게 합니다.'] },
    { t:'그리스도 중심 연결', tag:'그레이다너스',
      p:['본문이 구속사 안에서 그리스도를 어떻게 가리키는지 <b>한 줄로</b> 적습니다. 알레고리로 억지 연결하지 않습니다.',
         '길은 정해진 것만 씁니다 — 구속사적 진전 · 약속-성취 · 유형 · 종적 주제 · 대조 · 신약의 인용.',
         'FCF(3)와 이 연결(4)이 만나는 자리가 곧 복음이 선포되는 자리입니다.'] },
    { t:'설교문 쓰기 — 여섯 칸', tag:'설교문',
      six:[
        ['제목·본문','제목은 대지를 회중의 말로 옮긴 것'],
        ['서론','회중을 본문 앞에 세운다 (2~4문단). 이야기라면 장면을 먼저 보여 준다'],
        ['본문 강해','소제목 2~4개. 관찰 → 해석. 원어는 괄호로 짧게만'],
        ['복음','FCF를 드러내고 그리스도 안에서 주시는 은혜를 선포한다'],
        ['적용','오늘의 삶·가정·교회·직분으로. 한두 가지로 좁게, 구체적으로'],
        ['결론','대지로 돌아와 한 번 더 조이고 기도로 넘긴다']
      ],
      note:'4,000~5,000자 · 낭독 20~25분 · 담백한 문어체, ‘여러분’, 개혁주의. 인용은 “ ”. 1인칭 체험담은 실제로 겪으신 일에만.' },
    { t:'마무리 메모', tag:'메모',
      p:['글 끝에 「설교 메모」 3줄 — 대지 · FCF · 그리스도 연결. 그리고 「다음 주 본문」 1줄.'] }
  ],
  checks:[
    '단락 확정 (편성표와 대조)',
    '대지 한 문장',
    'FCF 한 문장',
    '그리스도 연결 한 문장 (길 표시 — 구속사 · 약속-성취 · 유형 · 종적 주제 · 대조 · 신약 인용)',
    '여섯 칸 채우기',
    '소제목이 모두 대지를 받치고 있는지 확인',
    '적용이 ‘더 잘하라’로 끝나지 않는지 확인',
    '분량 · 인용부호 · 오타 확인'
  ]
};

/* 새 설교의 본문 골격 — 소제목 다섯 개와 각 칸의 안내 문구.
   tpl:1 은 «기본 구조가 넣은 줄»이라는 표시 — 원고가 빈 새 노트로 판단할 때 쓴다. */
function structSkeleton(n){
  if(!n) return n;
  if(Array.isArray(n.blocks) && n.blocks.length) return n;
  if(String(n.body||'').replace(/<[^>]*>/g,'').trim()) return n;
  var head = function(t){ return {id:uid('b'), type:'h2', text:t, tpl:1} };
  var line = function(ph){ return {id:uid('b'), type:'p', text:'', tpl:1, ph:ph} };
  n.blocks = [
    head('서론'),       line('회중을 본문 앞에 세운다 — 2~4문단'),
    head('본문 강해'),  line('소제목 2~4개 · 관찰 → 해석'),
    head('복음'),       line('FCF를 드러내고 그리스도의 은혜를 선포'),
    head('적용'),       line('삶 · 가정 · 교회 · 직분으로 — 구체적으로'),
    head('결론'),       line('대지로 돌아와 기도로 넘긴다')
  ];
  return n;
}
/* 골격만 있고 쓴 것이 없는가 — 새 노트를 닫을 때 지울지 정한다 */
function onlySkeleton(n){
  var bl = (n && Array.isArray(n.blocks)) ? n.blocks : null;
  if(!bl) return false;
  return bl.every(function(b){
    if(!b || b.tpl) return true;
    if(b.type === 'hr' || b.type === 'scr') return false;
    return !String(b.text||'').replace(/<[^>]*>/g,'').trim();
  });
}

/* 편집 화면 — 대지 · FCF · 그리스도 연결 (블록 편집기에서 부른다) */
function structFieldsHTML(n){
  n = n || {};
  return '<div class="snb-struct" id="snbStruct">'
    + '<div class="snb-sh"><span class="lb">설교 기본 구조</span>'
      + '<button class="lnk" type="button" data-action="sn-struct-ov">여섯 단계 ›</button></div>'
    + '<div class="snb-sr"><label for="snEBig">대지</label>'
      + '<input class="sn-in" id="snEBig" value="'+esc(n.big||'')+'" placeholder="본문이 말하는 주어 + 술어 한 문장" autocomplete="off"></div>'
    + '<div class="snb-sr"><label for="snEFcf">FCF</label>'
      + '<input class="sn-in" id="snEFcf" value="'+esc(n.fcf||'')+'" placeholder="이 본문이 없으면 무너지는 것" autocomplete="off"></div>'
    + '<div class="snb-sr"><label for="snEChrist">그리스도 연결</label>'
      + '<input class="sn-in" id="snEChrist" value="'+esc(n.christ||'')+'" placeholder="구속사 · 약속-성취 · 유형 · 종적 주제 · 대조 · 인용" autocomplete="off"></div>'
  + '</div>';
}

/* 안내 화면 내용 — o.checks 를 넘기면 체크리스트를 그 설교에 대고 다시 볼 수 있다 */
function structHTML(o){
  o = o || {};
  var checks = Array.isArray(o.checks) ? o.checks : null;
  var done = 0;
  if(checks) checks.forEach(function(v){ if(v) done++ });
  var html = '<div class="st-hero"><span class="kick">SERMON STRUCTURE</span>'
    + '<h2>설교 기본 구조</h2><p>'+STRUCT.head+'</p></div>'
    + '<div class="st-steps">';
  STRUCT.steps.forEach(function(s, i){
    html += '<article class="st-step"><span class="no">'+(i+1)+'</span><div class="bd">'
      + '<div class="hd"><b>'+s.t+'</b><em>'+s.tag+'</em></div>'
      + (s.p||[]).map(function(t){ return '<p>'+t+'</p>' }).join('');
    if(s.six){
      html += '<div class="st-six">' + s.six.map(function(r, k){
        return '<div class="r"><i>'+(k+1)+'</i><b>'+r[0]+'</b><span>'+r[1]+'</span></div>';
      }).join('') + '</div>';
      if(s.note) html += '<div class="st-note">'+s.note+'</div>';
    }
    html += '</div></article>';
  });
  html += '</div>';
  html += '<div class="st-checks"><div class="st-checks-h"><b>쓰는 순서</b><span>'
    + (checks ? done+' / '+STRUCT.checks.length : '확인 '+STRUCT.checks.length) + '</span></div>';
  STRUCT.checks.forEach(function(t, i){
    var on = !!(checks && checks[i]);
    html += checks
      ? '<button class="st-check'+(on?' on':'')+'" type="button" data-action="sn-struct-check" data-i="'+i+'"><i>'+(on?'✓':'')+'</i><span>'+t+'</span></button>'
      : '<div class="st-check"><i></i><span>'+t+'</span></div>';
  });
  html += '</div>';
  if(o.cta){
    html += '<div class="sn-newwrap"><button class="sn-newbtn" type="button" data-action="sn-struct-new">'
      + App.icon('plus') + ' 이 구조로 새 설교 쓰기</button></div>'
      + '<div class="st-foot">새 설교를 열면 본문에 서론 · 본문 강해 · 복음 · 적용 · 결론 다섯 소제목이 미리 들어가고, 대지 · FCF · 그리스도 연결 칸이 함께 나옵니다. 쓰면서 하나씩 짚으려면 그 노트에서 「설교 기본 구조 › 여섯 단계」를 펴세요 — 이 설교의 체크리스트가 됩니다.</div>';
  }
  return html;
}

function renderStruct(){
  var d = ensure();
  var el = document.getElementById('sc-sermons'); if(!el) return;
  var back = d.ui.snStructFrom === 'list' ? '설교 목록' : '설교 노트';
  el.innerHTML = '<div class="sn-hubbar">'
    + '<button class="sn-back" type="button" data-action="sn-struct-back">‹ ' + back + '</button>'
    + '<span class="pb">6단계 · 확인 ' + STRUCT.checks.length + '</span>'
  + '</div>' + structHTML({cta:true});
}

/* 설교를 쓰다가 그 위에서 구조를 펴 본다 — 이 설교의 체크리스트 */
SN.openStructOv = function(){
  var n = ED.rec; if(!n) return;
  var el = document.getElementById('snStructOv');
  if(!el){
    el = document.createElement('div');
    el.id = 'snStructOv'; el.className = 'sn-ov snb-light sn-struct-ov';
  }
  document.body.appendChild(el);
  el.innerHTML = '<div class="snb-h">'
    + '<button class="snb-hb" type="button" data-action="sn-struct-ov-close">닫기</button>'
    + '<span class="tt">설교 기본 구조 — 이 설교 점검</span>'
    + '<button class="snb-hb strong" type="button" data-action="sn-struct-ov-close">확인</button>'
  + '</div><div class="snb-scroll"><div class="snb-doc">' + structHTML({checks:Array.isArray(n.checks) ? n.checks : []}) + '</div></div>';
  el.hidden = false;
  var sc = el.querySelector('.snb-scroll'); if(sc) sc.scrollTop = 0;
};

/* ══════════════════════════════════════════════════════════
   동작 등록 — 화면을 다시 그려도 살아 있게 App.ACT 에 건다
   ══════════════════════════════════════════════════════════ */
var A = App.ACT = App.ACT || {};

/* 설교 기본 구조 화면 */
A['sn-struct'] = function(){
  var d = ensure();
  d.ui.snStructFrom = (d.ui.sermonPage === 'list') ? 'list' : 'hub';
  d.ui.sermonPage = 'struct'; App.save(); SN.render();
  window.scrollTo({top:0, behavior:'instant'});
};
A['sn-struct-back'] = function(){
  var d = ensure();
  d.ui.sermonPage = d.ui.snStructFrom === 'list' ? 'list' : 'hub';
  App.save(); SN.render();
  window.scrollTo({top:0, behavior:'instant'});
};
A['sn-struct-new'] = function(){
  var d = ensure();
  SN.newNote(d.ui.snoteCat || 'sun', {});
};
A['sn-struct-ov'] = function(){ SN.openStructOv() };
A['sn-struct-ov-close'] = function(){
  var el = document.getElementById('snStructOv');
  if(el){ el.hidden = true; el.innerHTML = '' }
};
/* 이 설교의 「쓰는 순서」 — 짚은 대로 기기에 저장된다 */
A['sn-struct-check'] = function(el){
  var n = ED.rec; if(!n) return;
  var i = parseInt(el.getAttribute('data-i'), 10);
  if(!(i >= 0)) return;
  if(!Array.isArray(n.checks)) n.checks = [];
  n.checks[i] = !n.checks[i];
  el.classList.toggle('on', !!n.checks[i]);
  var box = el.querySelector('i'); if(box) box.textContent = n.checks[i] ? '✓' : '';
  var cnt = el.parentNode.querySelector('.st-checks-h span');
  if(cnt) cnt.textContent = n.checks.filter(Boolean).length + ' / ' + STRUCT.checks.length;
  try{ SN.saveEditorNow() }catch(e){ App.save() }
};

A['sn-hub'] = function(){
  var d = ensure();
  d.ui.sermonPage = 'hub'; App.save(); SN.render();
  window.scrollTo({top:0, behavior:'instant'});
};
A['sn-back'] = function(){
  var d = ensure();
  d.ui.sermonPage = 'hub'; App.save(); SN.render();
  window.scrollTo({top:0, behavior:'instant'});
};
A['sn-close'] = function(){
  var d = ensure();
  d.ui.sermonPage = 'hub'; App.save();
  SN.render();
  window.scrollTo({top:0, behavior:'instant'});
};
A['sn-cat'] = function(el){
  var d = ensure();
  d.ui.snoteCat = el.getAttribute('data-cat') || 'sun';
  d.ui.sermonPage = 'list';
  if(d.ui.snoteCat !== 'season') d.ui.snSeason = '';
  d.ui.snSub = '';
  d.ui.snQ = '';
  /* 분류를 옮기면 앞 분류의 필터는 풀어 준다 (빈 목록으로 들어가지 않게) */
  d.ui.snAud = []; d.ui.snTag = []; d.ui.snMin = []; d.ui.snSub = ''; d.ui.snTest = '';
  App.save(); SN.render();
  window.scrollTo({top:0, behavior:'instant'});
};
/* 하위 항목 (축하 → 권면·축사 / 강해 설교 → 성경 66권) */
A['sn-sub'] = function(el){
  var d = ensure();
  d.ui.snSub = el.getAttribute('data-v') || '';
  App.save(); SN.render();
  window.scrollTo({top:0, behavior:'instant'});
};
/* 강해 설교 — 구약·신약 고르기 */
A['sn-test'] = function(el){
  var d = ensure();
  d.ui.snTest = el.getAttribute('data-v') || '';
  d.ui.snSub = '';
  App.save(); SN.render();
  window.scrollTo({top:0, behavior:'instant'});
};
/* 허브 «강해 설교» — 전체 / 구약 39권 / 신약 27권 고르기 (2026-12-11 목사님 지시) */
A['sn-expo-test'] = function(el){
  var d = ensure();
  d.ui.snHubTest = el.getAttribute('data-v') || '';
  App.save(); renderHub();
};
/* 허브 «강해 설교» 권 카드 → 그 책의 강해 설교 목록을 바로 연다 */
A['sn-expo-book'] = function(el){
  var d = ensure();
  var book = el.getAttribute('data-book') || '';
  if(!book) return;
  d.ui.snoteCat = 'expo';
  d.ui.snTest = SN.bookTest(book);
  d.ui.snSub = book;
  d.ui.snQ = '';
  d.ui.snSeason = '';
  d.ui.snAud = []; d.ui.snTag = []; d.ui.snMin = [];
  d.ui.sermonPage = 'list';
  App.save(); SN.render();
  window.scrollTo({top:0, behavior:'instant'});
};
/* 「예배별 분류」 감추기 / 보기 — 이 기기에 기억한다 */
A['sn-cats-fold'] = function(){
  var cur = false;
  try{ cur = localStorage.getItem(CAT_HIDE_KEY) === '1' }catch(e){}
  try{ localStorage.setItem(CAT_HIDE_KEY, cur ? '0' : '1') }catch(e){}
  renderHub();
  var h = document.querySelector('#sc-sermons .sn-h2');
  if(h && h.scrollIntoView) h.scrollIntoView({block:'nearest'});
};
A['sn-ed-sub'] = function(el){
  if(!ED.rec) return;
  ED.rec.sub = el.getAttribute('data-v') || '';
  SN.saveEditorNow();
  var box = el.parentNode;
  if(box){
    Array.prototype.forEach.call(box.querySelectorAll('[data-action="sn-ed-sub"]'), function(b){
      b.classList.toggle('sel', (b.getAttribute('data-v')||'') === (ED.rec.sub||''));
    });
  }
};
/* 대상·핵심 키워드·설교 시간 칩 */
A['sn-ed-chip'] = function(el){
  if(!ED.rec) return;
  var kind = el.getAttribute('data-kind') || 'aud';
  var v = el.getAttribute('data-v') || '';
  if(!v) return;
  if(kind === 'min'){
    var m = +v;
    ED.rec.minutes = (minOf(ED.rec) === m) ? null : m;
  }else if(kind === 'tag'){
    ED.rec.tags = Array.isArray(ED.rec.tags) ? ED.rec.tags : [];
    var i = ED.rec.tags.indexOf(v);
    if(i >= 0) ED.rec.tags.splice(i, 1); else ED.rec.tags.push(v);
  }else{
    /* 직접 적어 둔 값도 잃지 않게 먼저 배열로 올린다 */
    var inp = document.getElementById('snEAud');
    var arr = Array.isArray(ED.rec.audiences) ? ED.rec.audiences.slice() : splitTokens(ED.rec.audience);
    splitTokens(inp ? inp.value : ED.rec.audience).forEach(function(t){ if(arr.indexOf(t) < 0) arr.push(t) });
    var j = arr.indexOf(v);
    if(j >= 0) arr.splice(j, 1); else arr.push(v);
    ED.rec.audiences = arr;
    if(inp) inp.value = arr.join(', ');
  }
  SN.saveEditorNow();
  repaintChips(kind);
};
A['sn-ed-chip-add'] = function(el){
  var kind = el.getAttribute('data-kind') === 'tag' ? 'tag' : 'aud';
  askText(kind === 'tag' ? '새 핵심 키워드' : '새 대상', '', '추가', kind === 'tag' ? '키워드' : '대상').then(function(v){
    if(!ED.rec || !v) return;
    var list = customChips(kind);
    if(list.indexOf(v) < 0) list.push(v);
    if(kind === 'tag'){
      ED.rec.tags = Array.isArray(ED.rec.tags) ? ED.rec.tags : [];
      if(ED.rec.tags.indexOf(v) < 0) ED.rec.tags.push(v);
    }else{
      ED.rec.audiences = Array.isArray(ED.rec.audiences) ? ED.rec.audiences : [];
      if(ED.rec.audiences.indexOf(v) < 0) ED.rec.audiences.push(v);
      var inp = document.getElementById('snEAud');
      if(inp) inp.value = ED.rec.audiences.join(', ');
    }
    App.save(); repaintChips(kind);
    App.toast('「'+v+'」을(를) 더했습니다');
  });
};
A['sn-ed-minset'] = function(){
  if(!ED.rec) return;
  askText('설교 시간', minOf(ED.rec) ? String(minOf(ED.rec)) : '', '저장', '분 (10~120)').then(function(v){
    if(!ED.rec || !v) return;
    var n = parseInt(String(v).replace(/[^0-9]/g,''), 10);
    if(!(n >= 10 && n <= 120)){ App.toast('10분에서 120분 사이로 적어 주세요'); return }
    ED.rec.minutes = n;
    SN.saveEditorNow();
    repaintChips('min');
  });
};
/* 목록 필터 칩 */
function filterToggle(kind, v){
  var d = ensure();
  var key = kind === 'tag' ? 'snTag' : (kind === 'min' ? 'snMin' : 'snAud');
  var arr = Array.isArray(d.ui[key]) ? d.ui[key].slice() : [];
  var i = arr.indexOf(v);
  if(i >= 0) arr.splice(i, 1); else arr.push(v);
  d.ui[key] = arr;
  App.save(); renderList();
}
A['sn-faud'] = function(el){ filterToggle('aud', el.getAttribute('data-v') || '') };
A['sn-ftag'] = function(el){ filterToggle('tag', el.getAttribute('data-v') || '') };
A['sn-fmin'] = function(el){ filterToggle('min', el.getAttribute('data-v') || '') };
A['sn-fclear'] = function(){
  var d = ensure();
  d.ui.snAud = []; d.ui.snTag = []; d.ui.snMin = []; d.ui.snQ = '';
  App.save(); renderList();
};
A['sn-new'] = function(el){
  var d = ensure();
  var cat = el.getAttribute('data-cat') || d.ui.snoteCat;
  var preset = {};
  if(cat === 'season'){
    var sid = d.ui.snSeason || '';
    preset.seasons = sid ? [sid] : [];
  }
  if(SUBS[cat] && d.ui.snSub) preset.sub = d.ui.snSub;
  SN.newNote(cat, preset);
};
A['sn-open'] = function(el){
  SN.saveEditorNow();
  SN.openRead(el.getAttribute('data-id'));
};
A['sn-edit'] = function(el){
  var id = el.getAttribute('data-id');
  var readOpen = !document.getElementById('snRead').hidden;
  if(readOpen) SN.closeRead();
  SN.openEditor(id, {focusBody:true});
};
A['sn-ed-cat'] = function(el){
  if(!ED.rec) return;
  ED.rec.cat = el.getAttribute('data-cat');
  /* 분류를 바꾸면 예배 구분(테마)도 따라간다 — 예배 일지의 칸이 함께 움직이게 */
  if(ED.rec.cat !== 'season') ED.rec.theme = themeOfCat(ED.rec.cat);
  if(ED.rec.cat !== 'season') ED.rec.seasons = ED.rec.seasons || [];
  try{ pushToSermon(ED.rec) }catch(e){}
  App.save();
  SN.openEditor(ED.rec.id, {isNew:ED.isNew});
};
/* 상태 — 노트를 쓰면서 바로 바꾼다 */
A['sn-ed-status'] = function(el){
  if(!ED.rec) return;
  var k = el.getAttribute('data-st') || 'prep';
  ED.rec.status = k;
  SN.saveEditorNow();
  var box = document.getElementById('snEStat');
  if(box){
    Array.prototype.forEach.call(box.querySelectorAll('[data-st]'), function(b){
      var key = b.getAttribute('data-st'), v = App.SSTATUS[key] || {};
      var on = key === k;
      b.className = 'chip' + (on ? ' ' + (key === 'prep' ? 'st-plan' : 'st-' + key) : '');
      b.style.color = on ? '' : (v.color || '#82a9e6');
    });
  }
};
A['sn-ed-season'] = function(el){
  if(!ED.rec) return;
  var sid = el.getAttribute('data-sid');
  var cur = (ED.rec.seasons||[]);
  ED.rec.seasons = cur.indexOf(sid) >= 0 ? [] : [sid];
  App.save();
  SN.openEditor(ED.rec.id, {isNew:ED.isNew});
};
A['sn-ed-close'] = function(){ SN.closeEditor() };
A['sn-ed-done'] = function(){
  SN.saveEditorNow();
  var n = ED.rec;
  var id = n && n.id;
  SN.closeEditor();
  App.toast('저장했습니다');
  /* 저장하면 정돈된 미리보기로 — 거기서 「낭독」을 누르면 읽는 화면 (2026-11-29 목사님 확정) */
  if(id) SN.openPreview(id);
};
A['sn-ed-del'] = async function(el){
  var id = el.getAttribute('data-id');
  var n = findNote(id); if(!n) return;
  var ok = await App.ask('「'+((n.title||'제목 없음'))+'」 설교를 지울까요?\n\n노트와 예배 일지 기록이 함께 지워집니다. 되돌릴 수 없습니다.', '지우기');
  if(!ok) return;
  var d = ensure();
  /* 노트 한 편이 곧 설교 한 편 — 예배 일지의 기록도 함께 지운다 */
  var sid = n.sermonId || n.ref || '';
  d.snotes = d.snotes.filter(function(x){ return x.id !== id });
  if(sid) d.sermons = (d.sermons||[]).filter(function(s){ return !s || s.id !== sid });
  App.save();
  ED.rec = null;
  var e = document.getElementById('snEdit');
  if(e){ e.hidden = true; e.innerHTML = '' }
  document.body.style.overflow = '';
  SN.renderSafe();
  App.toast('지웠습니다');
};
A['sn-fmt'] = function(el){ applyFormat(el) };

/* 낭독 화면 도구 */
A['sn-read-exit'] = function(){ SN.closeRead() };
A['sn-size'] = function(el){
  var d = +(el.getAttribute('data-d') || 1);
  var lb = document.getElementById('snSizeLb');
  var doc = document.getElementById('snRDoc');
  if(CUR.pulp){                       /* 강단 모드 — 강단 화면과 같은 글씨 크기를 쓴다 */
    spSetFont(spFont() + d * 2);
    if(doc) doc.style.fontSize = spFont() + 'px';
    if(lb) lb.textContent = spFont();
    return;
  }
  RS.size = Math.max(14, Math.min(40, RS.size + d));
  saveSettings();
  if(doc) doc.style.fontSize = RS.size + 'px';
  if(lb) lb.textContent = RS.size;
};
/* 강단 — 원고를 화면 가득 큰 글씨로. 한 번 누르면 강단 모드, 다시 누르면 원래 크기로 (2026-12-11) */
A['sn-pulpit'] = function(el){
  CUR.pulp = CUR.pulp ? 0 : 1;
  var rd = document.getElementById('snRead');
  var doc = document.getElementById('snRDoc');
  var lb = document.getElementById('snSizeLb');
  if(rd) rd.classList.toggle('pulpit', !!CUR.pulp);
  if(doc) doc.style.fontSize = (CUR.pulp ? spFont() : RS.size) + 'px';
  if(lb) lb.textContent = CUR.pulp ? spFont() : RS.size;
  if(el) el.classList.toggle('on', !!CUR.pulp);
  var sc = document.getElementById('snRScroll');
  if(sc) sc.scrollTop = 0;
  wakeOn();
};
A['sn-font'] = function(el){
  RS.font = RS.font === 'serif' ? 'sans' : 'serif';
  saveSettings();
  var body = document.querySelector('#snRDoc .sn-r-body');
  if(body){ body.classList.toggle('serif', RS.font==='serif'); body.classList.toggle('sans', RS.font==='sans') }
  el.textContent = RS.font === 'serif' ? '명조' : '고딕';
};
A['sn-theme'] = function(el){
  RS.theme = RS.theme === 'light' ? 'dark' : 'light';
  saveSettings();
  var el2 = document.getElementById('snRead');
  if(el2){ el2.classList.toggle('light', RS.theme==='light'); el2.classList.toggle('dark', RS.theme!=='light') }
  el.textContent = RS.theme === 'light' ? '어둡게' : '밝게';
};
A['sn-lines'] = function(el){
  RS.lines = RS.lines ? 0 : 1;
  saveSettings();
  el.classList.toggle('on', !!RS.lines);
  var box = document.querySelector('#snRDoc .sn-r-body');
  if(box){
    var kids = Array.prototype.slice.call(box.childNodes);
    var idx = 0;
    kids.forEach(function(n){
      if(n.nodeType === 3){ if(!n.nodeValue.trim()) return;
        var d = document.createElement('div'); box.replaceChild(d,n); d.appendChild(n); n = d; }
      if(n.nodeType !== 1) return;
      n.classList.remove('sn-dim');
      if(RS.lines && idx % 2 === 0) n.classList.add('sn-dim');
      idx++;
    });
  }
};
A['sn-auto'] = function(el){
  if(CUR.auto){ stopAuto(); el.classList.remove('on') }
  else{ startAuto() }
};

/* 절기 */
A['sn-season-pick'] = function(el){
  var d = ensure();
  d.ui.snSeason = el.getAttribute('data-sid') || '';
  App.save(); SN.render();
};
A['sn-season-new'] = function(el){ SN.seasonNew(el.getAttribute('data-for') === 'edit') };
A['sn-season-rename'] = function(el){ SN.seasonRename(el.getAttribute('data-sid')) };
A['sn-season-del'] = function(el){ SN.seasonDel(el.getAttribute('data-sid')) };
A['sn-season-link'] = function(el){ SN.seasonLink(el.getAttribute('data-sid')) };
A['sn-season-add'] = function(el){
  var sid = el.getAttribute('data-sid'), id = el.getAttribute('data-id');
  var n = findNote(id); if(!n) return;
  n.seasons = [sid];
  App.save(); App.closeSheet();
  SN.renderSafe();
  App.toast('「'+seasonName(sid)+'」에 넣었습니다');
};

/* 백업 */
A['sn-backup'] = function(){ SN.backupSheet() };
A['sn-backup-save'] = function(){ SN.backupSave() };
A['sn-backup-share'] = function(){ SN.backupShare() };
A['sn-backup-copy'] = function(){ SN.backupCopy() };
A['sn-backup-load'] = function(){ SN.backupLoad() };
A['sn-merge-backup'] = function(){ SN.downloadMergeSnapshot() };
A['sn-merge-restore'] = function(){ SN.restorePreMerge() };

/* 성경 */
A['sn-bible'] = function(){
  var opts = {};
  if(ED.rec) opts.noteId = ED.rec.id;
  SN.openBible(opts);
};
A['sn-bib-close'] = function(){
  var el = document.getElementById('snBib');
  if(el){ el.hidden = true; el.innerHTML = '' }
  document.body.style.overflow = '';
};
A['sn-bib-go'] = function(){ SN.bibGo() };
A['sn-bib-insert'] = function(){ SN.bibInsert() };
/* 개역개정 겉 — 두 칸 중 오른쪽 칸에서 바로 붙여넣기 */
A['sn-kr2-open'] = function(el){
  DUAL.open = el.getAttribute('data-key') || '';
  drawDualViews();
  setTimeout(function(){
    var t = document.getElementById('snKr2Ta');
    if(t){ t.focus(); try{ t.setSelectionRange(t.value.length, t.value.length) }catch(e){} }
  }, 70);
};
A['sn-kr2-cancel'] = function(){ DUAL.open = ''; drawDualViews() };
A['sn-kr2-save'] = function(el){
  var key = el.getAttribute('data-key') || DUAL.open;
  if(!key) return;
  var ta = document.getElementById('snKr2Ta');
  var txt = ta ? String(ta.value||'').trim() : '';
  if(!txt){ App.toast('붙여넣은 본문이 없습니다'); return }
  var d = ensure();
  d.snBible[key] = Object.assign({}, d.snBible[key], {kr2:{text:txt, at:new Date().toISOString()}});
  App.save();
  DUAL.open = '';
  drawDualViews();
  App.toast('이 기기에 저장했습니다');
};

/* 홈 타일에서 들어오기 */
A['snote'] = function(){
  App.go('sermons');
  var d = ensure();
  d.ui.sermonPage = 'hub'; App.save();
  try{ SN.render() }catch(e){}
  window.scrollTo({top:0, behavior:'instant'});
};

/* ══════════════════════════════════════════════════════════
   성구 사전 — 상황 · 대상 · 절기 세 갈래 (목사님이 직접 고치고 늘린다)
   ══════════════════════════════════════════════════════════ */
var TP = {axis:'situation', q:'', id:'', expand:{}};
var SEED_TP = '20261129b';

function tpEnsure(){
  var d = ensure();
  if(!d.snTopics || typeof d.snTopics !== 'object') d.snTopics = {v:'', items:[], recent:[]};
  if(!Array.isArray(d.snTopics.items)) d.snTopics.items = [];
  if(!Array.isArray(d.snTopics.recent)) d.snTopics.recent = [];
  if(!Array.isArray(d.snTopics.del)) d.snTopics.del = [];
  return d.snTopics;
}

/* ── 씨앗 병합 ────────────────────────────────────────────────
   목사님이 고치고 지운 것이 기준이다. 씨앗 버전이 올라오면
   기기에 없는 주제만 더하고, 있는 주제·이름 바꾼 주제·축 옮긴 주제는
   손대지 않는다. 지운 주제는 씨앗 키(sk)를 t.del 에 남겨 다시 살아나지 않게 한다. */
function tpRefSig(refs){
  return (refs||[]).map(function(r){ return String(r).replace(/\s+/g,'') }).sort().join('|');
}
function tpSeed(){
  var t = tpEnsure();
  var seed = window.SN_TOPIC_SEED;
  if(!seed) return;
  var sv = String(seed.v || SEED_TP);
  if(t.v && String(t.v) === sv) return;          /* 같은 씨앗이면 할 일 없음 */
  if(t.v && String(t.v) > sv) return;            /* 기기가 더 새로우면 씨앗을 되돌리지 않는다 */
  var del = {}; t.del.forEach(function(k){ del[k] = 1 });
  var byKey = {};
  t.items.forEach(function(x){ if(x && x.sk) byKey[x.sk] = x });

  /* ① 예전 씨앗(키 없이 들어온 주제)에 씨앗 키를 붙인다 —
        이름이 그대로면 축·이름으로, 이름을 바꿨으면 구절 묶음으로 찾는다. */
  var seedList = [];
  (seed.axes||[]).forEach(function(ax){
    (ax.items||[]).forEach(function(it){
      seedList.push({k: it.k || (ax.id + '/' + it.n), axis: ax.id, name: it.n, refs: it.refs || [], s: it.s || 'a'});
    });
  });
  var byAxisName = {}, byName = {}, bySig = {};
  seedList.forEach(function(s){
    byAxisName[s.axis + '|' + s.name] = s;
    if(!byName[s.name]) byName[s.name] = []; byName[s.name].push(s);
    var sig = tpRefSig(s.refs);
    if(sig){ if(!bySig[sig]) bySig[sig] = []; bySig[sig].push(s) }
  });
  t.items.forEach(function(x){
    if(!x || x.sk) return;
    var s = byAxisName[(x.axis||'situation') + '|' + x.name] || null;
    if(!s && byName[x.name] && byName[x.name].length === 1) s = byName[x.name][0];
    if(!s){
      var sig = tpRefSig(x.refs);
      if(sig && bySig[sig] && bySig[sig].length === 1) s = bySig[sig][0];
    }
    if(s && !byKey[s.k]){ x.sk = s.k; byKey[s.k] = x; }
  });

  /* ② 기기에 없는 씨앗 주제만 더한다 */
  var older = !!(t.v && String(t.v) < sv);   /* 앞 씨앗이 들어 있던 기기 */
  var added = 0, gone = 0;
  seedList.forEach(function(s){
    if(byKey[s.k]) return;                       /* 이미 있는 주제 — 그대로 둔다 */
    if(del[s.k]) return;                         /* 목사님이 지운 주제 — 되살리지 않는다 */
    if(older && s.s === 'a'){
      /* 앞 씨앗에 있던 주제인데 기기에 없다 — 목사님이 지운 것으로 보고 다시 넣지 않는다 */
      t.del.push(s.k); del[s.k] = 1; gone++; return;
    }
    var it = {id:uid('tp'), axis:s.axis, name:s.name, refs:(s.refs||[]).slice(), sk:s.k, built:1};
    t.items.push(it); byKey[s.k] = it; added++;
  });
  t.v = sv;
  try{ App.save() }catch(e){}
  if(added || gone) console.log('[snote] 성구 사전 씨앗 — 새 주제 '+added+'개'+(gone?' · 지운 주제 '+gone+'개 유지':''));
}
function tpAxes(){ return [{id:'situation',name:'상황'},{id:'audience',name:'대상'},{id:'season',name:'절기'}] }
function tpAxisName(id){ var a = tpAxes().filter(function(x){return x.id===id})[0]; return a?a.name:'상황' }
function tpList(axis){
  var t = tpEnsure();
  return t.items.filter(function(x){ return (x.axis||'situation') === axis });
}
function tpById(id){
  var t = tpEnsure();
  return t.items.filter(function(x){ return x.id===id })[0] || null;
}
/* 한글 초성 — 'ㅇㄹ'로도 찾힌다 */
var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function chosung(s){
  var out = '';
  for(var i=0;i<s.length;i++){
    var c = s.charCodeAt(i);
    if(c >= 0xAC00 && c <= 0xD7A3) out += CHO.charAt(Math.floor((c-0xAC00)/588));
    else out += s.charAt(i);
  }
  return out;
}
function tpMatch(x, q){
  if(!q) return true;
  var name = x.name || '';
  if(name.toLowerCase().indexOf(q) >= 0) return true;
  if(chosung(name).indexOf(q) >= 0) return true;
  return (x.refs||[]).join(' ').toLowerCase().indexOf(q) >= 0;
}

function topicEl(){
  var el = document.getElementById('snTopic');
  if(!el){
    el = document.createElement('div');
    el.id = 'snTopic'; el.className = 'sn-ov'; el.hidden = true;
    document.body.appendChild(el);
  }
  return el;
}
SN.openTopics = function(noteId){
  var bibEl = document.getElementById('snBib');
  if(bibEl && !bibEl.hidden) A['sn-bib-close']();
  tpSeed();
  TP.noteId = noteId || (ED.rec ? ED.rec.id : '');
  TP.id = ''; TP.q = '';
  var el = topicEl();
  document.body.appendChild(el);    /* 나중에 연 화면이 위로 오게 */
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  drawTopics();
  if(!BIBLE.krv) loadKRV(function(){});
};

function drawTopics(){
  var el = topicEl(); if(!el) return;
  if(TP.id){ el.innerHTML = topicDetailHTML(); return }
  var t = tpEnsure();
  var list = tpList(TP.axis).filter(function(x){ return tpMatch(x, TP.q) });
  var recent = (t.recent||[]).map(tpById).filter(Boolean).slice(0,6);
  el.innerHTML = ''
    + '<div class="sn-ov-h">'
      + '<button class="sn-ov-btn" type="button" data-action="sn-topic-close">닫기</button>'
      + '<span class="tt">성구 사전</span>'
      + '<button class="sn-ov-btn strong" type="button" data-action="sn-topic-new">＋ 주제</button>'
    + '</div>'
    + '<div class="sn-bib-b">'
      + '<div class="sn-bib-q">'
        + '<input id="snTpQ" type="search" value="'+esc(TP.q)+'" placeholder="주제 · 초성 · 구절로 찾기" autocomplete="off">'
      + '</div>'
      + '<div class="sn-bib-tabs" style="grid-template-columns:1fr 1fr 1fr">'
        + tpAxes().map(function(a){
            return '<button class="sn-bt'+(TP.axis===a.id?' sel':'')+'" type="button" data-action="sn-topic-axis" data-axis="'+a.id+'">'+a.name+'</button>';
          }).join('')
      + '</div>'
      + '<div class="sn-bib-pane" id="snTpPane">'
        + (recent.length ? '<div class="sn-h2" style="margin-top:2px">최근 쓴 주제</div><div class="sn-seasons">'
            + recent.map(function(r){ return '<button class="sn-season" type="button" data-action="sn-topic-open" data-id="'+r.id+'">'+esc(r.name)+'</button>' }).join('')
            + '</div>' : '')
        + '<div class="sn-h2" style="margin-top:2px">'+tpAxisName(TP.axis)+' 주제 <span class="more">'+list.length+'</span></div>'
        + '<div class="sn-seasons">'
          + list.map(function(x){
              return '<button class="sn-season" type="button" data-action="sn-topic-open" data-id="'+x.id+'">'
                + esc(x.name) + ' <em>'+(x.refs||[]).length+'</em></button>';
            }).join('')
          + (list.length ? '' : '<p class="muted" style="font-size:12px">찾는 주제가 없습니다. 「＋ 주제」로 만들 수 있습니다.</p>')
        + '</div>'
      + '</div>'
    + '</div>';
  var q = document.getElementById('snTpQ');
  if(q){
    q.addEventListener('input', function(){ TP.q = q.value.trim().toLowerCase(); drawTopics(); var n=document.getElementById('snTpQ'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length) } });
  }
}

function versesOfRef(ref){
  var r = parseRef(ref);
  if(!r || !BIBLE.krv) return null;
  var book = BIBLE.krv.books[r.bi]; if(!book) return null;
  var chs = book[1];
  if(r.ch < 1 || r.ch > chs.length) return null;
  var arr = chs[r.ch-1] || [];
  var v1 = r.v1 || 1, v2 = r.v1 ? Math.min(r.v2, arr.length) : arr.length;
  var lines = [];
  for(var v=v1; v<=v2; v++) lines.push({v:v, t:arr[v-1]||''});
  return lines;
}

function topicDetailHTML(){
  var x = tpById(TP.id);
  if(!x) return '<div class="sn-ov-h"><button class="sn-ov-btn" data-action="sn-topic-back">‹ 목록</button><span class="tt">성구 사전</span><span style="width:44px"></span></div>';
  var body = '';
  (x.refs||[]).forEach(function(ref, i){
    var vs = versesOfRef(ref);
    body += '<div style="margin:0 0 12px">'
      + '<div class="sn-bib-ver"><b>'+esc(ref)+'</b>'
        + '<button class="sn-tool" style="height:24px;margin-left:auto" type="button" data-action="sn-topic-insert" data-id="'+x.id+'" data-i="'+i+'">원고에 넣기</button>'
        + '<button class="sn-tool warn" style="height:24px" type="button" data-action="sn-topic-delref" data-id="'+x.id+'" data-i="'+i+'">빼기</button>'
      + '</div>'
      + (vs ? dualHTML(ref, {src:false})
        : '<div class="sn-bib-note">이 구절의 본문을 불러오지 못했습니다.</div>')
      + '</div>';
  });
  return '<div class="sn-ov-h">'
      + '<button class="sn-ov-btn" type="button" data-action="sn-topic-back">‹ 목록</button>'
      + '<span class="tt">'+esc(x.name)+'</span>'
      + '<button class="sn-ov-btn" type="button" data-action="sn-topic-rename" data-id="'+x.id+'">이름</button>'
    + '</div>'
    + '<div class="sn-bib-pane">'
      + '<div class="sn-seastools" style="margin-bottom:10px">'
        + '<button class="sn-tool" type="button" data-action="sn-topic-move" data-id="'+x.id+'">축 옮기기 · '+tpAxisName(x.axis)+'</button>'
        + '<button class="sn-tool" type="button" data-action="sn-topic-insertall" data-id="'+x.id+'">전부 원고에 넣기</button>'
        + '<button class="sn-tool warn" type="button" data-action="sn-topic-del" data-id="'+x.id+'">주제 지우기</button>'
      + '</div>'
      + body
      + '<div class="sn-bib-actions"><button class="btn" type="button" data-action="sn-topic-addref" data-id="'+x.id+'">＋ 구절 추가</button></div>'
      + '<div class="sn-bib-src">개역한글 — 성경전서 개역한글판(대한성서공회, 1961) · 공개 배포본을 앱에 담았습니다'
        + '<br>개역개정 — 저작권이 있어 앱에 담지 않았습니다 · 목사님이 이 기기에 붙여넣어 저장한 본문입니다</div>'
    + '</div>';
}

function tpInsert(text){
  var noteId = TP.noteId || (ED.rec ? ED.rec.id : '');
  var n = noteId ? findNote(noteId) : null;
  if(n){
    n.scripture = (n.scripture ? String(n.scripture).replace(/\s+$/,'')+'\n\n' : '') + text;
    n.updatedAt = new Date().toISOString();
    App.save();
    var ta = document.getElementById('snEScr');
    if(ta && ED.rec === n) ta.value = n.scripture;
    if(ED.rec === n) refreshEdDual(true);
    App.toast('「성경 말씀」에 넣었습니다');
    return;
  }
  var d = ensure();
  SN.newNote(d.ui.snoteCat, {scripture:text});
  App.toast('새 노트에 넣었습니다');
}
function refText(ref){ return refBlockText(ref) || '['+ref+']' }

A['sn-topic-close'] = function(){
  var el = document.getElementById('snTopic');
  if(el){ el.hidden = true; el.innerHTML = '' }
  document.body.style.overflow = '';
  TP.id = '';
};
A['sn-topic-axis'] = function(el){ TP.axis = el.getAttribute('data-axis'); drawTopics() };
A['sn-topic-open'] = function(el){
  var id = el.getAttribute('data-id');
  TP.id = id;
  var t = tpEnsure();
  t.recent = [id].concat((t.recent||[]).filter(function(x){ return x!==id })).slice(0,12);
  App.save();
  if(!BIBLE.krv) loadKRV(function(){ if(TP.id) drawTopics() });
  drawTopics();
};
A['sn-topic-back'] = function(){ TP.id = ''; drawTopics() };
A['sn-topic-new'] = async function(){
  var name = await askText('새 주제', '', '만들기', '주제 이름 ('+tpAxisName(TP.axis)+')');
  if(!name) return;
  var t = tpEnsure();
  var it = {id:uid('tp'), axis:TP.axis, name:name, refs:[], custom:1};
  t.items.push(it); App.save();
  TP.id = it.id; drawTopics();
};
A['sn-topic-rename'] = async function(el){
  var x = tpById(el.getAttribute('data-id')); if(!x) return;
  var name = await askText('주제 이름', x.name, '저장');
  if(!name) return;
  x.name = name; App.save(); drawTopics();
};
A['sn-topic-del'] = async function(el){
  var x = tpById(el.getAttribute('data-id')); if(!x) return;
  var ok = await App.ask('주제 「'+x.name+'」을 지울까요?\n\n이 주제만 사라지고 원고는 그대로입니다.', '지우기');
  if(!ok) return;
  var t = tpEnsure();
  t.items = t.items.filter(function(y){ return y.id!==x.id });
  t.recent = (t.recent||[]).filter(function(y){ return y!==x.id });
  /* 씨앗에서 온 주제는 지운 표시를 남겨, 씨앗을 다시 읽어도 살아나지 않게 한다.
     씨앗 키가 없는 예전 주제는 이름으로 씨앗 키를 찾아 남긴다. */
  if(!x.sk){
    var seed = window.SN_TOPIC_SEED || {axes:[]};
    (seed.axes||[]).forEach(function(ax){
      (ax.items||[]).forEach(function(s){
        if(!x.sk && s.n === x.name && (ax.id === (x.axis||'situation'))) x.sk = s.k || (ax.id + '/' + s.n);
      });
    });
  }
  if(x.sk && t.del.indexOf(x.sk) < 0) t.del.push(x.sk);
  App.save(); TP.id = ''; drawTopics();
};
A['sn-topic-move'] = function(el){
  var x = tpById(el.getAttribute('data-id')); if(!x) return;
  var ax = tpAxes();
  var i = ax.map(function(a){ return a.id }).indexOf(x.axis);
  x.axis = ax[(i+1)%ax.length].id;
  App.save(); drawTopics();
  App.toast('「'+tpAxisName(x.axis)+'」으로 옮겼습니다');
};
A['sn-topic-insert'] = function(el){
  var x = tpById(el.getAttribute('data-id')); if(!x) return;
  var ref = (x.refs||[])[+el.getAttribute('data-i')];
  if(!ref) return;
  tpInsert(refText(ref));
};
A['sn-topic-insertall'] = function(el){
  var x = tpById(el.getAttribute('data-id')); if(!x) return;
  tpInsert((x.refs||[]).map(refText).join('\n\n'));
};
A['sn-topic-delref'] = function(el){
  var x = tpById(el.getAttribute('data-id')); if(!x) return;
  var i = +el.getAttribute('data-i');
  x.refs = (x.refs||[]).filter(function(_, k){ return k!==i });
  App.save(); drawTopics();
};
A['sn-topic-addref'] = async function(el){
  var x = tpById(el.getAttribute('data-id')); if(!x) return;
  var v = await askText('구절 추가', '', '추가', '구절 (예: 시 23:1-4)');
  if(!v) return;
  var r = parseRef(v);
  if(!r){ App.toast('구절 표기를 알아보지 못했습니다'); return }
  if(!BIBLE.krv){ App.toast('성경 본문을 불러오는 중입니다 — 잠시 뒤 다시'); loadKRV(function(){}); return }
  if(!versesOfRef(v)){ App.toast('그 구절을 찾지 못했습니다 — 지어내지 않습니다'); return }
  x.refs = (x.refs||[]).concat([v]);
  App.save(); drawTopics();
};

A['sn-topic'] = function(){ SN.openTopics(ED.rec ? ED.rec.id : '') };

/* 부팅 뒤 한 번 — 163편 사본 심기 */
document.addEventListener('DOMContentLoaded', function(){
  setTimeout(function(){
    try{ ensure(); seed(); tpSeed() }catch(e){ console.warn('[snote] boot', e) }
  }, 400);
});

/* ── 바깥 모듈(블록 편집기·교재·녹음)에 넘기는 다리 ─────────────
   이 파일은 하나의 닫힌 함수 안에서 돌아가므로, 새 화면 파일들이 쓰는
   함수와 자료(노트·설정·칩 고르기 등)만 여기서 내어 준다. */
window.SNCORE = {
  esc:esc, sanitize:sanitize, uid:uid, today:today, ensure:ensure,
  findNote:findNote, hasBody:hasBody, noteSearchText:noteSearchText, hubSearchHTML:hubSearchHTML,
  renderList:renderList, renderHub:renderHub,
  audOfNote:audOfNote, tagsOfNote:tagsOfNote, minOf:minOf,
  chipPickHTML:chipPickHTML, seasonPickHTML:seasonPickHTML, placeOptions:placeOptions,
  seasonName:seasonName, parseRef:parseRef, refKey:refKey, versesOfRef:versesOfRef,
  kr2Of:kr2Of, kr2LineList:kr2LineList, kr2LineInfo:kr2LineInfo, dualHTML:dualHTML,
  noteRefs:noteRefs, loadKRV:loadKRV, queueSave:queueSave, saveSettings:saveSettings,
  scriptureHTML:scriptureHTML, renderBody:renderBody,
  askText:askText, ED:ED, RS:RS, CUR:CUR, BIBLE:BIBLE, CATS:CATS, SUBS:SUBS, STRUCT:STRUCT,
  structFieldsHTML:structFieldsHTML
};

})();
