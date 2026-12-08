/* 대본 — 「청소년 상담」 세로 쇼츠 대본 읽기 화면 (2026-12-09 목사님 지시)
   자료는 같은 저장소의 script/counsel/index.json 과 항목별 .md 를 그대로 읽는다(읽기 전용).
   상태(대본 준비·녹음 완료·편집 완료)는 앱에서 바꾸지 않고 index.json 으로만 관리한다.
   원칙: 화면 골격은 자료 없이 먼저 그리고, 본문은 따로 채운다. 흰 화면은 남기지 않는다. */
(function(){
var IDX='script/counsel/index.json';
var SC={items:null,err:'',loading:false,at:0,open:null,body:null,bodyErr:'',bodyId:''};
window.SC=SC;

/* 상태 배지 — index.json 의 status 는 script | recorded | edited 세 값만 쓴다 */
var ST={
  script:{label:'대본 준비',cls:'plan'},
  recorded:{label:'녹음 완료',cls:'hold'},
  edited:{label:'편집 완료',cls:'done'}
};
function scSt(s){return ST[s]||ST.script}

function scVer(){return window.APP_VERSION||''}
function scUrl(p){return p+'?v='+scVer()+'&t='+Date.now()}
function md(k){var p=String(k||'').split('-');return p.length===3?((+p[1])+'/'+p[2]):(k||'')}
function dow(k){try{return App.DW[App.dow(k)]}catch(e){return ''}}
function relDay(k){return k===App.todayKey()?'오늘':''}
function secTxt(n){
  n=+n||0;
  if(!n)return '';
  if(n<60)return n+'초';
  return Math.floor(n/60)+'분'+(n%60?' '+(n%60)+'초':'');
}

/* ── 자료 읽기 ── */
function scLoad(force){
  if(SC.loading)return;
  if(SC.items&&!force&&Date.now()-SC.at<60000)return;
  SC.loading=true;
  if(!SC.items)renderScript();          /* 첫 로딩 — 골격을 먼저 보여 준다 */
  fetch(scUrl(IDX),{cache:'no-store'}).then(function(r){
    if(!r.ok)throw new Error('index '+r.status);
    return r.json();
  }).then(function(j){
    var items=((j&&j.items)||[]).filter(function(x){return x&&x.date&&x.title});
    items.sort(function(a,b){
      return String(b.date).localeCompare(String(a.date))||String(b.id||'').localeCompare(String(a.id||''));
    });
    SC.items=items;SC.err='';SC.loading=false;SC.at=Date.now();
    if(SC.open&&!items.some(function(x){return x.id===SC.open})){
      SC.open=null;SC.body=null;SC.bodyErr='';SC.bodyId='';
    }
    renderScript();
  }).catch(function(){
    SC.loading=false;
    SC.err='net';
    SC.at=Date.now();        /* 다시 받기까지 1분을 쉰다 — 실패할 때마다 곧바로 다시 부르면 고리가 된다 */
    renderScript();
  });
}
function scLoadBody(id){
  var it=(SC.items||[]).filter(function(x){return x.id===id})[0];
  if(!it)return;
  if(!it.file){SC.bodyErr='nofile';SC.bodyId=id;renderScript();return}
  SC.bodyErr='';SC.body=null;SC.bodyId=id;
  renderScript();
  fetch(scUrl(it.file),{cache:'no-store'}).then(function(r){
    if(!r.ok)throw new Error('file '+r.status);
    return r.text();
  }).then(function(t){
    if(SC.open!==id)return;
    SC.body=t||'';SC.bodyErr='';renderScript();
    try{window.scrollTo({top:0,behavior:'instant'})}catch(e){window.scrollTo(0,0)}
  }).catch(function(){
    if(SC.open!==id)return;
    SC.body=null;SC.bodyErr='net';renderScript();
  });
}
function scOpen(id){
  if(!(SC.items||[]).some(function(x){return x.id===id}))return;
  SC.open=id;
  scLoadBody(id);
}

/* ── 본문 다루기 — 줄 하나가 한 호흡 ── */
function scInline(s){
  return App.esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<b>$1</b>');
}
function scParse(text,title){
  var lines=String(text||'').replace(/\r\n?/g,'\n').split('\n');
  /* 앞머리의 --- … --- 머리말은 본문이 아니므로 건너뛴다 */
  if(lines.length&&lines[0].trim()==='---'){
    for(var i=1;i<lines.length;i++){
      if(lines[i].trim()==='---'){lines=lines.slice(i+1);break}
    }
  }
  var html='',plain=[],firstContent=true;
  var skipTitle=String(title||'').trim();
  lines.forEach(function(raw){
    var t=String(raw||'').trim();
    if(!t){html+='<div class="sc-gap"></div>';plain.push('');return}
    if(/^([-*_])\1{2,}$/.test(t)){html+='<div class="sc-hr"></div>';plain.push('');return}
    var h=/^(#{1,6})\s*(.*)$/.exec(t);
    if(h){
      var ht=h[2].trim(),wasFirst=firstContent;
      firstContent=false;
      if(wasFirst&&ht&&ht===skipTitle)return;   /* 맨 앞 제목은 위에 이미 큼직하게 있다 */
      html+='<p class="sc-h">'+scInline(ht)+'</p>';plain.push(ht);return;
    }
    var bullet=/^([-·•])\s+(.*)$/.exec(t);
    var body=bullet?bullet[2].trim():t;
    firstContent=false;
    html+=bullet
      ? '<p class="sc-l sc-li">'+scInline(body)+'</p>'
      : '<p class="sc-l">'+scInline(body)+'</p>';
    plain.push(body);
  });
  /* 빈 줄이 겹치거나 끝에 남은 것은 복사본에서 정리한다 */
  var out=[];
  plain.forEach(function(p){
    if(!p&&(!out.length||!out[out.length-1]))return;
    out.push(p);
  });
  while(out.length&&!out[out.length-1])out.pop();
  return {html:html,plain:out.join('\n')};
}
function scCopy(){
  var it=(SC.items||[]).filter(function(x){return x.id===SC.open})[0];
  if(!it){App.toast('열어 둔 대본이 없습니다');return}
  if(SC.body==null){App.toast(SC.bodyErr?'본문을 불러오지 못했습니다':'본문을 불러오는 중입니다');return}
  var t=scParse(SC.body,it.title).plain;
  if(!t){App.toast('복사할 본문이 없습니다');return}
  var done=function(){App.toast('본문을 복사했습니다')};
  var fallback=function(){
    try{
      var ta=document.createElement('textarea');
      ta.value=t;ta.setAttribute('readonly','');
      ta.style.position='fixed';ta.style.top='-1000px';ta.style.left='0';ta.style.opacity='0';
      document.body.appendChild(ta);ta.focus();ta.select();
      var ok=false;
      try{ok=document.execCommand('copy')}catch(e){}
      document.body.removeChild(ta);
      if(ok)done();else App.toast('복사하지 못했습니다. 본문을 길게 눌러 선택해 주세요');
    }catch(e){App.toast('복사하지 못했습니다. 본문을 길게 눌러 선택해 주세요')}
  };
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(t).then(done,fallback);
      return;
    }
  }catch(e){}
  fallback();
}

/* ── 그리기 ── */
function scErrHTML(){
  return '<div class="sc-state">'
    +'<b>대본을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요</b>'
    +'<button class="btn sm" type="button" data-action="sc-retry">다시 시도</button>'
  +'</div>';
}
function scItemHTML(it){
  var st=scSt(it.status),today=it.date===App.todayKey();
  var meta=[];
  if(it.verse)meta.push(it.verse);
  if(it.seconds)meta.push('약 '+secTxt(it.seconds));
  return '<button class="sc-it" type="button" data-action="sc-open" data-id="'+App.esc(it.id||'')+'">'
    +'<span class="sc-dt'+(today?' today':'')+'"><b>'+(today?'오늘':md(it.date))+'</b><i>'+App.esc(dow(it.date))+'</i></span>'
    +'<span class="sc-tx"><b>'+App.esc(it.title||'')+'</b>'
      +'<i>'+App.esc(meta.join(' · '))+'</i></span>'
    +'<span class="chip st-'+st.cls+'"><span class="pt"></span>'+st.label+'</span>'
  +'</button>';
}
function scListHTML(){
  if(SC.items){
    if(!SC.items.length){
      return '<div class="sc-state"><b>아직 올라온 대본이 없습니다</b>'
        +'<span>대본이 올라오면 하루 한 편씩 여기에 쌓입니다.</span></div>';
    }
    return '<div class="sc-list">'+SC.items.map(scItemHTML).join('')+'</div>';
  }
  if(SC.err)return scErrHTML();
  return '<div class="sc-state"><b>대본을 불러오는 중입니다</b><span>잠시만 기다려 주세요.</span></div>';
}
function scDetailHTML(){
  var it=(SC.items||[]).filter(function(x){return x.id===SC.open})[0];
  if(!it)return scListHTML();
  var st=scSt(it.status);
  var meta=[];
  var rel=relDay(it.date);
  meta.push((rel?rel+' · ':'')+App.fmtDate(it.date)+' '+dow(it.date)+'요일');
  if(it.verse)meta.push(it.verse);
  if(it.seconds)meta.push('약 '+secTxt(it.seconds));
  var body;
  if(SC.bodyErr)body=scErrHTML();
  else if(SC.body==null||SC.bodyId!==it.id)body='<div class="sc-state"><b>본문을 불러오는 중입니다</b></div>';
  else body='<div class="sc-body">'+scParse(SC.body,it.title).html+'</div>';
  var kw=(it.keywords&&it.keywords.length)
    ? '<div class="sc-kw"><b>강조 단어</b><div class="chips">'
      +it.keywords.map(function(k){return '<span class="chip">'+App.esc(k)+'</span>'}).join('')
      +'</div></div>'
    : '';
  return '<div class="sc-head">'
      +'<div class="row">'
        +'<button class="btn sm ghost" type="button" data-action="sc-back">← 목록</button>'
        +'<span class="chip st-'+st.cls+'"><span class="pt"></span>'+st.label+'</span>'
      +'</div>'
      +'<h2>'+App.esc(it.title||'')+'</h2>'
      +'<div class="meta">'+App.esc(meta.join(' · '))+'</div>'
    +'</div>'
    +body
    +kw
    +'<div class="sc-act">'
      +'<button class="btn sm" type="button" data-action="sc-back">← 목록</button>'
      +'<button class="btn sm primary" type="button" data-action="sc-copy">본문 복사</button>'
    +'</div>';
}
function scBarHTML(){
  var n=SC.items?(SC.items.length+'편'):'';
  return '<div class="sc-bar">'
    +'<span class="k">'+App.icon('notes')+'<span>청소년 상담 쇼츠 대본</span></span>'
    +(n?'<span class="n">'+n+'</span>':'')
    +'<button class="btn sm ghost" type="button" data-action="sc-reload">새로고침</button>'
  +'</div>';
}
function renderScript(){
  var el=document.getElementById('sc-script');
  if(!el)return;
  el.innerHTML='<div class="sc">'+scBarHTML()+(SC.open?scDetailHTML():scListHTML())+'</div>';
  if(!SC.items&&!SC.err&&!SC.loading)scLoad();
  /* 화면에 다시 들어오면 1분이 지난 목록은 조용히 새로 받는다(목사님이 index.json 을 고쳐도 바로 반영) */
  else if(SC.items&&!SC.loading&&!SC.err&&Date.now()-SC.at>60000)scLoad(true);
}

/* 기존 클릭 위임(App.ACT)에 대본 동작을 더한다 */
App.ACT['sc-open']=function(el){scOpen(el.dataset.id)};
App.ACT['sc-back']=function(){
  SC.open=null;SC.body=null;SC.bodyErr='';SC.bodyId='';
  renderScript();
  try{window.scrollTo({top:0,behavior:'instant'})}catch(e){window.scrollTo(0,0)}
};
App.ACT['sc-reload']=function(){scLoad(true)};
App.ACT['sc-copy']=function(){scCopy()};
App.ACT['sc-retry']=function(){
  if(SC.open&&(SC.bodyErr||SC.body==null)){scLoadBody(SC.open);return}
  SC.err='';scLoad(true);
};

window.renderScript=renderScript;
})();
