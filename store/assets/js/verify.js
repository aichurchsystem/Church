/* 목회도구 스토어 — AI 목회 도구 구독자 확인
   · 확인은 비공개 구글 시트(구독자 명단)와 Apps Script 웹앱이 대조한다.
   · 웹앱 주소(ENDPOINT)가 비어 있으면 시안 모드 — '확인 대기(접수)'로만 남긴다.
   · 확인되지 않은 요청을 '확인됨'으로 보여 주지 않는다. */
(function () {
  'use strict';

  var form = document.getElementById('verifyForm');
  if (!form) return;

  var ENDPOINT = (window.MJ_STORE && window.MJ_STORE.verifyEndpoint) || '';   /* assets/js/config.js 한 곳에서 정한다 */
  var KEY = 'mjv_sub';                  /* 확인 결과를 이 기기에 남기는 키 */
  var $ = function (s) { return document.querySelector(s); };
  var val = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
  var digits = function (s) { return (s || '').replace(/[^0-9]/g, ''); };

  /* ── 휴대폰 번호 자동 하이픈 ── */
  var phone = form.querySelector('[name="vphone"]');
  if (phone) {
    phone.addEventListener('input', function () {
      var d = digits(phone.value).slice(0, 11), out = d;
      if (d.length > 7) out = d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
      else if (d.length > 3) out = d.slice(0, 3) + '-' + d.slice(3);
      phone.value = out;
    });
  }

  /* ── 가림 처리 ── */
  function maskPhone(v) {
    var d = digits(v);
    if (d.length === 11) return d.slice(0, 3) + '-****-' + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + '-***-' + d.slice(6);
    return d ? d.replace(/.(?=.{4})/g, '*') : '—';
  }
  function maskEmail(v) {
    var p = String(v || '').split('@');
    if (p.length !== 2) return v || '—';
    var n = p[0];
    var head = n.slice(0, Math.min(2, n.length));
    return head + new Array(Math.max(1, n.length - head.length) + 1).join('*') + '@' + p[1];
  }

  /* ── 상태 표시 ── */
  var TEXT = {
    before: '아직 확인을 요청하지 않았습니다. 위에 구독 계정을 적어 보내 주세요.',
    pending: '구독 확인 요청을 접수했습니다. 명단과 대조한 뒤 문자로 알려드립니다. 확인이 끝날 때까지 금액은 정가 33만 원으로 계산됩니다.',
    ok: '구독자로 확인되었습니다. 주문서에서 구독자 할인 −10만 원이 자동으로 적용됩니다(23만 원).',
    none: '명단에서 구독 기록을 찾지 못했습니다. 정가 33만 원으로 진행하시거나, 담당에게 문의해 주세요.'
  };
  var LABEL = { before: '확인 전', pending: '확인 중', ok: '확인됨', none: '명단에 없음' };

  function render(status) {
    var box = $('#vStatus');
    if (!box) return;
    box.setAttribute('data-state', status);
    $('#vChip').textContent = LABEL[status] || LABEL.before;
    $('#vMsg').textContent = TEXT[status] || TEXT.before;
    Array.prototype.forEach.call(document.querySelectorAll('#vSteps li'), function (li) {
      li.setAttribute('data-on', li.getAttribute('data-step') === status ? 'true' : 'false');
    });
  }

  function save(obj) {
    try { localStorage.setItem(KEY, JSON.stringify(obj)); } catch (e) {}
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }

  /* 웹앱이 연결되면 '시안' 안내 띠는 감춘다 */
  if (ENDPOINT) {
    var demo = document.getElementById('vDemoNote');
    if (demo) demo.hidden = true;
  }

  /* 이 기기에 남은 확인 결과가 있으면 그대로 보여 준다 */
  var saved = load();
  if (saved && saved.status) render(saved.status);

  /* ── 검증 ── */
  function bad(n, on) {
    var box = form.querySelector('[data-field="' + n + '"]');
    if (box) box.classList.toggle('is-bad', !!on);
  }
  var rules = {
    vemail: function () { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('vemail')); },
    vphone: function () { var d = digits(val('vphone')).length; return d >= 9 && d <= 11; }
  };
  ['vemail', 'vphone'].forEach(function (n) {
    var el = form.querySelector('[name="' + n + '"]');
    if (el) el.addEventListener('input', function () { bad(n, false); });
  });

  /* ── 접수 ── */
  function nowText() {
    var d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function summary(status) {
    return [
      ['구글 계정', maskEmail(val('vemail'))],
      ['휴대폰', maskPhone(val('vphone'))],
      ['교회명', val('vchurch') || '—'],
      ['요청 시각', nowText()],
      ['상태', LABEL[status] + (ENDPOINT ? '' : ' (시안 — 실제 전송 없음)')]
    ];
  }
  function showReceipt(status) {
    var rows = summary(status), html = '<div class="table-wrap" style="margin-top:9px"><table class="tbl"><tbody>' +
      rows.map(function (r) {
        return '<tr><td data-l="' + r[0] + '" style="width:110px;color:var(--muted)">' + r[0] +
          '</td><td data-l="' + r[0] + '"><b style="color:var(--t-card-title)">' + r[1] + '</b></td></tr>';
      }).join('') + '</tbody></table></div>';
    $('#vReceiptBody').innerHTML = html;
    $('#vReceiptTitle').textContent = status === 'ok' ? '구독자로 확인되었습니다' : '구독 확인 요청을 접수했습니다';
    $('#vReceiptLead').textContent = status === 'ok'
      ? '주문서로 이동하시면 구독자 할인 −10만 원이 잡힌 금액(23만 원)을 보실 수 있습니다.'
      : (ENDPOINT
        ? '명단 대조 결과는 문자로도 알려드립니다. 확인이 끝나기 전에는 정가로 계산됩니다.'
        : '시안이라 실제로 전송되지는 않았습니다. 명단 대조가 연결되면 이 화면에서 바로 결과가 나옵니다.');
    var rc = $('#vReceipt');
    rc.classList.add('is-on');
    rc.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    Object.keys(rules).forEach(function (n) { var pass = rules[n](); bad(n, !pass); if (!pass) ok = false; });
    var agree = $('#v-agree');
    if (agree && !agree.checked) {
      ok = false;
      $('#vAgreeErr').style.display = 'block';
    } else if ($('#vAgreeErr')) {
      $('#vAgreeErr').style.display = 'none';
    }
    if (!ok) {
      var first = form.querySelector('.field.is-bad');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    var payload = {
      action: 'verify',
      email: val('vemail'),
      phone: digits(val('vphone')),
      church: val('vchurch'),
      at: nowText()
    };

    /* 시안 모드 — 웹앱 주소가 없으면 '확인 중'으로 접수만 남긴다 */
    if (!ENDPOINT) {
      render('pending');
      save({ status: 'pending', email: payload.email, phone: payload.phone, church: payload.church, at: payload.at });
      showReceipt('pending');
      return;
    }

    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = '확인 중…'; }
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (res) {
      var status = (res && res.status) || (res && res.ok ? 'pending' : 'none');
      if (['ok', 'none', 'pending'].indexOf(status) < 0) status = 'pending';
      render(status);
      save({ status: status, email: payload.email, phone: payload.phone, church: payload.church, at: payload.at });
      showReceipt(status);
    }).catch(function () {
      render('pending');
      save({ status: 'pending', email: payload.email, phone: payload.phone, church: payload.church, at: payload.at });
      showReceipt('pending');
    }).then(function () {
      if (btn) { btn.disabled = false; btn.textContent = '구독 확인 요청'; }
    });
  });

  var vCopy = $('#vCopy');
  if (vCopy) vCopy.addEventListener('click', function () {
    var st = (load() || {}).status || 'before';
    copyText('【구독자 확인 요청】\n' + summary(st).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n'));
    vCopy.textContent = '복사했습니다';
    setTimeout(function () { vCopy.textContent = '내용 복사'; }, 2000);
  });
})();
