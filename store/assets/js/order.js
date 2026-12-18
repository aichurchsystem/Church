/* 목회도구 스토어 — 주문서
   · 상품·가격은 assets/js/catalog.js 한 곳(window.MJ_CATALOG)에서 읽습니다.
   · 금액은 정가에서 할인이 차례로 빠지는 사다리로 계산합니다.
       정가 → (구독자 확인 −구독 할인) → (미자립 코드 −미자립 할인) → 합계
     상품마다 할인 금액이 다릅니다(추첨기·설교 노트 −5만/−2만, 인명부·성경 −10만/−10만, 골든벨 −5만/−10만).
   · 접수는 Apps Script(config.js 의 verifyEndpoint)로 보내고, 주문번호·금액은 서버가 정합니다.
     브라우저가 계산한 금액은 화면 표시용일 뿐이고, 서버가 다시 계산합니다.
   · 미자립·개척 교회 할인은 담임 목사님이 발급한 코드를 서버에서 확인해야만 잡힙니다.
     브라우저에는 코드 목록도 규칙도 두지 않습니다. */
(function () {
  'use strict';

  var form = document.getElementById('orderForm');
  if (!form) return;

  var CAT = window.MJ_CATALOG || { products: {} };
  var CATALOG = CAT.products || {};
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

  /* ── 주소로 상품을 미리 골라 둡니다 (상품 페이지의 [구매하기] → order.html?product=bible2027) ── */
  function preselectFromURL() {
    var key = '';
    try { key = String(new URLSearchParams(location.search).get('product') || '').toLowerCase(); } catch (e) {}
    if (!key) return;
    var hit = null;
    Array.prototype.forEach.call(form.querySelectorAll('[name="product"]'), function (el) {
      if (String(el.getAttribute('data-key') || '').toLowerCase() === key) hit = el;
    });
    if (hit) hit.checked = true;
  }

  /* ── 구독자 확인 상태 ── */
  function subState() {
    try {
      var v = JSON.parse(localStorage.getItem(VKEY) || 'null');
      return (v && v.status) || 'before';
    } catch (e) { return 'before'; }
  }
  var VLABEL = { before: '확인 전', pending: '확인 중', ok: '확인됨', none: '명단에 없음' };
  var VTEXT = {
    before: '구독자 확인을 받으면 구독자 할인이 빠집니다. 확인 전에는 정가로 접수됩니다.',
    pending: '구독 확인을 요청해 두었습니다. 확인이 끝나면 할인이 자동으로 적용됩니다. 지금은 정가로 접수됩니다.',
    ok: '구독자로 확인되었습니다. 구독자 할인이 자동 적용되었습니다.',
    none: '명단에서 구독 기록을 찾지 못했습니다. 정가로 진행하시거나 담당에게 문의해 주세요.'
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
  var coupon = { state: 'empty', code: '', church: '', expires: '', discount: null, product: '' };
  var CTEXT = {
    empty: '미자립·개척 교회는 담임 목사님이 직접 확인해 드리는 할인 코드로 할인을 더 받으실 수 있습니다. 코드는 사무실로 문의해 주세요.',
    checking: '코드를 확인하고 있습니다…',
    ok: '',
    none: '코드가 맞지 않습니다. 번호를 다시 확인해 주세요. 지금은 코드 없이 계산됩니다.',
    used: '이미 사용된 코드입니다. 한 교회에 한 번만 쓸 수 있습니다. 지금은 코드 없이 계산됩니다.',
    expired: '사용 기간이 지난 코드입니다. 사무실로 다시 문의해 주세요. 지금은 코드 없이 계산됩니다.',
    product: '이 코드는 다른 상품에 발급된 것입니다. 상품을 확인하시거나 사무실로 문의해 주세요. 지금은 코드 없이 계산됩니다.',
    error: '지금은 확인하지 못했습니다. 잠시 뒤 다시 눌러 주세요. 확인 전까지는 코드 없이 계산됩니다.',
    offline: '지금은 코드 확인이 연결되지 않았습니다. 받으신 코드를 pjy53283683@gmail.com으로 보내 주시면 확인해 드립니다.'
  };

  /* 화면에 적힌 코드를 하나의 모양으로 — 소문자·띄어쓰기·빠진 하이픈을 받아 줍니다 */
  function canon(v) {
    var s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!s) return '';
    if (s.length === 10 && s.indexOf('MJ') === 0) s = s.slice(2);
    if (s.length !== 8) return String(v || '').toUpperCase().trim();
    return 'MJ-' + s.slice(0, 4) + '-' + s.slice(4);
  }

  var selfLabelBase = function (t) { return (t && t.selfLabel) || '미자립·개척 교회 할인'; };

  function setCoupon(state, extra) {
    coupon.state = state;
    coupon.code = (extra && extra.code) || '';
    coupon.church = (extra && extra.church) || '';
    coupon.expires = (extra && extra.expires) || '';
    coupon.discount = (extra && typeof extra.discount === 'number') ? extra.discount : null;
    coupon.product = (extra && extra.product) || '';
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

    var p = picked('product');
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'coupon', code: typed, product: p ? p.value : '' })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.valid) setCoupon('ok', {
        code: res.code || typed, church: res.church, expires: res.expires,
        discount: (typeof res.discount === 'number') ? res.discount : null, product: res.product
      });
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
      coupon.discount = null;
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
  function selfDeclared() {
    var el = form.querySelector('[name="selfDeclared"]:checked');
    return el ? el.value : '아니오';
  }
  function couponMatches() {
    if (coupon.state !== 'ok') return false;
    var p = picked('product');
    var name = p ? p.getAttribute('data-name') : '';
    return !coupon.product || coupon.product === '모든 상품' || coupon.product === name;
  }
  function selfOn() {
    return coupon.state === 'ok' && canon(val('coupon')) === coupon.code && couponMatches();
  }
  function selfEach(t) {
    if (coupon.discount != null && coupon.discount > 0) return coupon.discount;
    return t ? t.self : 0;
  }

  function tierText() {
    var parts = [];
    var t = productOf();
    if (subOn() && t) parts.push('AI 구독자 할인 −' + money(t.sub));
    if (selfOn() && t) parts.push('미자립 할인 −' + money(selfEach(t)));
    return parts.length ? parts.join(' + ') : '정가';
  }

  function productOf() {
    var p = picked('product');
    return p ? CATALOG[p.getAttribute('data-name')] || null : null;
  }

  function refresh() {
    var p = picked('product');
    var name = p ? p.getAttribute('data-name') : '—';
    var t = CATALOG[name];
    var q = qty();

    /* 상품에 따라 할인 금액과 안내가 다르다 */
    var selfLabel = document.getElementById('f-selfoff-label');
    if (selfLabel) selfLabel.textContent = selfLabelBase(t) + (t ? ' −' + money(t.self) : '');
    var subLabel = document.getElementById('f-suboff-label');
    if (subLabel) subLabel.textContent = 'AI 구독자 할인' + (t ? ' −' + money(t.sub) : '');
    var discNote = document.getElementById('discNote');
    if (discNote) discNote.textContent = t
      ? '구독자 −' + money(t.sub) + ' · 미자립 −' + money(t.self) + ' (정가에서 차례로)'
      : '정가에서 구독자 할인과 미자립 할인을 차례로 뺍니다';

    /* 다른 상품에 발급된 코드를 그대로 두고 상품만 바꾸면, 화면에서도 적용을 풀고 안내합니다. */
    if (coupon.state === 'ok') {
      var cb = document.getElementById('codeBox');
      var cm = couponMatches();
      if (cb) cb.setAttribute('data-state', cm ? 'ok' : 'product');
      var cmsg = document.getElementById('cpnMsg');
      if (cmsg) cmsg.textContent = cm ? '' : CTEXT.product;
      var cok = document.getElementById('cpnOk');
      if (cok) cok.hidden = !cm;
    }

    var base = t ? t.base * q : 0;
    var subOff = t && subOn() ? t.sub * q : 0;
    var selfOff = t && selfOn() ? selfEach(t) * q : 0;
    var total = t ? base - subOff - selfOff : 0;

    $('#sProd').textContent = name;
    $('#sTier').textContent = (t ? tierText() : '정가') + ' · 1교회 1라이선스';
    var baseLabel = document.getElementById('sBaseLabel');
    if (baseLabel) baseLabel.textContent = (t && t.key === 'directory') || (t && t.key === 'bible2027') ? '정가 (앱 + 호스팅 1년)' : '정가';
    $('#sApp').textContent = t ? money(base) : '—';
    $('#sSub').textContent = subOff ? '−' + money(subOff) : '—';
    $('#sSelf').textContent = selfOff ? '−' + money(selfOff) : '—';
    $('#sTot').textContent = t ? money(total) : '확인 후 안내';
    $('#sIncl').textContent = t ? t.incl : '상품을 골라 주세요.';

    var okText = document.getElementById('cpnOkText');
    if (okText && t) {
      okText.innerHTML = selfLabelBase(t) + ' ' + money(selfEach(t)) + ' 적용<span id="cpnOkSub"></span>';
      var sub = document.getElementById('cpnOkSub');
      if (sub) sub.textContent = coupon.church ? coupon.church + ' · ' + coupon.expires + '까지' : '';
    }
    var selfNote = document.getElementById('selfNote');
    if (selfNote) selfNote.hidden = selfDeclared() !== '예';
    var codeBox = document.getElementById('codeBox');
    if (codeBox) codeBox.classList.toggle('is-wanted', selfDeclared() === '예' && !selfOn());

    var both = document.getElementById('bothNote');
    if (both) {
      both.innerHTML = t
        ? '두 할인이 함께 적용되면 <b>' + money(t.base - t.sub - t.self) + '</b>입니다. 미자립·개척 교회 할인 코드는 한 교회에 한 번만 쓸 수 있습니다.'
        : '미자립·개척 교회 할인 코드는 한 교회에 한 번만 쓸 수 있습니다.';
    }
  }

  preselectFromURL();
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
  function nowText() {
    var d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function summaryRows(extra) {
    var p = picked('product');
    var rows = [
      ['상품', p ? p.value : '—'],
      ['할인', tierText() + ' · 구독 ' + (VLABEL[subState()] || '확인 전')],
    ];
    if (selfOn()) rows.push(['미자립 코드', coupon.code + (coupon.church ? ' · ' + coupon.church : '')]);
    return rows.concat([
      ['교회', val('church')],
      ['교단', val('denom') || '미기재'],
      ['교회 주소', val('address') || '미기재'],
      ['담당자', val('name') + (val('role') ? ' · ' + val('role') : '') + (val('size') ? ' · 교인 ' + val('size') : '')],
      ['미자립·개척', selfDeclared() + (selfDeclared() === '예' && !selfOn() ? ' (쿠폰 미확인 — 확인 뒤 적용)' : '')],
      ['연락처', val('phone')],
      ['이메일', val('email')],
      ['입금자명', val('deposit') || val('name') + ' (담당자와 같음)'],
      ['수량', qty() + ''],
      ['결제 금액', (extra && extra.amountText) || $('#sTot').textContent],
      ['입금 계좌', acctText() || '—'],
      ['요청사항', val('memo') || '—'],
      ['동의', '개인정보 수집·이용 동의함 · ' + nowText()]
    ]);
  }

  var LAST = { rows: [], no: '' };

  function showReceipt(res) {
    var amountText = (res && typeof res.amount === 'number' && res.amount > 0) ? money(res.amount) : $('#sTot').textContent;
    LAST.rows = summaryRows({ amountText: amountText });
    LAST.no = (res && res.no) || '';
    var html = '<div class="table-wrap" style="margin-top:9px"><table class="tbl"><tbody>' +
      LAST.rows.map(function (r) {
        return '<tr><td data-l="' + r[0] + '" style="width:110px;color:var(--muted)">' + r[0] +
          '</td><td data-l="' + r[0] + '"><b style="color:var(--t-card-title)">' + r[1] + '</b></td></tr>';
      }).join('') + '</tbody></table></div>' +
      (ACCT && ACCT.no
        ? '<p>입금 계좌는 <b>' + ACCT.bank + ' ' + ACCT.no + '</b> (예금주 ' + ACCT.holder + ')입니다. 위 금액을 이 계좌로 입금해 주세요.</p>'
        : '');
    var rcNo = document.getElementById('rcNo');
    if (rcNo) rcNo.textContent = LAST.no || '접수 번호 확인 중';
    document.getElementById('rcBody').innerHTML = html;

    var note = document.getElementById('rcNote');
    var p = picked('product');
    var prod = p ? p.value : '';
    if (note) {
      if (prod === '성경 1년 1독') {
        note.innerHTML = '<b>접수되었습니다.</b> 위 계좌로 입금해 주시면 담당이 확인한 뒤, 우리 교회만의 <b>성경 1년 1독 전용 주소(방)</b>와 사용 안내를 문자·메일로 보내 드립니다. 받으신 주소를 교인들에게 나눠 주시면 같은 방에서 함께 읽습니다.';
      } else {
        note.innerHTML = '<b>접수되었습니다.</b> 위 계좌로 입금해 주시면 담당이 확인한 뒤 라이선스와 사용 안내를 문자·메일로 보내 드립니다.';
      }
    }
    var rc = document.getElementById('orderReceipt');
    rc.classList.add('is-on');
    document.getElementById('orderFail').classList.remove('is-on');
    rc.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function showFail(msg) {
    var box = document.getElementById('orderFail');
    if (!box) return;
    var p = box.querySelector('p');
    if (p && msg) p.innerHTML = msg + ' 적어 두신 내용은 이 화면에 그대로 남아 있으니, <b>pjy53283683@gmail.com</b>으로 문자를 보내 주시면 직접 접수해 드립니다.';
    box.classList.add('is-on');
    document.getElementById('orderReceipt').classList.remove('is-on');
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function payload() {
    var p = picked('product');
    var parts = [];
    if (val('role')) parts.push('직분 ' + val('role'));
    if (val('size')) parts.push('교인 ' + val('size'));
    if (val('memo')) parts.push(val('memo'));
    return {
      action: 'order',
      name: val('name'),
      church: val('church'),
      phone: val('phone'),
      email: val('email'),
      product: p ? p.value : '',
      qty: qty(),
      denom: val('denom'),
      address: val('address'),
      selfDeclared: selfDeclared(),
      tier: subOn() ? 'AI 목회 도구 앱 구독자' : '정가',
      coupon: selfOn() ? coupon.code : '',
      deposit: val('deposit'),
      request: parts.join(' · '),
      agree: true
    };
  }

  var submitBtn = document.getElementById('orderSubmit');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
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
    if (!ENDPOINT) { showFail('접수 연결이 아직 설정되지 않았습니다.'); return; }

    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '보내는 중…'; }
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload())
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.ok) {
        showReceipt(res);
      } else if (res && res.duplicate) {
        showReceipt({ no: res.no, amount: res.amount });
        var note = document.getElementById('rcNote');
        if (note) note.innerHTML = '<b>이미 접수된 주문입니다.</b> 같은 연락처·상품으로 접수된 주문번호 <b>' + res.no + '</b>가 있습니다. 위 계좌로 입금해 주시면 그 주문으로 진행합니다.';
      } else {
        showFail((res && res.message) ? res.message + ' ' : '');
      }
    }).catch(function () {
      showFail('접수 연결이 잠시 끊겼습니다.');
    }).then(function () {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '주문서 보내기'; }
    });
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
    var rows = LAST.rows.length ? LAST.rows : summaryRows();
    return '【목회도구 주문】' + (LAST.no ? ' ' + LAST.no : '') + '\n' + rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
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
    form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
  });
})();
