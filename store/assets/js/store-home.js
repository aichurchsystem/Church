/* 목회 스토어 — 첫 화면 (플레이스토어식, 2026-12-16)
   ────────────────────────────────────────────────────────────────
   · 헤더 압축, 스크롤 등장, 추천 배너 멈춤 단추, 검색·분류 거르기.
   · 무료 나눔(free.js)·서재(books.js)는 각자 파일이 맡습니다. 여기서는 건드리지 않습니다.
   · 움직임은 prefers-reduced-motion 을 존중합니다.
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  /* 2026-12-24 — 상품 직통 주소: ?item=btl-banner-2027 → 가족용 BTL 배너 상세로 */
  (function () {
    try {
      var m = /[?&]item=([^&#]+)/.exec(location.search || '');
      if (!m) return;
      var v = decodeURIComponent(m[1]).toLowerCase();
      if (v === 'btl-banner-2027' || v === 'btl-banner' || v === 'btlbanner' || v === 'btl' || v === 'banner') {
        location.replace('btlbanner.html' + (location.hash || ''));
      }
    } catch (e) {}
  })();

  /* ── 헤더 압축 ── */
  var head = document.querySelector('.site-head');
  var page = document.body;
  var ticking = false;
  function measure() {
    if (head) document.documentElement.style.setProperty('--pl-head', head.offsetHeight + 'px');
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      page.classList.toggle('is-compact', window.scrollY > 10);
      measure();
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  measure();
  onScroll();

  /* ── 스크롤하면 떠오르는 등장 ── */
  var reveals = [].slice.call(document.querySelectorAll('.rv'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var sibs = el.parentElement ? [].slice.call(el.parentElement.children).filter(function (x) {
          return x.classList.contains('rv');
        }) : [];
        var i = Math.max(0, sibs.indexOf(el));
        el.style.transitionDelay = Math.min(i, 6) * 55 + 'ms';
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ── 추천 배너: 멈춤 단추 ── */
  var mq = document.getElementById('marquee');
  var mqBtn = document.getElementById('mqToggle');
  if (mq && mqBtn) {
    mqBtn.addEventListener('click', function () {
      var paused = mq.classList.toggle('is-paused');
      mqBtn.textContent = paused ? '다시 흐르게' : '일시정지';
      mqBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    });
  }

  /* ── 검색·분류 ── */
  var grid = document.getElementById('grid');
  if (!grid) return;
  var cards = [].slice.call(grid.querySelectorAll('.pl-card'));
  var chips = [].slice.call(document.querySelectorAll('.pl-chip'));
  var q = document.getElementById('q');
  var wrap = document.getElementById('searchWrap');
  var clear = document.getElementById('qClear');
  var empty = document.getElementById('empty');
  var count = document.getElementById('count');
  var cat = 'all';

  function apply() {
    var t = (q.value || '').trim().toLowerCase();
    var shown = 0;
    cards.forEach(function (c) {
      var okCat = (cat === 'all' || c.dataset.cat === cat);
      var key = (c.dataset.key + ' ' + c.textContent).toLowerCase();
      var okText = !t || key.indexOf(t) > -1;
      var on = okCat && okText;
      c.style.display = on ? '' : 'none';
      if (on) shown++;
    });
    wrap.classList.toggle('has-text', !!q.value);
    empty.classList.toggle('is-on', shown === 0);
    count.innerHTML = shown + '가지' + (cat === 'all' && !t ? ' · <b>설치형 웹앱과 실물 배너</b>' : '');
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('is-on'); });
      c.classList.add('is-on');
      cat = c.dataset.cat;
      apply();
    });
  });
  q.addEventListener('input', apply);
  clear.addEventListener('click', function () { q.value = ''; apply(); q.focus(); });
})();
