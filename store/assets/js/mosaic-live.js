/* 목회 스토어 — 「모자이크 플레이어」 1.5초 자동 변형 미리보기 (2026-12-19)
   ────────────────────────────────────────────────────────────────
   · 여섯 가지 칸 구성을 1.5초마다 바꾼다. 비율도 함께 바뀐다
     (5:3 히어로 → 16:9 상단 히어로 → 4:3 클래식 → 파노라마 → 5:3 그리드 → 16:9 히어로).
   · 두 겹(.ml-layer)을 번갈아 그려 300ms 크로스페이드한다. 사진은 미리 받아
     decode 까지 해 두고, 다음 구성의 사진이 다 준비된 뒤에만 넘긴다 —
     넘어갈 때 깜박이거나 검게 비지 않는다(실제 플레이어와 같은 방식).
   · 화면 밖으로 나가거나 탭이 숨으면 멈추고, 돌아오면 이어서 돈다.
   · prefers-reduced-motion 이면 첫 구성 한 장으로 정지한다.
   · 사진은 assets/img/mosaic-live/01~20.jpg (상품 캡처에 쓴 예시 사진을 줄인 것).
   · 이 파일은 이 미리보기만 건드린다.
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var root = document.getElementById('mlLive');
  if (!root) return;

  var stage = root.querySelector('.ml-stage');
  var badge = document.getElementById('mlBadge');
  var pauseBtn = document.getElementById('mlPause');
  var liveTagText = root.querySelector('.ml-live b');
  if (!stage || !badge) return;

  var INTERVAL = 1500;   /* 목사님이 정하신 1.5초 */

  function photoUrl(n) {
    return 'assets/img/mosaic-live/' + (n < 10 ? '0' : '') + n + '.jpg';
  }

  /* 칸 구성 — 실제 프로그램의 모자이크 패턴을 그대로 옮겼다.
     areas 순서대로 사진을 놓고, 세로 사진은 세로 칸에만 넣는다. */
  var LAYOUTS = [
    { cls: 'ml-l1', label: '5 : 3 · 5장 히어로',   areas: ['a', 'b', 'c', 'd', 'e'], photos: [2, 19, 14, 16, 11] },
    { cls: 'ml-l2', label: '16 : 9 · 4장 상단 히어로', areas: ['a', 'b', 'c', 'd'], photos: [1, 4, 5, 8] },
    { cls: 'ml-l3', label: '4 : 3 · 4장 클래식',    areas: ['a', 'b', 'c', 'd'], photos: [3, 15, 20, 10] },
    { cls: 'ml-l4', label: '파노라마 · 5장',        areas: ['a', 'b', 'c', 'd', 'e'], photos: [6, 17, 18, 13, 7] },
    { cls: 'ml-l5', label: '5 : 3 · 6장 그리드',    areas: ['a', 'b', 'c', 'd', 'e', 'f'], photos: [12, 9, 15, 20, 4, 8] },
    { cls: 'ml-l6', label: '16 : 9 · 6장 히어로',   areas: ['a', 'b', 'c', 'd', 'e', 'f'], photos: [19, 17, 6, 13, 1, 14] }
  ];

  var mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var layers = [].slice.call(root.querySelectorAll('.ml-layer'));
  if (layers.length < 2) return;

  var cache = {};          /* 사진 번호 → 미리 받아 둔 Image */
  var preloaded = false;
  var active = 0;          /* 지금 보이는 layers 번호 */
  var index = 0;           /* 지금 구성 번호 */
  var timer = null;
  var paused = false;
  var inView = false;
  var started = false;

  /* ── 사진 미리 받기 ───────────────────────────────────────── */
  function preload(photos) {
    photos.forEach(function (n) {
      if (cache[n]) return;
      var im = new Image();
      im.decoding = 'async';
      im.src = photoUrl(n);
      cache[n] = im;
      if (im.decode) im.decode().catch(function () {});
    });
  }

  /* 미리보기가 화면에 들어올 때 처음 한 번만 나머지 사진을 받는다.
     스크롤을 지나쳐 내려가면 한 장도 더 받지 않는다. */
  function preloadAll() {
    if (preloaded || mqReduced.matches) return;
    preloaded = true;
    preload([].concat.apply([], LAYOUTS.map(function (l) { return l.photos; })));
  }

  function ready(layout) {
    for (var i = 0; i < layout.photos.length; i++) {
      var im = cache[layout.photos[i]];
      if (!im || !im.complete || !im.naturalWidth) return false;
    }
    return true;
  }

  /* ── 한 겹을 구성에 맞춰 다시 그린다 ─────────────────────── */
  function paint(layer, layout) {
    layer.className = 'ml-layer ' + layout.cls;
    var grid = document.createElement('div');
    grid.className = 'ml-grid';
    layout.areas.forEach(function (area, i) {
      var cell = document.createElement('div');
      cell.className = 'ml-cell';
      cell.style.gridArea = area;
      var img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.src = photoUrl(layout.photos[i]);
      cell.appendChild(img);
      grid.appendChild(cell);
    });
    layer.textContent = '';
    layer.appendChild(grid);
  }

  function show(next) {
    var from = layers[active];
    var to = layers[1 - active];
    paint(to, LAYOUTS[next]);
    /* 두 겹을 같은 프레임에 겹쳐 놓고 opacity 만 바꾼다 */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        to.classList.add('is-on');
        from.classList.remove('is-on');
      });
    });
    active = 1 - active;
    index = next;
    badge.textContent = LAYOUTS[next].label;
  }

  /* ── 1.5초 시계 ───────────────────────────────────────────── */
  function canRun() {
    return started && !paused && inView && !document.hidden && !mqReduced.matches;
  }

  function schedule(delay) {
    clearTimeout(timer);
    timer = null;
    if (!canRun()) return;
    timer = setTimeout(tick, delay == null ? INTERVAL : delay);
  }

  function tick() {
    timer = null;
    if (!canRun()) return;
    var next = (index + 1) % LAYOUTS.length;
    if (!ready(LAYOUTS[next])) {
      /* 다음 구성 사진이 아직이면 지금 화면을 그대로 두고 조금 뒤 다시 본다 */
      schedule(300);
      return;
    }
    show(next);
    schedule(INTERVAL);
  }

  function setPaused(on) {
    paused = on;
    if (pauseBtn) {
      pauseBtn.classList.toggle('is-paused', on);
      pauseBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      pauseBtn.setAttribute('aria-label', on ? '미리보기 다시 재생' : '미리보기 멈춤');
    }
    if (stage) stage.classList.toggle('is-paused', on);
    root.classList.toggle('is-paused', on);
    if (liveTagText) liveTagText.textContent = on ? '멈춤' : '재생 중';
    if (on) { clearTimeout(timer); timer = null; }
    else schedule(INTERVAL);
  }

  if (pauseBtn) {
    pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  }

  /* ── 화면 밖이면 멈춘다 ───────────────────────────────────── */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
      if (inView) { preloadAll(); start(); schedule(INTERVAL); }
      else { clearTimeout(timer); timer = null; }
    }, { threshold: 0.15 });
    io.observe(root);
  } else {
    inView = true;
    preloadAll();
    start();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { clearTimeout(timer); timer = null; }
    else schedule(INTERVAL);
  });

  /* ── 시작 ─────────────────────────────────────────────────── */
  /* 첫 구성은 HTML 에 이미 그려져 있다(자바스크립트가 없어도 한 장은 보인다).
     나머지 사진은 화면에 들어올 때 받아 두고, 첫 구성 사진이 다 그려진 뒤에 시계를 켠다. */
  if (mqReduced.matches) {
    badge.textContent = LAYOUTS[0].label;
    if (pauseBtn) pauseBtn.hidden = true;
    return;
  }

  function start() {
    if (started) return;
    if (!ready(LAYOUTS[0])) { setTimeout(start, 250); return; }
    started = true;
    schedule(INTERVAL);
  }
  if (document.readyState !== 'complete') {
    /* load 뒤에 첫 화면 사진이 다 그려졌는지 한 번 더 본다 */
    window.addEventListener('load', function () { if (inView) start(); }, { once: true });
  }

  if (mqReduced.addEventListener) {
    mqReduced.addEventListener('change', function () {
      if (mqReduced.matches) {
        clearTimeout(timer); timer = null;
        if (pauseBtn) pauseBtn.hidden = true;
      } else {
        if (pauseBtn) pauseBtn.hidden = false;
        preloadAll();
        start();
      }
    });
  }
})();
