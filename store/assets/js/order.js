/* 목회도구 스토어 — 주문서
   시안: 실제 전송은 하지 않는다. 금액 계산·검증·동의 확인·접수 확인 화면까지만.
   금액은 정가에서 할인이 차례로 빠지는 사다리로 계산한다.
     33만 → (구독자 확인 −10만) → 23만 → (미자립·개척 −10만) → 13만
   구독자 할인은 verify.html에서 확인된 경우에만 잡는다. */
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

  /* ── 금액 계산 ── */
  function picked(name) { var el = form.querySelector('[name="' + name + '"]:checked'); return el || null; }
  function qty() { var n = parseInt(val('qty'), 10); return isNaN(n) ? 1 : Math.min(10, Math.max(1, n)); }
  function subOn() { var el = document.getElementById('f-suboff'); return !!(el && !el.disabled && el.checked); }
  function selfOn() { var el = document.getElementById('f-selfoff'); return !!(el && el.checked); }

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
      : '경품 추첨기 · 설교 노트는 금액을 정하지 않았습니다. 접수 내용을 보고 안내드립니다.';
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
    return [
      ['상품', p ? p.value : '—'],
      ['할인', tierText() + ' · 구독 ' + (VLABEL[subState()] || '확인 전')],
      ['교회', val('church')],
      ['담당자', val('name') + (val('role') ? ' · ' + val('role') : '') + (val('size') ? ' · 교인 ' + val('size') : '')],
      ['연락처', val('phone')],
      ['이메일', val('email')],
      ['입금자명', val('deposit') || val('name') + ' (담당자와 같음)'],
      ['수량', qty() + ''],
      ['결제 금액', $('#sTot').textContent],
      ['요청사항', val('memo') || '—'],
      ['동의', '개인정보 수집·이용 동의함 · ' + nowText()]
    ];
  }

  function showReceipt() {
    var rows = summaryRows();
    var html = '<div class="table-wrap" style="margin-top:9px"><table class="tbl"><tbody>' +
      rows.map(function (r) {
        return '<tr><td data-l="' + r[0] + '" style="width:110px;color:var(--muted)">' + r[0] +
          '</td><td data-l="' + r[0] + '"><b style="color:var(--t-card-title)">' + r[1] + '</b></td></tr>';
      }).join('') + '</tbody></table></div>';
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
