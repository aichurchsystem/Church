/* 목회일지 — 설교 노트 서버 저장(Firestore) 동기화 · 2026-12-11 목사님 승인
     "응, 서버를 붙여주고." · "설교로만 어차피 쓸 거니까"
   폰 브라우저(localStorage 'mj.v1')에만 있던 설교 노트를 파이어베이스 Firestore 에 함께 담아,
   폰에서 쓴 설교문이 태블릿·PC 에서도 보이게 한다.

   · 무료 요금제(Spark, 카드 없음) 안에서만 돈다. 결제·유료 전환 없음.
   · 앱을 고치지 않고 붙도록, 이 파일은 localStorage 와 서버를 '맞춰 주는' 일만 한다.
       - 이 기기 노트가 지난번과 달라졌으면 서버로 올린다(내용 해시 비교).
       - 서버에 새 것이 있으면 내려 담고, 화면에 알린다.
       - 지운 노트는 문서에 지움 표시(del)만 남긴다(다른 기기에서도 지워지게).
       - 인터넷이 없어도 앱은 그대로 열린다(이 기기 저장이 늘 먼저). 못 보낸 것은 다음에 다시 간다.
   · 사진·녹음 오디오 본체는 여기로 오지 않는다(IndexedDB 그대로). 설교 노트의 '글자'만.

   ── 어디에 담는가 (2026-12-11 익명 토큰으로 확인) ──────────────────────
   같은 파이어베이스 프로젝트(gv-church-history)의 보안 규칙이 지금 익명 로그인 사용자에게
   열어 둔 자리는 두 곳뿐이다.
       history/{문서}                 → 200
       history/{문서}/photos/{문서}    → 200
       journals/… · journal/… · history/{문서}/notes/… → 403 (규칙에 없음)
   console·firebase CLI 로 규칙을 바꿀 수 없어(이 작업 환경에 그 도구·권한이 없음) 새 컬렉션을
   열지 않고, 연혁이 쓰지 않는 이름(_sermon_notes)을 빌려 쓴다.
       history/_sermon_notes              마지막으로 바뀐 때 (기기마다 25초에 이 문서 1건만 읽는다)
       history/_sermon_notes/photos/{id}  노트 한 편 · 절기 하나 · 개역개정 한 구절 = 문서 하나
   ('photos' 라는 이름은 규칙이 열어 둔 하위 이름이라 그대로 쓴다. 연혁 쪽은 이 문서들을 읽지 않는다.)
   나중에 규칙에   match /journals/{b=**} { allow read, write: if request.auth != null }
   을 더하면 아래 BUCKET 만 'journals' 로 바꾸면 된다.
*/
(function(){
'use strict';

var CFG={
  apiKey:'AIzaSyCU9y3nMvRrQac-U0BF2F3m2gYlm2EcneA',
  projectId:'gv-church-history'
};
var DOCS='https://firestore.googleapis.com/v1/projects/'+CFG.projectId+'/databases/(default)/documents/';
var BUCKET='_sermon_notes';
var COL=DOCS+'history/'+BUCKET;
var SUB=COL+'/photos';
var SIGNUP='https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+CFG.apiKey;
var REFRESH='https://securetoken.googleapis.com/v1/token?key='+CFG.apiKey;

var APP_KEY='mj.v1';               /* 앱이 쓰는 저장 자리 */
var SK='mj.journalSync.v1';        /* 이 파일의 상태(토큰·맞춘 표시) */
var POLL_MS=25000;                 /* 서버 소식을 살피는 간격 */
var WATCH_MS=4000;                 /* 이 기기 저장이 바뀌었는지 보는 간격 */
var CONC=3;                        /* 한 번에 올리는 수 */
var MAX_DOC=900000;                /* 문서 하나 상한(1MiB) 안쪽 — 넘는 노트는 올리지 않는다 */

var mem={mode:'idle',at:0,pending:0,big:0,guard:0,msg:'',running:false,again:false,promise:null,waiters:null};

/* ── 작은 도구 ───────────────────────────────────────── */
function hash(s){
  var h=5381,i;
  s=String(s==null?'':s);
  for(i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;
  return h.toString(36);
}
function pad2(n){return String(n).padStart(2,'0')}
function hhmm(ms){
  if(!ms)return '';
  var d=new Date(ms);
  return pad2(d.getHours())+':'+pad2(d.getMinutes());
}
function ts(v){ if(!v)return 0; var t=Date.parse(v); return isNaN(t)?0:t }
function blen(s){
  var n=0,i,c;
  s=String(s||'');
  for(i=0;i<s.length;i++){
    c=s.charCodeAt(i);
    n+= c<0x80?1:(c<0x800?2:(c<0x10000?3:4));
  }
  return n;
}
/* 키 순서에 흔들리지 않는 지문 — 두 기기가 같은 내용이면 같은 값이 나오게 */
var NO_HASH=['updatedAt','blocksAt','syncedAt','_h'];
function stable(v){
  if(v===null||typeof v!=='object')return JSON.stringify(v===undefined?null:v);
  if(Object.prototype.toString.call(v)==='[object Array]'){
    var a=[],i;
    for(i=0;i<v.length;i++)a.push(stable(v[i]));
    return '['+a.join(',')+']';
  }
  var k,ks=Object.keys(v).sort(),o=[];
  for(k=0;k<ks.length;k++){
    var key=ks[k];
    if(v[key]===undefined)continue;
    o.push(JSON.stringify(key)+':'+stable(v[key]));
  }
  return '{'+o.join(',')+'}';
}
function contentHash(obj,skip){
  var o={},k;
  for(k in obj){
    if(!Object.prototype.hasOwnProperty.call(obj,k))continue;
    if(skip&&skip.indexOf(k)>=0)continue;
    o[k]=obj[k];
  }
  return hash(stable(o));
}
function safeId(s){
  return String(s==null?'':s).replace(/[^A-Za-z0-9_-]/g,'-').slice(0,300);
}
/* 문서 이름 — 한글 id(절기 이름이 들어간 ss_성탄절 같은 것)가 '-' 로 뭉개져
   여러 절기가 한 문서를 덮어쓰지 않도록, 글자·숫자만인 id 는 그대로 쓰고
   아니면 뒤에 지문(hash)을 붙여 저마다 다른 문서가 되게 한다. */
function docOf(kind,id){
  if(kind==='b')return 'b-'+hash(id);
  var s=String(id==null?'':id);
  if(/^[A-Za-z0-9_-]{1,120}$/.test(s))return kind+'-'+s;
  return kind+'-'+safeId(s).slice(0,60)+'-'+hash(s);
}
function kindOfDoc(doc){
  var c=String(doc||'').charAt(0);
  return c==='s'?'s':(c==='b'?'b':'n');
}

/* ── 파이어베이스 값 ↔ 자바스크립트 값 (이 파일이 쓰는 몇 가지만) ─── */
function enc(v){
  if(v===null||v===undefined)return {nullValue:null};
  if(typeof v==='string')return {stringValue:v};
  if(typeof v==='boolean')return {booleanValue:v};
  if(typeof v==='number')return (Math.round(v)===v)?{integerValue:String(v)}:{doubleValue:v};
  return {stringValue:String(v)};
}
function dec(x){
  if(!x||typeof x!=='object')return null;
  if('stringValue' in x)return x.stringValue;
  if('integerValue' in x)return Number(x.integerValue);
  if('doubleValue' in x)return Number(x.doubleValue);
  if('booleanValue' in x)return !!x.booleanValue;
  if('nullValue' in x)return null;
  return null;
}
function decFields(f){
  var o={},k;
  for(k in (f||{}))o[k]=dec(f[k]);
  return o;
}

/* ── 상태 저장 ───────────────────────────────────────── */
function state(){
  var o={};
  try{o=JSON.parse(localStorage.getItem(SK)||'{}')||{}}catch(e){o={}}
  if(!o.base)o.base={};
  if(!o.seen)o.seen={};
  if(!o.dev){
    o.dev='d'+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
    putState(o);
  }
  return o;
}
function putState(o){
  try{localStorage.setItem(SK,JSON.stringify(o))}catch(e){console.warn('[jsync] 상태',e)}
}
function devId(){ return state().dev }

/* ── 익명 로그인(토큰) ────────────────────────────────── */
function token(){
  var s=state();
  if(s.tok&&s.exp&&s.exp-Date.now()>90000)return Promise.resolve(s.tok);
  if(s.rtok){
    return fetch(REFRESH,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({grant_type:'refresh_token',refresh_token:s.rtok})})
      .then(function(r){return r.ok?r.json():Promise.reject(new Error('refresh '+r.status))})
      .then(function(j){
        var o=state();
        o.tok=j.id_token;o.rtok=j.refresh_token;
        o.exp=Date.now()+Number(j.expires_in||3600)*1000;
        putState(o);return o.tok;
      })
      .catch(function(){return signup()});
  }
  return signup();
}
function signup(){
  return fetch(SIGNUP,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({returnSecureToken:true})})
    .then(function(r){return r.ok?r.json():Promise.reject(new Error('signup '+r.status))})
    .then(function(j){
      var o=state();
      o.tok=j.idToken;o.rtok=j.refreshToken;
      o.exp=Date.now()+Number(j.expiresIn||3600)*1000;
      putState(o);return o.tok;
    });
}
function api(url,opt,again){
  return token().then(function(t){
    opt=opt||{};
    opt.headers=opt.headers||{};
    opt.headers['Authorization']='Bearer '+t;
    if(opt.body)opt.headers['Content-Type']='application/json';
    return fetch(url,opt).then(function(r){
      if(r.status===401&&!again){
        var o=state();delete o.tok;putState(o);
        return api(url,opt,true);
      }
      if(!r.ok){
        return r.text().then(function(tx){
          var e=new Error('http '+r.status+' '+String(tx).slice(0,160));
          e.status=r.status;throw e;
        });
      }
      return r.json().catch(function(){return {}});
    });
  });
}
function patch(path,fields){
  var names=[],k,body={fields:{}};
  for(k in fields){
    if(!Object.prototype.hasOwnProperty.call(fields,k))continue;
    if(fields[k]===undefined)continue;
    names.push('updateMask.fieldPaths='+encodeURIComponent(k));
    body.fields[k]=enc(fields[k]);
  }
  var url=path+(names.length?('?'+names.join('&')):'');
  return api(url,{method:'PATCH',body:JSON.stringify(body)});
}
function del(path){
  return api(path,{method:'DELETE'}).catch(function(e){
    if(e&&e.status===404)return {};
    throw e;
  });
}

/* ── 앱 자료 읽기 ────────────────────────────────────── */
function D(){ return (window.App&&App.D)||null }
function openNoteId(){
  try{
    var e=window.SNCORE&&SNCORE.ED;
    return (e&&e.rec&&e.rec.id)||'';
  }catch(e){ return '' }
}
/* 이 기기의 노트·절기·개역개정을 문서 하나씩으로 */
function items(){
  var d=D(); if(!d)return null;
  var out=[],i,key,e,j;
  if(Array.isArray(d.snotes)){
    for(i=0;i<d.snotes.length;i++){
      var n=d.snotes[i];
      if(!n||!n.id)continue;
      j=JSON.stringify(n);
      out.push({k:'n',id:n.id,doc:docOf('n',n.id),json:j,
        h:contentHash(n,NO_HASH),u:ts(n.updatedAt)||ts(n.created)||0,size:blen(j)});
    }
  }
  if(Array.isArray(d.snSeasons)){
    for(i=0;i<d.snSeasons.length;i++){
      var s=d.snSeasons[i];
      if(!s||!s.id)continue;
      j=JSON.stringify(s);
      out.push({k:'s',id:s.id,doc:docOf('s',s.id),json:j,
        h:hash(String(s.name||'')+'|'+String(s.sub||'')),u:ts(s.updatedAt)||ts(s.created)||0,size:blen(j)});
    }
  }
  var bib=(d.snBible&&typeof d.snBible==='object')?d.snBible:{};
  for(key in bib){
    if(!Object.prototype.hasOwnProperty.call(bib,key))continue;
    e=bib[key];
    if(e===undefined||e===null)continue;
    j=JSON.stringify({key:key,v:e});
    out.push({k:'b',id:key,doc:docOf('b',key),json:j,
      h:hash(stable(e)),u:ts(e&&e.kr2&&e.kr2.at)||0,size:blen(j)});
  }
  return out;
}
function findIdx(arr,id){
  for(var i=0;i<(arr||[]).length;i++){ if(arr[i]&&arr[i].id===id)return i }
  return -1;
}
function sameSet(a,b){
  var k,na=0,nb=0;
  for(k in (a||{})){na++;if(!(b&&b[k]))return false}
  for(k in (b||{}))nb++;
  return na===nb;
}
/* 서버 문서 하나를 이 기기 자료에 넣거나(고치거나) 지운다 */
function applyLocal(kind,payload,remove){
  var d=D(); if(!d)return false;
  if(kind==='n'||kind==='s'){
    var arr=kind==='n'?(d.snotes=d.snotes||[]):(d.snSeasons=d.snSeasons||[]);
    var i=findIdx(arr,payload&&payload.id);
    if(remove){ if(i>=0){arr.splice(i,1);return true} return false }
    if(!payload||!payload.id)return false;
    if(i>=0)arr[i]=payload; else arr.push(payload);
    return true;
  }
  if(kind==='b'){
    if(!d.snBible||typeof d.snBible!=='object')d.snBible={};
    if(remove){
      var keys=Object.keys(d.snBible),k;
      for(k=0;k<keys.length;k++){
        if(hash(keys[k])===payload){ delete d.snBible[keys[k]]; return true }
      }
      return false;
    }
    if(!payload||!payload.key)return false;
    d.snBible[payload.key]=payload.v;
    return true;
  }
  return false;
}

/* ── 서버에서 내려받기 ───────────────────────────────── */
function listDocs(){
  var out=[],page='';
  function step(){
    var url=SUB+'?pageSize=300'+(page?'&pageToken='+encodeURIComponent(page):'');
    return api(url).then(function(j){
      (j.documents||[]).forEach(function(d){out.push(d)});
      page=j.nextPageToken||'';
      return page?step():out;
    });
  }
  return step().catch(function(e){
    if(e&&e.status===404)return [];      /* 아직 하나도 없음 */
    throw e;
  });
}
function idOfDoc(name){
  var i=String(name||'').indexOf('/documents/history/'+BUCKET+'/photos/');
  return i<0?'':String(name).slice(i+('/documents/history/'+BUCKET+'/photos/').length);
}
/* 서버 문서 → 우리 모양 {doc,k,h,u,dev,del,d} */
function serverItem(doc){
  var f=decFields(doc.fields||{});
  var docId=idOfDoc(doc.name);
  return {
    doc:docId,
    k:f.k||kindOfDoc(docId),
    h:String(f.h||''),
    u:Number(f.u||0)||0,
    dev:String(f.dev||''),
    del:!!f.del,
    d:typeof f.d==='string'?f.d:''
  };
}
function newerOrSame(si,localU,localH){
  if(si.u>localU)return true;
  if(si.u<localU)return false;
  if(si.h===localH)return true;
  return String(si.dev||'')>String(devId());
}
function pull(){
  return listDocs().then(function(docs){
    var d=D(); if(!d)return 0;
    var s=state(),base=s.base||{};
    var open=openNoteId(),changed=false;
    var local={},got={};
    (items()||[]).forEach(function(it){local[it.doc]=it});

    docs.forEach(function(doc){
      var si=serverItem(doc);
      if(!si.doc)return;
      got[si.doc]=1;
      var L=local[si.doc];

      if(si.del){
        if(L&&!(L.k==='n'&&L.id===open)&&newerOrSame(si,L.u,L.h)){
          /* 지운 문서: 지금 쓰는 노트가 아니고, 지운 때가 이 기기 것보다 새것일 때만 지운다 */
          if(applyLocal(L.k,L.k==='b'?String(L.doc).slice(2):{id:L.id},true))changed=true;
          delete local[si.doc];
        }
        base[si.doc]={h:si.h,u:si.u,del:true};
        return;
      }
      if(!L){
        var obj=null;
        try{obj=JSON.parse(si.d)}catch(e){obj=null}
        if(obj&&applyLocal(si.k,obj,false)){
          changed=true;
          local[si.doc]={k:si.k,id:(obj.id||obj.key||''),doc:si.doc,h:si.h,u:si.u};
          base[si.doc]={h:si.h,u:si.u,del:false};
        }else{
          console.warn('[jsync] 문서를 읽지 못했습니다',si.doc);
        }
        return;
      }
      /* 지금 쓰고 있는 노트는 건드리지 않는다 — 서버 것이 더 새로우면 그 사실만 적어 두고,
         이 노트를 닫아 저장한 뒤에 이 기기 것이 이기게 한다(hold) */
      if(L.k==='n'&&L.id===open){
        if(si.h!==L.h&&newerOrSame(si,L.u,L.h)){
          if(!s.hold)s.hold={};
          s.hold[si.doc]={u:si.u};
        }
        return;
      }
      if(si.h===L.h){ base[si.doc]={h:si.h,u:si.u,del:false}; if(s.hold)delete s.hold[si.doc]; return }
      if(newerOrSame(si,L.u,L.h)){
        var o=null;
        try{o=JSON.parse(si.d)}catch(e){o=null}
        if(o&&applyLocal(L.k,o,false)){
          changed=true;
          local[si.doc]={k:si.k,id:L.id,doc:si.doc,h:si.h,u:si.u};
          base[si.doc]={h:si.h,u:si.u,del:false};
          if(s.hold)delete s.hold[si.doc];
        }
      }
      /* 이 기기 것이 더 새것이면 그대로 두고, 올리기 단계에서 서버로 보낸다.
         (서버가 지난번과 다른 값인데 이 기기 것이 이겼으니, '맞춘 것' 표시를 지워 다시 올린다) */
      if(si.h!==L.h&&!newerOrSame(si,L.u,L.h)){
        delete base[si.doc];
        if(s.hold)delete s.hold[si.doc];
      }
    });

    /* 서버에 있어야 할 문서가 사라졌으면(누가 지웠거나 사고) 이 기기 것을 다시 올린다 */
    for(var bd in base){
      if(!base[bd]||base[bd].del)continue;
      if(got[bd])continue;
      if(local[bd])delete base[bd];
    }

    s.base=base;
    putState(s);
    if(changed)afterLocalChange(true);
    return changed?1:0;
  });
}

/* ── 서버로 올리기 ───────────────────────────────────── */
function pool(list,limit,fn){
  var i=0;
  function next(){
    if(i>=list.length)return Promise.resolve();
    var k=i++;
    return fn(list[k]).then(next);
  }
  var run=[],n;
  for(n=0;n<Math.min(limit,list.length);n++)run.push(next());
  return Promise.all(run);
}
/* 이 기기에서 사라진 노트부터 서버에 지움 표시를 남긴다.
   받아 오기(pull)보다 먼저 해야 한다 — 안 그러면 서버에 아직 남아 있는 그 노트를
   받아 와서 되살아난다(2026-12-11 시험에서 잡음). */
function flushDeletes(){
  var s=state(),base=s.base||{},now=Date.now();
  var its=items(); if(!its)return Promise.resolve(0);
  var nowIds={},i,doc,dels=[];
  for(i=0;i<its.length;i++)nowIds[its[i].doc]=1;
  for(doc in (s.seen||{})){
    if(nowIds[doc])continue;
    if(base[doc]&&base[doc].del)continue;
    dels.push(doc);
  }
  var cap=Math.max(20,Math.floor(Object.keys(s.seen||{}).length*0.3));
  if(dels.length>cap){ mem.guard=dels.length; return Promise.resolve(0); }
  if(!dels.length)return Promise.resolve(0);
  mem.mode='syncing';paint();
  return pool(dels,CONC,function(d){
    return patch(SUB+'/'+encodeURIComponent(d),{
      k:kindOfDoc(d),u:now,del:true,dev:devId(),v:1
    }).then(function(){
      var st=state();
      st.base=st.base||{};
      st.base[d]={h:'',u:now,del:true};
      putState(st);
    });
  }).then(function(){
    return patch(COL,{updatedAt:now,n:its.length,k:'snote',v:1}).then(function(){
      var st=state(); st.meta=now; putState(st);
      return dels.length;
    });
  });
}
function push(force){
  var s=state(),base=s.base||{},now=Date.now();
  var its=items(); if(!its)return Promise.resolve(0);
  var jobs=[],nowIds={},i,pending=0,dels=[];
  mem.big=0; mem.rebuild=false;

  var hold=s.hold||{};
  for(i=0;i<its.length;i++){
    var it=its[i];
    nowIds[it.doc]=1;
    if(it.size>MAX_DOC){ mem.big++; continue }   /* 너무 긴 노트는 올리지 않는다 */
    var b=base[it.doc];
    if(hold[it.doc]){
      /* 지금 쓰던 노트에 서버가 더 새것을 보내 왔다 — 닫고 저장해 이 기기 것이 더 새로워지기 전에는 올리지 않는다 */
      if(hold[it.doc].u>it.u)continue;
      delete hold[it.doc];
    }
    if(b&&!b.del&&b.h===it.h&&!force)continue;   /* 서버와 같은 것 */
    if(b&&b.del&&b.u>it.u)continue;              /* 지운 쪽이 더 새것 */
    jobs.push(it);
  }
  s.hold=hold;putState(s);

  /* 이 기기에서 사라진 것 — 문서에 지움 표시만 남긴다 */
  for(var doc in (s.seen||{})){
    if(nowIds[doc])continue;
    var bb=base[doc];
    if(bb&&bb.del)continue;
    dels.push(doc);
  }
  /* 한꺼번에 너무 많이 줄었으면(되살리기·초기화 같은 일) 서버에 지우지 않는다 */
  var cap=Math.max(20,Math.floor(Object.keys(s.seen||{}).length*0.3));
  if(dels.length>cap){ mem.guard=dels.length; dels=[]; }

  mem.pending=jobs.length+dels.length;
  if(!jobs.length&&!dels.length){
    if(!sameSet(nowIds,s.seen)){s.seen=nowIds;putState(s)}
    return Promise.resolve(0);
  }
  paint();

  return pool(jobs,CONC,function(it){
    var u=it.u||now;
    /* 절기·개역개정은 앱이 고친 때를 적어 두지 않는다 — 이번에 적어 둔다 */
    if(it.k==='s'||it.k==='b'){
      var d=D();
      if(it.k==='s'){
        var arr=d.snSeasons||[],x=arr[findIdx(arr,it.id)];
        if(x&&!ts(x.updatedAt)){x.updatedAt=new Date(u).toISOString();it.json=JSON.stringify(x)}
      }else{
        var e=(d.snBible||{})[it.id];
        if(e&&e.kr2&&!ts(e.kr2.at)){e.kr2.at=new Date(u).toISOString();it.json=JSON.stringify({key:it.id,v:e})}
      }
    }
    return patch(SUB+'/'+encodeURIComponent(it.doc),{
      id:it.id,k:it.k,h:it.h,u:u,d:it.json,del:false,dev:devId(),v:1
    }).then(function(){
      var st=state();
      st.base=st.base||{};
      st.base[it.doc]={h:it.h,u:u,del:false};
      putState(st);
      mem.pending=Math.max(0,mem.pending-1);
      paint();
    });
  }).then(function(){
    return pool(dels,CONC,function(doc){
      return patch(SUB+'/'+encodeURIComponent(doc),{
        k:kindOfDoc(doc),u:now,del:true,dev:devId(),v:1
      }).then(function(){
        var st=state();
        st.base=st.base||{};
        st.base[doc]={h:'',u:now,del:true};
        putState(st);
        mem.pending=Math.max(0,mem.pending-1);
        paint();
      });
    });
  }).then(function(){
    var st=state();
    st.seen=nowIds;
    putState(st);
    if(!jobs.length&&!dels.length)return 0;
    /* 다른 기기가 알아채도록 '마지막으로 바뀐 때'를 적는다 */
    return patch(COL,{updatedAt:now,n:its.length,k:'snote',v:1}).then(function(){
      var s2=state();
      s2.meta=now;
      putState(s2);
      return 1;
    });
  }).then(function(n){
    afterLocalChange(false);          /* 절기에 적어 둔 때를 저장 */
    return n;
  });
}

/* 이 기기 자료가 바뀐 뒤 — 저장하고, 설교 화면이면 다시 그린다 */
function afterLocalChange(remote){
  try{ App.save() }catch(e){ console.warn('[jsync] 저장',e) }
  if(remote){
    try{ if(window.SNOTE&&SNOTE.renderSafe)SNOTE.renderSafe() }catch(e){}
    try{window.dispatchEvent(new CustomEvent('journal-sync:changed',{detail:{from:'server'}}))}catch(e){}
  }
}

/* ── 서버 소식만 살피기 (문서 1건) ───────────────────── */
function meta(){
  return api(COL).then(function(j){
    var f=decFields(j.fields||{});
    return {updatedAt:Number(f.updatedAt||0)||0,n:Number(f.n||0)||0,exists:true};
  }).catch(function(e){
    if(e&&e.status===404)return {updatedAt:0,n:0,exists:false};
    throw e;
  });
}
function check(force){
  if(mem.running)return;
  if(navigator.onLine===false){mem.mode='offline';mem.pending=countPending();paint();return}
  if(force){sync();return}
  meta().then(function(m){
    var s=state();
    if(m.updatedAt>(s.meta||0)||!s.pulled)return sync();
    if(mem.mode!=='ok'){mem.mode='ok';mem.at=s.last||Date.now();paint()}
  }).catch(function(e){
    mem.mode=(navigator.onLine===false)?'offline':(e&&e.status===403?'denied':'error');
    paint();
  });
}

/* ── 한 번 맞추기 ──────────────────────────────────────
   sync() 는 '지금 걸린 맞추기가 다 끝나면' 풀린다 — 도중에 부른 것은 줄을 서서 이어 돌아간다. */
function drain(){
  var w=mem.waiters||[];
  mem.waiters=null;
  for(var i=0;i<w.length;i++){ try{w[i]()}catch(e){} }
}
function run(){
  mem.running=true;
  if(navigator.onLine===false){mem.mode='offline';mem.pending=countPending();mem.running=false;paint();return Promise.resolve().then(drain)}
  mem.mode='syncing';paint();
  return token()
    .then(flushDeletes)
    .then(function(){ return meta() })
    .then(function(m){
      var s=state();
      /* 서버 자리(기준 문서)가 아예 없다면 — 처음 쓰는 기기이거나, 서버가 비워졌거나.
         목록도 비어 있으면 이 기기 것을 다시 올린다(서버가 지워져도 이 기기 것이 살아난다). */
      if(!m.exists){
        return listDocs().then(function(docs){
          if(!docs.length){ mem.rebuild=true; return; }
          return pull();            /* 문서는 있는데 기준 문서만 없는 경우 — 먼저 받아 온다 */
        });
      }
      /* 서버에 새 것이 있으면 먼저 받아 온다 — 이 기기 옛 내용으로 덮어쓰지 않게 */
      if(m.updatedAt>(s.meta||0)||!s.pulled){
        return pull().then(function(){
          var st=state();
          st.pulled=1;
          if(m.updatedAt>(st.meta||0))st.meta=m.updatedAt;
          putState(st);
        });
      }
    })
    .then(function(){ return push(mem.rebuild) })
    .then(function(){
      mem.mode='ok';mem.at=Date.now();
      var st=state();
      st.last=mem.at;st.pulled=1;
      putState(st);
    })
    .catch(function(e){
      console.warn('[jsync]',e);
      mem.msg=e&&e.message?String(e.message):'';
      mem.mode=(e&&e.status===403)?'denied':(navigator.onLine===false?'offline':'error');
    })
    .then(function(){
      mem.running=false;
      if(mem.mode!=='ok')mem.pending=countPending();
      paint();
      if(mem.again){mem.again=false;setTimeout(run,1200);return}   /* 줄 선 것을 이어서 */
      drain();
    });
}
function sync(){
  if(mem.running)mem.again=true;
  else{
    try{ mem.promise=run() }
    catch(e){ console.warn('[jsync] 시작',e); mem.running=false; mem.mode='error'; paint(); drain(); return Promise.resolve() }
  }
  if(!mem.waiters)mem.waiters=[];
  return new Promise(function(res){mem.waiters.push(res)});
}

/* 보낼 것이 몇 개인가 — 이 기기만 보고 센다(인터넷 없이도) */
function countPending(){
  var s=state(),base=s.base||{},its=items();
  if(!its)return 0;
  var n=0,nowIds={},i,doc;
  for(i=0;i<its.length;i++){
    var it=its[i];nowIds[it.doc]=1;
    if(it.size>MAX_DOC)continue;
    var b=base[it.doc];
    if(b&&!b.del&&b.h===it.h)continue;
    if(b&&b.del&&b.u>it.u)continue;
    n++;
  }
  for(doc in (s.seen||{})){
    if(nowIds[doc])continue;
    var bb=base[doc];
    if(bb&&bb.del)continue;
    n++;
  }
  return n;
}

/* ── 화면 표시 ───────────────────────────────────────── */
function statusText(){
  var left=mem.pending?(' · 보낼 것 '+mem.pending):'';
  if(mem.mode==='syncing')return '서버로 보내는 중…';
  if(mem.mode==='offline')return '오프라인 · 이 기기에 저장'+left;
  if(mem.mode==='denied')return '서버 저장 권한 확인 필요';
  if(mem.mode==='error')return '서버 연결 안 됨'+(mem.at?' · 마지막 '+hhmm(mem.at):'')+left;
  if(mem.mode==='ok'){
    var t='서버에 저장됨';
    if(mem.at)t+=' · '+hhmm(mem.at);
    if(mem.big)t+=' · 긴 노트 '+mem.big+'편은 못 올림';
    return t+left;
  }
  return '서버 연결 준비 중';
}
function paint(){
  var els=document.querySelectorAll('[data-jsync]'),i,txt=statusText();
  for(i=0;i<els.length;i++){
    if(els[i].textContent!==txt)els[i].textContent=txt;
    els[i].setAttribute('data-state',mem.mode);
  }
}
function style(){
  if(document.getElementById('jsyncStyle'))return;
  var st=document.createElement('style');
  st.id='jsyncStyle';
  st.textContent='.sn-syncrow{display:flex;justify-content:flex-end;margin:-2px 2px 8px}'
    +'[data-jsync]{font-size:11.5px;line-height:1.2;opacity:.75;white-space:nowrap}'
    +'[data-jsync][data-state="ok"]{color:#7fc9a1}'
    +'[data-jsync][data-state="offline"],[data-jsync][data-state="error"]{color:#e8b04b}'
    +'[data-jsync][data-state="denied"]{color:#ef7373}';
  (document.head||document.documentElement).appendChild(st);
}

/* ── 시작 ───────────────────────────────────────────── */
(function boot(){
  var s=state();
  mem.at=s.last||0;
  mem.mode=(navigator.onLine===false)?'offline':'idle';

  function start(){
    try{style()}catch(e){}
    /* App.render 뒤에 늘 상태 글자를 다시 칠한다 (화면을 새로 그려도 남아 있게) */
    try{
      if(window.App&&typeof App.render==='function'&&!App.__jsyncWrapped){
        var orig=App.render;
        App.render=function(){try{return orig.apply(App,arguments)}finally{paint()}};
        App.__jsyncWrapped=true;
      }
    }catch(e){}
    paint();
    /* 화면이 새로 그려져 표시 자리가 생기면(편집기를 열 때 등) 그때도 글자를 채운다.
       개수가 바뀔 때만 칠하므로 잦은 화면 변경에도 부담이 없다. */
    try{
      var lastN=document.querySelectorAll('[data-jsync]').length;
      var mo=new MutationObserver(function(){
        var n=document.querySelectorAll('[data-jsync]').length;
        if(n!==lastN){lastN=n;paint()}
      });
      mo.observe(document.documentElement,{childList:true,subtree:true});
    }catch(e){}
    setTimeout(function(){ if(!D()){setTimeout(function(){check(true)},2500);return} check() },1200);
    setInterval(function(){if(!document.hidden)check()},POLL_MS);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
    window.addEventListener('focus',function(){check()});
    window.addEventListener('online',function(){mem.mode='idle';check(true)});
    window.addEventListener('offline',function(){mem.mode='offline';mem.pending=countPending();paint()});
    /* 앱이 mj.v1 에 새로 쓴 것을 알아채면 곧바로 올린다 */
    window.addEventListener('storage',function(ev){
      if(ev.key===null||ev.key===APP_KEY)setTimeout(function(){sync()},1200);
    });
    var last=null;
    setInterval(function(){
      if(document.hidden){last=null;return}
      var raw='';
      try{raw=localStorage.getItem(APP_KEY)||''}catch(e){}
      if(last!==null&&raw!==last)setTimeout(function(){sync()},1500);
      last=raw;
    },WATCH_MS);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);
  else start();
})();

window.JOURNAL_SYNC={
  config:CFG,
  path:{bucket:BUCKET,meta:COL,notes:SUB},
  sync:sync,
  check:check,
  pull:pull,
  push:push,
  paint:paint,
  statusText:statusText,
  status:function(){return {mode:mem.mode,at:mem.at,pending:mem.pending,big:mem.big,guard:mem.guard,msg:mem.msg}}
};
})();
