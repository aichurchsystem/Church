/* 목회 스토어 — 유료방 (2026-12-23 유료 상품 전용)
   ────────────────────────────────────────────────────────────────
   · 유료 상품 zip 은 공개 저장소에 없습니다. 드라이브의 비공개 폴더에만 있습니다.
   · 주문번호를 넣으면 서버(downloadOpen)가 입금 확인 여부를 봅니다.
       - 입금 확인 전: "아직 입금 확인 전입니다" — 아무 파일 정보도 내려오지 않습니다.
       - 입금 확인 뒤: 상품 이름과 10분짜리 1회용 받기 토큰을 받습니다.
   · 「파일로 받기」를 누르면 그 토큰으로 downloadFile 을 한 번 불러 base64 를 받아
     브라우저에서 zip 파일로 저장합니다. 토큰은 한 번 쓰면 없어집니다.
   · 무료 나눔 자료는 이 화면이 아니라 스토어의 「무료 나눔」(index.html#free)에서 받습니다.
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var ENDPOINT = (window.MJ_STORE && window.MJ_STORE.verifyEndpoint) || '';
  var form = document.getElementById('orderForm');
  var input = document.getElementById('orderNo');
  var btn = document.getElementById('orderBtn');
  var msg = document.getElementById('payMsg');
  var result = document.getElementById('paidResult');
  var prNo = document.getElementById('prNo');
  var prProduct = document.getElementById('prProduct');
  var prState = document.getElementById('prState');
  var getBtn = document.getElementById('getFileBtn');
  var againBtn = document.getElementById('againBtn');
  var fileMsg = document.getElementById('fileMsg');

  if (!form || !input) return;

  var TOKEN = '';
  var FILE_NAME = '';
  var NO = '';

  function say(text, kind) {
    if (!msg) return;
    msg.textContent = text || '';
    msg.className = 'paid-msg' + (kind ? ' is-' + kind : '');
  }
  function sayFile(text, kind) {
    if (!fileMsg) return;
    fileMsg.textContent = text || '';
    fileMsg.className = 'paid-msg' + (kind ? ' is-' + kind : '');
  }

  function stateText(code) {
    if (code === 'paid') return '입금 확인됨';
    if (code === 'issued') return '발급 완료';
    return '입금 확인됨';
  }

  function isOrderNo(v) { return /^GV-\d{8}-\d{3,}$/.test(String(v || '').trim().toUpperCase()); }

  function verify(no) {
    var v = String(no || '').trim().toUpperCase();
    if (!v) { say('주문번호를 넣어 주세요.', 'bad'); input.focus(); return; }
    if (!isOrderNo(v)) { say('주문번호 모양을 확인해 주세요. 예: GV-20261223-001', 'bad'); input.focus(); return; }
    if (!ENDPOINT) { say('지금은 주문을 확인하지 못했습니다. 잠시 뒤 다시 해 주세요.', 'bad'); return; }
    input.value = v;
    btn.disabled = true; btn.textContent = '확인 중…';
    say('입금 확인 여부를 보고 있습니다…', '');
    if (result) result.hidden = true;
    TOKEN = ''; FILE_NAME = '';
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'downloadOpen', no: v })
    }).then(function (r) { return r.json(); }).then(function (res) {
      btn.disabled = false; btn.textContent = '입금 확인';
      if (res && res.ok && res.open && res.token) {
        NO = res.no || v;
        TOKEN = res.token || '';
        FILE_NAME = res.fileName || '';
        prNo.textContent = NO;
        prProduct.textContent = res.product || '';
        prState.textContent = stateText(res.state);
        if (result) result.hidden = false;
        sayFile('', '');
        say('입금이 확인되었습니다. 아래 「파일로 받기」를 눌러 주세요.', 'ok');
        if (getBtn) { getBtn.hidden = false; getBtn.disabled = false; getBtn.textContent = '파일로 받기'; }
      } else if (res && res.ok && !res.open) {
        say((res && res.message) || '입금 확인 후 열립니다.', 'bad');
      } else {
        say((res && res.message) || '주문번호를 찾지 못했습니다. 주문번호를 다시 확인해 주세요.', 'bad');
      }
    }).catch(function () {
      btn.disabled = false; btn.textContent = '입금 확인';
      say('지금은 확인이 닿지 않습니다. 잠시 뒤 다시 해 주세요.', 'bad');
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    verify(input.value);
  });

  function saveBase64(b64, name) {
    var bin = atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    var blob = new Blob([bytes], { type: 'application/zip' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name || '목회스토어-상품.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }

  if (getBtn) getBtn.addEventListener('click', function () {
    if (!TOKEN) { sayFile('받기 시간이 지났습니다. 주문번호를 다시 넣어 주세요.', 'bad'); return; }
    getBtn.disabled = true; getBtn.textContent = '받는 중…';
    sayFile('파일을 받고 있습니다… 잠시만 기다려 주세요.', '');
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'downloadFile', token: TOKEN })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.ok && res.base64) {
        saveBase64(res.base64, res.fileName || FILE_NAME);
        TOKEN = '';                                  /* 1회용 — 이미 쓴 토큰 */
        getBtn.disabled = false;
        getBtn.textContent = '파일 받기 완료 ✓ (다시 받으려면 주문번호 다시 넣기)';
        sayFile((res.fileName || '파일') + ' 을(를) 내려받았습니다.', 'ok');
      } else {
        TOKEN = '';
        getBtn.disabled = true;
        getBtn.textContent = '주문번호를 다시 넣어 주세요';
        sayFile((res && res.message) || '파일을 받지 못했습니다. 주문번호를 다시 넣어 주세요.', 'bad');
      }
    }).catch(function () {
      getBtn.disabled = false; getBtn.textContent = '파일로 받기';
      sayFile('지금은 파일을 받지 못했습니다. 잠시 뒤 다시 해 주세요.', 'bad');
    });
  });

  if (againBtn) againBtn.addEventListener('click', function () {
    TOKEN = ''; NO = '';
    if (result) result.hidden = true;
    input.value = '';
    input.focus();
    say('', '');
  });

  /* 주소의 ?order=GV-… 로 들어오면 바로 확인 (구매 창의 「유료방에서 받기」 링크) */
  var qOrder = '';
  try { qOrder = new URLSearchParams(location.search).get('order') || ''; } catch (e) {}
  if (qOrder) {
    input.value = String(qOrder).trim().toUpperCase();
    verify(input.value);
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }

  window.MJPaidRoom = { verify: verify };
})();
