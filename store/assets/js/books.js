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

  /* ── 서재 그리기 ───────────────────────────────────────────── */
  shelf.innerHTML = BOOKS.map(function (b) {
    var cover = '<img src="' + esc(b.cover) + '" alt="‘' + esc(b.title) + '’ 표지" ' +
      'width="' + (b.coverW || 704) + '" height="' + (b.coverH || 1000) + '" loading="lazy" decoding="async">';
    return '' +
      '<a class="ibook" href="#book-' + esc(b.id) + '" data-book="' + esc(b.id) + '" role="listitem">' +
        '<span class="ib-cover">' + cover + '</span>' +
        '<span class="ib-body">' +
          '<span class="ib-t">' + esc(b.title) + '</span>' +
          '<span class="ib-s bk-badge is-' + esc(b.statusKind) + '">' + esc(b.status) + '</span>' +
        '</span>' +
      '</a>';
  }).join('');

  if (dots) {
    dots.innerHTML = BOOKS.map(function (b, i) {
      return '<span class="shelf-dot' + (i === 0 ? ' is-on' : '') + '"></span>';
    }).join('');
  }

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

  /* 옆으로 넘길 때 점 표시 따라가기 */
  var dotEls = dots ? Array.prototype.slice.call(dots.children) : [];
  function syncDots() {
    if (!dotEls.length) return;
    var w = shelf.scrollWidth - shelf.clientWidth;
    if (w <= 2) { dotEls.forEach(function (d, i) { d.classList.toggle('is-on', i === 0); }); return; }
    var step = shelf.scrollWidth / BOOKS.length;
    var idx = Math.min(BOOKS.length - 1, Math.round(shelf.scrollLeft / step));
    dotEls.forEach(function (d, i) { d.classList.toggle('is-on', i === idx); });
  }
  shelf.addEventListener('scroll', syncDots, { passive: true });
  window.addEventListener('resize', syncDots);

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
  syncDots();
})();
