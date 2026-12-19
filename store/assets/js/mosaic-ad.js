/* 목회 스토어 홈 — 모자이크 플레이어 광고 배너 (2026-12-19, 실제 프로그램 구성으로 교체)
   ────────────────────────────────────────────────────────────────
   · 실제 프로그램의 기본 판 '5장 히어로'(5:3 · 칸 다섯)를 그대로 옮겼다.
       a b b e
       a c d e
   · assets/img/mosaic-ad/01.jpg~50.jpg (CC0·PD·CC BY·CC BY-SA 예배 사진 50장) 가운데
     화면에는 늘 5장만 놓고, 3.5초마다 한두 칸의 사진만 바꾼다(실제 플레이어와 같은 방식).
   · 배너가 화면 밖이면 IntersectionObserver 로, 탭이 숨으면 멈춘다.
   · prefers-reduced-motion 이면 정지 이미지 한 장으로 보여 준다.
   · 다른 스크립트·인라인 스크립트와 서로 건드리지 않는다 (이 파일만의 일).
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var root = document.getElementById('mosaicAd');
  var grid = document.getElementById('maGrid');
  var stage = document.getElementById('maStage');
  if (!root || !grid || !stage) return;

  var TOTAL = 50;      /* 사진 수: 01.jpg ~ 50.jpg */
  var SWAP_MS = 3500;  /* 이 간격마다 한두 칸을 바꾼다 */
  var AREAS = ['a', 'b', 'c', 'd', 'e'];   /* 실제 프로그램 p5h · 5장 히어로 */

  var mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function photoUrl(n) {
    return 'assets/img/mosaic-ad/' + (n < 10 ? '0' : '') + n + '.jpg';
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  var cells = [];      /* 5칸 — { el, imgs:[a,b], active, photo, assigned } */
  var visible = [];    /* visible[사진번호] = 지금 칸에 깔려 있는 수 */
  var timer = null;
  var inView = true;
  var built = false;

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
    return { el: el, imgs: [a, b], active: 0, photo: 0, assigned: false };
  }

  function showInitial(cell) {
    cell.assigned = true;
    var img = cell.imgs[0];
    img.dataset.photo = cell.photo;
    img.src = photoUrl(cell.photo);
    img.classList.add('is-on');
  }

  function changePhoto(cell, photo) {
    if (!photo || photo === cell.photo) return;
    if (!cell.assigned) {
      visible[cell.photo]--; visible[photo]++;
      cell.photo = photo;
      showInitial(cell);
      return;
    }
    visible[cell.photo]--; visible[photo]++;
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

  function build() {
    stop();
    grid.innerHTML = '';
    cells = [];
    built = true;

    visible = [];
    for (var i = 0; i <= TOTAL; i++) visible[i] = 0;

    var deck = shuffle(range(TOTAL));
    for (var c = 0; c < AREAS.length; c++) {
      var cell = makeCell(AREAS[c]);
      cell.photo = deck[c];
      visible[cell.photo]++;
      cells.push(cell);
      grid.appendChild(cell.el);
    }
    for (var j = 0; j < cells.length; j++) showInitial(cells[j]);

    /* 나머지 교체용 사진은 화면 뒤에 받아 둔다 */
    if (!mqReduced.matches) {
      for (var p = 1; p <= TOTAL; p++) {
        if (visible[p] === 0) { var im = new Image(); im.src = photoUrl(p); }
      }
      schedule();
    }
  }

  function range(n) {
    var a = []; for (var i = 1; i <= n; i++) a.push(i); return a;
  }

  function canRun() {
    return built && !mqReduced.matches && inView && !document.hidden;
  }

  function schedule() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!canRun()) return;
    timer = setTimeout(tick, SWAP_MS);
  }

  function stop() {
    if (timer) { clearTimeout(timer); timer = null; }
  }

  function tick() {
    timer = null;
    if (!canRun()) return;
    var count = 1 + Math.floor(Math.random() * 2);   /* 1~2칸 */
    var pool = cells.slice();
    for (var k = 0; k < count && pool.length; k++) {
      var j = Math.floor(Math.random() * pool.length);
      var cell = pool.splice(j, 1)[0];
      var np = pickFreePhoto(cell.photo);
      if (np) changePhoto(cell, np);
    }
    schedule();
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
      if (inView) schedule(); else stop();
    }, { threshold: 0.05 });
    io.observe(root);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else schedule();
  });

  if (mqReduced.addEventListener) mqReduced.addEventListener('change', function () { build(); });
  else if (mqReduced.addListener) mqReduced.addListener(function () { build(); });

  build();
})();
