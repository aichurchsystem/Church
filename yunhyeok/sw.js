/* 글로벌비전교회 연혁 — 오프라인 캐시 (2026-12-27)
   앱 껍데기(HTML·JS·글꼴·아이콘)를 폰에 담아 두어 인터넷이 없어도 열린다.
   기록과 사진은 앱이 localStorage 에 담으므로 여기서 다루지 않는다.
   앱을 새로 배포하면 CACHE 이름을 올려 폰이 새 판으로 바뀌게 한다.
   2026-12-27: 「학습·세례 명단」「교역자 부임·사임」 두 갈래 추가 — seed-church-records.js·church-records.json 담음. */
var CACHE='yh-v1-20261227a';
var FILES=[
  './',
  './index.html',
  './app.js',
  './../church-history-sync.js',
  './seed-church-history.js',
  './seed-church-records.js',
  './manifest.json',
  './data/church-history.json',
  './data/church-records.json',
  './fonts/Hahmlet-700-sub.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png'
];

self.addEventListener('install',function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      /* 한 파일이 없어도 나머지는 담는다 */
      return Promise.all(FILES.map(function(f){
        return c.add(new Request(f,{cache:'reload'})).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate',function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k!==CACHE&&k.indexOf('yh-')===0) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET') return;
  var url=new URL(req.url);
  if(url.origin!==self.location.origin) return;

  e.respondWith(
    caches.open(CACHE).then(function(c){
      return c.match(req,{ignoreSearch:true}).then(function(hit){
        var net=fetch(req).then(function(res){
          if(res&&res.ok&&res.type==='basic'){
            c.put(req,res.clone());
          }
          return res;
        }).catch(function(){ return null; });
        if(hit) return hit;
        return net.then(function(res){
          if(res) return res;
          if(req.mode==='navigate') return c.match('./index.html');
          return new Response('',{status:504,statusText:'offline'});
        });
      });
    })
  );
});
