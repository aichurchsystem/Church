/* 목회 스토어 홈 — 모자이크 플레이어 광고 배너 (2026-12-18)
   ────────────────────────────────────────────────────────────────
   · assets/img/mosaic-ad/01.jpg~50.jpg (CC0·PD·CC BY·CC BY-SA 예배 사진 50장)을
     격자에 깔고 0.7~1.2초마다 몇 칸씩 다른 사진으로 바꿔 모자이크가 흐르게 한다.
   · 큰 칸 하나는 약 4~5초마다 천천히(1.15초) 다른 사진으로 바뀐다.
   · 첫 화면에는 20장만 받고, 나머지는 window load 뒤 0.45초 후에 채운다.
   · 배너가 화면 밖이면 IntersectionObserver 로, 탭이 숨으면 멈춘다.
   · prefers-reduced-motion 이면 정지 이미지로 보여 준다.
   · 데스크탑 10×5 (큰 칸 1 + 작은 칸 44), 휴대폰(≤640px) 5×5 (큰 칸 1 + 작은 칸 21).
   · 다른 스크립트·인라인 스크립트와 서로 건드리지 않는다 (이 파일만의 일).
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var root = document.getElementById('mosaicAd');
  var grid = document.getElementById('maGrid');
  var stage = document.getElementById('maStage');
  if (!root || !grid || !stage) return;

  var TOTAL = 50;   /* 사진 수: 01.jpg ~ 50.jpg */
  var EAGER = 20;   /* 첫 화면에 먼저 받는 장 수 */

  var mqMobile = window.matchMedia('(max-width: 640px)');
  var mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function photoUrl(n) {
    return 'assets/img/mosaic-ad/' + (n < 10 ? '0' : '') + n + '.jpg';
  }
  function range(n) {
    var a = [];
    for (var i = 1; i <= n; i++) a.push(i);
    return a;
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* 격자 상태 */
  var cells = [];        /* [{ el, imgs:[a,b], active, photo, assigned }] */
  var featCell = null;   /* 큰 칸 */
  var visible = [];      /* visible[사진번호] = 지금 칸에 깔려 있는 수 */
  var timer = null;      /* 작은 칸 교체 타이머 */
  var featTimer = null;  /* 큰 칸 교체 타이머 */
  var inView = true;
  var loadedAll = false;
  var built = false;

  function layout() {
    return mqMobile.matches
      ? { cols: 5, small: 21, ratio: '1 / 1' }
      : { cols: 10, small: 44, ratio: '2 / 1' };
  }

  function makeCell(isFeat) {
    var el = document.createElement('span');
    el.className = 'ma-cell' + (isFeat ? ' ma-cell--feat' : '');
    var a = document.createElement('img');
    var b = document.createElement('img');
    a.alt = ''; b.alt = '';
    a.decoding = 'async'; b.decoding = 'async';
    a.draggable = false; b.draggable = false;
    el.appendChild(a); el.appendChild(b);
    return { el: el, imgs: [a, b], active: 0, photo: 0, assigned: false };
  }

  /* 첫 화면에 받을 20칸 — 큰 칸(0)을 넣고 격자 전체에 고루 퍼지게 */
  function eagerSet(n, k) {
    var set = {};
    if (k >= n) {
      for (var x = 0; x < n; x++) set[x] = true;
      return set;
    }
    set[0] = true;
    var made = 1;
    for (var t = 1; made < k; t++) {
      var idx = Math.floor(t * n / k);
      if (idx >= n) idx = n - 1;
      while (set[idx]) idx = (idx + 1) % n;
      set[idx] = true;
      made++;
    }
    return set;
  }

  function showInitial(cell) {
    cell.assigned = true;
    var img = cell.imgs[0];
    img.dataset.photo = cell.photo;
    img.src = photoUrl(cell.photo);
    img.classList.add('is-on');
  }

  function build() {
    stopTimers();
    grid.innerHTML = '';
    cells = [];
    featCell = null;
    loadedAll = false;
    built = true;

    visible = [];
    for (var i = 0; i <= TOTAL; i++) visible[i] = 0;

    var L = layout();
    grid.style.setProperty('--ma-cols', L.cols);
    grid.style.setProperty('--ma-rows', 5);
    grid.style.setProperty('--ma-ratio', L.ratio);

    var nCells = 1 + L.small;
    var deck = shuffle(range(TOTAL));

    for (var c = 0; c < nCells; c++) {
      var cell = makeCell(c === 0);
      cell.photo = deck[c];
      visible[cell.photo]++;
      cells.push(cell);
      grid.appendChild(cell.el);
      if (c === 0) featCell = cell;
    }

    var eager = eagerSet(nCells, Math.min(EAGER, nCells));
    for (var j = 0; j < nCells; j++) {
      if (eager[j]) showInitial(cells[j]);
    }

    if (mqReduced.matches) {
      finishLoading();
    } else if (document.readyState === 'complete') {
      /* 화면 폭이 바뀌어 다시 그린 경우 — 사진은 이미 캐시에 있다 */
      setTimeout(finishLoading, 160);
    } else {
      window.addEventListener('load', function () {
        setTimeout(finishLoading, 450);
      }, { once: true });
    }
  }

  /* 나머지 칸과 교체용 사진을 채운다 — load 뒤 한 번만 */
  function finishLoading() {
    if (loadedAll || !built) return;
    loadedAll = true;

    for (var i = 0; i < cells.length; i++) {
      if (!cells[i].assigned) showInitial(cells[i]);
    }
    /* 아직 어느 칸에도 없는 사진(교체용)을 미리 받아 둔다 */
    for (var p = 1; p <= TOTAL; p++) {
      if (visible[p] === 0) {
        var im = new Image();
        im.src = photoUrl(p);
      }
    }
    startTimers();
  }

  function changePhoto(cell, photo) {
    if (!photo || photo === cell.photo) return;
    if (!cell.assigned) {
      if (visible[cell.photo] > 0) visible[cell.photo]--;
      visible[photo]++;
      cell.photo = photo;
      showInitial(cell);
      return;
    }
    if (visible[cell.photo] > 0) visible[cell.photo]--;
    visible[photo]++;
    cell.photo = photo;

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
    img.addEventListener('load', reveal, { once: true });
    img.addEventListener('error', reveal, { once: true });
    img.dataset.photo = photo;
    img.src = photoUrl(photo);
  }

  function pickFreePhoto(except) {
    var free = [];
    for (var p = 1; p <= TOTAL; p++) {
      if (visible[p] === 0 && p !== except) free.push(p);
    }
    if (!free.length) return 0;
    return free[Math.floor(Math.random() * free.length)];
  }

  function canRun() {
    return loadedAll && !mqReduced.matches && inView && !document.hidden;
  }

  function schedule() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!canRun()) return;
    timer = setTimeout(tick, 700 + Math.random() * 500);  /* 0.7~1.2초 */
  }

  function tick() {
    timer = null;
    if (!canRun()) return;
    var smalls = [];
    for (var i = 0; i < cells.length; i++) {
      if (cells[i] !== featCell) smalls.push(cells[i]);
    }
    var count = Math.min(smalls.length, 2 + Math.floor(Math.random() * 3)); /* 2~4칸 */
    for (var k = 0; k < count; k++) {
      var j = Math.floor(Math.random() * smalls.length);
      var cell = smalls.splice(j, 1)[0];
      var np = pickFreePhoto(cell.photo);
      if (np) changePhoto(cell, np);
    }
    schedule();
  }

  function scheduleFeat() {
    if (featTimer) { clearTimeout(featTimer); featTimer = null; }
    if (!canRun() || !featCell) return;
    featTimer = setTimeout(function () {
      featTimer = null;
      if (!canRun()) return;
      var np = pickFreePhoto(featCell.photo);
      if (np) changePhoto(featCell, np);
      scheduleFeat();
    }, 4200 + Math.random() * 1400);  /* 4.2~5.6초마다 천천히 */
  }

  function startTimers() {
    if (!canRun()) return;
    schedule();
    if (!featTimer) scheduleFeat();
  }

  function stopTimers() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (featTimer) { clearTimeout(featTimer); featTimer = null; }
  }

  /* 화면 밖이면 멈춘다 */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
      if (inView) {
        if (loadedAll) { schedule(); if (!featTimer) scheduleFeat(); }
      } else {
        stopTimers();
      }
    }, { threshold: 0.05 });
    io.observe(root);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopTimers();
    else if (canRun()) { schedule(); if (!featTimer) scheduleFeat(); }
  });

  function onMqChange() { build(); }
  if (mqMobile.addEventListener) mqMobile.addEventListener('change', onMqChange);
  else if (mqMobile.addListener) mqMobile.addListener(onMqChange);
  if (mqReduced.addEventListener) mqReduced.addEventListener('change', onMqChange);
  else if (mqReduced.addListener) mqReduced.addListener(onMqChange);

  build();
})();
