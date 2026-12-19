/* 목회 스토어 — 상품 상세 (플레이스토어식, 2026-12-16 · 2026-12-18 개편)
   ────────────────────────────────────────────────────────────────
   여섯 상세 페이지가 함께 씁니다. 화면에 적힌 값만 읽습니다.
   · 헤더 압축 → 요약 바가 따라 붙습니다.
   · 스크린샷 줄은 한 장씩 스냅, 소개는 더 보기로 펼칩니다.
   · 구매 창(가격 체크박스·AI 구독자 확인·미자립 접수·무통장 주문)은
     이 파일이 아니라 공용 부품 assets/js/buy-sheet.js 한 곳에 있습니다.
     상세 페이지는 그 부품을 불러 쓰기만 합니다.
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

})();
