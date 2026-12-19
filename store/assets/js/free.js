/* 목회도구 스토어 — 무료 나눔 (2026-12-14 코드 방식)
   ────────────────────────────────────────────────────────────────
   · 무료 나눔은 「AI 목회 도구」 유튜브 구독·좋아요가 조건입니다.
   · 자료 가운데 코드로 여는 것(code:true)은 코드를 받은 사람만 받습니다.
       목록 → 맨 아래 코드 칸 → 코드 확인 → 신청 네 칸(목사 이름·교단·교회 주소·전화번호)
       → 유튜브 구독·좋아요 안내 → 자료 열기
   · 코드가 맞는지, 이미 쓰였는지는 서버(Apps Script)가 판정합니다. 화면에는 코드 목록이 없습니다.
   · free/materials.json 만 고치면 목록이 바뀝니다. (파일은 free/ 폴더에)
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var grid = document.getElementById('freeGrid');
  if (!grid) return;

  var API = (window.MJ_STORE && window.MJ_STORE.verifyEndpoint) || '';
  /* 무료 나눔 코드 서버가 아직 열리지 않았을 때(주소가 없거나 응답 모양이 다를 때) 보여 줄 안내 */
  var CODE_OFF = '지금은 무료 나눔 코드 확인이 열려 있지 않습니다. 받으신 코드를 pjy53283683@gmail.com 으로 보내 주시면 확인해 드립니다.';
  var CHANNEL = 'https://www.youtube.com/@aichurchsystem?sub_confirmation=1';
  var SUBS_KEY = 'mokoe.free.subscribed.v1';      /* 구독·좋아요 확인을 마친 기기 */
  var HAVE_KEY = 'mokoe.free.redeemed.v1';        /* 코드로 받은 자료 (다시 열기용) */

  var SUBSCRIBED = read(SUBS_KEY) === '1';

  function read(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function readJSON(k) { try { return JSON.parse(read(k) || 'null'); } catch (e) { return null; } }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ── 서버 ── */
  function api(payload) {
    if (!API) return Promise.reject({ message: CODE_OFF });
    payload = Object.assign({}, payload);
    return fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); });
  }

  /* ── 유튜브 구독·좋아요 안내 (2026-12-07 목사님 지시, 2026-12-14 좋아요 한 줄 추가) ── */
  function gate(onPass) {
    if (SUBSCRIBED) { onPass(); return; }
    var wrap = document.createElement('div');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', '무료 나눔 조건');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:210;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(8,7,4,.62);backdrop-filter:blur(3px)';
    wrap.innerHTML =
      '<div style="width:100%;max-width:430px;background:#16130D;border:1px solid rgba(201,169,109,.45);border-radius:18px;padding:24px 22px;box-shadow:0 40px 90px -40px #000">' +
        '<p style="font-size:11.5px;letter-spacing:.18em;color:#C9A96D;margin:0 0 8px">무료 나눔 조건</p>' +
        '<h3 style="font-family:var(--serif,serif);font-size:20px;color:#FBF5E6;margin:0 0 10px">AI 목회 도구 채널 구독</h3>' +
        '<p style="font-size:13.5px;line-height:1.7;color:rgba(239,231,214,.78);margin:0 0 6px">무료 자료는 <b style="color:#F1DFBB">AI 목회 도구</b> 유튜브 채널을 구독하신 목회자·교회에 나눕니다.</p>' +
        '<p style="font-size:13.5px;line-height:1.7;color:rgba(239,231,214,.78);margin:0 0 18px">아래 단추로 채널을 여시고 <b style="color:#F1DFBB">구독</b>과 <b style="color:#F1DFBB">영상마다 좋아요</b>를 누르신 뒤, <b style="color:#F1DFBB">구독·좋아요 했습니다</b>를 눌러 주세요.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">' +
          '<button type="button" data-close style="padding:11px 16px;border-radius:10px;border:1px solid rgba(239,231,214,.22);background:transparent;color:rgba(239,231,214,.75);font-size:13px;cursor:pointer">닫기</button>' +
          '<a href="' + CHANNEL + '" target="_blank" rel="noopener" style="padding:11px 16px;border-radius:10px;border:1px solid rgba(201,169,109,.6);background:transparent;color:#E8D3A6;font-size:13px;text-decoration:none">채널 열기</a>' +
          '<button type="button" data-pass style="padding:11px 18px;border-radius:10px;border:0;background:linear-gradient(180deg,#E3C88C,#C9A96D);color:#241C0C;font-size:13.5px;font-weight:700;cursor:pointer">구독·좋아요 했습니다</button>' +
        '</div>' +
      '</div>';
    function close() { document.removeEventListener('keydown', onKey); wrap.remove(); }
    function onKey(ev) { if (ev.key === 'Escape') close(); }
    wrap.addEventListener('click', function (ev) { if (ev.target === wrap || ev.target.closest('[data-close]')) close(); });
    wrap.querySelector('[data-pass]').addEventListener('click', function () {
      SUBSCRIBED = true;
      write(SUBS_KEY, '1');
      close(); onPass();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    var ch = wrap.querySelector('a'); if (ch) ch.focus();
  }

  /* ── 자료 열기 / 받기 ── */
  function openMaterial(m) {
    if (!m) return;
    if (m.file) {
      var t = document.createElement('a');
      t.href = m.file; t.download = ''; t.rel = 'noopener';
      document.body.appendChild(t); t.click(); t.remove();
      return;
    }
    if (m.href) {
      var w = window.open(m.href, '_blank', 'noopener');
      if (!w) location.href = m.href;     /* 팝업이 막히면 같은 창에서 */
    }
  }

  function linkHTML(m, cls) {
    var label = esc(m.cta || '열어 보기');
    if (m.file) return '<a class="' + cls + '" href="' + esc(m.file) + '" download>' + label + '</a>';
    return '<a class="' + cls + '" href="' + esc(m.href || '#') + '" target="_blank" rel="noopener">' + label + '</a>';
  }

  /* ── 카드 ── */
  function card(it) {
    var preview = it.placeholder
      ? '<div class="free-ph" aria-hidden="true"><span>준비 중</span></div>'
      : '<div class="free-img"><img src="' + esc(it.preview) + '" alt="' + esc(it.title) + ' 미리보기" loading="lazy" decoding="async"></div>';

    var meta = [it.format, it.size].filter(function (x) { return x && x !== '—'; }).join(' · ');
    var act;
    if (it.placeholder) {
      act = '<span class="free-soon">곧 올라갑니다</span>';
    } else if (it.code) {
      act = '<button type="button" class="btn btn-gold btn-sm free-btn" data-code="1">코드 넣고 받기</button>';
    } else if (it.file) {
      act = '<a class="btn btn-gold btn-sm free-btn" href="' + esc(it.file) + '" download data-gate="file">' + esc(it.cta || '내려받기') + '</a>'
          + (it.sample ? '<a class="free-sub" href="' + esc(it.sample) + '" target="_blank" rel="noopener" data-gate="link">예시 보기</a>' : '')
          + (it.pack ? '<a class="free-sub" href="' + esc(it.pack) + '" download data-gate="file">전체 묶음(ZIP) 내려받기</a>' : '');
    } else if (it.href) {
      act = '<a class="btn btn-gold btn-sm free-btn" href="' + esc(it.href) + '" target="_blank" rel="noopener" data-gate="link">' + esc(it.cta || '열어 보기') + '</a>';
    } else {
      act = '<span class="free-soon">곧 올라갑니다</span>';
    }

    var tag = it.code ? '<span class="free-tag">코드 필요</span>' : '';
    return '<article class="card free-card' + (it.placeholder ? ' is-soon' : '') + '">' +
      preview +
      '<div class="free-body">' +
        '<div class="free-trow"><h3 class="free-t">' + esc(it.title) + '</h3>' + tag + '</div>' +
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

  /* ── 조건 단추 가로채기 (코드가 아닌 자료는 구독 안내를 먼저 띄웁니다) ── */
  grid.addEventListener('click', function (ev) {
    var codeBtn = ev.target.closest('[data-code]');
    if (codeBtn) {
      ev.preventDefault();
      var panel = document.getElementById('freeCode');
      if (!panel) return;
      panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      panel.classList.add('is-call');
      setTimeout(function () { panel.classList.remove('is-call'); }, 1600);
      var input = document.getElementById('fcCode');
      if (input) setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }, 380);
      return;
    }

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
    var list = (items || []).slice(0, 8);
    var html = list.map(card).join('');
    if (list.length < 3) html += placeholders(3 - list.length);
    grid.innerHTML = html;
  }

  /* ════════════════════════════════════════════════════════════
     코드 칸 (무료 나눔 목록 아래)
     ════════════════════════════════════════════════════════════ */
  var step1 = document.getElementById('fcStep1');
  var form = document.getElementById('fcForm');
  var msg = document.getElementById('fcMsg');
  var formMsg = document.getElementById('fcFormMsg');
  var checkBtn = document.getElementById('fcCheck');
  var getBtn = document.getElementById('fcGet');
  var codeInput = document.getElementById('fcCode');
  var haveBox = document.getElementById('fcHave');
  var pendingCode = '';

  function say(el, text, bad) {
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('is-bad', !!bad);
    el.classList.toggle('is-on', !!text);
  }

  function markField(name, bad) {
    var box = form && form.querySelector('[data-f="' + name + '"]');
    if (box) box.classList.toggle('is-bad', !!bad);
  }

  function setHeading(txt) {
    var h = document.querySelector('#freeCode .fc-t');
    if (h) h.textContent = txt;
  }

  function showForm(title, code) {
    pendingCode = code;
    setHeading('받으실 분 정보를 적어 주세요');
    var t = document.getElementById('fcTitle');
    if (t) t.textContent = title || '자료';
    if (step1) step1.hidden = true;
    if (form) form.hidden = false;
    var first = document.getElementById('fcPastor');
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) {} }
  }

  function backToCode(text) {
    pendingCode = '';
    setHeading('받으신 코드를 넣어 주세요');
    if (form) form.hidden = true;
    if (step1) step1.hidden = false;
    say(formMsg, '', false);
    say(msg, text || '', !!text);
  }

  /* 이미 받은 자료 — 코드는 이미 썼으므로 이 화면에서 다시 엽니다 */
  function renderHave(fresh) {
    var m = readJSON(HAVE_KEY);
    if (!haveBox) return;
    if (!m || !m.title) { haveBox.hidden = true; return; }
    var k = document.getElementById('fcHaveK');
    if (k) k.textContent = fresh ? '확인되었습니다' : '이미 받으신 자료';
    var t = document.getElementById('fcHaveTitle');
    if (t) t.textContent = m.title;
    var p = document.getElementById('fcHaveNote');
    if (p) p.textContent = fresh
      ? '코드는 쓰셨습니다. 이 화면에서 언제든 다시 열 수 있습니다.'
      : '받으실 때 쓴 코드는 다시 쓰지 못합니다. 자료는 이 화면에서 열 수 있습니다.';
    var box = document.getElementById('fcHaveLink');
    if (box) box.innerHTML = linkHTML(m, 'btn btn-gold');
    var when = document.getElementById('fcHaveWhen');
    if (when) when.textContent = (m.at ? m.at + ' · ' : '') + (m.code ? '코드 ' + m.code : '');
    haveBox.hidden = false;
  }

  if (codeInput) {
    codeInput.addEventListener('input', function () {
      say(msg, '', false);
      codeInput.classList.remove('is-bad');
    });
    codeInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); confirm_(); }
    });
  }

  var CODE_REASON = { used: 1, none: 1, format: 1, expired: 1, product: 1 };
  function codeSay(res, fallback) {
    if (res && res.valid === false && res.reason && CODE_REASON[res.reason]) return res.message || fallback;
    return CODE_OFF;
  }

  function confirm_() {
    if (!codeInput) return;
    var code = codeInput.value.trim();
    if (!code) {
      codeInput.classList.add('is-bad');
      say(msg, '코드를 넣어 주세요.', true);
      codeInput.focus();
      return;
    }
    if (checkBtn) { checkBtn.disabled = true; checkBtn.textContent = '확인 중…'; }
    say(msg, '', false);
    api({ action: 'freeCheck', code: code }).then(function (res) {
      if (res && res.valid) {
        showForm(res.title, res.code || code);
      } else {
        codeInput.classList.add('is-bad');
        say(msg, codeSay(res, '코드를 확인하지 못했습니다.'), true);
      }
    }).catch(function (err) {
      say(msg, (err && err.message) || '지금은 확인하지 못했습니다. 잠시 뒤 다시 눌러 주세요.', true);
    }).then(function () {
      if (checkBtn) { checkBtn.disabled = false; checkBtn.textContent = '코드 확인'; }
    });
  }

  if (checkBtn) checkBtn.addEventListener('click', confirm_);

  /* ── 신청 네 칸 ── */
  var phoneEl = document.getElementById('fcPhone');
  if (phoneEl) {
    phoneEl.addEventListener('input', function () {
      var d = phoneEl.value.replace(/[^0-9]/g, '').slice(0, 11);
      var out = d;
      if (d.length > 7) out = d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
      else if (d.length > 3) out = d.slice(0, 3) + '-' + d.slice(3);
      phoneEl.value = out;
      markField('phone', false);
    });
  }
  ['fcPastor', 'fcDenom', 'fcAddr'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', function () {
      markField(el.getAttribute('name'), false);
      say(formMsg, '', false);
    });
  });

  function val(name) {
    var el = form && form.querySelector('[name="' + name + '"]');
    return el ? el.value.trim() : '';
  }

  if (form) form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    say(formMsg, '', false);

    var checks = [
      ['pastor', val('pastor').length >= 2],
      ['denomination', val('denomination').length >= 2],
      ['address', val('address').length >= 5],
      ['phone', val('phone').replace(/[^0-9]/g, '').length >= 9]
    ];
    var bad = null;
    checks.forEach(function (c) {
      markField(c[0], !c[1]);
      if (!c[1] && !bad) bad = c[0];
    });
    if (bad) {
      say(formMsg, {
        pastor: '목사님 성함을 적어 주세요.',
        denomination: '교단을 적어 주세요.',
        address: '교회 주소를 적어 주세요.',
        phone: '전화번호를 다시 확인해 주세요.'
      }[bad], true);
      var el = form.querySelector('[data-f="' + bad + '"] input');
      if (el) el.focus();
      return;
    }

    if (getBtn) { getBtn.disabled = true; getBtn.textContent = '받는 중…'; }
    api({
      action: 'freeRedeem',
      code: pendingCode,
      pastor: val('pastor'),
      denomination: val('denomination'),
      address: val('address'),
      phone: val('phone')
    }).then(function (res) {
      if (!res || !res.valid) {
        if (res && (res.reason === 'used' || res.reason === 'none' || res.reason === 'format')) {
          backToCode((res && res.message) || '코드를 다시 확인해 주세요.');
        } else {
          say(formMsg, codeSay(res, '받지 못했습니다. 잠시 뒤 다시 눌러 주세요.'), true);
        }
        return;
      }

      var m = { title: res.title, href: res.href || '', file: res.file || '', cta: res.cta || '열어 보기', code: res.code, at: todayText() };
      write(HAVE_KEY, JSON.stringify(m));

      /* ① 코드 확인·신청 끝 → ② 유튜브 구독·좋아요 안내 → ③ 자료 열기 */
      gate(function () { openMaterial(m); });

      if (form) form.hidden = true;
      if (step1) step1.hidden = false;      /* 다음 코드를 넣을 수 있게 그대로 둡니다 */
      if (codeInput) { codeInput.value = ''; codeInput.classList.remove('is-bad'); }
      setHeading('받으신 코드를 넣어 주세요');
      pendingCode = '';
      renderHave(true);
      if (haveBox) haveBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }).catch(function (err) {
      say(formMsg, (err && err.message) || '지금은 받지 못했습니다. 잠시 뒤 다시 눌러 주세요.', true);
    }).then(function () {
      if (getBtn) { getBtn.disabled = false; getBtn.textContent = '확인하고 받기'; }
    });
  });

  function todayText() {
    var d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  renderHave();

  /* ── 목록 ── */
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
