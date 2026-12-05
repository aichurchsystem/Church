/* 설교 노트 서비스워커 (독립 앱)
   ─ 앱 셸을 담아 두고, 늘 네트워크를 먼저 본다(옛 화면이 남지 않게).
   ─ 개역한글 본문(4.4MB)은 따로 담는다 — 이 덩어리가 실패해도 화면 캐시는 그대로 남는다.
   ─ 범위(scope)는 /Church/snote/ 안이다. 목회일지(journal/)·다른 앱 파일은 건드리지 않는다. */
const V='20261205b';
const CACHE='sn-v2';
const BIBLE_CACHE='sn-bible-v1';
const BIBLE_FILES=['./assets/bible/krv.json'];
const FILES=['./','./index.html','./base.css','./sermon-notes.css',
  './core.js?v='+V,'./seed-topics.js?v='+V,
  './view-sermon-notes.js?v='+V,'./view-snote-blocks.js?v='+V,'./view-snote-study.js?v='+V,'./view-recorder.js?v='+V,'./manual.js?v='+V,
  './manifest.json',
  './assets/sermon-notes-cover.webp',
  './icons/icon-192.png','./icons/icon-512.png','./icons/maskable-192.png','./icons/maskable-512.png',
  './icons/apple-180.png','./icons/favicon-32.png', './icons/favicon-64.png'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES).catch(()=>{})).then(()=>self.skipWaiting()));
  e.waitUntil((async()=>{
    try{
      const c=await caches.open(BIBLE_CACHE);
      await c.addAll(BIBLE_FILES.map(u=>new Request(u,{cache:'reload'})));
    }catch(err){console.warn('[sw] 성경 본문 캐시',err)}
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const ks=await caches.keys();
    const mine=k=>k===CACHE||k===BIBLE_CACHE||/^sn-/.test(k);
    const old=ks.filter(k=>mine(k)&&k!==CACHE&&k!==BIBLE_CACHE);
    await Promise.all(old.map(k=>caches.delete(k)));
    await self.clients.claim();
    const cs=await self.clients.matchAll({type:'window'});
    cs.forEach(c=>{try{c.postMessage({type:'sn-updated',cache:CACHE})}catch(err){}});
    if(old.length)cs.forEach(c=>{try{c.navigate(c.url)}catch(err){}});
  })());
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  const base=new URL(self.registration.scope).pathname;
  if(!url.pathname.startsWith(base))return;
  const isNav=e.request.mode==='navigate';
  const isBible=url.pathname.indexOf('/assets/bible/')>=0;
  e.respondWith((async()=>{
    try{
      const res=await fetch(e.request,{cache:'no-store'});
      if(res&&res.ok){
        const copy=res.clone();
        if(!isBible)caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});
        return res;
      }
      const hit=await caches.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      if(isNav)return caches.match('./index.html',{ignoreSearch:true})||res;
      return res;
    }catch(err){
      if(isNav)return (await caches.match('./index.html',{ignoreSearch:true}))||(await caches.match('./',{ignoreSearch:true}));
      const hit=await caches.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      return new Response('',{status:504,statusText:'offline'});
    }
  })());
});
self.addEventListener('message',e=>{
  if(e.data==='skip-waiting')self.skipWaiting();
});
