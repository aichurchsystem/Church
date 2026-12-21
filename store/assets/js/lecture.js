/* 목회 스토어 — 제11차 조직신학 강의 접수 (2026-12-18)
   ────────────────────────────────────────────────────────────────
   · 접수한 내용은 스토어 주문서와 같은 Apps Script 엔드포인트(config.js 의
     verifyEndpoint)로 보냅니다. action:'lecture' 로 강의 접수임을 구분합니다.
   · 서버가 아직 lecture 액션을 모르거나 응답이 없어도,
     접수번호를 만들고 완료 카드와 입금 계좌(config.js 의 MJ_STORE.account)를
     반드시 보여 줍니다. 그 접수는 localStorage(mj_lecture_regs_v1)에도 남습니다.
   · 서버가 받았는지는 응답의 res.ok 로만 판단합니다(추측으로 저장됐다고 하지 않음).
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var LECTURE = '제11차 조직신학 강의';
  var AMOUNT = 100000;
  var REGS_KEY = 'mj_lecture_regs_v1';
  var ENDPOINT = (window.MJ_STORE && window.MJ_STORE.verifyEndpoint) || '';
  var ACCT = (window.MJ_STORE && window.MJ_STORE.account) || null;
  var TIMEOUT_MS = 6000;

  /* ── 헤더 압축 (상세 페이지와 같은 동작) ── */
  var head = document.querySelector('.site-head');
  var page = document.body;
  var ticking = false;
  function measure() {
    if (head) document.documentElement.style.setProperty('--pl-head', head.offsetHeight + 'px');
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      page.classList.toggle('is-compact', window.scrollY > 10);
      measure();
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  measure();
  onScroll();

  var form = document.getElementById('lecForm');
  if (!form) return;

  var done = document.getElementById('lecDone');
  var formWrap = document.getElementById('lecFormWrap');
  var submitBtn = document.getElementById('lecSubmit');
  var agree = document.getElementById('f-agree');
  var agreeErr = document.getElementById('agreeErr');
  var consent = document.getElementById('lecConsent');

  /* ── 입금 계좌 — config.js 한 곳에서만 읽는다 ── */
  function acct() {
    return {
      bank: (ACCT && ACCT.bank) || '',
      no: (ACCT && ACCT.no) || '',
      holder: (ACCT && ACCT.holder) || ''
    };
  }
  function paintAccount() {
    var a = acct();
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
    if (a.bank) set('payBank', a.bank);
    if (a.no) set('payNo', a.no);
    if (a.holder) set('payHolder', a.holder);
    if (!a.no) {
      set('payBank', '입금 계좌');
      set('payNo', '문자로 안내');
      set('payHolder', '—');
      set('payNote', '입금 계좌는 접수 확인 뒤 문자로 안내드립니다.');
      var cb = document.getElementById('payCopy');
      if (cb) cb.hidden = true;
    }
  }
  paintAccount();

  /* ── 값 읽기 ── */
  function val(n) {
    var el = form.querySelector('[name="' + n + '"]');
    return el ? el.value.trim() : '';
  }
  function digits(s) { return (s || '').replace(/[^0-9]/g, ''); }
  function field(n) { return form.querySelector('[data-field="' + n + '"]'); }
  function bad(n, on) {
    var box = field(n);
    if (box) box.classList.toggle('is-bad', !!on);
  }

  var rules = {
    name: function () { return val('name').length >= 2; },
    phone: function () { var d = digits(val('phone')).length; return d >= 9 && d <= 11; },
    gender: function () { return val('gender') === '남' || val('gender') === '여'; },
    email: function () { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email')); },
    affiliation: function () { return val('affiliation').length >= 2; }
  };

  /* ── 연락처 자동 하이픈 (숫자만 적어도 010-0000-0000) ── */
  function fmtPhone(raw) {
    var d = digits(raw).slice(0, 11);
    if (!d) return '';
    if (d.length < 4) return d;
    if (d.slice(0, 2) === '02') {
      if (d.length < 6) return d.slice(0, 2) + '-' + d.slice(2);
      return d.length <= 9
        ? d.slice(0, 2) + '-' + d.slice(2, d.length - 4) + '-' + d.slice(-4)
        : d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6);
    }
    if (d.length < 7) return d.slice(0, 3) + '-' + d.slice(3);
    return d.length <= 10
      ? d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6)
      : d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  var phoneEl = form.querySelector('[name="phone"]');
  if (phoneEl) {
    phoneEl.addEventListener('input', function () {
      var atEnd = phoneEl.selectionStart === phoneEl.value.length;
      var next = fmtPhone(phoneEl.value);
      if (next !== phoneEl.value) {
        phoneEl.value = next;
        if (atEnd) { try { phoneEl.setSelectionRange(next.length, next.length); } catch (e) {} }
      }
    });
  }

  ['name', 'phone', 'gender', 'email', 'affiliation'].forEach(function (n) {
    var el = form.querySelector('[name="' + n + '"]');
    if (el) { el.addEventListener('input', function () { bad(n, false); }); el.addEventListener('change', function () { bad(n, false); }); }
  });
  if (agree) {
    agree.addEventListener('change', function () {
      if (agree.checked) {
        if (agreeErr) agreeErr.hidden = true;
        if (consent) consent.classList.remove('is-bad');
      }
    });
  }

  function nowText() {
    var d = new Date();
    var p = function (n) { return ('0' + n).slice(-2); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function stamp() {
    var d = new Date();
    var p = function (n) { return ('0' + n).slice(-2); };
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  function localNo() {
    var r = Math.floor(1000 + Math.random() * 9000);
    return 'LEC-' + stamp() + '-' + r;
  }
  function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }

  /* ── localStorage 에 접수를 남긴다 ── */
  function saveLocal(rec) {
    try {
      var list = JSON.parse(localStorage.getItem(REGS_KEY) || '[]');
      if (!Array.isArray(list)) list = [];
      list.unshift(rec);
      if (list.length > 30) list = list.slice(0, 30);
      localStorage.setItem(REGS_KEY, JSON.stringify(list));
      return true;
    } catch (e) { return false; }
  }

  /* ── 완료 카드 표시 ── */
  function rowsOf(rec) {
    var rows = [
      ['이름', rec.name],
      ['성별', rec.gender || '-'],
      ['연락처', rec.phone],
      ['이메일', rec.email || '-'],
      ['소속', rec.affiliation],
      ['입금자명', rec.payer + (rec.payerSame ? ' (이름과 같음)' : '')],
      ['강의', '제11차 조직신학 강의'],
      ['접수 시각', rec.at]
    ];
    return rows.map(function (r) {
      var d = document.createElement('div');
      d.className = 'row';
      var s = document.createElement('span'); s.textContent = r[0];
      var b = document.createElement('b'); b.textContent = r[1];
      d.appendChild(s); d.appendChild(b);
      return d;
    });
  }

  function showDone(rec, serverState) {
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
    set('doneNo', rec.no);
    set('payPayer', rec.payer + (rec.payerSame ? ' (이름과 같음)' : ''));
    set('payAmount', money(rec.amount));

    var rowsBox = document.getElementById('doneRows');
    if (rowsBox) {
      rowsBox.textContent = '';
      rowsOf(rec).forEach(function (el) { rowsBox.appendChild(el); });
    }

    var sub = document.getElementById('doneSub');
    if (sub) sub.textContent = '아래 계좌로 회비를 입금해 주시면 확인 후 개별 안내드립니다.';

    var sv = document.getElementById('doneServer');
    if (sv) {
      if (serverState === 'ok') {
        sv.hidden = false;
        sv.textContent = '접수가 서버에 저장되었습니다.';
      } else {
        sv.hidden = false;
        sv.textContent = '접수 완료 — 서버 확인은 조금 걸릴 수 있습니다. 이 기기에 접수 내용이 남아 있으니 걱정하지 않으셔도 됩니다.';
      }
    }

    if (done) done.hidden = false;
    if (formWrap) formWrap.hidden = true;
    if (done && done.scrollIntoView) done.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ── 접수 보내기 ── */
  function payload() {
    var name = val('name');
    var payer = val('payer');
    return {
      action: 'lecture',
      lecture: LECTURE,
      name: name,
      phone: val('phone'),
      gender: val('gender'),
      email: val('email'),
      affiliation: val('affiliation'),
      payer: payer || name,
      amount: AMOUNT,
      agree: true,
      at: nowText()
    };
  }

  function postJSON(body) {
    return new Promise(function (resolve, reject) {
      if (!ENDPOINT) { reject(new Error('no-endpoint')); return; }
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); reject(new Error('timeout')); }, TIMEOUT_MS);
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { return r.json(); }).then(function (res) {
        clearTimeout(timer); resolve(res);
      }).catch(function (err) {
        clearTimeout(timer); reject(err);
      });
    });
  }

  var sending = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;

    var ok = true;
    Object.keys(rules).forEach(function (n) {
      var pass = rules[n]();
      bad(n, !pass);
      if (!pass) ok = false;
    });
    var agreed = !!(agree && agree.checked);
    if (agreeErr) agreeErr.hidden = agreed;
    if (consent) consent.classList.toggle('is-bad', !agreed);
    if (!agreed) ok = false;

    if (!ok) {
      var first = form.querySelector('.field.is-bad') || (agreed ? null : consent);
      if (first && first.scrollIntoView) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    sending = true;
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '접수 중…'; }

    var body = payload();
    var local = localNo();
    var payerSame = !val('payer');

    postJSON(body).then(function (res) {
      var serverOk = !!(res && res.ok);
      var no = (res && (res.no || res.id)) || local;
      var rec = {
        no: String(no), localNo: local, lecture: LECTURE,
        name: body.name, phone: body.phone, affiliation: body.affiliation,
        payer: body.payer, payerSame: payerSame, amount: AMOUNT, at: body.at,
        server: serverOk ? 'ok' : 'pending'
      };
      saveLocal(rec);
      showDone(rec, serverOk ? 'ok' : 'pending');
    }).catch(function () {
      var rec = {
        no: local, localNo: local, lecture: LECTURE,
        name: body.name, phone: body.phone, affiliation: body.affiliation,
        payer: body.payer, payerSame: payerSame, amount: AMOUNT, at: body.at,
        server: 'pending'
      };
      saveLocal(rec);
      showDone(rec, 'pending');
    }).then(function () {
      sending = false;
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '접수하기'; }
    });
  });

  /* ── 계좌번호 복사 ── */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (err) {}
    document.body.removeChild(ta);
  }

  var copyBtn = document.getElementById('payCopy');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var a = acct();
    if (!a.no) return;
    copyText(a.no);
    copyBtn.textContent = '복사했어요';
    var msg = document.getElementById('copyMsg');
    if (msg) msg.textContent = a.bank + ' ' + a.no + ' 계좌번호를 복사했습니다.';
    setTimeout(function () { copyBtn.textContent = '계좌번호 복사'; }, 2000);
  });

  /* ── 카카오뱅크 앱 바로 열기 (계좌번호는 함께 복사) ── */
  var openBtn = document.getElementById('payOpenBank');
  if (openBtn) openBtn.addEventListener('click', function () {
    var a = acct();
    if (!a.no) return;
    copyText(a.no);
    var msg = document.getElementById('copyMsg');
    if (msg) msg.textContent = a.bank + ' ' + a.no + ' 계좌번호를 복사했습니다. 앱에 붙여넣어 주세요.';
    openBtn.textContent = '앱을 여는 중…';
    var t = Date.now();
    var to = setTimeout(function () {
      if (Date.now() - t < 2200) location.href = 'https://kakaobank.com/';
    }, 1600);
    location.href = 'kakaobank://';
    setTimeout(function () {
      clearTimeout(to);
      openBtn.textContent = '카카오뱅크 열기';
    }, 2600);
  });

  /* ── 다시 작성 ── */
  var again = document.getElementById('doneAgain');
  if (again) again.addEventListener('click', function () {
    if (done) done.hidden = true;
    if (formWrap) formWrap.hidden = false;
    form.reset();
    ['name', 'phone', 'affiliation', 'payer'].forEach(function (n) { bad(n, false); });
    if (agreeErr) agreeErr.hidden = true;
    if (consent) consent.classList.remove('is-bad');
    if (formWrap && formWrap.scrollIntoView) formWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var firstInput = form.querySelector('#f-name');
    if (firstInput) firstInput.focus({ preventScroll: true });
  });
})();
