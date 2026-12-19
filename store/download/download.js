/* 목회 스토어 — 다운로드 페이지 (2026-12-16)
   ────────────────────────────────────────────────────────────────
   · 라이선스 코드를 넣으면 그 프로그램 카드의 내려받기 단추가 열립니다.
   · 열린 프로그램은 이 기기의 localStorage(mokoe.download.v1)에 남아
     다시 와도 그대로 열려 있습니다. (기기별 저장 — 비밀번호가 아닙니다)
   · 코드 확인은 지금 codes.js 의 시험용 목록을 읽습니다.
     pg-config.js 의 confirmEndpoint 가 채워지면 서버 확인으로 바뀝니다 (verifyCode 참고).
   · 주소 끝의 ?code=GV-DIR-XXXX 로 들어오면 그 코드를 바로 확인합니다.
     (카드 결제는 이 코드를 거치지 않습니다 — 승인 서버가 주는 1회용 주소(/download/…)로 바로 내려받습니다.
      무통장 입금처럼 사람이 확인해 코드를 발급하는 경우에 쓰는 길입니다.)
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var STORE_KEY = 'mokoe.download.v1';
  var CODES = window.MJ_DOWNLOAD_CODES || {};
  var PG = window.MJ_PG || {};
  var ENDPOINT = (window.MJ_STORE && window.MJ_STORE.verifyEndpoint) || '';

  var form = document.getElementById('codeForm');
  var input = document.getElementById('licenseCode');
  var msg = document.getElementById('codeMsg');
  var have = document.getElementById('codeHave');
  var haveList = document.getElementById('codeHaveList');
  var countEl = document.getElementById('dlCount');
  var cards = [].slice.call(document.querySelectorAll('.dl-card[data-key]'));

  if (!form || !input || !cards.length) return;

  /* 내려받기 주소는 data-href 에 두었다가, 코드로 열린 카드에만 href 로 붙입니다.
     잠긴 카드의 단추를 눌러도 파일이 바로 받아지지 않게 하려는 것입니다. */
  cards.forEach(function (card) {
    var btn = card.querySelector('.dl-btn');
    if (btn && btn.getAttribute('data-href')) btn.setAttribute('data-file', btn.getAttribute('data-href'));
  });

  function byKey(key) {
    for (var i = 0; i < cards.length; i++) if (cards[i].getAttribute('data-key') === key) return cards[i];
    return null;
  }
  function nameOf(key) {
    var c = byKey(key);
    return c ? c.getAttribute('data-name') : key;
  }

  /* ── 저장 ── */
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (raw && typeof raw === 'object' && raw.unlocked && typeof raw.unlocked === 'object') return raw;
    } catch (e) { /* 무시 */ }
    return { unlocked: {} };
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 무시 */ }
  }
  var state = load();

  /* ── 코드 다듬기: 대문자, 공백·하이픈은 달라도 같은 코드로 본다 ── */
  function squash(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  function findStub(code) {
    var q = squash(code);
    if (!q) return null;
    for (var k in CODES) {
      if (!Object.prototype.hasOwnProperty.call(CODES, k)) continue;
      if (squash(k) === q) return { code: k, product: CODES[k].product };
    }
    return null;
  }

  /* 서버 확인 자리 — 지금은 늘 null(스텁 사용).
     pg-config.js 의 confirmEndpoint 가 채워지면 아래 주석을 살립니다.
     ────────────────────────────────────────────────────────────────
     function verifyOnServer(code) {
       var url = (window.MJ_PG || {}).confirmEndpoint;
       if (!url) return Promise.resolve(null);
       return fetch(url, {
         method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
         body: JSON.stringify({ action: 'download-code', code: code })
       }).then(function (r) { return r.json(); }).then(function (j) {
         if (j && j.ok && j.product) return { code: j.code || code, product: j.product };
         return null;
       }).catch(function () { return null; });
     }
     ──────────────────────────────────────────────────────────────── */
  function verifyOnServer() { return Promise.resolve(null); }

  /* ── 화면 그리기 ── */
  function render() {
    var opened = 0;
    cards.forEach(function (card) {
      var key = card.getAttribute('data-key');
      var isOpen = !!state.unlocked[key];
      if (isOpen) opened++;

      card.classList.toggle('is-open', isOpen);
      var stateEl = card.querySelector('.dl-state');
      if (stateEl) stateEl.innerHTML = isOpen
        ? '<svg class="ic-ok" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 12.5 9.5 17.5 19.5 6.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>받을 수 있음'
        : '<svg class="ic-lock" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.6" stroke="currentColor" stroke-width="1.8"/><path d="M8.4 10.5V8a3.6 3.6 0 0 1 7.2 0v2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>코드 필요';

      var btn = card.querySelector('.dl-btn');
      if (btn) {
        btn.classList.toggle('dl-btn--open', isOpen);
        btn.classList.toggle('dl-btn--lock', !isOpen);
        btn.setAttribute('aria-disabled', isOpen ? 'false' : 'true');
        btn.setAttribute('tabindex', isOpen ? '0' : '-1');
        if (isOpen) btn.setAttribute('href', btn.getAttribute('data-file') || '');
        else btn.removeAttribute('href');
        var label = btn.querySelector('[data-label]');
        if (label) label.textContent = isOpen ? '지금 내려받기' : '라이선스 코드를 넣으면 열립니다';
      }
      var hint = card.querySelector('.dl-hint');
      if (hint) hint.textContent = isOpen
        ? '압축을 푼 뒤 「설치안내.txt」를 먼저 열어 보세요. 코드 ' + maskCode(state.unlocked[key].code)
        : '받으신 코드를 넣으면 이 카드의 내려받기 단추가 열립니다.';
    });

    if (countEl) countEl.innerHTML = '일곱 개 · <b>받은 프로그램 ' + opened + ' / ' + cards.length + '</b>';

    /* 열린 프로그램 목록 */
    if (haveList) {
      haveList.innerHTML = '';
      Object.keys(state.unlocked).forEach(function (key) {
        if (!byKey(key)) return;
        var li = document.createElement('li');
        li.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 12.5 9.5 17.5 19.5 6.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '<a href="#' + key + '">' + esc(nameOf(key)) + '</a>' +
          '<button type="button" data-remove="' + key + '" aria-label="' + esc(nameOf(key)) + ' 열림 기록 지우기">×</button>';
        haveList.appendChild(li);
      });
    }
    if (have) have.hidden = !Object.keys(state.unlocked).length;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function maskCode(c) {
    c = String(c || '');
    var p = c.split('-');
    return p.length === 3 ? (p[0] + '-' + p[1] + '-••••') : c;
  }

  function say(text, kind) {
    if (!msg) return;
    msg.textContent = text;
    msg.className = 'dl-msg' + (kind ? ' is-' + kind : '');
  }

  /* ── 코드 확인 ── */
  function applyUnlock(code, product) {
    var card = byKey(product);
    if (!card) return false;
    state.unlocked[product] = { code: code, at: Date.now() };
    save();
    render();
    card.classList.remove('is-pulse');
    void card.offsetWidth;
    card.classList.add('is-pulse');
    try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    say('코드가 확인되었습니다. ‘' + nameOf(product) + '’ 카드의 내려받기 단추가 열렸습니다.', 'ok');
    return true;
  }

  /* ── 주문번호로 받기 (2026-12-18 추가) ──
     입금이 확인된 주문(paid·issued)이면 주문번호만으로 그 상품 카드가 열립니다.
     Apps Script downloadOpen 이 주문번호를 보고 열림 여부와 상품 키만 돌려줍니다. */
  function isOrderNo(v) { return /^GV-\d{8}-\d{3}$/.test(String(v || '').trim().toUpperCase()); }

  function openByOrder(no) {
    if (!ENDPOINT) return Promise.resolve(null);
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'downloadOpen', no: String(no || '').trim().toUpperCase() })
    }).then(function (r) { return r.json(); }).catch(function () { return null; });
  }

  function verifyCode(raw) {
    var code = String(raw || '').trim().toUpperCase();
    if (!squash(code)) {
      say('라이선스 코드나 주문번호를 넣어 주세요.', 'bad');
      input.focus();
      return Promise.resolve(false);
    }
    if (isOrderNo(code)) {
      say('주문번호를 확인하고 있습니다…', '');
      return openByOrder(code).then(function (res) {
        if (res && res.ok && res.open && res.key) {
          if (!byKey(res.key)) {
            say('이 주문의 상품을 이 화면에서 찾지 못했습니다. 문의해 주세요.', 'bad');
            return false;
          }
          if (state.unlocked[res.key]) {
            say('이미 열려 있는 프로그램입니다. ‘' + nameOf(res.key) + '’ 카드에서 바로 내려받으실 수 있습니다.', 'ok');
            var c0 = byKey(res.key);
            if (c0) { try { c0.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
            return true;
          }
          return applyUnlock('주문 ' + code, res.key);
        }
        if (res && res.ok && !res.open) {
          say(res.message || '아직 입금 확인 전입니다. 입금이 확인된 뒤에 열립니다.', 'bad');
          return false;
        }
        if (res && res.code === 'not_found') {
          say('주문번호를 찾지 못했습니다. 주문번호를 다시 확인해 주세요.', 'bad');
          return false;
        }
        say('지금은 주문번호 확인이 닿지 않습니다. 잠시 뒤 다시 해 주세요.', 'bad');
        return false;
      });
    }
    return verifyOnServer(code).then(function (hit) {
      if (!hit) hit = findStub(code);
      if (!hit) {
        say('코드가 맞지 않습니다. 문자·메일로 받으신 코드를 다시 확인해 주세요.', 'bad');
        return false;
      }
      if (state.unlocked[hit.product]) {
        say('이미 열려 있는 프로그램입니다. ‘' + nameOf(hit.product) + '’ 카드에서 바로 내려받으실 수 있습니다.', 'ok');
        var c0 = byKey(hit.product);
        if (c0) { try { c0.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
        return true;
      }
      return applyUnlock(hit.code, hit.product);
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    verifyCode(input.value).then(function (ok) {
      if (ok) input.value = '';
    });
  });

  /* 코드 입력칸: 소문자로 쳐도 대문자로 보이게 (CSS text-transform 과 함께) */
  input.addEventListener('input', function () {
    var s = input.selectionStart, v = input.value.toUpperCase();
    if (v !== input.value) { input.value = v; try { input.setSelectionRange(s, s); } catch (e) {} }
  });

  /* 잠긴 카드의 단추를 누르면 코드 칸으로 안내 */
  cards.forEach(function (card) {
    var btn = card.querySelector('.dl-btn');
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      var key = card.getAttribute('data-key');
      if (state.unlocked[key]) {
        var hint = card.querySelector('.dl-hint');
        if (hint) hint.textContent = '내려받기를 시작했습니다. 압축을 푼 뒤 「설치안내.txt」를 먼저 열어 보세요.';
        return; /* 진짜 내려받기 — href 가 붙어 있다 */
      }
      e.preventDefault();
      say('먼저 라이선스 코드를 넣어 주세요. 코드를 넣으면 이 카드의 내려받기 단추가 열립니다.', 'bad');
      try { document.getElementById('code').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {}
      setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (err) {} }, 350);
    });
  });

  /* 열린 목록에서 하나 지우기 */
  if (haveList) {
    haveList.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-remove]') : null;
      if (!b) return;
      var key = b.getAttribute('data-remove');
      delete state.unlocked[key];
      save();
      render();
      say('‘' + nameOf(key) + '’ 열림 기록을 지웠습니다.', '');
    });
  }

  /* ── 주소의 ?code= 로 들어오면 바로 확인 ── */
  var q = '', qOrder = '';
  try {
    var qs = new URLSearchParams(location.search);
    q = qs.get('code') || '';
    qOrder = qs.get('order') || '';
  } catch (e) { q = ''; qOrder = ''; }
  render();
  if (q || qOrder) {
    var auto = q || qOrder;
    input.value = auto.toUpperCase();
    verifyCode(auto).then(function () {
      /* 주소에 코드·주문번호가 남지 않게 */
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
      input.value = '';
    });
  } else {
    /* 열려 있는 카드가 있으면 안내 한 줄 */
    var n = Object.keys(state.unlocked).length;
    if (n) say('이 기기에서 여신 프로그램 ' + n + '개가 아래에 열려 있습니다.', 'ok');
  }

  /* 형제 스크립트·테스트에서 쓸 수 있게 */
  window.MJDownload = {
    verify: verifyCode,
    reset: function () { state = { unlocked: {} }; save(); render(); say('이 기기의 열림 기록을 모두 지웠습니다.', ''); },
    state: function () { return state; }
  };
})();
