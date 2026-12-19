/* 목회 스토어 — 나이스페이 카드 결제 (2026-12-18)
   ────────────────────────────────────────────────────────────────
   흐름 (나이스페이 개발문서 · api/payment-window-server.md 기준)

     ① 이 화면  →  승인 서버 POST /pay/ready   { productId, buyer }
                     ← { orderId, amount, nicepay:{ v1:{clientId, method, orderId,
                          amount, goodsName, returnUrl, buyerName…} } }
                   금액은 서버 상품표에서만 정합니다. 화면이 보낸 금액은 대조용.
     ② 화면     →  AUTHNICE.requestPay(v1 값)  ← 나이스페이 결제창(JS SDK v1)
     ③ 나이스페이 →  returnUrl 로 인증 결과를 **form POST**
                     (정적 페이지는 POST 를 못 받으므로 returnUrl = 승인 서버 /pay/return)
     ④ 승인 서버 →  서명·금액 검증 → POST {apiBase}/v1/payments/{tid} 승인
                     → 1회용 다운로드 토큰(10분) → 이 화면으로 302
     ⑤ 이 화면  →  주소에 붙어 온 result·token 으로 결과를 보여 주고
                     「지금 내려받기」 = {apiBase}/download/{token} (한 번만)

   · 값은 모두 store/pg-config.js 한 곳에서 읽습니다. 비밀키는 여기 오지 않습니다.
   · 모의(mock) 모드에서는 ③④를 서버의 /pay/mock/settle → /pay/approve 로 대신합니다.
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var cfg = window.MJ_PG || {};
  var API = String(cfg.apiBase || '').replace(/\/+$/, '');
  var MODE = String(cfg.mode || 'off').toLowerCase();

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; }
  function mins(sec) { var m = Math.max(1, Math.round(Number(sec || 600) / 60)); return m + '분'; }

  var sel = el('payProduct');
  var amountLabel = el('payAmountLabel');
  var npAmount = el('npAmount');
  var badge = el('npBadge');
  var payBtn = el('payBtn');
  var notice = el('payNotice');
  var statusEl = el('pgStatus');
  var agree = el('payAgree');
  var mockBox = el('mockBox');
  var resultPanel = el('resultPanel');
  var resultBody = el('resultBody');
  var buyerName = el('payBuyerName');
  var buyerTel = el('payBuyerTel');
  var buyerEmail = el('payBuyerEmail');

  var state = { ready: false, mock: false, order: null, products: null, busy: false };

  /* ── 화면 값 ─────────────────────────────────────────────── */
  function current() {
    if (!sel || !sel.options.length) return null;
    var o = sel.options[sel.selectedIndex];
    return { key: sel.value, name: o.getAttribute('data-name') || o.textContent, amount: Number(o.getAttribute('data-amount') || 0) };
  }
  function syncAmount() {
    var c = current();
    var txt = c ? won(c.amount) : '—';
    if (amountLabel) amountLabel.textContent = txt;
    if (npAmount) npAmount.textContent = txt;
    gate();
  }
  function gate() {
    if (!payBtn) return;
    var ok = state.ready && !state.busy && !!(agree && agree.checked) && !!current();
    payBtn.disabled = !ok;
  }
  function say(html, kind) {
    if (!notice) return;
    notice.className = 'dl-notice' + (kind ? ' is-' + kind : '');
    notice.innerHTML = html;
  }
  function setBadge(text, kind) {
    if (!badge) return;
    badge.textContent = text;
    badge.className = 'dl-toss-badge' + (kind ? ' is-' + kind : '');
  }

  /* ── 설정 상태 목록 ──────────────────────────────────────── */
  function renderStatus() {
    if (!statusEl) return;
    var rows = [
      ['mode', '결제 모드', MODE === 'off' ? '닫힘(off)' : MODE === 'mock' ? '모의(mock)' : MODE],
      ['apiBase', '승인 서버 주소', API || '비어 있음'],
      ['returnUrl', '나이스페이가 돌려보낼 곳', String(cfg.returnUrl || '').trim() || '비어 있음'],
      ['clientId', '나이스페이 클라이언트 키', String(cfg.clientId || '').trim() || '서버가 내려줌']
    ];
    statusEl.innerHTML = rows.map(function (r) {
      var ok = r[2] !== '비어 있음';
      return '<li class="' + (ok ? 'is-ok' : '') + '"><code>' + esc(r[0]) + '</code> ' + esc(r[1]) +
        '<b>' + esc(r[2]) + '</b></li>';
    }).join('');
  }

  /* ── 서버 부르기 ─────────────────────────────────────────── */
  function call(path, body) {
    if (!API) return Promise.reject(new Error('no_api'));
    return fetch(API + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, data: j }; });
    });
  }
  function getJson(path) {
    return fetch(API + path, { headers: { accept: 'application/json' } })
      .then(function (r) { return r.json(); });
  }

  function reasonText(d) {
    var map = {
      amount_mismatch: '상품 금액이 맞지 않습니다. 화면을 새로 고친 뒤 다시 시도해 주세요.',
      order_expired: '주문 시간(30분)이 지났습니다. 다시 결제해 주세요.',
      payment_failed: '카드 결제가 되지 않았습니다. 다른 카드로 다시 시도해 주세요.',
      bad_signature: '결제 응답의 위변조 검증에 실패해 결제를 살리지 않았습니다. 승인되지 않았습니다.',
      missing_signature: '결제 응답에 서명이 없어 승인하지 않았습니다.',
      not_configured: '나이스페이 키가 아직 서버에 없습니다(가맹 승인 뒤에 켜집니다).',
      token_not_configured: '내려받기 토큰 키가 서버에 없습니다.',
      order_not_found: '주문을 찾지 못했습니다. 처음부터 다시 시도해 주세요.',
      order_closed: '이미 취소·환불된 주문입니다.',
      approve_failed: '나이스페이 승인에 실패했습니다. 잠시 뒤 다시 시도해 주세요.',
      approve_unreachable: '나이스페이 승인 서버에 연결하지 못했습니다.',
      product_not_found: '판매하지 않는 상품입니다.',
      product_disabled: '지금은 판매하지 않는 상품입니다.'
    };
    return map[d && d.reason] || (d && (d.message || d.resultMsg)) || '결제를 마치지 못했습니다.';
  }

  /* ── 결과 화면 ───────────────────────────────────────────── */
  function showResult(html) {
    if (!resultPanel || !resultBody) return;
    resultBody.innerHTML = html;
    resultPanel.hidden = false;
    try { resultPanel.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
  }

  function showPaid(d, extraNote) {
    var token = d.token || '';
    /* 내려받기 주소는 승인 서버가 준 토큰입니다. 서버 주소가 없으면 단추를 만들지 않습니다. */
    var link = token && API ? API + '/download/' + encodeURIComponent(token) : '';

    /* 결제한 상품을 왼쪽 목록에도 맞춰 둡니다 (금액 표시가 어긋나지 않게) */
    if (sel && d.productId) {
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === d.productId) { sel.selectedIndex = i; break; }
      }
      if (npAmount && d.amount) npAmount.textContent = won(d.amount);
      if (amountLabel && d.amount) amountLabel.textContent = won(d.amount);
    }
    showResult(
      '<p class="dl-notice is-ok">결제가 끝났습니다. 아래 단추로 지금 내려받으세요.</p>' +
      '<p class="s" style="margin-top:8px">' +
        (d.productName ? esc(d.productName) + ' · ' : '') +
        (d.amountText || won(d.amount)) +
        (d.orderId ? ' · 주문번호 ' + esc(d.orderId) : '') +
      '</p>' +
      '<p class="s" style="margin-top:6px">내려받기 주소는 <b>' + mins(d.expiresInSec || 600) + ' 동안 한 번만</b> 열립니다. 압축을 푼 뒤 「설치안내.txt」를 먼저 열어 보세요.</p>' +
      '<div class="dl-pay-actions" style="margin-top:12px">' +
        (link ? '<a class="btn btn-gold" href="' + esc(link) + '" rel="nofollow">지금 내려받기</a>' : '') +
        '<a class="btn btn-line" href="index.html">다운로드 페이지로</a>' +
      '</div>' +
      (extraNote ? '<p class="s" style="margin-top:10px">' + extraNote + '</p>' : '') +
      '<p class="s" style="margin-top:10px">내려받기가 되지 않으면 주문번호와 함께 <a href="mailto:pjy53283683@gmail.com" style="color:var(--t-accent-link)">pjy53283683@gmail.com</a> 으로 알려 주세요. 바로 다시 보내 드립니다.</p>'
    );
  }

  function showFail(d, fallback) {
    var msg = reasonText(d) || fallback;
    showResult(
      '<p class="dl-notice is-bad">' + esc(msg) + '</p>' +
      (d && d.orderId ? '<p class="s" style="margin-top:8px">주문번호 ' + esc(d.orderId) + ' · 결제되지 않았습니다.</p>' : '') +
      '<p class="s" style="margin-top:8px">다시 시도하시거나, 무통장 입금(<a href="../order.html" style="color:var(--t-accent-link)">주문서</a>)으로 진행하셔도 됩니다.</p>'
    );
  }

  /* ── ⑤ 승인 서버가 돌려보낸 결과 (주소의 result·token) ───── */
  function handleReturn() {
    var qs;
    try { qs = new URLSearchParams(location.search); } catch (e) { return false; }
    var result = qs.get('result');
    if (!result) return false;

    if (result === 'paid') {
      showPaid({
        token: qs.get('token') || '',
        orderId: qs.get('orderId') || '',
        productId: qs.get('product') || '',
        productName: nameOfProduct(qs.get('product')),
        amount: Number(qs.get('amount') || 0),
        expiresInSec: Number(qs.get('expires') || 600)
      }, '결제 영수증은 카드사·나이스페이 기준으로 발급됩니다.');
      setBadge('결제 완료', 'ok');
    } else {
      showFail({ reason: qs.get('reason'), resultMsg: qs.get('message'), orderId: qs.get('orderId') });
      setBadge('결제 취소·실패', 'bad');
    }

    /* 주소창에서 토큰·주문번호를 지웁니다 (기록에 남지 않게) */
    try { history.replaceState(null, '', location.pathname + '#result'); } catch (e) {}
    /* 결제 결과를 보여 주는 동안에는 '설정을 확인하고 있습니다' 안내를감춥니다 */
    if (notice) notice.hidden = true;
    return true;
  }

  function nameOfProduct(key) {
    if (!key) return '';
    if (state.products) {
      for (var i = 0; i < state.products.length; i++) if (state.products[i].id === key) return state.products[i].name;
    }
    if (sel) {
      for (var j = 0; j < sel.options.length; j++) if (sel.options[j].value === key) return sel.options[j].getAttribute('data-name') || '';
    }
    return '';
  }

  /* ── 나이스페이 결제창 JS SDK ────────────────────────────── */
  var sdkLoading = null;
  function loadNicepay() {
    if (window.AUTHNICE) return Promise.resolve();
    if (sdkLoading) return sdkLoading;
    var src = String(cfg.jsSdk || 'https://pay.nicepay.co.kr/v1/js/').trim();
    sdkLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () {
        if (window.AUTHNICE) resolve();
        else reject(new Error('나이스페이 결제창 스크립트가 준비되지 않았습니다.'));
      };
      s.onerror = function () { reject(new Error('나이스페이 결제창 스크립트를 불러오지 못했습니다.')); };
      document.head.appendChild(s);
    });
    return sdkLoading;
  }

  /* ── ① 주문 만들기 → ② 결제창 ────────────────────────────── */
  function startPayment() {
    var p = current();
    if (!p || state.busy) return;
    if (agree && !agree.checked) { say('이용약관과 개인정보 처리방침에 동의해 주세요.', 'bad'); return; }

    state.busy = true;
    payBtn.textContent = '주문을 만드는 중…';
    gate();

    call('/pay/ready', {
      productId: p.key,
      /* 금액은 보내지 않습니다 — 서버 상품표가 정합니다 */
      buyer: {
        name: (buyerName && buyerName.value.trim()) || '',
        tel: (buyerTel && buyerTel.value.trim()) || '',
        email: (buyerEmail && buyerEmail.value.trim()) || ''
      }
    }).then(function (r) {
      var d = r.data || {};
      if (!d.ok) {
        state.busy = false;
        payBtn.textContent = '나이스페이 결제창 열기';
        gate();
        say(esc(reasonText(d)), 'bad');
        return;
      }

      state.order = d;
      if (npAmount) npAmount.textContent = d.amountText || won(d.amount);

      if (d.mock) {
        state.busy = false;
        payBtn.textContent = '나이스페이 결제창 열기';
        gate();
        if (mockBox) mockBox.hidden = false;
        setBadge('모의 결제', '');
        say('모의 주문이 만들어졌습니다 (주문번호 <b>' + esc(d.orderId) + '</b>). 아래 <b>모의 결제 성공</b>을 눌러 승인·내려받기까지 확인하세요.', 'ok');
        return;
      }

      var v1 = d.nicepay && d.nicepay.v1;
      if (!v1) {
        state.busy = false;
        payBtn.textContent = '나이스페이 결제창 열기';
        gate();
        var legacy = d.nicepay && d.nicepay.legacy;
        say(legacy
          ? '나이스페이 키가 <b>예전 결제창 방식(MerchantKey)</b>으로 발급되었습니다. 이 방식은 결제창 전송 form 을 따로 붙여야 해서 아직 열지 않았습니다 (pg-config.js 주석 참고).'
          : '나이스페이 클라이언트 키가 서버에 아직 없습니다. 가맹 승인 뒤 <code>NICEPAY_CLIENT_ID</code> 를 넣으면 결제창이 열립니다.', 'bad');
        return;
      }

      loadNicepay().then(function () {
        var params = {
          clientId: v1.clientId,
          method: v1.method || 'card',
          orderId: v1.orderId,
          amount: v1.amount,
          goodsName: v1.goodsName,
          returnUrl: v1.returnUrl || String(cfg.returnUrl || '').trim()
        };
        /* 결제창에 미리 채울 구매자 정보 (없으면 빼고 보냅니다) */
        ['buyerName', 'buyerTel', 'buyerEmail', 'mallReserved'].forEach(function (k) {
          if (v1[k]) params[k] = v1[k];
        });
        if (!params.returnUrl) throw new Error('returnUrl 이 비어 있습니다 (pg-config.js).');

        /* 나이스페이 JS SDK v1 — 실패는 fnError 로 옵니다 */
        params.fnError = function (res) {
          state.busy = false;
          payBtn.textContent = '나이스페이 결제창 열기';
          gate();
          say('결제창을 열지 못했습니다: ' + esc((res && (res.msg || res.errorMsg)) || '알 수 없는 오류') +
            (res && res.errorMsg ? ' <span style="opacity:.75">(' + esc(res.errorMsg) + ')</span>' : ''), 'bad');
        };

        window.AUTHNICE.requestPay(params);
        /* 결제창이 열리면 단추를 원래대로 돌려 둡니다 (창을 닫으면 이 화면으로 돌아옵니다) */
        state.busy = false;
        payBtn.textContent = '나이스페이 결제창 열기';
        gate();
      }).catch(function (err) {
        state.busy = false;
        payBtn.textContent = '나이스페이 결제창 열기';
        gate();
        say(esc(err && err.message ? err.message : '결제창을 열지 못했습니다.'), 'bad');
      });
    }).catch(function () {
      state.busy = false;
      payBtn.textContent = '나이스페이 결제창 열기';
      gate();
      say('승인 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'bad');
    });
  }

  /* ── 모의 결제 (mock 모드 전용) ──────────────────────────── */
  function mockSettle(result) {
    if (!state.order) return;
    var oid = state.order.orderId;
    call('/pay/mock/settle', { orderId: oid, result: result }).then(function (r) {
      if (!r.data || !r.data.ok) { showFail(r.data, '모의 결제를 만들지 못했습니다.'); return null; }
      return call('/pay/approve', r.data.payload).then(function (a) {
        if (!a.data || !a.data.ok) { showFail(a.data, '모의 승인에 실패했습니다.'); return; }
        if (mockBox) mockBox.hidden = true;
        showPaid(a.data, '<b>모의 결제</b>입니다 — 실제로 돈이 나가지 않았습니다.');
      });
    }).catch(function () { showFail({}, '승인 서버에 연결하지 못했습니다.'); });
  }

  /* ── 시작 ───────────────────────────────────────────────── */
  function fillProducts(list) {
    if (!sel || !list || !list.length) return;
    var keep = sel.value;
    sel.innerHTML = list.filter(function (p) { return p.enabled !== false && p.price != null; })
      .map(function (p) {
        return '<option value="' + esc(p.id) + '" data-name="' + esc(p.name) + '" data-amount="' + Number(p.price) + '">' +
          esc(p.name) + ' — ' + won(p.price) + '</option>';
      }).join('');
    if (keep) {
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === keep) { sel.selectedIndex = i; break; }
    }
  }

  function init() {
    renderStatus();
    syncAmount();
    if (agree) agree.addEventListener('change', gate);
    if (sel) sel.addEventListener('change', syncAmount);
    if (payBtn) payBtn.addEventListener('click', startPayment);
    if (el('mockOk')) el('mockOk').addEventListener('click', function () { mockSettle('success'); });
    if (el('mockNo')) el('mockNo').addEventListener('click', function () { mockSettle('fail'); });

    if (handleReturn()) { state.ready = false; gate(); return; }

    if (MODE === 'off' || !API) {
      state.ready = false;
      gate();
      setBadge('연결 준비 중', '');
      say('지금은 카드 결제가 닫혀 있습니다 (나이스페이 가맹 심사 중). 그동안은 <a href="../order.html" style="color:var(--t-accent-link)">주문서</a>로 무통장 입금하시면 확인 뒤 라이선스 코드를 보내 드립니다.', '');
      return;
    }

    getJson('/health').then(function (h) {
      state.mock = !!(h && h.mock);
      if (state.mock) {
        setBadge('모의 결제', '');
        if (mockBox) mockBox.hidden = true; /* 주문을 만든 뒤에 보여 줍니다 */
        say('승인 서버가 <b>모의 모드</b>입니다 — 흐름만 확인할 수 있고 실제 결제는 되지 않습니다.', '');
      } else if (h && h.configured && h.configured.clientId && h.configured.returnUrl) {
        setBadge('결제창 열 수 있음', 'ok');
        say('나이스페이 결제창을 열 준비가 되었습니다. 약관에 동의하고 결제 단추를 눌러 주세요.', '');
      } else {
        setBadge('키 대기 중', '');
        say('승인 서버는 연결되었지만 나이스페이 키가 아직 없습니다. 가맹 승인 뒤 서버에 키를 넣으면 결제창이 열립니다.', '');
      }
      state.ready = true;
      gate();
      return getJson('/products').then(function (p) {
        if (p && p.products) { state.products = p.products; fillProducts(p.products); syncAmount(); }
      });
    }).catch(function () {
      state.ready = false;
      gate();
      setBadge('서버 연결 실패', 'bad');
      say('승인 서버에 연결하지 못했습니다(' + esc(API) + '). 주소가 맞는지 확인해 주세요. 그동안은 <a href="../order.html" style="color:var(--t-accent-link)">주문서</a>로 무통장 입금하실 수 있습니다.', 'bad');
    });
  }

  init();
})();
