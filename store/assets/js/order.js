/* 목회도구 스토어 — 주문서
   시안: 실제 전송은 하지 않는다. 금액 계산·검증·동의 확인·접수 확인 화면까지만.
   금액은 정가에서 할인이 차례로 빠지는 사다리로 계산한다.
     33만 → (구독자 확인 −10만) → 23만 → (미자립 코드 −10만) → 13만
   구독자 할인은 verify.html에서 확인된 경우에만 잡는다.
   미자립·개척 교회 할인은 담임 목사님이 발급한 코드를 서버(Apps Script)에서 확인해야만 잡힌다.
   브라우저에는 코드 목록도 규칙도 두지 않는다. */
(function () {
  'use strict';

  var form = document.getElementById('orderForm');
  if (!form) return;

  /* 확정 가격 (2026-12-03 목사님 결정, 2026-12-04 사다리로 표시) — 서버(Code.gs)와 같은 값이어야 합니다 */
  var CATALOG = {
    '교회 인명부': { base: 330000, sub: 100000, self: 100000, selfLabel: '미자립·개척 교회 할인 −10만 원' },
    '성경 1년 1독': { base: 530000, sub: 100000, self: 100000, selfLabel: '미자립·개척 교회 할인 −10만 원' }
  };
  var VKEY = 'mjv_sub';
  var ENDPOINT = (window.MJ_STORE && window.MJ_STORE.verifyEndpoint) || '';   /* assets/js/config.js 한 곳에서 정합니다 */

  /* ── 입금 계좌 ──
     계좌·예금주는 assets/js/config.js 한 곳(window.MJ_STORE.account)에서만 나온다.
     사업자 통장으로 바뀌면 config.js의 account 세 값만 고치면 이 화면과 접수 확인이 함께 따라온다. */
  var ACCT = (window.MJ_STORE && window.MJ_STORE.account) || null;
  function acctText() {
    return ACCT && ACCT.no ? ACCT.bank + ' ' + ACCT.no + ' (예금주 ' + ACCT.holder + ')' : '';
  }
  function paintAccount() {
    var box = document.getElementById('payAcct');
    if (!box || !ACCT || !ACCT.no) return;
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v || ''; };
    set('acctBank', ACCT.bank);
    set('acctNo', ACCT.no);
    set('acctHolder', ACCT.holder);
    box.hidden = false;
  }

  var money = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; };
  var $ = function (s) { return form.querySelector(s) || document.querySelector(s); };
  var val = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
  var digits = function (s) { return (s || '').replace(/[^0-9]/g, ''); };

  /* ── 구독자 확인 상태 ── */
  function subState() {
    try {
      var v = JSON.parse(localStorage.getItem(VKEY) || 'null');
      return (v && v.status) || 'before';
    } catch (e) { return 'before'; }
  }
  var VLABEL = { before: '확인 전', pending: '확인 중', ok: '확인됨', none: '명단에 없음' };
  var VTEXT = {
    before: '구독자 확인을 받으면 10만 원이 빠집니다. 확인 전에는 정가로 접수됩니다.',
    pending: '구독 확인을 요청해 두었습니다. 확인이 끝나면 10만 원이 자동으로 적용됩니다. 지금은 정가로 접수됩니다.',
    ok: '구독자로 확인되었습니다. 10만 원 할인이 자동 적용되었습니다.',
    none: '명단에서 구독 기록을 찾지 못했습니다. 정가 33만 원으로 진행하시거나 담당에게 문의해 주세요.'
  };

  function renderVerify() {
    var st = subState();
    var strip = document.getElementById('vStrip');
    if (strip) strip.setAttribute('data-state', st);
    var chip = document.getElementById('sChip');
    if (chip) chip.textContent = VLABEL[st] || VLABEL.before;
    var msg = document.getElementById('sVerifyMsg');
    if (msg) msg.textContent = VTEXT[st] || VTEXT.before;
    var box = document.getElementById('f-suboff');
    if (box) {
      var on = st === 'ok';
      box.disabled = !on;
      box.checked = on;                    /* 확인된 경우에만 자동 적용 */
      var note = document.getElementById('f-suboff-note');
      if (note) note.textContent = on ? '확인된 할인입니다' : '구독자로 확인된 경우에만 선택됩니다';
    }
  }

  /* ── 미자립·개척 교회 할인 코드 ──
     코드가 맞는지는 서버만 판단합니다. 화면은 서버가 돌려준 결과만 보여 줍니다.
     확인된 코드로 할인이 바뀔 때마다 다시 계산합니다. */
  var coupon = { state: 'empty', code: '', church: '', expires: '' };
  var CTEXT = {
    empty: '미자립·개척 교회는 담임 목사님이 직접 확인해 드리는 할인 코드로 10만 원을 더 깎아 드립니다. 코드는 사무실로 문의해 주세요.',
    checking: '코드를 확인하고 있습니다…',
    ok: '',
    none: '코드가 맞지 않습니다. 번호를 다시 확인해 주세요. 지금은 코드 없이 계산됩니다.',
    used: '이미 사용된 코드입니다. 한 교회에 한 번만 쓸 수 있습니다. 지금은 코드 없이 계산됩니다.',
    expired: '사용 기간이 지난 코드입니다. 사무실로 다시 문의해 주세요. 지금은 코드 없이 계산됩니다.',
    error: '지금은 확인하지 못했습니다. 잠시 뒤 다시 눌러 주세요. 확인 전까지는 코드 없이 계산됩니다.',
    offline: '지금은 코드 확인이 연결되지 않았습니다. 받으신 코드를 010-5328-3683으로 보내 주시면 확인해 드립니다.'
  };

  /* 화면에 적힌 코드를 하나의 모양으로 — 소문자·띄어쓰기·빠진 하이픈을 받아 줍니다 */
  function canon(v) {
    var s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!s) return '';
    if (s.length === 10 && s.indexOf('MJ') === 0) s = s.slice(2);
    if (s.length !== 8) return String(v || '').toUpperCase().trim();
    return 'MJ-' + s.slice(0, 4) + '-' + s.slice(4);
  }

  function setCoupon(state, extra) {
    coupon.state = state;
    coupon.code = (extra && extra.code) || '';
    coupon.church = (extra && extra.church) || '';
    coupon.expires = (extra && extra.expires) || '';
    var box = document.getElementById('codeBox');
    if (box) box.setAttribute('data-state', state);
    var msg = document.getElementById('cpnMsg');
    if (msg) msg.textContent = CTEXT[state] || CTEXT.empty;
    var ok = document.getElementById('cpnOk');
    var sub = document.getElementById('cpnOkSub');
    if (ok) ok.hidden = state !== 'ok';
    if (sub) sub.textContent = state === 'ok' ? (coupon.church ? coupon.church + ' · ' + coupon.expires + '까지' : '') : '';
    refresh();
  }

  function verifyCoupon() {
    var input = document.getElementById('f-coupon');
    var typed = canon(input ? input.value : '');
    if (!typed || typed.length < 10) { setCoupon('none', {}); return; }
    if (input) input.value = typed;
    if (!ENDPOINT) { setCoupon('offline', {}); return; }

    setCoupon('checking', {});
    var btn = document.getElementById('cpnBtn');
    if (btn) { btn.disabled = true; btn.textContent = '확인 중…'; }

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'coupon', code: typed })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.valid) setCoupon('ok', { code: res.code || typed, church: res.church, expires: res.expires });
      else setCoupon((res && res.reason) || 'none', {});
    }).catch(function () {
      setCoupon('error', {});
    }).then(function () {
      if (btn) { btn.disabled = false; btn.textContent = '코드 확인'; }
    });
  }

  var cpnBtn = document.getElementById('cpnBtn');
  if (cpnBtn) cpnBtn.addEventListener('click', verifyCoupon);
  var cpnInput = document.getElementById('f-coupon');
  if (cpnInput) {
    cpnInput.addEventListener('input', function () {
      var had = coupon.state;
      coupon.state = 'empty';
      if (had !== 'empty') setCoupon('empty', {}); else refresh();
    });
    cpnInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); verifyCoupon(); }
    });
  }

  /* ── 금액 계산 ── */
  function picked(name) { var el = form.querySelector('[name="' + name + '"]:checked'); return el || null; }
  function qty() { var n = parseInt(val('qty'), 10); return isNaN(n) ? 1 : Math.min(10, Math.max(1, n)); }
  function subOn() { var el = document.getElementById('f-suboff'); return !!(el && !el.disabled && el.checked); }
  function selfOn() { return coupon.state === 'ok' && canon(val('coupon')) === coupon.code; }

  function tierText() {
    var parts = [];
    if (subOn()) parts.push('AI 구독자 할인 −10만');
    if (selfOn()) parts.push('미자립·개척 할인');
    return parts.length ? parts.join(' + ') : '정가';
  }

  function refresh() {
    var p = picked('product');
    var name = p ? p.getAttribute('data-name') : '—';
    var t = CATALOG[name];
    var q = qty();

    /* 상품에 따라 미자립 할인 금액이 다르다 */
    var selfLabel = document.getElementById('f-selfoff-label');
    if (selfLabel) selfLabel.textContent = t ? t.selfLabel : '미자립·개척 교회 할인';

    var base = t ? t.base * q : 0;
    var subOff = t && subOn() ? t.sub * q : 0;
    var selfOff = t && selfOn() ? t.self * q : 0;
    var total = t ? base - subOff - selfOff : 0;

    $('#sProd').textContent = name;
    $('#sTier').textContent = (t ? tierText() : '정가') + ' · 1교회 1라이선스';
    $('#sApp').textContent = t ? money(base) : '—';
    $('#sSub').textContent = subOff ? '−' + money(subOff) : '—';
    $('#sSelf').textContent = selfOff ? '−' + money(selfOff) : '—';
    $('#sTot').textContent = t ? money(total) : '확인 후 안내';
    $('#sIncl').textContent = t
      ? '1년 뒤 호스팅 3만 원(3년 선납 9만 원). 교인 수 제한 없음. 무통장 입금.'
      : '경품 추첨기 · 설교 노트 · 성경 골든벨은 금액을 정하지 않았습니다. 접수 내용을 보고 안내드립니다.';
  }

  renderVerify();
  form.addEventListener('input', refresh);
  form.addEventListener('change', refresh);
  refresh();

  /* ── 검증 ── */
  var rules = {
    church: function () { return val('church').length >= 2; },
    name: function () { return val('name').length >= 2; },
    phone: function () { var d = digits(val('phone')).length; return d >= 9 && d <= 11; },
    email: function () { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email')); },
    qty: function () { var d = digits(val('qty')); return d.length >= 1 && +d >= 1 && +d <= 10; }
  };
  function bad(n, on) {
    var box = form.querySelector('[data-field="' + n + '"]');
    if (box) box.classList.toggle('is-bad', !!on);
  }
  ['church', 'name', 'phone', 'email', 'qty'].forEach(function (n) {
    var el = form.querySelector('[name="' + n + '"]');
    if (el) el.addEventListener('input', function () { bad(n, false); });
  });

  /* ── 접수 확인 ── */
  function orderNo() {
    var d = new Date();
    var y = d.getFullYear();
    var m = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    return 'GV-' + y + m + dd + '-001';
  }
  function nowText() {
    var d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function summaryRows() {
    var p = picked('product');
    var rows = [
      ['상품', p ? p.value : '—'],
      ['할인', tierText() + ' · 구독 ' + (VLABEL[subState()] || '확인 전')],
    ];
    if (selfOn()) rows.push(['미자립 코드', coupon.code + (coupon.church ? ' · ' + coupon.church : '')]);
    return rows.concat([
      ['교회', val('church')],
      ['담당자', val('name') + (val('role') ? ' · ' + val('role') : '') + (val('size') ? ' · 교인 ' + val('size') : '')],
      ['연락처', val('phone')],
      ['이메일', val('email')],
      ['입금자명', val('deposit') || val('name') + ' (담당자와 같음)'],
      ['수량', qty() + ''],
      ['결제 금액', $('#sTot').textContent],
      ['입금 계좌', acctText() || '—'],
      ['요청사항', val('memo') || '—'],
      ['동의', '개인정보 수집·이용 동의함 · ' + nowText()]
    ]);
  }

  function showReceipt() {
    var rows = summaryRows();
    var html = '<div class="table-wrap" style="margin-top:9px"><table class="tbl"><tbody>' +
      rows.map(function (r) {
        return '<tr><td data-l="' + r[0] + '" style="width:110px;color:var(--muted)">' + r[0] +
          '</td><td data-l="' + r[0] + '"><b style="color:var(--t-card-title)">' + r[1] + '</b></td></tr>';
      }).join('') + '</tbody></table></div>' +
      (ACCT && ACCT.no
        ? '<p>입금 계좌는 <b>' + ACCT.bank + ' ' + ACCT.no + '</b> (예금주 ' + ACCT.holder + ')입니다. 위 금액을 이 계좌로 입금해 주세요.</p>'
        : '');
    var rcNo = document.getElementById('rcNo');
    rcNo.textContent = orderNo() + ' (예시)';
    document.getElementById('rcBody').innerHTML = html;
    var rc = document.getElementById('orderReceipt');
    rc.classList.add('is-on');
    document.getElementById('orderFail').classList.remove('is-on');
    rc.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    /* 주문을 실제로 보낼 때(웹앱 연결 뒤) 서버로 가는 값 —
         { ..., tier: subOn() ? 'AI 목회 도구 앱 구독자' : (selfOn() ? '미자립·개척 교회' : '정가'),
           coupon: selfOn() ? coupon.code : '' }
       미자립 할인은 이 코드가 서버에서 확인될 때만 잡힙니다. 금액은 서버가 다시 계산합니다. */
    var ok = true;
    Object.keys(rules).forEach(function (n) {
      var pass = rules[n]();
      bad(n, !pass);
      if (!pass) ok = false;
    });
    var agree = document.getElementById('f-agree');
    if (!agree.checked) {
      ok = false;
      var c = document.getElementById('consent');
      c.style.boxShadow = '0 0 0 3px rgba(176,86,60,.22)';
      c.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { c.style.boxShadow = ''; }, 1800);
    }
    if (!ok) {
      var first = form.querySelector('.field.is-bad');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    showReceipt();
  });

  /* ── 복사·다시 쓰기 ── */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      document.body.removeChild(ta);
    }
  }
  function plain() {
    return '【목회도구 주문】\n' + summaryRows().map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
  }
  var acctCopy = document.getElementById('acctCopy');
  if (acctCopy) acctCopy.addEventListener('click', function () {
    var no = (ACCT && ACCT.no) || '';
    if (!no) return;
    copyText(no);
    acctCopy.textContent = '복사했어요';
    var msg = document.getElementById('acctMsg');
    if (msg) msg.textContent = '계좌번호 ' + no + '을 복사했습니다.';
    setTimeout(function () { acctCopy.textContent = '계좌번호 복사'; }, 2000);
  });
  paintAccount();

  var rcCopy = document.getElementById('rcCopy');
  if (rcCopy) rcCopy.addEventListener('click', function () {
    copyText(plain());
    rcCopy.textContent = '복사했습니다';
    setTimeout(function () { rcCopy.textContent = '내용 복사'; }, 2000);
  });
  var rcAgain = document.getElementById('rcAgain');
  if (rcAgain) rcAgain.addEventListener('click', function () {
    document.getElementById('orderReceipt').classList.remove('is-on');
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  var failCopy = document.getElementById('failCopy');
  if (failCopy) failCopy.addEventListener('click', function () {
    copyText(plain());
    failCopy.textContent = '복사했습니다';
    setTimeout(function () { failCopy.textContent = '적은 내용 복사'; }, 2000);
  });
  var failRetry = document.getElementById('failRetry');
  if (failRetry) failRetry.addEventListener('click', function () {
    document.getElementById('orderFail').classList.remove('is-on');
    showReceipt();
  });
})();
