/* 목회 스토어 — 상품 상세 (플레이스토어식, 2026-12-16)
   ────────────────────────────────────────────────────────────────
   여섯 상세 페이지가 함께 씁니다. 화면에 적힌 값만 읽습니다.
   · 헤더 압축 → 요약 바가 따라 붙습니다.
   · 스크린샷 줄은 한 장씩 스냅, 소개는 더 보기로 펼칩니다.
   · [설치]를 누르면 아래에서 구매 시트가 올라옵니다.
      1단계  가격 선택 + 결제수단 → 주문서(order.html)나 구매 문의(apply.html)로
      2·3단계 카드 결제는 아직 열지 않았습니다. 미리보기로만 보여 줍니다.
     금액은 화면의 라디오 값으로만 계산하고, 실제 접수·금액은 주문서와 서버가 정합니다.
   · 움직임은 prefers-reduced-motion 을 존중합니다.
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var head = document.querySelector('.site-head');
  var page = document.body;
  var hero = document.getElementById('hero');
  var appbar = document.getElementById('appbar');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      if (hero && appbar) {
        var h = head ? head.offsetHeight : 68;
        appbar.classList.toggle('is-on', hero.getBoundingClientRect().bottom < (h + 6));
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  measure();
  onScroll();

  /* ── 스크롤하면 떠오르는 등장 ── */
  var reveals = [].slice.call(document.querySelectorAll('.rv'));
  if (!('IntersectionObserver' in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var sibs = [].slice.call(el.parentElement.children).filter(function (x) {
          return x.classList.contains('rv');
        });
        var i = Math.max(0, sibs.indexOf(el));
        el.style.transitionDelay = Math.min(i, 6) * 60 + 'ms';
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ── 스크린샷 줄: 한 장씩 ── */
  var row = document.getElementById('shotRow');
  if (row) {
    var prev = document.getElementById('shotPrev');
    var next = document.getElementById('shotNext');
    function step() {
      var first = row.querySelector('.pl-shot');
      return first ? first.getBoundingClientRect().width + 12 : 320;
    }
    if (next) next.addEventListener('click', function () { row.scrollBy({ left: step(), behavior: 'smooth' }); });
    if (prev) prev.addEventListener('click', function () { row.scrollBy({ left: -step(), behavior: 'smooth' }); });
  }

  /* ── 소개 펼치기 ── */
  var about = document.getElementById('about');
  var aboutMore = document.getElementById('aboutMore');
  var aboutText = document.getElementById('aboutMoreText');
  function syncAboutMore() {
    if (!about || !aboutMore) return;
    var body = about.querySelector('.pl-about-body');
    if (!body) return;
    /* 접힌 상태에서 내용이 다 보이면 '더 보기'를 감춘다 */
    about.classList.remove('is-open');
    aboutMore.hidden = body.scrollHeight <= body.clientHeight + 4;
  }
  if (about && aboutMore) {
    syncAboutMore();
    window.addEventListener('resize', syncAboutMore);
    aboutMore.addEventListener('click', function () {
      var open = about.classList.toggle('is-open');
      aboutMore.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (aboutText) aboutText.textContent = open ? '접기' : '더 보기';
    });
  }

  /* ── 설치(구매) 시트 ── */
  var sheet = document.getElementById('sheet');
  if (!sheet) return;
  var panel = document.getElementById('sheetPanel');
  var stage = document.getElementById('stage');
  var steps = { 1: document.getElementById('step1'), 2: document.getElementById('step2'), 3: document.getElementById('step3') };
  var bars = { 1: document.getElementById('sb1'), 2: document.getElementById('sb2'), 3: document.getElementById('sb3') };
  var prog = document.getElementById('prog');
  var progLb = document.getElementById('progLb');
  var cur = 1;
  var lastFocus = null;
  var closeTimer = null;

  function won(n) { return n.toLocaleString('ko-KR') + '원'; }

  function go(n) {
    if (!steps[n]) return;
    var from = panel ? panel.getBoundingClientRect().height : 0;
    if (stage) stage.style.setProperty('--dir', n > cur ? '1' : '-1');
    [1, 2, 3].forEach(function (i) {
      if (steps[i]) steps[i].classList.toggle('is-cur', i === n);
      if (bars[i]) bars[i].classList.toggle('on', i <= n);
    });
    cur = n;
    if (panel) panel.scrollTop = 0;
    /* 단계마다 내용 높이가 달라지므로 판 높이를 부드럽게 옮긴다 */
    if (!reduce && panel) {
      var to = panel.getBoundingClientRect().height;
      if (from > 0 && Math.abs(from - to) > 4) {
        panel.style.overflow = 'hidden';
        panel.style.height = from + 'px';
        requestAnimationFrame(function () {
          panel.style.transition = 'height .34s cubic-bezier(.22, .78, .28, 1)';
          panel.style.height = to + 'px';
        });
        setTimeout(function () {
          panel.style.height = '';
          panel.style.transition = '';
          panel.style.overflow = '';
        }, 380);
      }
    }
    if (n === 3) startInstall();
  }

  function startInstall() {
    if (!prog) return;
    prog.classList.remove('is-full');
    if (progLb) progLb.textContent = '설치 준비 중…';
    requestAnimationFrame(function () { prog.classList.add('is-full'); });
    setTimeout(function () {
      if (progLb) progLb.textContent = '설치 완료 — 앱 열기를 눌러 시작하세요';
    }, 1250);
  }

  function openSheet() {
    lastFocus = document.activeElement;
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    sheet.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    go(1);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { sheet.classList.add('is-shown'); });
    });
    var btn = panel && panel.querySelector('.pl-close');
    if (btn) setTimeout(function () { btn.focus(); }, 120);
  }

  function closeSheet() {
    sheet.classList.remove('is-shown');
    document.body.style.overflow = '';
    closeTimer = setTimeout(function () {
      sheet.classList.remove('is-open');
      closeTimer = null;
    }, 420);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('.js-buy')) { e.preventDefault(); openSheet(); return; }
    if (t.closest('[data-close]')) { closeSheet(); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheet.classList.contains('is-open')) closeSheet();
  });

  var toPreview = document.getElementById('toPreview');
  var back1 = document.getElementById('back1');
  var toDone = document.getElementById('toDone');
  var helpBtn = document.getElementById('helpBtn');
  if (toPreview) toPreview.addEventListener('click', function () { go(2); });
  if (back1) back1.addEventListener('click', function () { go(1); });
  if (toDone) toDone.addEventListener('click', function () { go(3); });
  if (helpBtn) {
    helpBtn.addEventListener('click', function () {
      var help = document.getElementById('help');
      if (help) help.classList.toggle('is-open');
    });
  }

  [].slice.call(document.querySelectorAll('input[name="tier"]')).forEach(function (r) {
    r.addEventListener('change', function () {
      var v = won(Number(r.value));
      ['total1', 'total2', 'total3'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = v;
      });
    });
  });

  var cpBtn = document.getElementById('cpBtn');
  var licUrl = document.getElementById('licUrl');
  if (cpBtn && licUrl) {
    cpBtn.addEventListener('click', function () {
      var text = licUrl.textContent;
      function done() {
        cpBtn.textContent = '복사됨';
        setTimeout(function () { cpBtn.textContent = '복사'; }, 1600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else { done(); }
    });
  }
})();
