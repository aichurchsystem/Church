/* 목회도구 스토어 — 주문서
   시안: 실제 전송은 하지 않는다. 금액 계산·검증·동의 확인·접수 확인 화면까지만. */
(function () {
  'use strict';

  var form = document.getElementById('orderForm');
  if (!form) return;

  var HOST = 30000;                       /* 1년 호스팅 (1라이선스) */
  var APP = { '교회 인명부': 300000, '성경 1년 1독': 500000, '경품 추첨기': 0, '목회 일지': 0 };
  /* 확정 가격 (2026-12-03 목사님 결정) — 서버(Code.gs)와 같은 값이어야 합니다 */
  var PRICES = {
    '교회 인명부': { '정가': 330000, 'AI 목회 도구 앱 구독자': 230000, '미자립·개척 교회': 130000 },
    '성경 1년 1독': { '정가': 530000, 'AI 목회 도구 앱 구독자': 430000, '미자립·개척 교회': 130000 }
  };

  var money = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; };
  var $ = function (s) { return form.querySelector(s) || document.querySelector(s); };
  var val = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
  var digits = function (s) { return (s || '').replace(/[^0-9]/g, ''); };

  /* ── 금액 계산 ── */
  function picked(name) { var el = form.querySelector('[name="' + name + '"]:checked'); return el || null; }
  function qty() { var n = parseInt(val('qty'), 10); return isNaN(n) ? 1 : Math.min(10, Math.max(1, n)); }

  function refresh() {
    var p = picked('product'), t = picked('tier');
    var name = p ? p.getAttribute('data-name') : '—';
    var table = PRICES[name];
    var q = qty();
    var unit = table ? table[t.value] : 0;
    var appBase = (APP[name] || 0) * q;
    var host = table ? HOST * q : 0;
    var total = unit * q;
    var off = appBase + host - total;

    $('#sProd').textContent = name;
    $('#sTier').textContent = (t ? t.value : '정가') + ' · 1교회 1라이선스';
    $('#sApp').textContent = table ? money(appBase) : '—';
    $('#sHost').textContent = table ? money(host) : '—';
    $('#sOff').textContent = table && off > 0 ? '−' + money(off) : '—';
    $('#sTot').textContent = table ? money(total) : '확인 후 안내';
    $('#sIncl').textContent = table
      ? '1년 뒤 호스팅 3만 원(3년 선납 9만 원). 교인 수 제한 없음. 무통장 입금.'
      : '경품 추첨기·목회 일지는 금액을 정하지 않았습니다. 접수 내용을 보고 안내드립니다.';
  }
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
    var p = picked('product'), t = picked('tier');
    return [
      ['상품', p ? p.value : '—'],
      ['할인', t ? t.value : '정가'],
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
          '</td><td data-l="' + r[0] + '"><b style="color:#17293C">' + r[1] + '</b></td></tr>';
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
