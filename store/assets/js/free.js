/* 목회도구 스토어 — 무료 나눔
   free/materials.json 만 고치면 화면이 바뀝니다. (파일은 free/ 폴더에)
   자료가 3개보다 적으면 '준비 중' 카드로 채워 섹션이 비어 보이지 않게 합니다. */
(function () {
  'use strict';

  var grid = document.getElementById('freeGrid');
  if (!grid) return;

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
      act = '<a class="btn btn-gold btn-sm free-btn" href="' + esc(it.file) + '" download>' + esc(it.cta || '내려받기') + '</a>';
    } else if (it.href) {
      act = '<a class="btn btn-gold btn-sm free-btn" href="' + esc(it.href) + '" target="_blank" rel="noopener">' + esc(it.cta || '열어 보기') + '</a>';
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
