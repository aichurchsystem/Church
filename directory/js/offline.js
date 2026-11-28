/**
 * offline.js — 회원용 오프라인 배포 파일(단일 HTML)을 만든다.
 * 명단·사진·화면이 한 파일에 들어가 인터넷 없이 열린다. 관리자 정보는 넣지 않는다.
 * 로고 그림도 파일 안에 data URL로 넣어, 밖의 assets/ 를 찾지 않게 한다.
 */

async function toDataUrl(path) {
  if (!path) return '';
  if (String(path).startsWith('data:')) return path;
  try {
    const res = await fetch(path);
    if (!res.ok) return '';
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

/** 그림을 긴 변 max 픽셀로 줄여 data URL로 만든다(비율 그대로). */
async function toScaledDataUrl(path, max = 512) {
  const raw = await toDataUrl(path);
  if (!raw) return '';
  return await new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      try { resolve(canvas.toDataURL('image/png')); } catch { resolve(raw); }
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}

const STYLE = `
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;font-family:"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;color:#1D2836;background:#FBF7EE;min-height:100vh;min-height:100dvh;font-size:16px;line-height:1.55;-webkit-tap-highlight-color:rgba(35,66,104,.12)}
[hidden]{display:none!important}
.page{max-width:760px;margin:0 auto;padding:12px 12px calc(48px + env(safe-area-inset-bottom))}
.cover{position:relative;overflow:hidden;border-radius:22px;padding:20px 16px 18px;text-align:center;color:#FBF6EA;
  background:repeating-linear-gradient(45deg,rgba(255,255,255,.026) 0 1px,rgba(255,255,255,0) 1px 9px),
  radial-gradient(120% 86% at 50% -26%,rgba(201,169,109,.26),rgba(201,169,109,0) 62%),
  radial-gradient(64% 74% at 106% 112%,rgba(56,92,138,.5),rgba(56,92,138,0) 66%),
  linear-gradient(168deg,#24425F 0%,#1A3352 46%,#122436 100%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.17),inset 0 -2px 0 rgba(0,0,0,.32),0 22px 40px -26px rgba(7,18,32,.92)}
.coverBg{position:absolute;inset:-8%;z-index:0;background-size:cover;background-position:center 34%;opacity:.72;filter:saturate(.92) blur(1px);
  -webkit-mask-image:radial-gradient(118% 96% at 50% 34%,#000 22%,rgba(0,0,0,.55) 60%,rgba(0,0,0,0) 88%);
  mask-image:radial-gradient(118% 96% at 50% 34%,#000 22%,rgba(0,0,0,.55) 60%,rgba(0,0,0,0) 88%);pointer-events:none}
.coverVeil{position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(17,34,55,.5) 0%,rgba(15,31,51,.72) 52%,rgba(11,24,40,.9) 100%);pointer-events:none}
.coverFrame{position:absolute;inset:7px;z-index:2;border:1px solid rgba(226,205,162,.3);border-radius:16px;pointer-events:none}
.coverBody{position:relative;z-index:3}
.denom{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 0 8px;font-size:12px;font-weight:650;letter-spacing:.16em;color:#E2C68F}
.denom:empty{display:none}
.seal{position:relative;width:104px;height:104px;margin:0 auto 10px;border-radius:50%;display:grid;place-items:center;
  background:radial-gradient(circle at 50% 22%,rgba(255,255,255,.16),rgba(255,255,255,0) 58%),linear-gradient(152deg,#2E5075 0%,#1B3555 56%,#112336 100%);
  box-shadow:inset 0 2px 4px rgba(255,255,255,.24),inset 0 -12px 24px rgba(0,0,0,.5),0 18px 28px -14px rgba(0,0,0,.9)}
.seal::before{content:"";position:absolute;inset:-8px;border-radius:50%;
  background:conic-gradient(from 208deg,#FFF4DC 0deg,#C79A4E 22deg,#F6E6C4 76deg,#8E6B30 140deg,#F8EACB 205deg,#B08434 276deg,#FFF4DC 360deg);
  -webkit-mask:radial-gradient(circle closest-side,transparent 0 88%,#000 89% 100%);mask:radial-gradient(circle closest-side,transparent 0 88%,#000 89% 100%)}
.seal img{position:relative;width:78px;height:78px;object-fit:contain;border-radius:50%}
.coverTitle{margin:0;font-family:"Nanum Myeongjo","Batang",serif;font-size:27px;line-height:1.3;letter-spacing:.02em}
.coverSub{margin:7px 0 0;font-size:14px;color:rgba(253,250,242,.88)}
.coverTerm{margin:9px 0 0;font-size:13px;letter-spacing:.06em;color:rgba(253,250,242,.78)}
.coverFacts{list-style:none;display:flex;justify-content:center;margin:12px auto 0;padding:9px 4px;max-width:380px;
  border-top:1px solid rgba(226,205,162,.22);border-bottom:1px solid rgba(226,205,162,.22)}
.coverFacts li{flex:1 1 0;min-width:70px;display:flex;flex-direction:column;align-items:center;gap:1px;padding:0 6px}
.coverFacts li+li{border-left:1px solid rgba(226,205,162,.22)}
.coverFacts b{font-family:"Nanum Myeongjo",serif;font-size:20px;color:#F6E7C6}
.coverFacts span{font-size:12px;color:rgba(253,250,242,.74);letter-spacing:.06em}
.searchCard{position:relative;z-index:4;margin:-26px 6px 0;padding:16px 13px 12px;border-radius:20px;border:1px solid #E6DCC7;
  background:linear-gradient(180deg,#FFFDF8,#FBF5E8);box-shadow:inset 0 1px 0 #fff,0 2px 0 -1px #E1D2B2,0 20px 34px -24px rgba(16,32,52,.7)}
.search{display:flex;align-items:center;gap:6px;height:56px;padding:0 6px 0 12px;border:1px solid #E1D4B9;border-radius:15px;
  background:linear-gradient(180deg,#fff,#FFFAF1);box-shadow:inset 0 2px 5px rgba(16,32,52,.11)}
.search:focus-within{border-color:#C9A96D;box-shadow:0 0 0 4px rgba(169,129,60,.14)}
.search svg{flex:0 0 20px;width:20px;height:20px;stroke:#32567E;fill:none;stroke-width:1.8;opacity:.55}
.search input{flex:1;min-width:0;height:100%;border:0;background:none;outline:none;font-size:17px;font-weight:650;color:#1D2836;
  -webkit-appearance:none;appearance:none}
.search input::placeholder{color:#A3AAB6;font-weight:500}
.go{flex:0 0 auto;min-width:62px;height:44px;padding:0 15px;border:0;border-radius:11px;background:linear-gradient(180deg,#2A4A71,#1B3453);
  color:#FDFAF2;font-size:15px;font-weight:700;font-family:inherit;box-shadow:inset 0 1px 0 rgba(255,255,255,.16)}
.hint{margin:11px 2px 0;text-align:center;font-size:13.5px;color:#37465A}
.privacy{margin:5px 2px 0;text-align:center;font-size:13px;color:#66727F}
.foot{margin-top:16px;text-align:center;font-size:12.5px;color:#8B929D;line-height:1.7}
.foot img{width:34px;height:34px;opacity:.85;margin-bottom:6px}
.foot b{display:block;color:#37465A;font-size:13px;margin-bottom:2px}
.back{display:inline-flex;align-items:center;gap:2px;min-height:46px;padding:0 12px 0 7px;border-radius:12px;border:1px solid #E6DCC7;
  background:linear-gradient(180deg,#fff,#FDFAF3);color:#234268;font-size:14.5px;font-weight:700;font-family:inherit}
.head{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:9px;margin:0 -2px 8px;padding:calc(8px + env(safe-area-inset-top)) 2px 9px;
  background:rgba(251,247,238,.95);border-bottom:1px solid rgba(226,213,186,.8)}
.head .search{flex:1;min-width:0;height:48px}
.head .search input{font-size:16px}
.summary{margin:10px 2px 8px;font-size:15px;color:#37465A}
.summary b{font-family:"Nanum Myeongjo",serif;font-size:19px;color:#182F4D;margin:0 2px}
.list{display:grid;grid-template-columns:1fr;gap:8px}
@media(min-width:700px){.list{grid-template-columns:1fr 1fr}}
.card{display:flex;align-items:center;gap:11px;width:100%;text-align:left;padding:11px 12px;border-radius:14px;border:1px solid #E9DFCB;
  background:linear-gradient(180deg,#fff,#FDF9EF);box-shadow:inset 0 1px 0 #fff,0 2px 0 -1px #E1D2B2,0 10px 16px -14px rgba(16,32,52,.5);
  cursor:pointer;font:inherit;color:inherit;min-height:64px}
.card:active{transform:translateY(1px)}
.av{flex:0 0 44px;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;overflow:hidden;color:#F2E3C4;font-weight:700;font-size:17px;
  background:radial-gradient(circle at 34% 24%,#3D638F,#234268 44%,#14293F);box-shadow:0 0 0 1px rgba(226,205,162,.5)}
.av img{width:100%;height:100%;object-fit:cover}
.main{flex:1;min-width:0}
.nm{display:flex;align-items:center;gap:6px;font-weight:700;font-size:16.5px}
.badge{font-size:11px;font-weight:700;padding:2px 6px;border-radius:5px;border:1px solid #E3E0D6;background:#F1F0EC;color:#5F5B52}
.meta{display:block;margin-top:2px;font-size:13.5px;color:#66727F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ph{font-size:13px;color:#37465A;font-variant-numeric:tabular-nums}
.empty{padding:26px 16px;text-align:center;color:#66727F;font-size:14px;border:1px dashed #E6DCC7;border-radius:14px;background:#fff}
.tip{margin:16px 4px 0;text-align:center;font-size:13px;color:#8B929D;line-height:1.65}
.sheetLayer{position:fixed;inset:0;background:rgba(13,25,41,.55);display:none;align-items:flex-end;justify-content:center;z-index:30}
.sheetLayer.on{display:flex}
.sheet{width:100%;max-width:560px;max-height:92vh;overflow:auto;background:#FBF7EE;border-radius:22px 22px 0 0;
  box-shadow:0 -20px 50px -20px rgba(0,0,0,.6);padding-bottom:env(safe-area-inset-bottom)}
.sheetHero{position:relative;padding:28px 20px 18px;text-align:center;color:#FBF6EA;overflow:hidden;border-radius:22px 22px 0 0;
  background:linear-gradient(165deg,#24425F,#13253A)}
.sheetHero .bg{position:absolute;inset:-6%;background-size:cover;background-position:center 30%;opacity:.45;filter:blur(2px);
  -webkit-mask-image:radial-gradient(120% 100% at 50% 26%,#000 24%,rgba(0,0,0,.5) 62%,rgba(0,0,0,0) 88%);
  mask-image:radial-gradient(120% 100% at 50% 26%,#000 24%,rgba(0,0,0,.5) 62%,rgba(0,0,0,0) 88%)}
.sheetHero .veil{position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,40,64,.55),rgba(19,37,58,.93))}
.sheetHero>*{position:relative}
.ring{width:92px;height:92px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;overflow:hidden;font-size:32px;font-weight:700;
  color:#F2E3C4;background:linear-gradient(158deg,#35597F,#1E3A5F);box-shadow:0 0 0 1px rgba(201,169,109,.6),0 0 0 5px rgba(201,169,109,.12)}
.ring img{width:100%;height:100%;object-fit:cover}
.sheetHero h2{margin:0;font-family:"Nanum Myeongjo",serif;font-size:26px}
.sheetHero p{margin:6px 0 0;font-size:13px;color:#DCC08A}
.close{position:absolute;right:12px;top:12px;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.25);
  background:rgba(255,255,255,.16);color:#FBF6EA;font-size:17px;z-index:2}
.acts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px 14px;border-bottom:1px solid #E6DCC7}
.acts a,.acts button{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:12px;border:1px solid #E6DCC7;
  background:#fff;color:#37465A;font-size:14px;font-weight:700;text-decoration:none;font-family:inherit}
.acts .primary{background:#234268;border-color:#182F4D;color:#FDFAF2}
.rows{background:#fff;padding:2px 15px 8px;margin:0}
.rows .r{display:grid;grid-template-columns:96px 1fr;gap:10px;padding:11px 0;border-bottom:1px solid #F0E9D9;font-size:15px}
.rows .r:last-child{border-bottom:0}
.rows dt{color:#8B929D;font-size:13px}
.rows dd{margin:0;line-height:1.55;word-break:break-word;overflow-wrap:anywhere}
.churchPhoto{position:relative;margin:0}
.churchPhoto img{display:block;width:100%;max-height:200px;object-fit:cover;
  -webkit-mask-image:linear-gradient(180deg,rgba(0,0,0,0),#000 15%,#000 78%,rgba(0,0,0,0));
  mask-image:linear-gradient(180deg,rgba(0,0,0,0),#000 15%,#000 78%,rgba(0,0,0,0))}
.churchPhoto figcaption{text-align:center;font-size:13px;color:#8B929D;margin-top:-6px;padding-bottom:14px}
@media(min-width:720px){.sheetLayer{align-items:center;padding:20px}.sheet{border-radius:22px}.sheetHero{border-radius:22px 22px 0 0}}
`;

const SCRIPT = `
(function(){
  var seed = JSON.parse(document.getElementById('seed').textContent);
  var people = seed.people || [];
  var CH = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  function chooseong(ch){var c=ch.charCodeAt(0);if(c>=0xac00&&c<=0xd7a3)return CH[Math.floor((c-0xac00)/588)];return ch;}
  function compact(s){return String(s==null?'':s).replace(/\\s+/g,'').toLowerCase();}
  function toChoseong(s){return Array.from(String(s==null?'':s)).map(chooseong).join('');}
  function match(text,q){var t=compact(text);if(!t)return false;return t.indexOf(q)>=0||toChoseong(t).indexOf(q)>=0;}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function initial(name){var n=String(name||'').trim();return n?Array.from(n)[0]:'·';}
  var qEl=document.getElementById('q'), qRes=document.getElementById('qResult');
  var listEl=document.getElementById('list'), sumEl=document.getElementById('summary'), emptyEl=document.getElementById('empty');
  var cover=document.getElementById('pageCover'), results=document.getElementById('pageResults');
  var layer=document.getElementById('layer'), sheet=document.getElementById('sheetBody');
  function shortChurch(v){return String(v||'').replace(/교회$/,'');}
  function card(p){
    var av = p.photo ? '<span class="av"><img src="'+p.photo+'" alt=""></span>' : '<span class="av">'+esc(initial(p.name))+'</span>';
    var meta = [shortChurch(p.church), p.sachal].filter(Boolean).join(' · ') || '소속 미기재';
    return '<button type="button" class="card" data-id="'+esc(p.id)+'">'+av+
      '<span class="main"><span class="nm">'+esc(p.name)+(p.rank?'<span class="badge">'+esc(p.rank)+'</span>':'')+'</span>'+
      '<span class="meta">'+esc(meta)+'</span></span>'+
      '<span class="ph">'+esc(p.mobile||'')+'</span></button>';
  }
  function render(){
    var q = compact(qEl.value);
    if(!q){ listEl.innerHTML=''; listEl.hidden=true; emptyEl.hidden=true; sumEl.innerHTML='검색 결과 <b>0</b>명'; return; }
    var rows = people.filter(function(p){
      return match(p.name,q)||match(p.church,q)||match(p.sachal,q)||match(p.rank,q)||match(p.position,q)||match(p.school,q)||match(p.address,q)||match(p.churchRole,q);
    });
    sumEl.innerHTML = '검색 결과 <b>'+rows.length+'</b>명';
    listEl.innerHTML = rows.length ? rows.map(card).join('') : '';
    listEl.hidden = !rows.length;
    emptyEl.hidden = !!rows.length;
  }
  function showResults(){
    var v=qEl.value; if(!String(v||'').trim()){ qEl.focus(); return; }
    qRes.value=v; qRes.hidden=false;
    cover.hidden=true; results.hidden=false;
    window.scrollTo(0,0); render(); qRes.focus();
  }
  function backToCover(){ cover.hidden=false; results.hidden=true; qEl.value=''; qRes.value=''; render(); window.scrollTo(0,0); }
  function fmt(v){var m=String(v||'').match(/^(\\d{4})-(\\d{2})-(\\d{2})/);return m?m[1]+'.'+m[2]+'.'+m[3]:'';}
  function years(v){var m=String(v||'').match(/^(\\d{4})-(\\d{2})-(\\d{2})/);if(!m)return '';var s=new Date(+m[1],+m[2]-1,+m[3]);if(isNaN(s.getTime()))return '';var n=new Date();var y=n.getFullYear()-s.getFullYear();var b=n.getMonth()<s.getMonth()||(n.getMonth()===s.getMonth()&&n.getDate()<s.getDate());if(b)y--;return y>=0?y+'년':'';}
  function tel(v){var d=String(v||'').replace(/[^0-9+]/g,'');return d?'tel:'+d:'';}
  function open(id){
    var p = people.filter(function(x){return x.id===id;})[0];
    if(!p) return;
    var rows=[];
    function push(k,v){if(v)rows.push([k,v]);}
    var church = (seed.churchMap&&seed.churchMap[p.church]) || {};
    var sachal = p.sachal || church.sachal || '';
    push('이름',p.name);
    if(p.nickname) push('별칭',p.nickname);
    push('시찰',sachal); push('직분',p.rank);
    push('교회직책',p.churchRole); push('소속교회',p.church);
    push('휴대전화',p.mobile);
    push('전도사고시',fmt(p.evangelistExamDate));
    push('강도사인허',fmt(p.licentiateExamDate));
    push('목사안수일',fmt(p.ordinationDate));
    if(p.ordinationDate) push('목사안수년수',years(p.ordinationDate));
    push('교단가입일',fmt(p.denominationJoinDate));
    push('노회전입일',fmt(p.joinedDate));
    push('학교',p.school); push('학위',p.degree); push('주소',p.address);
    push('노회직책',p.position); push('기타',p.note);
    var scene = p.background || p.photo || '';
    var hero = '<div class="sheetHero">'+(scene?'<div class="bg" style="background-image:url(&quot;'+esc(scene)+'&quot;)"></div>':'')+
      '<div class="veil"></div>'+
      '<button class="close" id="closeBtn" aria-label="닫기">✕</button>'+
      '<div class="ring">'+(p.photo?'<img src="'+p.photo+'" alt="">':esc(initial(p.name)))+'</div>'+
      '<h2>'+esc(p.name)+'</h2><p>'+esc([p.churchRole||p.rank,p.church||p.sachal].filter(Boolean).join(' · '))+'</p></div>';
    var actions = '<div class="acts">'+(tel(p.mobile)?'<a class="primary" href="'+tel(p.mobile)+'">전화하기</a><a href="sms:'+String(p.mobile).replace(/[^0-9]/g,'')+'">문자</a>':'')+
      '<button type="button" id="copyBtn">복사</button></div>';
    var body = '<dl class="rows">'+rows.map(function(r){return '<div class="r"><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>';}).join('')+'</dl>';
    var churchPhoto = church.photo
      ? '<figure class="churchPhoto"><img src="'+church.photo+'" alt=""><figcaption>'+esc([p.church, church.seniorPastor&&('담임 '+church.seniorPastor)].filter(Boolean).join(' · '))+'</figcaption></figure>'
      : '';
    sheet.innerHTML = hero + actions + body + churchPhoto;
    layer.classList.add('on');
    document.body.style.overflow='hidden';
    document.getElementById('closeBtn').addEventListener('click',close);
    var copyBtn=document.getElementById('copyBtn');
    if(copyBtn) copyBtn.addEventListener('click',function(){
      var text=[p.name,p.rank,p.mobile].filter(Boolean).join(' ')+(p.church?' · '+p.church:'');
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text);}
      copyBtn.textContent='복사됨';
      setTimeout(function(){copyBtn.textContent='복사';},1500);
    });
  }
  function close(){layer.classList.remove('on');document.body.style.overflow='';}
  document.getElementById('goBtn').addEventListener('click',showResults);
  qEl.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();showResults();}});
  qRes.addEventListener('input',function(){ if(!qRes.value.trim()){ backToCover(); } else { qEl.value=qRes.value; render(); } });
  document.getElementById('backBtn').addEventListener('click',backToCover);
  document.getElementById('emptyReset').addEventListener('click',backToCover);
  listEl.addEventListener('click',function(e){var c=e.target.closest('.card');if(c)open(c.getAttribute('data-id'));});
  layer.addEventListener('click',function(e){if(e.target===layer)close();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});
  render();
})();
`;

export async function buildOfflineHtml({ org, members, churches, onProgress }) {
  const paths = new Set();
  members.forEach((m) => {
    if (m.photo) paths.add(m.photo);
    if (m.background) paths.add(m.background);
  });
  churches.forEach((c) => { if (c.photo && !String(c.photo).startsWith('data:')) paths.add(c.photo); });
  const logo = org.logo || '';
  const hero = org.heroPhoto || org.heroImage || '';
  if (hero && !hero.startsWith('data:')) paths.add(hero);

  const map = new Map();
  const list = [...paths];
  let done = 0;
  for (const path of list) {
    map.set(path, await toDataUrl(path));
    done += 1;
    if (onProgress && done % 10 === 0) onProgress(done, list.length);
  }
  if (onProgress) onProgress(list.length, list.length);

  // 로고 — 밖의 assets/ 를 부르지 않도록 파일 안에 넣는다(원본 2048px을 비율 그대로 줄인다).
  const emblemWhite = await toScaledDataUrl(new URL('../assets/emblem-white.png', import.meta.url).href, 512);
  const emblemColor = await toScaledDataUrl(new URL('../assets/emblem-color.png', import.meta.url).href, 192);
  const customLogo = logo ? (logo.startsWith('data:') ? logo : await toDataUrl(logo)) : '';
  const coverLogo = customLogo || emblemWhite;

  const people = members.map((m) => ({
    ...m,
    photo: map.get(m.photo) || '',
    background: map.get(m.background) || ''
  }));
  const churchMap = {};
  churches.forEach((c) => {
    churchMap[c.name] = {
      sachal: c.sachal || '',
      seniorPastor: c.seniorPastor || '',
      photo: c.photo ? (map.get(c.photo) || c.photo) : ''
    };
  });

  const seed = {
    org: {
      title: org.title || '노회 인명부',
      subtitle: org.subtitle || '',
      presbytery: org.presbytery || '',
      denomination: org.denomination || '',
      term: org.term || '',
      asOf: org.asOf || '',
      notice: org.notice || org.privacyNote || '본 인명부는 회원 전용 자료입니다.',
      searchHint: org.searchHint || '',
      coverLead: org.coverLead || '',
      contactNote: org.contactNote || '',
      adminLabel: org.adminLabel || '',
      adminPhone: org.adminPhone || '',
      developer: org.developer || '',
      copyright: org.copyright || '',
      logo: coverLogo,
      hero: map.get(hero) || ''
    },
    people,
    churchMap
  };

  const safeJson = JSON.stringify(seed).replace(/</g, '\\u003c');
  const o = seed.org;
  const churchCount = churches.length;
  const sachalCount = new Set(members.map((m) => m.sachal).filter(Boolean)).size;
  const facts = [
    members.length ? `<li><b>${members.length}</b><span>노회원</span></li>` : '',
    sachalCount ? `<li><b>${sachalCount}</b><span>시찰</span></li>` : '',
    churchCount ? `<li><b>${churchCount}</b><span>교회</span></li>` : ''
  ].join('');

  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1B3556">
<meta name="format-detection" content="telephone=no">
<title>${escapeText(o.title)}</title>
<link rel="icon" href="${o.logo}">
<style>${STYLE}</style>
</head>
<body>
<section class="page" id="pageCover">
  <div class="cover">
    ${o.hero ? `<div class="coverBg" style="background-image:url(&quot;${escapeAttr(o.hero)}&quot;)"></div>` : ''}
    <div class="coverVeil"></div>
    <div class="coverFrame"></div>
    <div class="coverBody">
      <p class="denom">${escapeText(o.denomination)}</p>
      <div class="seal"><img src="${o.logo}" alt="교단 로고"></div>
      <h1 class="coverTitle">${escapeText(o.title)}</h1>
      ${o.subtitle ? `<p class="coverSub">${escapeText(o.subtitle)}</p>` : ''}
      <p class="coverTerm">${escapeText([o.term, o.asOf].filter(Boolean).join(' · '))}</p>
      <ul class="coverFacts">${facts}</ul>
    </div>
  </div>

  <div class="searchCard">
    <div class="search">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>
      <label class="sr" for="q" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">회원 검색</label>
      <input id="q" type="search" placeholder="이름을 검색해 주세요" autocomplete="off" enterkeyhint="search">
      <button type="button" class="go" id="goBtn">찾기</button>
    </div>
    <p class="hint">${escapeText(o.searchHint || '이름을 검색해 주세요 · 초성(예: ㅂㅅ)과 부분 일치도 찾습니다')}</p>
    <p class="privacy">${escapeText(o.coverLead || '명단은 검색한 분만 보입니다.')}</p>
  </div>

  <footer class="foot">
    <img src="${emblemColor}" alt="">
    <b>${escapeText(o.contactNote || '인명부 관리 및 수정 문의')}</b>
    ${escapeText([o.adminLabel, o.adminPhone].filter(Boolean).join(' · '))}<br>
    ${escapeText(o.notice)}<br>
    ${o.developer ? `앱개발자: ${escapeText(o.developer)}<br>` : ''}
    ${escapeText(o.copyright || '')}
  </footer>
</section>

<section class="page" id="pageResults" hidden>
  <div class="head">
    <button type="button" class="back" id="backBtn">‹ 표지</button>
    <div class="search">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>
      <label for="qResult" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">회원 검색</label>
      <input id="qResult" type="search" placeholder="이름으로 찾기" autocomplete="off">
    </div>
  </div>
  <p class="summary" id="summary">검색 결과 <b>0</b>명</p>
  <div class="list" id="list"></div>
  <div class="empty" id="empty" hidden>
    <p>일치하는 사람이 없습니다.</p>
    <button type="button" class="back" id="emptyReset">검색어 지우기</button>
  </div>
  <p class="tip">검색을 지우면 표지로 돌아갑니다. 명단 전체는 표시되지 않습니다.</p>
</section>

<div class="sheetLayer" id="layer"><div class="sheet" id="sheetBody"></div></div>
<script type="application/json" id="seed">${safeJson}</script>
<script>${SCRIPT}</script>
</body>
</html>`;

  return {
    bytes: new TextEncoder().encode(html),
    memberCount: people.length
  };
}

function escapeText(value) {
  return String(value ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}

function escapeAttr(value) {
  return String(value ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
