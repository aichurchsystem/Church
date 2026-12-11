/* 표지 — 문서 표지처럼 첫 화면을 한 장으로 (2026-11-26 목사님 지시)
   "문서 양식 앱 메인 화면처럼, 내 목회일지라 바탕 화면에 첨부한 사진을 넣고,
     표지 들어가는 메인 화면을 넣고, 그걸 누르면 지금 화면이 보였으면 좋겠어."
   표지를 누르면 지금의 큰 타일 메인으로 들어간다. 타일 메인·상세 화면은 손대지 않는다. */

/* 사진 두 판 — 기본은 책상에 앉은 사진, ?photo=stand 로 서서 강의하는 사진 판을 연다
   (2026-11-26 목사님 지시 "그럼 이 사진으로 적용. 시켜줘. 앉아 있는 사진으로.") */
var CV_PHOTOS={
  stand:{src:'assets/cover-stand.jpg', pos:'62% 20%', alt:'박재용 목사 — 강단에서 설교하는 모습'},
  desk :{src:'assets/cover-desk.jpg',  pos:'50% 34%', alt:'박재용 목사 — 책상에 앉아 이야기하는 모습'}
};
function cvPhotoKey(){
  try{var m=/[?&]photo=([a-z]+)/.exec(location.search);if(m&&CV_PHOTOS[m[1]])return m[1]}catch(e){}
  return 'desk';
}
function cvNum(fn,alt){try{var v=fn();return (v===0||v)?v:alt}catch(e){return alt}}
function cvEsc(s){return App.esc?App.esc(s):String(s==null?'':s)}
/* 관리자에서 고친 값이 있으면 그것을(글자 그대로), 없으면 자동으로 만든 표를 쓴다 */
function cvTv(key,autoHTML){
  try{if(window.App&&App.txHas&&App.txHas(key))return cvEsc(App.tx(key))}catch(e){}
  return autoHTML;
}
function cvT(key,auto){return (window.App&&App.tx)?App.tx(key,auto):auto}

/* 내 유튜브 채널 — 표지 사진 오른쪽 빈자리에 바로가기 (2026-12-09 목사님 지시)
   "처음 표지 페이지"에 넣으시라고 하셔서 메인 인사 띠에서는 뺐다. VM 강사 채널은 빼라고 하셨다. */
var CV_YT=[
  {n:'AI 목회 도구', u:'https://www.youtube.com/@aichurchsystem'},
  {n:'목사 설교', u:'https://www.youtube.com/channel/UCrI-ZEvslejdMfQlIOCE_ng'},
  {n:'청소년 사역', u:'https://www.youtube.com/channel/UCIG4wkJus-Dno66H5za-UaA'},
  {n:'청소년 나라', u:'https://www.youtube.com/@cheongsonyeonnara'}
];
function cvYTHTML(){
  if(!CV_YT.length)return '';
  var logo='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="4.6" width="21" height="14.8" rx="4.6" fill="#ff2f2f"/><path d="M10.2 9.1v5.8l5-2.9z" fill="#fff"/></svg>';
  return '<div class="cv-yt" aria-label="내 유튜브 채널">'
    + CV_YT.map(function(c){
        return '<a href="'+c.u+'" data-action="yt-open" data-href="'+c.u+'" target="_blank" rel="noopener" title="'+cvEsc(c.n)+' 채널 열기">'
          +logo+'<span>'+cvEsc(c.n)+'</span></a>';
      }).join('')
  +'</div>';
}

/* 운영 구조 안내 — 채널 바로 아래 (2026-12-11 목사님 지시)
   "이 목회 일지에 대한 구조에 대한 설명을 좀 넣어줬으면 좋겠어. 웹서버 어디에 붙였는지,
    무료는 얼마까지인지, 녹음은 어떤 모델에 몇 분에 얼마인지" */
var CV_OPS=[
  {k:'한 앱',     v:'폰·태블릿·PC에 같은 주소로 설치',        m:'기록은 한 곳에 쌓이고 어디서나 같습니다'},
  {k:'구글 캘린더', v:'하루 세 번(08·14·20시) 자동 맞춤',        m:'일정을 고치면 일지에도 따라옵니다'},
  {k:'서버 저장',  v:'구글 파이어베이스 · gv-church-history',   m:'무료 1GB · 하루 읽기 5만 건 (설교문 수만 편)'},
  {k:'녹음 받아쓰기', v:'오픈AI gpt-transcribe',                 m:'분당 약 6원 · 60분 약 370원 · 40분 설교 약 250원'}
];
/* 운영 구조 안내 — 제목 한 줄만 보이고, 누르면 전부 펼쳐진다 (2026-12-11 목사님 지시)
   "목회 일지 앱은 이렇게 움직입니다라고만 써주고 내가 누르면 옆에 펼침을 누르면 이 내용이 쫙 보이게" */
var CV_GH={k:'GitHub', v:'깃허브 페이지 aichurchsystem.github.io — 모든 앱이 여기서 나옵니다',
  m:['앱 화면은 깃허브 저장소 aichurchsystem/Church 에서 나옵니다',
     '목회 일지 주소 aichurchsystem.github.io/Church/journal',
     '사이트 1GB · 한 시간 열 번 · 한 달 100GB 전송까지 무료',
     '작업 시간은 공개 저장소 무제한, 비공개는 한 달 2,000분']};
var cvOpsOpen=false;
/* 들어가기 — 노란 버튼을 누르면 0.05초 눌린 모양을 보여 주고 목회 일지로 들어간다 (2026-12-11) */
function cvGoTap(ev){
  if(ev&&ev.stopPropagation)ev.stopPropagation();
  if(ev&&ev.preventDefault)ev.preventDefault();
  var b=document.querySelector('.cv-go');
  if(b)b.classList.add('is-press');
  setTimeout(function(){
    if(b)b.classList.remove('is-press');
    try{if(App.ACT&&App.ACT.enter)App.ACT.enter();else App.go('home')}catch(e){}
  },60);
}
function cvGhToggle(ev){
  if(ev&&ev.stopPropagation)ev.stopPropagation();
  cvOpsOpen=!cvOpsOpen;
  var t=document.querySelector('.cv-ops-h'), b=document.querySelector('.cv-ops-b');
  if(t){t.setAttribute('aria-expanded',cvOpsOpen?'true':'false');var e=t.querySelector('em');if(e)e.textContent=cvOpsOpen?'▴':'▾'}
  if(b)b.classList.toggle('on',cvOpsOpen);
}
function cvOpsHTML(){
  var rows=CV_OPS.map(function(r,i){
      return '<div class="cv-ops-r"><b>'+cvEsc(cvTv('cover.ops.'+i+'.k', cvEsc(r.k)))+'</b>'
        +'<span>'+cvTv('cover.ops.'+i+'.v', cvEsc(r.v))+'</span>'
        +'<i>'+cvTv('cover.ops.'+i+'.m', cvEsc(r.m))+'</i></div>';
    }).join('')
    +'<div class="cv-ops-r cv-gh-r"><b>'+cvEsc(cvTv('cover.ops.gh.k', CV_GH.k))+'</b>'
    +'<span>'+cvTv('cover.ops.gh.v', cvEsc(CV_GH.v))+'</span></div>'
    + CV_GH.m.map(function(t,i){return '<div class="cv-ops-sub">'+cvTv('cover.ops.gh.m'+i, cvEsc(t))+'</div>'}).join('');
  return '<div class="cv-ops" aria-label="목회 일지 운영 구조">'
    +'<button type="button" class="cv-ops-h" aria-expanded="'+(cvOpsOpen?'true':'false')+'" onclick="cvGhToggle(event)">'
    +'<span>'+cvEsc(cvT('cover.ops.h','목회 일지 앱은 이렇게 움직입니다'))+'</span>'
    +'<em aria-hidden="true">'+(cvOpsOpen?'▴':'▾')+'</em></button>'
    +'<div class="cv-ops-b'+(cvOpsOpen?' on':'')+'">'+rows+'</div>'
    +'</div>';
}

/* 표지에 들어갈 오늘 숫자 — 하나씩 따로 계산해서 하나가 틀려도 나머지는 나온다 */
function cvData(){
  var o={}, D=(window.App&&App.D)||{}, today='';
  try{today=App.todayKey()}catch(e){today=''}
  var month=today.slice(0,7);
  o.date=cvNum(function(){return App.fmtDateLong(today)},today);
  o.evToday=cvNum(function(){return D.events.filter(function(x){return App.evDate(x)===today}).length},0);
  o.evMonth=cvNum(function(){return D.events.filter(function(x){return App.inMonth(App.evDate(x),month)}).length},0);
  o.jToday=cvNum(function(){return D.journal.filter(function(x){return x.date===today}).length},0);
  o.jMonth=cvNum(function(){return D.journal.filter(function(x){return App.inMonth(x.date,month)}).length},0);
  o.people=cvNum(function(){return D.people.length},0);
  o.sermons=cvNum(function(){return D.sermons.length},0);
  o.next=cvNum(function(){
    var now=new Date();
    var list=D.events.filter(function(x){return x.start&&x.start.length>10&&new Date(x.start.replace(' ','T'))>now});
    list.sort(function(a,b){return a.start.localeCompare(b.start)});
    var n=list[0];
    if(!n)return '';
    return n.start.slice(11,16)+' '+n.summary;
  },'');
  return o;
}

function cvHTML(){
  var d=cvData();
  var ph=CV_PHOTOS[cvPhotoKey()];
  var no=cvNum(function(){return String(App.todayKey()).replace(/-/g,'.')},'');

  var vDate=cvTv('cover.v.date', cvEsc(d.date));
  var vToday=cvTv('cover.v.today', d.evToday
      ? ('<b>'+d.evToday+'</b>건'+(d.next?'<i class="cv-dot">·</i><span class="cv-mut">다음 '+cvEsc(d.next)+'</span>':''))
      : '<span class="cv-mut">오늘은 일정이 없습니다</span>');
  var vMonth=cvTv('cover.v.month', '<b>'+d.evMonth+'</b>건 일정<i class="cv-dot">·</i><b>'+d.jMonth+'</b>건 일지');
  var vRec  =cvTv('cover.v.rec', (d.people||d.sermons)
      ? ('<b>'+d.people+'</b>명 상담<i class="cv-dot">·</i><b>'+d.sermons+'</b>편 설교')
      : '<span class="cv-mut">아직 기록이 없습니다</span>');

  return '<div class="cv">'
    /* ── 사진(표지) — 여기를 눌렀을 때만 일지로 들어간다. 오늘의 기록 표·운영 안내는 눌러도 그대로 둔다 ── */
    +'<div class="cv-photo">'
      +'<img src="'+ph.src+'" alt="'+cvEsc(ph.alt)+'" style="object-position:'+ph.pos+'" fetchpriority="high">'
      +'<span class="cv-shade" aria-hidden="true"></span>'
      +'<div class="cv-top">'
        +'<span class="cv-kick"><i></i>'+cvEsc(cvT('cover.kicker'))+'</span>'
        +'<span class="cv-no">No. '+cvEsc(no)+'</span>'
      +'</div>'
      +'<div class="cv-ttl">'
        +'<h1>'+cvEsc(cvT('cover.title'))+'</h1>'
        +'<p>'+cvEsc(cvT('cover.sub'))+'</p>'
        + cvYTHTML()
      +'</div>'
    +'</div>'
    /* ── 문서 표 + 들어가기 + 로고 ── */
    +'<div class="cv-body">'
      /* 운영 구조 안내 — 오늘의 기록 표와 같은 폭으로 나란히 놓는다 (2026-12-11 목사님 지시) */
      + cvOpsHTML()
      +'<div class="cv-tbl">'
        +'<div class="cv-th"><b>'+cvEsc(cvT('cover.head'))+'</b><span>오늘 기준</span></div>'
        +'<dl class="cv-rows">'
          +'<div class="cv-r"><dt>'+cvEsc(cvT('cover.l.date'))+'</dt><dd>'+vDate+'</dd></div>'
          +'<div class="cv-r"><dt>'+cvEsc(cvT('cover.l.today'))+'</dt><dd>'+vToday+'</dd></div>'
          +'<div class="cv-r"><dt>'+cvEsc(cvT('cover.l.month'))+'</dt><dd>'+vMonth+'</dd></div>'
          +'<div class="cv-r"><dt>'+cvEsc(cvT('cover.l.rec'))+'</dt><dd>'+vRec+'</dd></div>'
        +'</dl>'
      +'</div>'
      +'<button class="cv-go" type="button" onclick="cvGoTap(event)">'
        +'<span>'+cvEsc(cvT('cover.btn'))+'</span>'
        +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 5.5 15 12l-6.5 6.5"/></svg>'
      +'</button>'
      +'<p class="cv-hint">'+cvEsc(cvT('cover.hint'))+'</p>'
      /* ── 목회일지 심볼 + 교회 이름 (2026-11-27 교회 로고 그림을 심볼로 교체) ── */
      +'<div class="cv-brand">'
        +'<img src="assets/journal-mark.png" alt="" width="292" height="464">'
        +'<span class="cv-brand-tx"><b>글로벌비전교회</b><i>대한예수교 장로회</i></span>'
      +'</div>'
      +'<p class="cv-foot">'+cvEsc(cvT('cover.foot'))+'</p>'
    +'</div>'
  +'</div>';
}

function renderCover(){
  var el=document.getElementById('sc-cover');
  if(!el)return;
  var html='';
  try{html=cvHTML()}catch(e){
    console.warn('[cover]',e);
    html='<div class="cv"><div class="cv-body" style="padding-top:28px">'
      +'<div class="cv-tbl"><div class="cv-th"><b>박재용 목사 목회일지</b></div></div>'
      +'<button class="cv-go" type="button" data-action="enter"><span>들어가기</span></button>'
      +'</div></div>';
  }
  el.innerHTML=html;
}

/* ── 관리자 화면에 올릴 표지 문구 등록 ── */
(function(){
  if(!window.App||!App.txDef)return;
  App.txSection('cover','표지','첫 화면에 크게 들어가는 글자');
  App.txDef('cover.kicker','목회 일지','표지 머리말','cover');
  App.txDef('cover.title','박재용 목사 목회일지','표지 제목','cover',{rows:2,hint:'길면 두 줄로 나뉩니다'});
  App.txDef('cover.sub','글로벌비전교회 담임 · GV청소년선교회 대표','부제 (직함·소속)','cover');
  App.txDef('cover.head','오늘의 기록','표 머리말','cover');
  App.txDef('cover.hint','들어가기를 누르면 오늘의 일지로 들어갑니다','안내 한 줄','cover');
  App.txDef('cover.btn','들어가기','들어가기 버튼 글자','cover');
  App.txDef('cover.foot','글로벌비전교회 · 서울 광진구 구의강변로3가길 33 상가 2층 · gvch.kr','맨 아래 주소줄','cover');

  App.txSection('coverOps','표지 · 이렇게 움직입니다','앱 구조·서버·녹음 안내 네 줄 (관리자에서 직접 고칩니다)');
  App.txDef('cover.ops.h','목회 일지 앱은 이렇게 움직입니다','영역 제목','coverOps');
  CV_OPS.forEach(function(r,i){
    App.txDef('cover.ops.'+i+'.k', r.k, '이름 '+(i+1), 'coverOps');
    App.txDef('cover.ops.'+i+'.v', r.v, '값 '+(i+1), 'coverOps');
    App.txDef('cover.ops.'+i+'.m', r.m, '설명 '+(i+1), 'coverOps',{rows:2});
  });
  App.txDef('cover.ops.gh.k', CV_GH.k, 'GitHub 줄 머리', 'coverOps');
  App.txDef('cover.ops.gh.v', CV_GH.v, 'GitHub 한 줄', 'coverOps');
  CV_GH.m.forEach(function(t,i){App.txDef('cover.ops.gh.m'+i, t, 'GitHub 자세히 '+(i+1), 'coverOps',{rows:2})});

  App.txSection('coverTable','표지 정보 표','표의 항목 이름과 값');
  App.txDef('cover.l.date','날짜','항목 이름 · 날짜','coverTable');
  App.txDef('cover.l.today','오늘 일정','항목 이름 · 오늘 일정','coverTable');
  App.txDef('cover.l.month','이번 달','항목 이름 · 이번 달','coverTable');
  App.txDef('cover.l.rec','목회 기록','항목 이름 · 목회 기록','coverTable');
  App.txDef('cover.v.date','','값 · 날짜','coverTable',{auto:true});
  App.txDef('cover.v.today','','값 · 오늘 일정','coverTable',{auto:true});
  App.txDef('cover.v.month','','값 · 이번 달','coverTable',{auto:true});
  App.txDef('cover.v.rec','','값 · 목회 기록','coverTable',{auto:true});
})();
