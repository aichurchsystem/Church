/* 글로벌비전교회 교회연혁 — 서버 저장(Firestore) 동기화 · 2026-12-08 목사님 지시
   "데이터베이스로 넣어" → 폰 브라우저(localStorage 'mj_church_history_v1')에만 있던
   연혁 기록과 사진을 파이어베이스 Firestore 에 함께 담아, 목회일지 「교회연혁」 탭과
   설치판(yunhyeok)이 같은 서버 자리를 보고, 에스더(주인)도 그 기록을 볼 수 있게 한다.

   · 무료 요금제(Spark, 카드 없음) 안에서만 돈다. Cloud Storage 는 쓰지 않고
     사진도 Firestore 문서 안에 담는다(문서당 1MiB).
   · 앱을 고치지 않고도 붙도록, 이 파일은 localStorage 와 서버를 '맞춰 주는' 일만 한다.
       - 앱이 localStorage 에 넣은 것을 알아채면 서버로 올린다(해시 비교).
       - 서버에 새 것이 있으면 localStorage 로 내려 담고, 화면에 알린다.
   · 인터넷이 없어도 앱은 그대로 열린다(로컬 저장이 먼저). 못 보낸 것은 다음에 다시 간다.

   자리
     history/{id}              기록 한 건 (id 앞 's'=원본 시드, 'n'=앱에서 넣은 것)
     history/{id}/photos/{n}   그 기록의 사진 묶음(1MiB 를 넘지 않게 나눠 담는다)
     history/_meta             마지막으로 바뀐 때(폰이 25초마다 이것만 1건 읽어 본다)
*/
(function(){
'use strict';

var CFG={
  apiKey:'AIzaSyCU9y3nMvRrQac-U0BF2F3m2gYlm2EcneA',
  authDomain:'gv-church-history.firebaseapp.com',
  projectId:'gv-church-history',
  storageBucket:'gv-church-history.firebasestorage.app',
  messagingSenderId:'1035822494457',
  appId:'1:1035822494457:web:6ce063234031c83e956828'
};

var LS='mj_church_history_v1';          /* 두 앱이 함께 쓰는 저장 자리 */
var SK='mj_church_history_sync_v1';     /* 동기화 상태(토큰·맞춘 표시) */
var OUT='mj_church_history_outbox_v1';  /* 아직 못 보낸 기록 id (상태 표시용) */

var COL='https://firestore.googleapis.com/v1/projects/'+CFG.projectId
       +'/databases/(default)/documents/history';
var SIGNUP='https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+CFG.apiKey;
var REFRESH='https://securetoken.googleapis.com/v1/token?key='+CFG.apiKey;

var META='_meta';
var POLL_MS=25000;        /* 폰이 서버 소식을 살피는 간격 */
var CHUNK_MAX=600000;     /* 사진 묶음 하나의 최대 크기(문자) — 문서 1MiB 안쪽 */
var CONC=4;               /* 한 번에 올리는 수 */

var mem={mode:'idle',at:0,pending:0,msg:'',running:false,again:false,promise:null};

/* ── 작은 도구 ───────────────────────────────────────── */
function hash(s){
  var h=5381,i;
  s=String(s==null?'':s);
  for(i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;
  return h.toString(36);
}
function hhmm(ms){
  if(!ms)return '';
  var d=new Date(ms);
  return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
}
function sortOf(date){ return Number(String(date||'').replace(/[^0-9]/g,''))||0; }

/* ── 파이어베이스 값 ↔ 자바스크립트 값 ─────────────────── */
function enc(v){
  if(v===null||v===undefined)return {nullValue:null};
  if(typeof v==='string')return {stringValue:v};
  if(typeof v==='boolean')return {booleanValue:v};
  if(typeof v==='number')return (Math.round(v)===v)?{integerValue:String(v)}:{doubleValue:v};
  if(Object.prototype.toString.call(v)==='[object Array]'){
    var vals=[],i;
    for(i=0;i<v.length;i++)vals.push(enc(v[i]));
    return {arrayValue:{values:vals}};
  }
  if(typeof v==='object'){
    var f={},k;
    for(k in v)if(Object.prototype.hasOwnProperty.call(v,k)&&v[k]!==undefined)f[k]=enc(v[k]);
    return {mapValue:{fields:f}};
  }
  return {stringValue:String(v)};
}
function dec(x){
  if(!x||typeof x!=='object')return null;
  if('stringValue' in x)return x.stringValue;
  if('integerValue' in x)return Number(x.integerValue);
  if('doubleValue' in x)return Number(x.doubleValue);
  if('booleanValue' in x)return !!x.booleanValue;
  if('nullValue' in x)return null;
  if('timestampValue' in x)return Date.parse(x.timestampValue)||0;
  if('arrayValue' in x){
    var vs=(x.arrayValue&&x.arrayValue.values)||[],i,o=[];
    for(i=0;i<vs.length;i++)o.push(dec(vs[i]));
    return o;
  }
  if('mapValue' in x){
    var f=(x.mapValue&&x.mapValue.fields)||{},k,o2={};
    for(k in f)o2[k]=dec(f[k]);
    return o2;
  }
  return null;
}
function decFields(f){
  var o={},k;
  for(k in (f||{}))o[k]=dec(f[k]);
  return o;
}

/* ── 동기화 상태 저장 ─────────────────────────────────── */
function state(){
  var o={};
  try{o=JSON.parse(localStorage.getItem(SK)||'{}')||{}}catch(e){o={}}
  if(!o.base)o.base={};
  if(!o.docs)o.docs={};
  return o;
}
function putState(o){
  try{localStorage.setItem(SK,JSON.stringify(o))}catch(e){console.warn('[ch sync] 상태',e)}
}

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
          var e=new Error('http '+r.status+' '+String(tx).slice(0,180));
          e.status=r.status;throw e;
        });
      }
      return r.json().catch(function(){return {}});
    });
  });
}

/* ── 읽기 ─────────────────────────────────────────────── */
function listDocs(){
  var out=[],page='';
  function step(){
    var url=COL+'?pageSize=300'+(page?'&pageToken='+encodeURIComponent(page):'');
    return api(url).then(function(j){
      (j.documents||[]).forEach(function(d){out.push(d)});
      page=j.nextPageToken||'';
      if(page)return step();
      return out;
    });
  }
  return step();
}
function idOf(docName){
  var i=String(docName||'').indexOf('/documents/history/');
  return i<0?'':String(docName).slice(i+19);
}

/* ── 쓰기 ─────────────────────────────────────────────── */
function patch(path,fields,full){
  var names=[],k,body={fields:{}};
  for(k in fields){
    if(!Object.prototype.hasOwnProperty.call(fields,k))continue;
    names.push('updateMask.fieldPaths='+encodeURIComponent(k));
    body.fields[k]=enc(fields[k]);
  }
  var url=path+(names.length?('?'+names.join('&')):'');
  return api(url,{method:'PATCH',body:JSON.stringify(body)});
}
function del(path){
  return api(path,{method:'DELETE'}).catch(function(e){
    if(e&&e.status===404)return {};   /* 이미 없는 것은 그냥 넘어간다 */
    throw e;
  });
}

/* ── 로컬 읽기 ───────────────────────────────────────── */
function readLocal(){
  var st={v:1,items:[],photos:{}};
  try{
    var raw=localStorage.getItem(LS);
    if(raw){
      var p=JSON.parse(raw);
      if(p&&typeof p==='object')st=p;
    }
  }catch(e){console.warn('[ch sync] 로컬 읽기',e)}
  if(!Array.isArray(st.items))st.items=[];
  if(!st.photos||typeof st.photos!=='object')st.photos={};
  if(!st.v)st.v=1;
  return st;
}
function writeLocal(st){
  try{localStorage.setItem(LS,JSON.stringify(st));return true}
  catch(e){console.warn('[ch sync] 로컬 쓰기',e);return false}
}
function seedItems(){
  var d=window.SEED_CHURCH_HISTORY;
  return (d&&Array.isArray(d.items))?d.items:[];
}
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
/* 앱 화면이 보는 것과 같은 목록(원본 시드 + 앱에서 넣은 것) */
function allRecords(st){
  var out=[];
  seedItems().forEach(function(x){
    out.push({id:seedId(x),year:Number(String(x.date).slice(0,4))||0,date:x.date,
      dateLabel:x.dateLabel||label(x.date),category:x.category,title:x.title,
      note:x.note||'',source:x.source||'',seed:true});
  });
  st.items.forEach(function(x){
    out.push({id:x.id,year:Number(String(x.date).slice(0,4))||0,date:x.date,
      dateLabel:x.dateLabel||label(x.date),category:x.category||'',title:x.title||'',
      note:x.note||'',source:x.source||'',custom:true});
  });
  return out;
}
function textHash(r){
  return hash([r.date,r.dateLabel,r.category,r.title,r.note,r.source].join('\u0001'));
}
function photoHash(list){
  var a=[],i,p;
  for(i=0;i<(list||[]).length;i++){
    p=list[i];
    a.push(String(p.id)+'|'+String((p.d||p.dataUrl||'').length)+'|'+p.w+'x'+p.h);
  }
  return hash(a.join(','));
}

/* ── 사진 나누기 ─────────────────────────────────────── */
function chunkPhotos(list){
  var out=[],cur=[],size=0,i,p,s;
  for(i=0;i<(list||[]).length;i++){
    p=list[i];s=String(p.d||p.dataUrl||'').length;
    if(cur.length&&size+s>CHUNK_MAX){out.push(cur);cur=[];size=0}
    cur.push({id:p.id,d:p.d||p.dataUrl||'',w:p.w,h:p.h});
    size+=s;
  }
  if(cur.length)out.push(cur);
  return out;
}
function metaPhotos(list){
  var out=[],i,p;
  for(i=0;i<(list||[]).length;i++){
    p=list[i];
    out.push({id:p.id,w:p.w,h:p.h});
  }
  return out;
}

/* ── 보내기(로컬 → 서버) ─────────────────────────────── */
function pool(items,limit,fn){
  var i=0;
  function next(){
    if(i>=items.length)return Promise.resolve();
    var k=i++;
    return fn(items[k]).then(next);
  }
  var run=[],n;
  for(n=0;n<Math.min(limit,items.length);n++)run.push(next());
  return Promise.all(run);
}

function push(){
  var s=state(),local=readLocal(),recs=allRecords(local);
  var base=s.base||{},docs=s.docs||{};
  var jobs=[],seen={},now=Date.now();

  recs.forEach(function(r){
    seen[r.id]=1;
    var photos=local.photos[r.id]||[];
    var t=textHash(r),p=photoHash(photos);
    var b=base[r.id]||{};
    if(b.t!==t||b.p!==p)jobs.push({r:r,photos:photos,t:t,p:p,parts:(b.parts||0)});
  });
  /* 기록 자체를 지우는 일은 앱에 없다. 서버에 있는 것을 로컬이 모른다고 지우면
     (브라우저 저장을 비운 경우) 서버 사본까지 잃으므로 지우지 않는다. */

  mem.pending=jobs.length;
  if(!jobs.length)return Promise.resolve(0);
  putOutbox(jobs.map(function(j){return j.r.id}));

  return pool(jobs,CONC,function(j){
    var r=j.r;
    var chunks=chunkPhotos(j.photos);
    var fields={
      id:r.id,year:r.year,sort:sortOf(r.date),date:r.date,dateLabel:r.dateLabel,
      category:r.category,title:r.title,note:r.note,source:r.source,
      photos:metaPhotos(j.photos),parts:chunks.length,
      updatedAt:now,deleted:false,v:1
    };
    return patch(COL+'/'+encodeURIComponent(r.id),fields).then(function(){
      /* 사진이 그대로면 묶음은 다시 쓰지 않는다(쓰기 횟수를 아낀다) */
      var sameParts=(base[r.id]&&base[r.id].p===j.p&&base[r.id].parts===chunks.length);
      if(sameParts)return;
      var writes=[],n;
      for(n=0;n<chunks.length;n++){
        writes.push(patch(COL+'/'+encodeURIComponent(r.id)+'/photos/'+n,
          {p:chunks[n],updatedAt:now}));
      }
      for(n=chunks.length;n<(base[r.id]&&base[r.id].parts||0);n++){
        writes.push(del(COL+'/'+encodeURIComponent(r.id)+'/photos/'+n));
      }
      return Promise.all(writes);
    }).then(function(){
      var st2=state();
      st2.base=st2.base||{};st2.docs=st2.docs||{};
      st2.base[r.id]={t:j.t,p:j.p,parts:chunks.length};
      st2.docs[r.id]=now;
      st2.last=now;
      if((st2.meta||0)<now)st2.meta=now;
      putState(st2);
      mem.pending=Math.max(0,mem.pending-1);
      paint();
    });
  }).then(function(){
    putOutbox([]);
    return patch(COL+'/'+META,{updatedAt:now,n:recs.length});
  }).then(function(){
    var st3=state();
    st3.meta=now;
    putState(st3);
  });
}

/* ── 받기(서버 → 로컬) ───────────────────────────────── */
function pull(){
  return listDocs().then(function(docs){
    var s=state(),local=readLocal(),base=s.base||{},known=s.docs||{};
    var meta=0,recs=[],changed=false,ids=[];
    docs.forEach(function(d){
      var id=idOf(d.name),f=decFields(d.fields);
      f.__id=id;
      if(id===META){meta=f.updatedAt||0;return}
      f.id=f.id||id;
      recs.push(f);ids.push(id);
    });

    var needPhotos=[];
    recs.forEach(function(r){
      var id=r.id,last=known[id]||0,up=r.updatedAt||0,first=!last;
      if(up<=last)return;
      if(r.deleted){
        if(String(id).charAt(0)==='n'){
          var before=local.items.length;
          local.items=local.items.filter(function(x){return x.id!==id});
          if(local.items.length!==before)changed=true;
        }
        delete local.photos[id];
        delete base[id];
        known[id]=up;
        changed=true;
        return;
      }
      if(String(id).charAt(0)==='n'){
        var hit=null,i;
        for(i=0;i<local.items.length;i++)if(local.items[i].id===id){hit=local.items[i];break}
        var rec={id:id,date:r.date,dateLabel:r.dateLabel,category:r.category,
          title:r.title,note:r.note||'',source:r.source||'',
          createdAt:(hit&&hit.createdAt)||new Date(up).toISOString()};
        if(!hit){local.items.push(rec);changed=true}
        else if(known[id]){          /* 처음 만난 기록은 이 기기 것을 그대로 두고, 올리는 쪽이 맞춘다 */
          var dif=hit.date!==rec.date||hit.dateLabel!==rec.dateLabel||hit.category!==rec.category
            ||hit.title!==rec.title||(hit.note||'')!==rec.note||(hit.source||'')!==rec.source;
          if(dif){
            hit.date=rec.date;hit.dateLabel=rec.dateLabel;hit.category=rec.category;
            hit.title=rec.title;hit.note=rec.note;hit.source=rec.source;
            changed=true;
          }
        }
      }
      /* 사진 — 서버가 가진 사진 id 와 로컬이 다르면 묶음을 받아 온다.
         처음 만난 기록인데 이 기기에 이미 사진이 있으면 그 사진을 살리고 올린다. */
      var want=(r.photos||[]).map(function(p){return p.id}).join(',');
      var have=(local.photos[id]||[]).map(function(p){return p.id}).join(',');
      if(want!==have&&(r.parts||0)>0&&!(first&&have))needPhotos.push({id:id,parts:r.parts});
      else if(want===''&&have!==''&&(r.parts||0)===0&&!first){
        /* 서버에서 사진을 모두 지운 기록 */
        delete local.photos[id];changed=true;
      }
      known[id]=up;
    });

    /* 합친 뒤의 이 기기 모습을 그대로 '서버와 맞춘 것'으로 적어 둔다 */
    var cur={};
    allRecords(local).forEach(function(x){cur[x.id]=x});
    recs.forEach(function(r){
      var id=r.id;
      base[id]={t:textHash(cur[id]||{date:r.date,dateLabel:r.dateLabel,category:r.category||'',
          title:r.title||'',note:r.note||'',source:r.source||''}),
        p:photoHash((local.photos[id]||[])),parts:r.parts||0};
    });

    /* 로컬에 담지 못했으면(자리 부족) '서버와 맞춘 것'으로 표시하지 않고 그대로 둔다 —
       다음에 다시 받아 오고, 서버 사진을 빈 사진으로 덮어쓰지 않는다. */
    if(changed&&!writeLocal(local))return Promise.resolve();

    var tail=needPhotos.length
      ? pullPhotos(needPhotos).then(function(got){
          got.forEach(function(g){
            base[g.id]={t:(base[g.id]||{}).t,p:g.p,parts:g.parts};
          });
          if(got.length)notify();
        })
      : Promise.resolve();

    return tail.then(function(){
      var st=state();
      st.base=base;st.docs=known;
      if(meta)st.meta=meta;
      if(!st.last)st.last=Date.now();
      putState(st);
      if(changed)notify();
    });
  });
}

function pullPhotos(list){
  var local=readLocal(),got=[];
  return pool(list,3,function(job){
    var parts=[],n;
    for(n=0;n<job.parts;n++){
      (function(k){
        parts.push(api(COL+'/'+encodeURIComponent(job.id)+'/photos/'+k)
          .then(function(j){
            var f=decFields(j.fields||{});
            return (f.p||[]).map(function(p){return {id:p.id,d:p.d||p.dataUrl||'',w:p.w,h:p.h}});
          })
          .catch(function(e){console.warn('[ch sync] 사진',job.id,k,e);return null}));
      })(n);
    }
    return Promise.all(parts).then(function(groups){
      var arr=[],i,g;
      for(i=0;i<groups.length;i++){
        g=groups[i];
        if(!g)return;                 /* 한 묶음이라도 못 받았으면 이 기록은 다음에 다시 */
      }
      groups.forEach(function(g2){for(i=0;i<g2.length;i++)arr.push(g2[i])});
      if(!arr.length)return;
      local.photos[job.id]=arr;
      got.push({id:job.id,p:photoHash(arr),parts:job.parts});
    });
  }).then(function(){
    if(!got.length)return [];
    if(!writeLocal(local))return [];
    return got;
  });
}

/* ── 대기줄 표시 ─────────────────────────────────────── */
function putOutbox(ids){
  try{
    if(ids&&ids.length)localStorage.setItem(OUT,JSON.stringify(ids));
    else localStorage.removeItem(OUT);
  }catch(e){}
  mem.pending=ids?ids.length:0;
}
function countPending(){
  try{
    var raw=localStorage.getItem(OUT);
    var a=raw?JSON.parse(raw):[];
    return Array.isArray(a)?a.length:0;
  }catch(e){return 0}
}

/* ── 화면에 알리기 ───────────────────────────────────── */
function notify(){
  try{window.dispatchEvent(new CustomEvent('church-history:changed',{detail:{from:'server'}}))}catch(e){}
}

/* ── 상태 글자 ───────────────────────────────────────── */
function statusText(){
  var p=mem.pending?(' · 보낼 것 '+mem.pending+'건'):'';
  if(mem.mode==='syncing')return '서버와 맞추는 중…';
  if(mem.mode==='ok')return '연결됨 · 마지막 '+hhmm(mem.at)+(p?'('+mem.pending+'건 남음)':'');
  if(mem.mode==='offline')return '오프라인 — 이 기기에 담아 두었습니다'+p;
  if(mem.mode==='denied')return '서버 저장 권한을 확인해야 합니다';
  if(mem.mode==='error')return '연결이 잠시 끊겼습니다'+(mem.at?' · 마지막 '+hhmm(mem.at):'');
  return '연결하는 중…';
}
function paint(){
  var els=document.querySelectorAll('[data-ch-sync]'),i;
  for(i=0;i<els.length;i++)els[i].textContent=statusText();
}

/* ── 한 번 맞추기 ────────────────────────────────────── */
function sync(){
  if(mem.running){mem.again=true;return mem.promise||Promise.resolve()}
  mem.running=true;
  if(navigator.onLine===false){mem.mode='offline';paint();mem.running=false;return Promise.resolve()}
  mem.mode='syncing';paint();
  var first=!state().pulled;
  mem.promise=Promise.resolve()
    .then(function(){return token()})
    /* 처음 한 번은 서버 것을 먼저 받아 와 합친 뒤 올린다 — 이 기기 빈 사진으로 서버 사진을 지우지 않게 */
    .then(function(){return first?pull().then(push):push().then(pull)})
    .then(function(){mem.mode='ok';mem.at=Date.now()})
    .catch(function(e){
      console.warn('[ch sync]',e);
      mem.msg=e&&e.message?String(e.message):'';
      mem.mode=(e&&e.status===403)?'denied':(navigator.onLine===false?'offline':'error');
    })
    .then(function(){
      mem.running=false;
      var st=state();
      if(mem.mode==='ok'){st.last=mem.at;st.pulled=1;putState(st)}
      paint();
      if(mem.again){mem.again=false;setTimeout(sync,1500)}
    });
  return mem.promise;
}

/* 서버 소식만 살피기(1건 읽기) — 새 것이 있으면 sync() */
function check(force){
  if(mem.running)return;
  if(navigator.onLine===false){mem.mode='offline';mem.pending=countPending();paint();return}
  if(force){sync();return}
  api(COL+'/'+META).then(function(j){
    var f=decFields(j.fields||{});
    var s=state();
    if((f.updatedAt||0)>(s.meta||0))return sync();
    if(mem.mode!=='ok'){mem.mode='ok';mem.at=s.last||Date.now();paint()}
  }).catch(function(e){
    if(e&&e.status===404){return sync()}
    mem.mode=(navigator.onLine===false)?'offline':'error';
    paint();
  });
}

/* ── 시작 ───────────────────────────────────────────── */
(function boot(){
  var s=state();
  mem.at=s.last||0;
  mem.pending=countPending();
  mem.mode=(navigator.onLine===false)?'offline':'idle';
  function start(){
    paint();
    setTimeout(function(){check()},900);          /* 앱 화면을 먼저 그린 뒤 */
    setInterval(function(){if(!document.hidden)check()},POLL_MS);
    document.addEventListener('visibilitychange',function(){
      if(!document.hidden)check();
    });
    window.addEventListener('focus',function(){check()});
    window.addEventListener('online',function(){mem.mode='idle';check(true)});
    window.addEventListener('offline',function(){mem.mode='offline';paint()});
    /* 앱이 localStorage 에 새로 넣은 것을 알아채면 곧바로 올린다 */
    window.addEventListener('storage',function(ev){
      if(ev.key===LS||ev.key===null)setTimeout(function(){sync()},1200);
    });
    var last=null,t=setInterval(function(){
      if(document.hidden){last=null;return}
      var raw='';
      try{raw=localStorage.getItem(LS)||''}catch(e){}
      if(last!==null&&raw!==last)setTimeout(function(){sync()},1500);
      last=raw;
    },4000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);
  else start();
})();

window.CHURCH_HISTORY_SYNC={
  config:CFG,
  sync:sync,
  check:check,
  paint:paint,
  status:function(){return {mode:mem.mode,at:mem.at,pending:mem.pending,msg:mem.msg}},
  statusText:statusText
};
})();
