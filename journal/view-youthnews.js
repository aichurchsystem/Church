/* 「청소년 뉴스 활성화 방안」 — 목회일지 앱 안 리포트 화면 (2026-12-04 목사님 지시)
   자료: data/청소년-뉴스-활성화-방안.json (기획 요약 · 이번 주 원고 5편 전문 · 재고 20편 · 결정 8건)
   원칙
    - 화면 골격은 자료 없이 먼저 그리고, 내용은 뒤에 채운다(빈 화면을 남기지 않는다).
    - 마지막으로 받은 자료는 localStorage 에 남겨 두어, 네트워크가 없어도 그대로 보인다.
    - 원고는 폰에서 소리 내어 읽기 좋게: 한 문장 한 줄, 글자 크기 바꾸기, 본문·설명란 복사.
    - 모바일 390px 기준. 긴 목록은 탭·접기로 나눠 세로 길이를 줄인다. */
(function(){
var SRC='data/청소년-뉴스-활성화-방안.json';
var LS='mj.yn.plan', LS_TAB='mj.yn.tab', LS_FS='mj.yn.fs';
var YN={data:null,tab:'scripts',open:{},sec:{},stock:false,files:false,fs:'',
        err:'',stale:false,booted:false,req:0};
window.YN=YN;

function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function jget(k){try{var s=lsGet(k);return s?JSON.parse(s):null}catch(e){return null}}
function esc(s){return App.esc(s==null?'':s)}

/* ── 자료 ── */
function fetchPlan(){
  return fetch(encodeURI(SRC)+'?t='+Date.now(),{cache:'no-store'}).then(function(r){
    if(!r.ok)throw new Error('plan '+r.status);
    return r.json();
  });
}
function load(cb){
  if(YN.booted){if(cb)cb();return}
  YN.booted=true;
  YN.tab=lsGet(LS_TAB)||'scripts';
  YN.fs=lsGet(LS_FS)||'';
  var cached=jget(LS);
  if(cached){YN.data=cached;render()}
  fetchPlan().then(function(x){
    if(!x||!x.title)throw new Error('empty');
    YN.data=x;YN.err='';YN.stale=false;
    lsSet(LS,JSON.stringify(x));
    render();if(cb)cb();
  }).catch(function(){
    if(YN.data){YN.stale=true;YN.err='stale'}
    else if(!cached){YN.err='fail'}
    render();if(cb)cb();
  });
}

/* ── 글 다듬기 ── */
function clean(t){
  return String(t==null?'':t)
    .replace(/\s*\/\/\s*/g,' ')   /* 원고의 숨 표시(//)는 화면에서 한 줄 띄움으로 대신한다 */
    .replace(/\s+/g,' ').trim();
}
/* 한 문장 한 줄 — 소리 내어 읽을 때 문장 경계가 보이게 */
function sentences(t){
  var s=clean(t),out=[],cur='';
  for(var i=0;i<s.length;i++){
    cur+=s.charAt(i);
    if(/[.?!]/.test(s.charAt(i))&&(i+1>=s.length||s.charAt(i+1)===' ')){
      if(cur.trim())out.push(cur.trim());
      cur='';
    }
  }
  if(cur.trim())out.push(cur.trim());
  return out;
}
function ddmm(k){var p=String(k||'').split('-');return p.length===3?((+p[1])+'-'+p[2]):String(k||'')}
function ymdLabel(iso){
  var p=String(iso||'').split('T')[0].split('-');
  return p.length===3?((+p[1])+'월 '+(+p[2])+'일'):'';
}
var CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9.5 6 6 6-6"/></svg>';
var ICON_MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="10.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg>';

/* ── 머리 ── */
function heroHTML(d){
  var ch=(d&&d.channel)||{};
  return '<div class="yn-hero">'
    +'<div class="yn-kick">'+ICON_MIC+'<span>청소년 나라 · 채널 운영</span></div>'
    +'<h2>'+esc((d&&d.title)||'청소년 뉴스 활성화 방안')+'</h2>'
    +'<p>'+(d&&d.subtitle?esc(d.subtitle):'유튜브 주 5편 운영안')+'</p>'
    +'<div class="yn-hfoot">'
      +(ch.name?'<span class="yn-chan">'+esc(ch.name)+(ch.handle?' <i>'+esc(ch.handle)+'</i>':'')+'</span>':'')
      +(d&&d.updated?'<span class="yn-upd">'+esc(ymdLabel(d.updated))+' 정리</span>':'')
    +'</div>'
  +'</div>';
}
function kpiHTML(d){
  var k=d.kpi||[];
  if(!k.length)return '';
  return '<div class="yn-kpis">'+k.map(function(x){
    return '<div class="yn-kpi"><span>'+esc(x.k)+'</span><b>'+esc(x.v)+'</b>'
      +(x.note?'<i>'+esc(x.note)+'</i>':'')+'</div>';
  }).join('')+'</div>';
}
function tabsHTML(d){
  var dec=(d&&d.decisions||[]).length, pend=(d&&d.pending||[]).length;
  function b(id,label,num){
    return '<button class="yn-t'+(YN.tab===id?' on':'')+'" type="button" data-action="yn-tab" data-tab="'+id+'">'
      +label+(num?'<em>'+num+'</em>':'')+'</button>';
  }
  return '<div class="yn-tabs">'
    +b('scripts','원고 5편',(d&&d.scripts||[]).length)
    +b('plan','운영안',(d&&d.sections||[]).length)
    +b('todo','정할 것',dec+pend)
  +'</div>';
}

/* ── 1. 원고 ── */
function readHTML(s){
  var lines=[];
  (s.body||[]).forEach(function(p){
    var ss=sentences(p);
    if(ss.length)lines.push(ss);
  });
  if(!lines.length)return '<p class="yn-line yn-dim">원고 전문이 아직 없습니다.</p>';
  return lines.map(function(ss){
    return '<p class="yn-para">'+ss.map(function(x){
      return '<span class="yn-line">'+esc(x)+'</span>';
    }).join('')+'</p>';
  }).join('');
}
function scriptHTML(s,i){
  var on=!!YN.open[i];
  return '<article class="yn-s'+(on?' on':'')+'">'
    +'<button class="yn-shead" type="button" data-action="yn-open" data-i="'+i+'" aria-expanded="'+(on?'true':'false')+'">'
      +'<i class="yn-no">'+esc(s.no||(i+1))+'</i>'
      +'<span class="yn-st"><b>'+esc(s.title)+'</b>'
        +'<span class="yn-meta">'
          +'<i>'+esc(ddmm(s.date))+' '+esc(s.day||'')+'</i>'
          +'<i>'+esc(s.time||'')+'</i>'
          +'<i>'+esc(s.chars||'')+'자 · '+esc(s.seconds||'')+'초</i>'
        +'</span></span>'
      +'<i class="yn-ch" aria-hidden="true">'+CHEV+'</i>'
    +'</button>'
    +(on?scriptBodyHTML(s,i):'')
  +'</article>';
}
function scriptBodyHTML(s,i){
  var big=YN.fs==='big';
  var h='<div class="yn-sbody'+(big?' big':'')+'">';
  if(s.why)h+='<p class="yn-why"><b>왜 청소년에게 좋은가</b><span>'+esc(s.why)+'</span></p>';
  h+='<div class="yn-read">'
    +'<div class="yn-readbar"><b>본문 — 그대로 읽으세요</b>'
      +'<button class="yn-fs'+(big?' on':'')+'" type="button" data-action="yn-fs" aria-pressed="'+(big?'true':'false')+'">글자 '+(big?'보통':'크게')+'</button>'
    +'</div>'
    +readHTML(s)
    +'<div class="yn-rb"><button type="button" data-action="yn-copy" data-i="'+i+'" data-what="body">본문 복사</button>'
      +'<span>'+esc(s.chars||'')+'자 · 약 '+esc(s.seconds||'')+'초</span></div>'
  +'</div>';
  if((s.cards||[]).length){
    h+='<div class="yn-blk"><b class="yn-bt">화면 카드 '+s.cards.length+'장</b>'
      +'<ul class="yn-cards">'+s.cards.map(function(c){return '<li>'+esc(c)+'</li>'}).join('')+'</ul></div>';
  }
  if(s.source){
    h+='<div class="yn-blk"><b class="yn-bt">출처</b><p class="yn-p">'+esc(s.source)+'</p></div>';
  }
  if(s.desc){
    h+='<div class="yn-blk"><div class="yn-bh"><b class="yn-bt">설명란</b>'
      +'<button type="button" data-action="yn-copy" data-i="'+i+'" data-what="desc">복사</button></div>'
      +'<pre class="yn-desc">'+esc(s.desc)+'</pre></div>';
  }
  h+='<div class="yn-blk yn-hint">'+esc((s.type||'')+(s.thumb?' · 썸네일 「'+s.thumb+'」':''))+'</div>';
  return h+'</div>';
}
function scriptsHTML(d){
  var w=d.week||{},list=d.scripts||[];
  var h='<div class="yn-weekbar"><b>'+esc(w.label||'이번 주')+'</b><span>'
    +(w.range?esc(w.range.split('~').map(ddmm).join(' ~ ')):'')+'</span>'
    +'<i>평일 18:30 · 1편</i></div>';
  if(!list.length)return h+'<div class="yn-none">원고가 아직 실리지 않았습니다.</div>';
  h+='<p class="yn-lead">날짜를 누르면 원고가 펼쳐집니다. 손에 들고 그대로 읽으면 40~60초입니다.</p>';
  h+=list.map(scriptHTML).join('');
  return h;
}

/* ── 2. 운영안 ── */
function tableHTML(b){
  var rows=b.rows||[];
  if(!rows.length)return '';
  return '<div class="yn-tbl">'+rows.map(function(r){
    var rest=r.slice(1).map(function(x){return String(x==null?'':x)}).join(' · ');
    return '<div class="yn-tr"><b>'+esc(r[0])+'</b><span>'+esc(rest)+'</span></div>';
  }).join('')+'</div>';
}
function blockHTML(b){
  if(!b)return '';
  if(b.type==='p')return '<p class="yn-p">'+esc(b.text)+'</p>';
  if(b.type==='note')return '<p class="yn-note">'+esc(b.text)+'</p>';
  if(b.type==='list')return '<ul class="yn-list">'+(b.items||[]).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>';
  if(b.type==='table')return tableHTML(b);
  return '';
}
function secHTML(sec,i){
  var v=YN.sec[sec.id];
  var on=(v===undefined)?(i===0):!!v;
  return '<section class="yn-sec'+(on?' on':'')+'">'
    +'<button class="yn-sech" type="button" data-action="yn-sec" data-sec="'+esc(sec.id)+'" aria-expanded="'+(on?'true':'false')+'">'
      +'<span>'+esc(sec.title)+'</span><i class="yn-ch" aria-hidden="true">'+CHEV+'</i>'
    +'</button>'
    +(on?'<div class="yn-secb">'+(sec.blocks||[]).map(blockHTML).join('')+'</div>':'')
  +'</section>';
}
function stockHTML(d){
  var rows=d.stock||[];
  if(!rows.length)return '';
  var on=!!YN.stock;
  return '<section class="yn-sec'+(on?' on':'')+'">'
    +'<button class="yn-sech" type="button" data-action="yn-stock" aria-expanded="'+(on?'true':'false')+'">'
      +'<span>재고 '+rows.length+'편 — 12월 날짜 배치</span><i class="yn-ch" aria-hidden="true">'+CHEV+'</i>'
    +'</button>'
    +(on?'<div class="yn-secb"><p class="yn-hint">12-07~01-01 후보입니다. 마감이 지난 편은 내리지 않고 설명란에 「신청 마감」만 덧붙입니다.</p>'
      +rows.map(function(r){
        return '<div class="yn-stk">'
          +'<i class="yn-td">'+esc(ddmm(r.date))+'</i>'
          +'<div class="yn-stt"><b>'+esc(r.title)+'</b>'
            +'<span>'+esc(r.type)+(r.deadline?' · 마감 '+esc(r.deadline):'')+'</span>'
            +'<span class="yn-sa">'+esc(r.action)+'</span></div>'
          +'<i class="yn-pr'+(r.priority==='A'?' a':'')+'">'+esc(r.priority||'')+'</i>'
        +'</div>';
      }).join('')+'</div>':'')
  +'</section>';
}
function planHTML(d){
  var h='',pt=d.pastor_time||[];
  if(pt.length){
    var tot=pt.reduce(function(a,x){return a+(+x.minutes||0)},0);
    h+='<section class="yn-open"><div class="yn-oh"><b>목사님이 쓰실 시간</b><em>주 '+tot+'분</em></div>'
      +'<div class="yn-tbl">'+pt.map(function(x){
        return '<div class="yn-tr"><b>'+esc(x.item)+'</b><span>'+esc(x.minutes)+'분'
          +(x.note?'<i>'+esc(x.note)+'</i>':'')+'</span></div>';
      }).join('')+'</div>'
      +'<p class="yn-hint">월간 약 2시간 40분. 첫 주만 채널 화면 확인·녹음 테스트로 30분쯤 더 듭니다.</p>'
    +'</section>';
  }
  h+=(d.sections||[]).map(secHTML).join('');
  h+=stockHTML(d);
  return h;
}

/* ── 3. 정할 것·할 일 ── */
function isRec(o,rec){
  o=String(o||'');rec=String(rec||'').trim();
  if(!o||!rec)return false;
  if(o===rec)return true;
  if(rec.length<=2&&o.indexOf(rec)===0)return true;
  if(rec.indexOf(o)===0)return true;
  if(o.indexOf(rec)===0&&rec.length>=4)return true;
  return false;
}
function todoHTML(d){
  var h='',dec=d.decisions||[],pend=d.pending||[],done=d.done||[];
  if(dec.length){
    h+='<section class="yn-open"><div class="yn-oh"><b>목사님이 정하실 것</b><em>'+dec.length+'건</em></div>';
    h+=dec.map(function(x){
      var rec=String(x.recommend||'').trim();
      return '<div class="yn-dec">'
        +'<div class="yn-dq"><b>'+esc(x.no)+'. '+esc(x.q)+'</b>'
          +'<i class="yn-dst'+(x.status==='decided'?' ok':'')+'">'+(x.status==='decided'?'정함':'정하실 것')+'</i></div>'
        +'<div class="yn-opts">'+(x.options||[]).map(function(o){
          return '<span class="'+(isRec(o,rec)?'on':'')+'">'+esc(o)+'</span>';
        }).join('')+'</div>'
        +(rec?'<p class="yn-rec"><b>제 권고</b> '+esc(rec)+'</p>':'')
      +'</div>';
    }).join('');
    h+='</section>';
  }
  if(pend.length){
    h+='<section class="yn-open"><div class="yn-oh"><b>남은 일</b><em>'+pend.length+'건</em></div>'
      +pend.map(function(x){
        var mine=x.owner==='에스더';
        return '<div class="yn-pend"><div class="yn-ph"><b>'+esc(x.title)+'</b>'
          +'<i class="'+(mine?'me':'')+'">'+esc(x.owner||'목사님')+'</i></div>'
          +(x.note?'<p>'+esc(x.note)+'</p>':'')+'</div>';
      }).join('')
    +'</section>';
  }
  if(done.length){
    var dv=YN.sec.__done, don=(dv===undefined)?true:!!dv;
    h+='<section class="yn-sec'+(don?' on':'')+'">'
      +'<button class="yn-sech" type="button" data-action="yn-sec" data-sec="__done" aria-expanded="'+(don?'true':'false')+'">'
      +'<span>이미 끝낸 것 '+done.length+'건</span><i class="yn-ch" aria-hidden="true">'+CHEV+'</i></button>'
      +(don?'<div class="yn-secb">'+done.map(function(x){
        return '<div class="yn-done"><b>'+esc(x.title)+'</b>'
          +(x.result?'<p>'+esc(x.result)+'</p>':'')+'</div>';
      }).join('')+'</div>':'')
    +'</section>';
  }
  var files=d.files||{},fk=Object.keys(files);
  if(fk.length){
    var on=!!YN.files;
    h+='<section class="yn-sec'+(on?' on':'')+'">'
      +'<button class="yn-sech" type="button" data-action="yn-files" aria-expanded="'+(on?'true':'false')+'">'
        +'<span>자료 위치</span><i class="yn-ch" aria-hidden="true">'+CHEV+'</i></button>'
      +(on?'<div class="yn-secb">'+fk.map(function(k){
        return '<div class="yn-file"><b>'+esc(k)+'</b><span>'+esc(files[k])+'</span></div>';
      }).join('')+'</div>':'')
    +'</section>';
  }
  return h;
}

/* ── 화면 ── */
function bodyHTML(){
  var d=YN.data;
  var h=heroHTML(d);
  if(d)h+=kpiHTML(d);
  if(!d){
    h+='<div class="yn-none">'
      +(YN.err==='fail'
        ? '자료를 불러오지 못했습니다.<br><span>잠시 뒤 다시 열어 주세요.</span>'
        : '불러오는 중…')
      +'</div>';
    return h;
  }
  h+=tabsHTML(d);
  if(YN.err==='stale')h+='<p class="yn-cau">네트워크가 없어 마지막으로 받은 내용을 보여 줍니다.</p>';
  if(YN.tab==='plan')h+=planHTML(d);
  else if(YN.tab==='todo')h+=todoHTML(d);
  else h+=scriptsHTML(d);
  h+='<div class="yn-foot">에스더가 정리했습니다 · 기획서·원고·재고 원본은 「정할 것」 탭의 자료 위치에 있습니다.</div>';
  return h;
}
function render(){
  var el=document.getElementById('sc-youthnews');
  if(!el)return;
  el.innerHTML='<div class="yn">'+bodyHTML()+'</div>';
}
window.renderYouthnews=function(){
  render();
  if(!YN.booted)load();
};

/* ── 복사 ── */
function copyText(t){
  function ok(){App.toast('복사했습니다')}
  function legacy(){
    try{
      var ta=document.createElement('textarea');
      ta.value=t;ta.style.position='fixed';ta.style.top='-1000px';ta.style.opacity='0';
      document.body.appendChild(ta);ta.focus();ta.select();
      document.execCommand('copy');ta.remove();ok();
    }catch(e){App.toast('복사하지 못했습니다')}
  }
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(t).then(ok,legacy);return;
    }
  }catch(e){}
  legacy();
}

/* ── 동작 ── */
App.ACT['go-youthnews']=function(){try{App.closeSheet()}catch(e){}App.go('youthnews')};
App.ACT['yn-tab']=function(el){
  var t=el.dataset.tab;if(!t)return;
  YN.tab=t;lsSet(LS_TAB,t);render();
};
App.ACT['yn-open']=function(el){
  var i=el.dataset.i;if(i==null)return;
  YN.open[i]=!YN.open[i];render();
  if(!YN.open[i])return;
  /* 펼친 원고가 화면 맨 위로 오게 — 접힌 카드가 화면 아래에 있어도 본문이 바로 보인다 */
  try{
    var a=document.querySelectorAll('#sc-youthnews .yn-s')[+i];
    if(a&&a.scrollIntoView)a.scrollIntoView({block:'start',behavior:'smooth'});
  }catch(e){}
};
App.ACT['yn-fs']=function(){
  YN.fs=YN.fs==='big'?'':'big';
  lsSet(LS_FS,YN.fs);render();
};
App.ACT['yn-sec']=function(el){
  var k=el.dataset.sec;if(!k)return;
  var v=YN.sec[k];
  YN.sec[k]=(v===undefined||v)?0:1;
  render();
};
App.ACT['yn-stock']=function(){YN.stock=!YN.stock;render()};
App.ACT['yn-files']=function(){YN.files=!YN.files;render()};
App.ACT['yn-copy']=function(el){
  var i=+el.dataset.i,what=el.dataset.what;
  var s=(YN.data&&YN.data.scripts||[])[i];
  if(!s)return;
  var text=what==='desc'?String(s.desc||''):(s.body||[]).map(clean).join('\n\n');
  if(!text){App.toast('복사할 내용이 없습니다');return}
  copyText(text);
};
})();
