/* 목회도구 스토어 — 홈 화면 설치(PWA)
   · manifest.webmanifest 와 sw.js 를 등록합니다.
   · 관리자 화면에서는 부르지 않습니다(서비스 워커 캐시 대상에서도 뺐습니다). */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
})();
