/* ══════════════════════════════════════════════════════════════
   목회도구 스토어 — 서재(책 한 줄)와 책 상세 모달
   데이터는 assets/books/books-data.js 한 곳에서만 읽습니다.
   표지를 누르면 모달이 열리고, 표지·제목·부제·쪽수·판형·정가·소개·차례가 나옵니다.
   결제 기능은 없습니다 — 구매·문의는 메일로 연결합니다.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var BOOKS = window.MOKOE_BOOKS || [];
  var shelf = document.getElementById('bookShelf');
  if (!shelf || !BOOKS.length) return;

  var MAIL = 'pjy53283683@gmail.com';
  var dots = document.getElementById('shelfDots');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ── 서재 그리기 ─────────────────────────────────────────────
     책장이 왼쪽으로 계속 흐릅니다(2026-12-07 목사님 지시).
     끊김 없이 이어지도록 목록을 두 벌 그립니다 — 두 번째 벌은 화면 읽기·탭 이동에서 뺍니다.
     움직임 줄이기(prefers-reduced-motion) 설정이면 한 벌만 그리고 손으로 넘기게 둡니다. */
  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function bookHTML(b, dup) {
    var cover = '<img src="' + esc(b.cover) + '" alt="‘' + esc(b.title) + '’ 표지" ' +
      'width="' + (b.coverW || 704) + '" height="' + (b.coverH || 1000) + '" loading="lazy" decoding="async">';
    return '' +
      '<a class="ibook"' + (dup ? ' aria-hidden="true" tabindex="-1"' : ' role="listitem"') +
        ' href="#book-' + esc(b.id) + '" data-book="' + esc(b.id) + '">' +
        '<span class="ib-cover">' + cover + '</span>' +
        '<span class="ib-body">' +
          '<span class="ib-t">' + esc(b.title) + '</span>' +
          '<span class="ib-s bk-badge is-' + esc(b.statusKind) + '">' + esc(b.status) + '</span>' +
        '</span>' +
      '</a>';
  }

  var setHTML = BOOKS.map(function (b) { return bookHTML(b, false); }).join('');
  shelf.innerHTML = setHTML + (REDUCE ? '' : BOOKS.map(function (b) { return bookHTML(b, true); }).join(''));

  /* 두 벌의 폭이 정확히 같아야 이음매가 보이지 않습니다. 한 바퀴 시간은 폭에 맞춰 정합니다. */
  (function flow() {
    var stage = shelf.parentNode;
    if (!stage || REDUCE) return;
    var half = shelf.scrollWidth / 2;
    if (!half) return;
    var speed = window.innerWidth <= 640 ? 34 : 46;      /* 1초에 흐르는 거리(px) */
    shelf.style.animationDuration = Math.max(18, Math.round(half / speed)) + 's';

    function pause() { shelf.classList.add('is-paused'); }
    function play() { shelf.classList.remove('is-paused'); }
    var timer = null;
    function playSoon() { clearTimeout(timer); timer = setTimeout(play, 900); }

    ['pointerenter', 'mouseenter', 'mouseover'].forEach(function (ev) {
      stage.addEventListener(ev, pause, { passive: true });
    });
    ['pointerleave', 'mouseleave'].forEach(function (ev) {
      stage.addEventListener(ev, playSoon, { passive: true });
    });
    stage.addEventListener('focusin', pause);
    stage.addEventListener('focusout', function () { playSoon(); });
    stage.addEventListener('touchstart', pause, { passive: true });
    stage.addEventListener('touchend', playSoon, { passive: true });
    stage.addEventListener('touchcancel', playSoon, { passive: true });
  })();

  if (dots) dots.innerHTML = '';

  var countEl = document.getElementById('bookCount');
  if (countEl) countEl.textContent = String(BOOKS.length);

  /* 표지가 없거나 깨지면 책판으로 대신한다 */
  Array.prototype.forEach.call(shelf.querySelectorAll('.ib-cover img'), function (img) {
    img.addEventListener('error', function () {
      var box = img.parentNode;
      box.className = 'ib-cover ib-board';
      box.innerHTML = '<span>' + esc(img.alt.replace(/[‘’]| 표지/g, '')) + '</span>';
    });
  });

  /* 흐르는 책장이라 아래 점 표시는 쓰지 않습니다. 화면 폭이 바뀌면 한 바퀴 시간만 다시 잡습니다. */
  window.addEventListener('resize', function () {
    if (REDUCE) return;
    var half = shelf.scrollWidth / 2;
    if (!half) return;
    var speed = window.innerWidth <= 640 ? 34 : 46;
    shelf.style.animationDuration = Math.max(18, Math.round(half / speed)) + 's';
  });

  /* ── 상세 모달 ─────────────────────────────────────────────── */
  var modal = document.createElement('div');
  modal.className = 'bk-modal';
  modal.id = 'bookModal';
  modal.hidden = true;
  modal.innerHTML =
    '<div class="bk-backdrop" data-close></div>' +
    '<div class="bk-modal-card" role="dialog" aria-modal="true" aria-labelledby="bkModalTitle" tabindex="-1">' +
      '<button class="bk-x" type="button" data-close aria-label="닫기">' +
        '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '</button>' +
      '<div class="bv-top">' +
        '<div class="bv-cover"><img alt="" width="704" height="1000"></div>' +
        '<div class="bv-copy">' +
          '<div class="bv-head">' +
            '<span class="bk-badge"></span>' +
            '<h3 class="bv-title" id="bkModalTitle"></h3>' +
            '<p class="bv-sub"></p>' +
            '<dl class="bv-facts">' +
              '<div><dt>쪽수</dt><dd data-f="pages"></dd></div>' +
              '<div><dt>판형</dt><dd data-f="format"></dd></div>' +
              '<div><dt>정가</dt><dd data-f="price"></dd></div>' +
            '</dl>' +
          '</div>' +
          '<div class="bv-rest">' +
            '<p class="bv-lead"></p>' +
            '<div class="bv-actions">' +
              '<a class="btn btn-gold btn-sm" data-mail href="#">책 구매·문의</a>' +
              '<span class="bv-note">메일로 문의하면 책 제목이 함께 전달됩니다.</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="bv-toc" hidden>' +
        '<p class="bv-toc-h"></p>' +
        '<ul class="bv-toc-list"></ul>' +
        '<p class="bv-toc-note"></p>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);

  var card = modal.querySelector('.bk-modal-card');
  var q = function (sel) { return modal.querySelector(sel); };
  var lastFocus = null;

  function open(id) {
    var b = null;
    for (var i = 0; i < BOOKS.length; i++) { if (BOOKS[i].id === id) { b = BOOKS[i]; break; } }
    if (!b) return;

    lastFocus = document.activeElement;

    var badge = q('.bv-head .bk-badge');
    badge.className = 'bk-badge is-' + b.statusKind;
    badge.textContent = b.status;

    q('.bv-title').textContent = b.title;
    var sub = q('.bv-sub');
    sub.textContent = b.subtitle || '';
    sub.hidden = !b.subtitle;

    q('[data-f="pages"]').textContent = b.pages || '—';
    q('[data-f="format"]').textContent = b.format || '—';
    var price = q('[data-f="price"]');
    price.textContent = b.price || '가격 미정';
    price.style.color = b.priceStrong ? '#F0DDB0' : '';

    q('.bv-lead').textContent = b.blurb || '';

    var img = q('.bv-cover img');
    img.src = b.cover;
    img.alt = '‘' + b.title + '’ 표지';
    img.width = b.coverW || 704;
    img.height = b.coverH || 1000;

    var mail = q('[data-mail]');
    mail.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('[도서 문의] ' + b.title) +
      '&body=' + encodeURIComponent('책: ' + b.title + '\n\n문의 내용: ');

    var toc = q('.bv-toc');
    if (b.toc && b.toc.length) {
      toc.hidden = false;
      q('.bv-toc-h').textContent = b.tocTitle || '차례';
      q('.bv-toc-list').innerHTML = b.toc.map(function (t) {
        return '<li><b>' + esc(t.k) + '</b><span>' + esc(t.t) + '</span></li>';
      }).join('');
      var note = q('.bv-toc-note');
      note.textContent = b.tocNote || '';
      note.hidden = !b.tocNote;
    } else {
      toc.hidden = true;
    }

    modal.hidden = false;
    document.body.classList.add('bk-lock');
    card.scrollTop = 0;
    if (history.replaceState) history.replaceState(null, '', '#book-' + b.id);
    card.focus();
  }

  function close(keepHash) {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('bk-lock');
    if (!keepHash && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  shelf.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('.ibook') : null;
    if (!a) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;   /* 새 탭으로 열 때는 링크 그대로 */
    e.preventDefault();
    open(a.getAttribute('data-book'));
  });

  modal.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-close]')) close();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
    if (e.key !== 'Tab' || modal.hidden) return;
    /* 모달 안에서 초점이 돌게 */
    var f = card.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* #book-<id>로 들어오면 바로 열기 */
  function fromHash() {
    var m = /^#book-(.+)$/.exec(location.hash || '');
    if (m) { open(decodeURIComponent(m[1])); return; }
    /* 주소에서 책 표시가 빠지면(뒤로 가기·다른 #으로 이동) 모달도 닫는다 */
    if (!modal.hidden) close(true);
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
