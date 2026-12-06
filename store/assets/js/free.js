/* 목회도구 스토어 — 무료 나눔
   free/materials.json 만 고치면 화면이 바뀝니다. (파일은 free/ 폴더에)
   자료가 3개보다 적으면 '준비 중' 카드로 채워 섹션이 비어 보이지 않게 합니다. */
(function () {
  'use strict';

  var grid = document.getElementById('freeGrid');
  if (!grid) return;

  /* ── 구독 조건 (2026-12-07 목사님 지시)
     모든 무료 나눔은 AI 목회 도구 채널 구독자에게 드립니다.
     받기 단추를 누르면 구독 안내 창이 먼저 열리고, '구독했습니다'를 누른 뒤에 받아집니다.
     한 번 구독을 확인한 기기에서는 다시 묻지 않습니다(localStorage). */
  var CHANNEL = 'https://www.youtube.com/@aichurchsystem?sub_confirmation=1';
  var SUBS_KEY = 'mokoe.free.subscribed.v1';
  try { var SUBSCRIBED = localStorage.getItem(SUBS_KEY) === '1'; } catch (e) { var SUBSCRIBED = false; }

  function gate(onPass) {
    if (SUBSCRIBED) { onPass(); return; }
    var wrap = document.createElement('div');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:210;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(8,7,4,.62);backdrop-filter:blur(3px)';
    wrap.innerHTML =
      '<div style="width:100%;max-width:430px;background:#16130D;border:1px solid rgba(201,169,109,.45);border-radius:18px;padding:24px 22px;box-shadow:0 40px 90px -40px #000">' +
        '<p style="font-size:11.5px;letter-spacing:.18em;color:#C9A96D;margin:0 0 8px">무료 나눔 조건</p>' +
        '<h3 style="font-family:var(--serif,serif);font-size:20px;color:#FBF5E6;margin:0 0 10px">AI 목회 도구 채널 구독</h3>' +
        '<p style="font-size:13.5px;line-height:1.7;color:rgba(239,231,214,.78);margin:0 0 6px">무료 자료는 <b style="color:#F1DFBB">AI 목회 도구</b> 유튜브 채널을 구독하신 목회자·교회에 나눕니다.</p>' +
        '<p style="font-size:13.5px;line-height:1.7;color:rgba(239,231,214,.78);margin:0 0 18px">아래 단추로 채널을 여시고 구독한 뒤, <b style="color:#F1DFBB">구독했습니다</b>를 눌러 주세요.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">' +
          '<button type="button" data-close style="padding:11px 16px;border-radius:10px;border:1px solid rgba(239,231,214,.22);background:transparent;color:rgba(239,231,214,.75);font-size:13px;cursor:pointer">닫기</button>' +
          '<a href="' + CHANNEL + '" target="_blank" rel="noopener" style="padding:11px 16px;border-radius:10px;border:1px solid rgba(201,169,109,.6);background:transparent;color:#E8D3A6;font-size:13px;text-decoration:none">채널 열기</a>' +
          '<button type="button" data-pass style="padding:11px 18px;border-radius:10px;border:0;background:linear-gradient(180deg,#E3C88C,#C9A96D);color:#241C0C;font-size:13.5px;font-weight:700;cursor:pointer">구독했습니다 · 받기</button>' +
        '</div>' +
      '</div>';
    function close() { document.removeEventListener('keydown', onKey); wrap.remove(); }
    function onKey(ev) { if (ev.key === 'Escape') close(); }
    wrap.addEventListener('click', function (ev) { if (ev.target === wrap || ev.target.closest('[data-close]')) close(); });
    wrap.querySelector('[data-pass]').addEventListener('click', function () {
      SUBSCRIBED = true;
      try { localStorage.setItem(SUBS_KEY, '1'); } catch (e) {}
      close(); onPass();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    var ch = wrap.querySelector('a'); if (ch) ch.focus();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function card(it) {
    var preview = it.placeholder
      ? '<div class="free-ph" aria-hidden="true"><span>준비 중</span></div>'
      : '<div class="free-img"><img src="' + esc(it.preview) + '" alt="' + esc(it.title) + ' 미리보기" loading="lazy" decoding="async"></div>';

    var meta = [it.format, it.size].filter(function (x) { return x && x !== '—'; }).join(' · ');
    var act;
    if (it.placeholder) {
      act = '<span class="free-soon">곧 올라갑니다</span>';
    } else if (it.file) {
      act = '<a class="btn btn-gold btn-sm free-btn" href="' + esc(it.file) + '" download data-gate="file">' + esc(it.cta || '내려받기') + '</a>';
    } else if (it.href) {
      act = '<a class="btn btn-gold btn-sm free-btn" href="' + esc(it.href) + '" target="_blank" rel="noopener" data-gate="link">' + esc(it.cta || '열어 보기') + '</a>';
    } else {
      act = '<span class="free-soon">곧 올라갑니다</span>';
    }

    return '<article class="card free-card' + (it.placeholder ? ' is-soon' : '') + '">' +
      preview +
      '<div class="free-body">' +
        '<h3 class="free-t">' + esc(it.title) + '</h3>' +
        '<p class="free-d">' + esc(it.desc) + '</p>' +
        (meta ? '<p class="free-meta">' + esc(meta) + (it.date ? ' · ' + esc(it.date) : '') + '</p>' : '') +
        '<div class="free-act">' + act + '</div>' +
      '</div>' +
    '</article>';
  }

  function placeholders(n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      out += card({ title: i === 0 ? '새 자료' : '무료 자료', desc: '준비 중 — 곧 올라갑니다.', placeholder: true });
    }
    return out;
  }

  /* 구독 조건 단추 가로채기 — 조건이 걸린 자료는 안내 창을 먼저 띄웁니다. */
  grid.addEventListener('click', function (ev) {
    var a = ev.target.closest('[data-gate]');
    if (!a || SUBSCRIBED) return;
    ev.preventDefault();
    var kind = a.getAttribute('data-gate');
    var href = a.getAttribute('href');
    gate(function () {
      if (kind === 'file') {
        var t = document.createElement('a');
        t.href = href; t.download = ''; document.body.appendChild(t); t.click(); t.remove();
      } else {
        window.open(href, '_blank', 'noopener');
      }
    });
  });

  function paint(items) {
    var list = (items || []).slice(0, 6);
    var html = list.map(card).join('');
    if (list.length < 3) html += placeholders(3 - list.length);
    grid.innerHTML = html;
  }

  fetch('free/materials.json', { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (data) {
      var intro = document.querySelector('[data-free-intro]');
      if (intro && data.intro) intro.textContent = data.intro;
      paint(data.items);
    })
    .catch(function () {
      grid.innerHTML = placeholders(3);
    });
})();
