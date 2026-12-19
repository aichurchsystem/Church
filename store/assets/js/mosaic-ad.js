/* 목회 스토어 홈 — 모자이크 플레이어 광고 배너 (2026-12-19)
   ────────────────────────────────────────────────────────────────
   · 실제 프로그램의 판(모자이크 구도)을 그대로 쓴다 — 5장 히어로(p5h)부터 시작해
     4장 클래식 · 3장 와이드 · 6장 그리드 · 4장 상단 히어로 · 5장 중앙 대형 순으로 돈다.
   · 사진: 1.5초마다 한 칸씩, 차례대로(순차) 스르륵 바뀐다 — 한꺼번에 바뀌지 않는다.
   · 구도: 5초마다 다음 판으로 한 번에 바뀐다 (겹쳐 있던 판 위로 새 판이 1초 동안 부드럽게 올라온다).
   · assets/img/mosaic-ad/01.jpg~50.jpg (위키미디어 공용 CC0·PD·CC BY·CC BY-SA 크리스마스 사진 50장)
   · 배너가 화면 밖이면 IntersectionObserver 로, 탭이 숨으면 멈춘다.
   · prefers-reduced-motion 이면 정지 이미지 한 장으로 보여 준다.
   · 다른 스크립트·인라인 스크립트와 서로 건드리지 않는다 (이 파일만의 일).
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var root = document.getElementById('mosaicAd');
  var stage = document.getElementById('maStage');
  var frames = document.getElementById('maFrames');
  if (!root || !stage || !frames) return;

  var TOTAL = 50;        /* 사진 수: 01.jpg ~ 50.jpg */
  var PHOTO_MS = 1500;   /* 1.5초마다 한 칸씩, 차례대로 스르륵 */
  var LAYOUT_MS = 5000;  /* 5초마다 구도가 바뀐다 */
  var LAYOUT_FADE_MS = 1100;

  /* 실제 프로그램(assets/app.js의 PATTERNS)과 같은 구도 */
  var PATTERNS = [
    { id: 'p5h', cols: [1.45, 1, 1, .74], rows: [1, 1],     areas: [['a', 'b', 'b', 'e'], ['a', 'c', 'd', 'e']] },
    { id: 'p4c', cols: [1, 1],            rows: [1, 1],     areas: [['a', 'b'], ['c', 'd']] },
    { id: 'p3w', cols: [1, 1, 1],         rows: [1],        areas: [['a', 'b', 'c']] },
    { id: 'p6g', cols: [1, 1, 1],         rows: [1, 1],     areas: [['a', 'b', 'c'], ['d', 'e', 'f']] },
    { id: 'p4t', cols: [1, 1, 1],         rows: [1.25, 1],  areas: [['a', 'a', 'a'], ['b', 'c', 'd']] },
    { id: 'p5c', cols: [1, 1.65, 1],      rows: [1, 1],     areas: [['a', 'b', 'd'], ['c', 'b', 'e']] }
  ];

  var mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  var framesEl = frames;
  var current = null;    /* 지금 보이는 판 { el, pat, cells:[], used:[], step } */
  var layoutIdx = 0;
  var photoTimer = null, layoutTimer = null;
  var inView = true, running = false;

  function photoUrl(n) {
    return 'assets/img/mosaic-ad/' + (n < 10 ? '0' : '') + n + '.jpg';
  }
  function range(n) { var a = []; for (var i = 1; i <= n; i++) a.push(i); return a; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function lettersOf(pat) {
    var out = [];
    for (var r = 0; r < pat.areas.length; r++) {
      for (var c = 0; c < pat.areas[r].length; c++) {
        var L = pat.areas[r][c];
        if (out.indexOf(L) < 0) out.push(L);
      }
    }
    return out;
  }

  function makeCell(area) {
    var el = document.createElement('span');
    el.className = 'ma-cell';
    el.style.gridArea = area;
    var a = document.createElement('img');
    var b = document.createElement('img');
    a.alt = ''; b.alt = '';
    a.decoding = 'async'; b.decoding = 'async';
    a.draggable = false; b.draggable = false;
    el.appendChild(a); el.appendChild(b);
    return { el: el, imgs: [a, b], active: 0, photo: 0 };
  }

  function buildFrame(pat) {
    var el = document.createElement('div');
    el.className = 'ma-grid';
    el.style.gridTemplateColumns = pat.cols.map(function (c) { return c + 'fr'; }).join(' ');
    el.style.gridTemplateRows = pat.rows.map(function (r) { return r + 'fr'; }).join(' ');
    el.style.gridTemplateAreas = pat.areas.map(function (row) { return '"' + row.join(' ') + '"'; }).join(' ');

    var letters = lettersOf(pat);
    var deck = shuffle(range(TOTAL));
    var cells = [];
    var used = [];

    for (var i = 0; i < letters.length; i++) {
      var cell = makeCell(letters[i]);
      cell.photo = deck[i];
      used.push(cell.photo);
      var img = cell.imgs[0];
      img.src = photoUrl(cell.photo);
      img.classList.add('is-on');
      el.appendChild(cell.el);
      cells.push(cell);
    }
    return { el: el, pat: pat, cells: cells, used: used, step: 0 };
  }

  function pickPhoto(frame, oldPhoto) {
    var free = [];
    for (var p = 1; p <= TOTAL; p++) {
      if (frame.used.indexOf(p) < 0) free.push(p);
    }
    if (!free.length) return 0;
    var np = free[Math.floor(Math.random() * free.length)];
    var k = frame.used.indexOf(oldPhoto);
    if (k >= 0) frame.used[k] = np;
    return np;
  }

  function changePhoto(frame, cell) {
    var np = pickPhoto(frame, cell.photo);
    if (!np) return;
    var cur = cell.active;
    var next = 1 - cur;
    var img = cell.imgs[next];
    var done = false;
    function reveal() {
      if (done) return;
      done = true;
      cell.imgs[cur].classList.remove('is-on');
      img.classList.add('is-on');
      cell.active = next;
    }
    cell.photo = np;
    img.addEventListener('load', reveal, { once: true });
    img.addEventListener('error', reveal, { once: true });
    img.src = photoUrl(np);
  }

  function tickPhoto() {
    if (!current || !current.cells.length) return;
    var cell = current.cells[current.step % current.cells.length];
    current.step++;
    changePhoto(current, cell);
  }

  function tickLayout() {
    layoutIdx = (layoutIdx + 1) % PATTERNS.length;
    var next = buildFrame(PATTERNS[layoutIdx]);
    var old = current;
    framesEl.appendChild(next.el);
    current = next;

    /* 새 판이 옛 판 위로 부드럽게 올라온다 */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { next.el.classList.add('is-on'); });
    });

    if (old) {
      setTimeout(function () {
        if (old.el && old.el.parentNode) old.el.parentNode.removeChild(old.el);
      }, LAYOUT_FADE_MS);
    }
  }

  function canRun() {
    return !mqReduced.matches && inView && !document.hidden;
  }
  function start() {
    if (running || !canRun()) return;
    running = true;
    photoTimer = setInterval(tickPhoto, PHOTO_MS);
    layoutTimer = setInterval(tickLayout, LAYOUT_MS);
  }
  function stop() {
    running = false;
    if (photoTimer) { clearInterval(photoTimer); photoTimer = null; }
    if (layoutTimer) { clearInterval(layoutTimer); layoutTimer = null; }
  }

  function build() {
    stop();
    framesEl.innerHTML = '';
    layoutIdx = 0;
    current = buildFrame(PATTERNS[0]);
    framesEl.appendChild(current.el);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { if (current) current.el.classList.add('is-on'); });
    });

    /* 나머지 사진은 화면 뒤에 미리 받아 둔다 */
    if (!mqReduced.matches) {
      for (var p = 1; p <= TOTAL; p++) { var im = new Image(); im.src = photoUrl(p); }
      start();
    }
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
      if (inView) start(); else stop();
    }, { threshold: 0.05 });
    io.observe(root);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  if (mqReduced.addEventListener) mqReduced.addEventListener('change', build);
  else if (mqReduced.addListener) mqReduced.addListener(build);

  build();
})();
