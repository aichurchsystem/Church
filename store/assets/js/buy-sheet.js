/* 목회 스토어 — 구매 창 공용 부품 (2026-12-18 개편 3차 · 이용 방식·호스팅 기간)
   ────────────────────────────────────────────────────────────────
   여섯 상품 페이지가 모두 이 파일 하나를 불러 씁니다. 구매 창의
   마크업·동작·계산이 여기 한 곳에만 있습니다(페이지마다 복사하지 않음).

   ■ 새 상품 페이지에서 쓰는 법 — 아래 두 가지만 넣으면 끝납니다.

     1) 구매 창을 그려 넣을 자리 (상품 값만 바꿔 씁니다)
        <div id="buySheet" hidden
             data-name="설교 노트"                 ← 서버 PRICES 의 상품 이름과 같게
             data-key="snote"                     ← 다운로드 카드 키
             data-zip="설교-노트.zip"               ← 받기 파일 이름
             data-icon="assets/img/apps/02-snote.svg"
             data-subtitle="1교회 1라이선스 · 본문·개요·원고"
             data-base="100000" data-ai="50000"
             data-self="80000" data-both="30000"
             data-hosting="1"></div>             ← 호스팅이 붙는 프로그램만(교회 인명부·성경 1년 1독·성경 골든벨)
                                                    이 속성이 없으면 파일형 고정 · 이용 방식 선택 UI 숨김
        · 호스팅 프로그램은 기본이 서버형이고, 구매자는 서버형 / 파일형을 고릅니다.
          노회 인명부는 data-name="노회 인명부" data-hosting="1" 로 넣으면 파일형이 기본이 되고
          '파일형은 홈 화면 앱 설치까지는 안 되고 브라우저로 열어 씁니다' 안내가 붙습니다.
          (기본값을 파일형으로 바꾸려면 data-delivery-default="file")
        · 서버형이면 호스팅 기간(1년 / 3년 선납)을 고릅니다. 첫해 호스팅은 앱 값에 포함이라
          금액은 더하지 않고, 고른 값을 갱신 기간(delivery·hostingTerm)으로 서버에 넘깁니다.

     2) 스크립트 (config.js 를 먼저)
        <script src="assets/js/config.js"></script>
        <script src="assets/js/buy-sheet.js?v=20261218d"></script>

     [구매](class="js-buy") 단추는 어디에 있든 이 부품이 찾아서 엽니다.
   ────────────────────────────────────────────────────────────────
   · 가격: 체크박스 세 개(정가 / AI 목회 도구 구매자 / 미자립 교회 구매자) 복수 선택.
     AI+미자립을 함께 켜면 두 할인이 합쳐진 금액(기존 '구독자 + 미자립' 값).
   · AI 목회 도구 구매자: 이름·유튜브 아이디 → [확인] → Apps Script subCheck 로
     명부(유튜브 구독자) 대조. 확인되면 '확인됨 · 할인 적용', 아니면
     '명부에서 찾지 못했습니다' 와 할인 없음.
   · 미자립 교회 구매자: 이름·교회명·노회·성도 수·전화번호·주소 여섯 칸.
     접수만 하고 할인은 목사님 확인 뒤에 붙습니다 — 금액은 할인 전 그대로,
     '확인 대기 중' 을 표시합니다.
   · 결제 방법: 무통장 입금(지금 고를 수 있음) / 카드 결제(나이스페이 가맹 심사 뒤,
     고를 수 없음). 무통장은 이름·연락처·교회명만 받고 [구매하기] 한 번으로 끝.
   · 주문: assets/js/config.js 의 verifyEndpoint 로 action 'order' 를 보내고,
     같은 창에서 주문번호·금액·입금 계좌(MJ_STORE.account)를 보여 줍니다.
   · 금액 계산은 화면의 금액표로 하고, 실제 접수·금액은 서버가 다시 정합니다.
   · 보내는 값(2026-12-18 3차): delivery 'server' | 'file', hostingTerm '1y' | '3y'
     (파일형·호스팅 없는 상품은 delivery 'file', hostingTerm '').
   · 움직임은 prefers-reduced-motion 을 존중합니다.
   ──────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var PUB = window.MJ_STORE || {};
  var ENDPOINT = PUB.verifyEndpoint || '';
  var ACCT = PUB.account || null;

  /* 2026-12-21 — 구매 창을 「한 번 만들어 두는 부품」에서 「열 때 만드는 함수(buildSheet)」로 바꿈.
     · 상품 페이지: #buySheet 의 data-* 로 한 번 만들어 두고 [구매](.js-buy) 단추에 붙인다.
     · 첫 화면: 상품 카드의 [바로 결제](.js-quickbuy) 가 가진 data-* 로 그 자리에서 새로 만들어
       바로 연다(페이지 이동 없음). 새로 만들 때마다 앞 창은 destroy() 로 걷어낸다.
     · 창 안: 주문을 마치면 계좌이체 QR(assets/js/pay-qr.js)을 그린다. 나이스페이 자리는
       assets/js/pay-nicepay.js — 지금은 MID 가 비어 있어 「준비 중」. */
  function readAttrs(el) {
    return {
      name: el.getAttribute('data-name') || '',
      key: el.getAttribute('data-key') || '',
      zip: el.getAttribute('data-zip') || '',
      icon: el.getAttribute('data-icon') || '',
      subtitle: el.getAttribute('data-subtitle') || '',
      base: Number(el.getAttribute('data-base')) || 0,
      ai: Number(el.getAttribute('data-ai')) || 0,
      self: Number(el.getAttribute('data-self')) || 0,
      both: Number(el.getAttribute('data-both')) || 0,
      hosting: el.getAttribute('data-hosting') === '1' || el.getAttribute('data-hosting') === 'true',
      deliveryDefault: el.getAttribute('data-delivery-default') || ''
    };
  }

  function buildSheet(attrs) {
  attrs = attrs || {};
  var NAME = attrs.name || '';
  var KEY = attrs.key || '';
  var ZIP = attrs.zip || '';
  var ICON = attrs.icon || '';
  var SUBTITLE = attrs.subtitle || '';
  var PRICE = { base: attrs.base || 0, ai: attrs.ai || 0, self: attrs.self || 0, both: attrs.both || 0 };
  /* 이용 방식 — 호스팅이 붙는 프로그램만(교회 인명부·성경 1년 1독·성경 골든벨) 고를 수 있다 */
  var HOSTING = !!attrs.hosting;
  var PRESBY = /노회\s*인명부/.test(NAME);   /* 노회 인명부 — 파일형 기본 + 브라우저 안내 */
  var DELIVERY_DEFAULT = (attrs.deliveryDefault || (PRESBY ? 'file' : 'server')) === 'file' ? 'file' : 'server';
  var FILE_NOTE_PRESBY = '파일형은 홈 화면 앱 설치까지는 안 되고 브라우저로 열어 씁니다.';
  var PRESBY_LEAD = '노회 인명부는 파일형이 기본이고, 서버형도 고를 수 있습니다.';

  function won(n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; }
  function man(n) {
    var v = Number(n || 0);
    if (v >= 10000 && v % 10000 === 0) return (v / 10000).toLocaleString('ko-KR') + '만 원';
    return won(v);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ── 구매 창 마크업 (한 곳) ── */
  var HTML =
    '<div class="pl-sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
      '<div class="pl-veil" data-close></div>' +
      '<div class="pl-panel" id="sheetPanel">' +
        '<div class="pl-grab" aria-hidden="true"></div>' +
        '<div class="pl-panel-head">' +
          '<img src="' + esc(ICON) + '" alt="" width="42" height="42">' +
          '<div>' +
            '<p class="t" id="sheetTitle">' + esc(NAME) + ' 구매</p>' +
            '<p class="s" id="sheetSub">' + esc(SUBTITLE) + '</p>' +
          '</div>' +
          '<button class="pl-close" type="button" data-close aria-label="닫기">' +
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
          '</button>' +
        '</div>' +

        '<div class="pl-preview-note"><b>안내</b><span>이 창에서 바로 주문하고 입금 계좌까지 안내받습니다.</span></div>' +

        '<form class="pl-buy" id="buyForm" novalidate autocomplete="off">' +
          '<div class="pl-delivery" id="deliveryBox" hidden>' +
            '<p class="pl-sec-k">이용 방식</p>' +
            '<p class="pl-deliv-lead" id="delivLead" hidden>' + esc(PRESBY_LEAD) + '</p>' +
            '<div class="pl-deliv-grid" role="radiogroup" aria-label="이용 방식">' +
              '<label class="pl-deliv-card">' +
                '<input type="radio" name="delivery" value="server">' +
                '<span class="tx"><b>서버형</b><span>전용 주소·서버로 열어 드립니다. 1년 호스팅 포함(앱 값에 포함), 1년 뒤부터 1년 3만 원 또는 3년 선납 6만 원.</span></span>' +
              '</label>' +
              '<label class="pl-deliv-card">' +
                '<input type="radio" name="delivery" value="file">' +
                '<span class="tx"><b>파일형</b><span>파일로 받아 교회 주소나 컴퓨터에 두고 쓰십니다. 기간 제한·갱신 비용 없음(서버·자동 갱신 없음).</span></span>' +
              '</label>' +
            '</div>' +
            '<p class="pl-deliv-note" id="delivNote" hidden></p>' +
            '<div class="pl-hosting" id="hostingBox">' +
              '<p class="pl-sec-k">호스팅 기간</p>' +
              '<div class="pl-term-grid" role="radiogroup" aria-label="호스팅 기간">' +
                '<label class="pl-term">' +
                  '<input type="radio" name="hostingTerm" value="1y" checked>' +
                  '<span class="tx"><b>1년</b><span>30,000원 · 첫해 값에 포함</span></span>' +
                '</label>' +
                '<label class="pl-term">' +
                  '<input type="radio" name="hostingTerm" value="3y">' +
                  '<span class="tx"><b>3년 선납</b><span>60,000원 · 첫해 값에 포함, 2년분 추가</span></span>' +
                '</label>' +
              '</div>' +
              '<p class="pl-hosting-note">첫해 호스팅은 앱 값에 이미 들어 있어 <b>지금 결제 금액은 그대로</b>입니다. 이 선택은 갱신 시점과 기간을 정하는 값입니다 — 갱신: 1년 뒤 3만 원 / 3년 선납 6만 원.</p>' +
            '</div>' +
          '</div>' +
          '<div class="pl-choose" role="group" aria-label="가격 선택">' +
            '<div class="pl-opt">' +
              '<label class="pl-opt-row">' +
                '<input type="checkbox" name="tier" value="base" checked>' +
                '<span class="pl"><b>정가</b></span>' +
                '<span class="pv" id="pvBase">' + esc(man(PRICE.base)) + '</span>' +
              '</label>' +
            '</div>' +
            '<div class="pl-opt">' +
              '<label class="pl-opt-row">' +
                '<input type="checkbox" name="tier" value="ai">' +
                '<span class="pl"><b>AI 목회 도구 구매자</b></span>' +
                '<span class="pv" id="pvAI">' + esc(man(PRICE.ai)) + '</span>' +
              '</label>' +
              '<div class="pl-subfields" id="aiFields" hidden>' +
                '<label class="pl-fld"><span>이름</span><input type="text" id="aiName" name="aiName" placeholder="이름" maxlength="20"></label>' +
                '<label class="pl-fld"><span>유튜브 아이디</span><input type="text" id="youtubeId" name="youtube" placeholder="@아이디" maxlength="40" autocapitalize="off" spellcheck="false"></label>' +
                '<button class="btn btn-line btn-sm pl-check-btn" type="button" id="aiCheckBtn">확인</button>' +
                '<p class="pl-check-msg" id="aiMsg" role="status" aria-live="polite"></p>' +
              '</div>' +
            '</div>' +
            '<div class="pl-opt">' +
              '<label class="pl-opt-row">' +
                '<input type="checkbox" name="tier" value="self">' +
                '<span class="pl"><b>미자립 교회 구매자</b></span>' +
                '<span class="pv" id="pvSelf">' + esc(man(PRICE.self)) + '</span>' +
              '</label>' +
              '<div class="pl-subfields" id="selfFields" hidden>' +
                '<label class="pl-fld"><span>이름</span><input type="text" id="selfName" name="selfName" placeholder="담임 목사 이름" maxlength="30"></label>' +
                '<label class="pl-fld"><span>교회명</span><input type="text" id="churchName" name="churchName" placeholder="교회 이름" maxlength="40"></label>' +
                '<label class="pl-fld"><span>노회</span><input type="text" id="presbytery" name="presbytery" placeholder="예: 서울강동노회" maxlength="40"></label>' +
                '<label class="pl-fld"><span>성도 수</span><input type="text" id="memberCount" name="memberCount" placeholder="예: 50" inputmode="numeric" maxlength="6"></label>' +
                '<label class="pl-fld"><span>전화번호</span><input type="tel" id="selfPhone" name="phone" placeholder="010-0000-0000" maxlength="20"></label>' +
                '<label class="pl-fld"><span>주소</span><input type="text" id="address" name="address" placeholder="교회 주소" maxlength="120"></label>' +
                '<p class="pl-check-msg" id="selfMsg" role="status" aria-live="polite">목사님 확인 뒤 할인 적용 · 확인 대기 중</p>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="pl-total"><span>결제 금액</span><b id="total1"></b></div>' +
          '<p class="pl-total-note" id="totalNote"></p>' +

          '<div class="pl-pays" role="radiogroup" aria-label="결제 방법">' +
            '<label class="pl-pay-item is-on">' +
              '<input type="radio" name="pay" value="bank" checked>' +
              '<span class="ico"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.5 9.5 12 4l8.5 5.5M5.5 10v8M10 10v8M14 10v8M18.5 10v8M3.5 19.5h17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>' +
              '<span class="tx"><b>무통장 입금</b><span>아래 계좌로 입금합니다</span></span>' +
              '<span class="st st--ok">지금 가능</span>' +
            '</label>' +
            '<div class="pl-acct">' +
              '<span><b data-acct="bank"></b> <b data-acct="no"></b><br><small>예금주 <span data-acct="holder"></span></small></span>' +
              '<button class="cp" type="button" data-copy-acct>복사</button>' +
            '</div>' +
            '<label class="pl-pay-item is-dim is-off" aria-disabled="true" id="cardPayItem">' +
              '<input type="radio" name="pay" value="card" disabled>' +
              '<span class="ico"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2.8" y="5.5" width="18.4" height="13" rx="2.6" stroke="currentColor" stroke-width="1.7"/><path d="M2.8 10h18.4M6.5 14.6h3.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>' +
              '<span class="tx"><b>신용카드 · QR 결제</b><span id="cardPayNote">나이스페이 가맹 심사 뒤 열립니다</span></span>' +
              '<span class="st st--soon" id="cardPaySt">준비 중</span>' +
            '</label>' +
          '</div>' +

          '<div class="pl-subfields pl-buyer" id="buyerFields">' +
            '<label class="pl-fld"><span>이름</span><input type="text" id="buyerName" name="buyerName" placeholder="이름" maxlength="30"></label>' +
            '<label class="pl-fld"><span>연락처</span><input type="tel" id="buyerPhone" name="buyerPhone" placeholder="010-0000-0000" maxlength="20"></label>' +
            '<label class="pl-fld"><span>교회명</span><input type="text" id="buyerChurch" name="buyerChurch" placeholder="교회 이름" maxlength="40"></label>' +
          '</div>' +

          '<div class="pl-sheet-actions">' +
            '<button class="btn btn-gold" type="submit" id="buySubmit">구매하기</button>' +
          '</div>' +
          '<p class="pl-sheet-foot">구매하시면 개인정보 수집·이용에 동의하는 것으로 봅니다. 지금은 무통장 입금으로 받습니다.</p>' +
          '<p class="pl-buy-msg" id="buyMsg" role="alert" hidden></p>' +
        '</form>' +

        '<div class="pl-result" id="orderDone" hidden>' +
          '<div class="pl-done">' +
            '<div class="ck"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 12.5 9.5 17.5 19.5 6.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
            '<h3>주문이 접수되었습니다</h3>' +
            '<p>아래 QR로 입금하시면 확인 뒤 받기 버튼이 열립니다.</p>' +
          '</div>' +
          '<div class="pl-qr" id="qrBlock" hidden>' +
            '<div class="pl-qr-hd"><b>계좌이체 QR</b><span class="chk" id="qrChk">주문번호·금액·상품명 일치</span></div>' +
            '<div class="pl-qr-body">' +
              '<div class="pl-qr-code" id="qrCode" role="img" aria-label="계좌이체 입금 QR"></div>' +
              '<div class="pl-qr-info">' +
                '<p class="amt" id="qrAmt"></p>' +
                '<p class="acct"><b data-acct="bank"></b> <b data-acct="no"></b></p>' +
                '<p class="holder">예금주 <span data-acct="holder"></span></p>' +
                '<div class="pl-qr-btns">' +
                  '<button class="btn btn-gold btn-sm" type="button" id="qrSave">QR 저장</button>' +
                  '<button class="btn btn-line btn-sm" type="button" data-copy-acct>계좌 복사</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<p class="pl-qr-guide">휴대폰 <b>카메라</b>로 QR을 찍으면 계좌·금액·주문번호가 보입니다. 은행 앱에서 <b id="qrAmt2"></b>을 보내 주시고, 입금자명에 주문번호(<b id="qrNo"></b>)를 적어 주시면 확인이 빨라요.</p>' +
            '<p class="pl-qr-bad" id="qrBad" hidden>QR 내용이 주문과 맞지 않습니다. 창을 닫았다 다시 열어 주세요.</p>' +
          '</div>' +
          '<div class="pl-acct" id="qrFallback" hidden>' +
            '<span><b data-acct="bank"></b> <b data-acct="no"></b><br><small>예금주 <span data-acct="holder"></span></small></span>' +
            '<button class="cp" type="button" data-copy-acct>복사</button>' +
          '</div>' +
          '<div class="pl-receipt">' +
            '<div class="r"><span>주문번호</span><b id="rcNo"></b></div>' +
            '<div class="r"><span>상품</span><b id="rcProduct"></b></div>' +
            '<div class="r"><span>이용 방식</span><b id="rcDelivery"></b></div>' +
            '<div class="r"><span>결제 금액</span><b id="rcAmount"></b></div>' +
            '<div class="r"><span>입금자명</span><b id="rcDeposit"></b></div>' +
          '</div>' +
          '<p class="pl-total-note" id="rcNote"></p>' +
          '<div class="pl-sheet-actions">' +
            '<button class="btn btn-gold" type="button" id="getBtn">받기</button>' +
            '<button class="btn btn-line" type="button" data-close>닫기</button>' +
          '</div>' +
          '<button class="pl-neworder" type="button" id="newOrderBtn">새 주문하기</button>' +
          '<p class="pl-get-msg" id="getMsg" role="status" aria-live="polite">입금 확인 뒤에 받을 수 있습니다.</p>' +
          '<p class="pl-sheet-foot">나중에 <a href="download/index.html">다운로드 페이지</a>에서 주문번호로도 받으실 수 있습니다.</p>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.body.insertAdjacentHTML('beforeend', HTML);
  var sheet = document.getElementById('sheet');
  var panel = document.getElementById('sheetPanel');
  var form = document.getElementById('buyForm');
  var result = document.getElementById('orderDone');

  var cbBase = sheet.querySelector('input[name="tier"][value="base"]');
  var cbAI = sheet.querySelector('input[name="tier"][value="ai"]');
  var cbSelf = sheet.querySelector('input[name="tier"][value="self"]');
  var aiFields = document.getElementById('aiFields');
  var selfFields = document.getElementById('selfFields');
  var buyerFields = document.getElementById('buyerFields');
  var aiMsg = document.getElementById('aiMsg');
  var aiCheckBtn = document.getElementById('aiCheckBtn');
  var totalEl = document.getElementById('total1');
  var totalNote = document.getElementById('totalNote');
  var buyMsg = document.getElementById('buyMsg');
  var buySubmit = document.getElementById('buySubmit');
  var aiNameEl = document.getElementById('aiName');
  var ytIdEl = document.getElementById('youtubeId');
  var selfNameEl = document.getElementById('selfName');
  var churchEl = document.getElementById('churchName');
  var presbEl = document.getElementById('presbytery');
  var countEl = document.getElementById('memberCount');
  var selfPhoneEl = document.getElementById('selfPhone');
  var addressEl = document.getElementById('address');
  var buyerNameEl = document.getElementById('buyerName');
  var buyerPhoneEl = document.getElementById('buyerPhone');
  var buyerChurchEl = document.getElementById('buyerChurch');
  var getBtn = document.getElementById('getBtn');
  var getMsg = document.getElementById('getMsg');
  var payRadios = [].slice.call(sheet.querySelectorAll('input[name="pay"]'));
  var deliveryBox = document.getElementById('deliveryBox');
  var delivLead = document.getElementById('delivLead');
  var delivNote = document.getElementById('delivNote');
  var hostingBox = document.getElementById('hostingBox');
  var deliveryRadios = [].slice.call(sheet.querySelectorAll('input[name="delivery"]'));
  var termRadios = [].slice.call(sheet.querySelectorAll('input[name="hostingTerm"]'));

  var lastFocus = null;
  var closeTimer = null;
  var subState = 'idle';     /* idle | checking | ok | none | error */
  var subSeq = 0;
  var busy = false;
  var CURRENT = { no: '', amount: 0, deposit: '', opened: false, qrText: '' };

  /* ── 나이스페이(신용카드·QR) 자리 — assets/js/pay-nicepay.js ──
     MID·상점키·승인 서버 주소가 다 채워져 MJNice.isReady() 가 참이 될 때만 고를 수 있다.
     지금은 MID 가 비어 있어 늘 false → 「준비 중」. 가짜 성공은 만들지 않는다. */
  var cardPayItem = document.getElementById('cardPayItem');
  var cardPayRadio = sheet.querySelector('input[name="pay"][value="card"]');
  var cardPayNote = document.getElementById('cardPayNote');
  var cardPaySt = document.getElementById('cardPaySt');
  function niceReady() { return !!(window.MJNice && window.MJNice.isReady && window.MJNice.isReady()); }
  function paintNicepay() {
    if (!cardPayItem || !cardPayRadio) return;
    var ready = niceReady();
    cardPayRadio.disabled = !ready;
    cardPayItem.classList.toggle('is-off', !ready);
    cardPayItem.classList.toggle('is-dim', !ready);
    cardPayItem.setAttribute('aria-disabled', ready ? 'false' : 'true');
    if (cardPayNote) cardPayNote.textContent = ready ? '나이스페이 결제창으로 카드·QR 결제' : '나이스페이 가맹 심사 뒤 열립니다';
    if (cardPaySt) {
      cardPaySt.textContent = ready ? '열림' : '준비 중';
      cardPaySt.className = 'st ' + (ready ? 'st--ok' : 'st--soon');
    }
    if (!ready) cardPayRadio.checked = false;
  }
  paintNicepay();

  /* ── 입금 계좌 (assets/js/config.js 한 곳) ── */
  function paintAccount() {
    if (!ACCT) return;
    [].slice.call(sheet.querySelectorAll('[data-acct]')).forEach(function (el) {
      var k = el.getAttribute('data-acct');
      el.textContent = ACCT[k] || '';
    });
  }
  paintAccount();

  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = '복사됨';
      setTimeout(function () { btn.textContent = old; }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done();
    }
  }

  /* ── 계좌이체 QR (assets/js/pay-qr.js) ──
     QR 글에는 계좌·금액·주문번호·상품명이 들어간다. 그리기 전에 늘 대조한다 —
     받은 주문(주문번호·금액·상품명)과 QR 금액이 다르면 그리지 않고 경고만 남긴다. */
  var qrBlock = document.getElementById('qrBlock');
  var qrCode = document.getElementById('qrCode');
  var qrChk = document.getElementById('qrChk');
  var qrBad = document.getElementById('qrBad');
  var qrAmt = document.getElementById('qrAmt');
  var qrAmt2 = document.getElementById('qrAmt2');
  var qrNo = document.getElementById('qrNo');
  var qrFallback = document.getElementById('qrFallback');
  var qrSaveBtn = document.getElementById('qrSave');

  function renderQr(no, amount, product) {
    if (!qrBlock || !qrCode) return false;
    var QR = window.MJPayQR;
    if (!ACCT || !QR || !no || !(Number(amount) > 0)) {
      qrBlock.hidden = true; CURRENT.qrText = '';
      if (qrFallback) qrFallback.hidden = false;
      return false;
    }
    var text = QR.buildText({
      bank: ACCT.bank, account: ACCT.no, holder: ACCT.holder,
      amount: amount, no: no, product: product
    });
    var v = QR.verify(text, { no: no, amount: amount, product: product, account: ACCT.no });
    var ok = !!(v && v.ok);
    qrBlock.hidden = false;
    if (qrChk) { qrChk.textContent = ok ? '주문번호·금액·상품명 일치' : '확인 필요'; qrChk.classList.toggle('is-bad', !ok); }
    if (qrBad) qrBad.hidden = ok;
    if (qrFallback) qrFallback.hidden = ok;
    if (!ok) { qrCode.innerHTML = ''; CURRENT.qrText = ''; return false; }
    qrCode.innerHTML = QR.svg(text, '입금 QR — ' + product + ' ' + won(amount));
    if (qrAmt) qrAmt.textContent = won(amount);
    if (qrAmt2) qrAmt2.textContent = won(amount);
    if (qrNo) qrNo.textContent = no;
    CURRENT.qrText = text;
    return true;
  }

  if (qrSaveBtn) qrSaveBtn.addEventListener('click', function () {
    if (!CURRENT.qrText || !window.MJPayQR) return;
    window.MJPayQR.savePng(CURRENT.qrText, '목회스토어-입금QR-' + (CURRENT.no || '') + '.png');
  });

  /* ── 금액 계산 ──
     정가에서 '확인된' 할인만 뺍니다.
     · AI 목회 도구 구매자 — 명부에서 확인(subState = ok)된 때만 할인
     · 미자립 교회 구매자 — 아직 확인 전이라 할인을 미리 빼지 않습니다(확인 대기 중).
       목사님이 확인하시면 그때 미자립 할인(또는 두 할인 합산가)이 붙습니다. */
  function compute() {
    var ai = !!(cbAI && cbAI.checked);
    var self = !!(cbSelf && cbSelf.checked);
    var aiOk = ai && subState === 'ok';
    var selfOk = false;   /* 확인 전에는 미자립 할인을 적용하지 않는다 */
    var amt;
    if (aiOk && selfOk) amt = PRICE.both;
    else if (aiOk) amt = PRICE.ai;
    else if (selfOk) amt = PRICE.self;
    else amt = PRICE.base;
    return { amt: amt, ai: ai, self: self, aiOk: aiOk, selfOk: selfOk };
  }

  function paintAI() {
    if (!aiMsg) return;
    aiMsg.classList.remove('is-ok', 'is-none');
    if (!cbAI || !cbAI.checked) { aiMsg.textContent = ''; return; }
    var name = (aiNameEl && aiNameEl.value || '').trim();
    var id = (ytIdEl && ytIdEl.value || '').trim();
    if (subState === 'ok') {
      aiMsg.textContent = '확인됨 · 할인 적용';
      aiMsg.classList.add('is-ok');
    } else if (subState === 'checking') {
      aiMsg.textContent = '명부와 맞춰 보고 있습니다…';
    } else if (subState === 'none') {
      aiMsg.textContent = '명부에서 찾지 못했습니다';
      aiMsg.classList.add('is-none');
    } else if (subState === 'error') {
      aiMsg.textContent = '지금은 확인하지 못했습니다. 잠시 뒤 다시 눌러 주세요.';
      aiMsg.classList.add('is-none');
    } else {
      aiMsg.textContent = (!name || !id)
        ? '이름과 유튜브 아이디를 적어 주세요.'
        : '확인을 누르면 명부에 있는지 대조합니다.';
    }
  }

  function update() {
    var c = compute();
    if (totalEl) totalEl.textContent = won(c.amt);
    if (totalNote) {
      var note = '';
      if (c.aiOk && c.self) {
        note = 'AI 목회 도구 구매자 할인이 적용되었습니다. 미자립 교회 구매자 할인은 목사님 확인 뒤 적용됩니다 — 확인 대기 중.';
      } else if (c.aiOk) {
        note = 'AI 목회 도구 구매자 할인이 적용되었습니다.';
      } else if (c.self) {
        note = '미자립 교회 구매자 할인은 목사님 확인 뒤 적용됩니다 — 확인 대기 중.';
      }
      if (c.ai && !c.aiOk) {
        var tail = subState === 'none'
          ? '명부에서 찾지 못해 할인이 적용되지 않았습니다.'
          : 'AI 목회 도구 구매자 확인 전에는 정가로 계산합니다.';
        note += (note ? ' ' : '') + tail;
      }
      totalNote.textContent = note;
    }
    if (aiFields) aiFields.hidden = !c.ai;
    if (selfFields) selfFields.hidden = !c.self;
    if (buyerFields) buyerFields.hidden = c.self;   /* 미자립 여섯 칸에 이름·교회명·전화번호가 함께 있다 */
    paintAI();
  }

  /* ── 체크박스: 정가와 할인 항목은 서로 풀리고, AI+미자립은 함께 설 수 있다 ── */
  function normalizeTier(changed) {
    if (!cbBase || !cbAI || !cbSelf) return;
    if (changed === cbBase) {
      if (cbBase.checked) { cbAI.checked = false; cbSelf.checked = false; subState = 'idle'; }
      else if (!cbAI.checked && !cbSelf.checked) cbBase.checked = true;
    } else {
      if (cbAI.checked || cbSelf.checked) cbBase.checked = false;
      else cbBase.checked = true;
    }
  }
  [cbBase, cbAI, cbSelf].forEach(function (cb) {
    if (!cb) return;
    cb.addEventListener('change', function () {
      normalizeTier(cb);
      if (cb === cbAI && !cb.checked) subState = 'idle';
      update();
      if (cb === cbAI && cb.checked && aiNameEl) aiNameEl.focus();
      if (cb === cbSelf && cb.checked && selfNameEl) selfNameEl.focus();
    });
  });

  /* ── AI 목회 도구 구매자 명부 대조 (Apps Script subCheck) — [확인]을 누를 때만 ── */
  function resetSub() { subState = 'idle'; update(); }
  if (aiNameEl) aiNameEl.addEventListener('input', function () { if (subState !== 'idle') resetSub(); });
  if (ytIdEl) ytIdEl.addEventListener('input', function () { if (subState !== 'idle') resetSub(); });

  function runSubCheck() {
    var name = (aiNameEl && aiNameEl.value || '').trim();
    var id = (ytIdEl && ytIdEl.value || '').trim();
    if (!name || !id) { subState = 'idle'; update(); if (aiNameEl) (name ? ytIdEl : aiNameEl).focus(); return; }
    if (!ENDPOINT) { subState = 'error'; update(); return; }
    var seq = ++subSeq;
    subState = 'checking';
    update();
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'subCheck', name: name, youtube: id })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (seq !== subSeq) return;
      subState = (res && res.ok && res.found) ? 'ok' : (res && res.ok ? 'none' : 'error');
      update();
    }).catch(function () {
      if (seq !== subSeq) return;
      subState = 'error';
      update();
    });
  }
  if (aiCheckBtn) aiCheckBtn.addEventListener('click', runSubCheck);
  if (ytIdEl) ytIdEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); runSubCheck(); }
  });

  /* ── 이용 방식(서버형 / 파일형) · 호스팅 기간 ──
     · 호스팅이 붙는 상품에만 고르게 한다(data-hosting="1"). 나머지는 파일형 고정.
     · 서버형이면 호스팅 기간을 1년 / 3년 선납 중에 고른다. 첫해는 앱 값에 포함이라
       금액은 바꾸지 않고, 고른 값을 갱신 기간(delivery·hostingTerm)으로 넘긴다. */
  function paintDelivery() {
    if (!HOSTING || !deliveryBox) return;
    var d = currentDelivery();
    if (hostingBox) hostingBox.hidden = d !== 'server';
    if (delivLead) delivLead.hidden = !PRESBY;
    if (delivNote) {
      delivNote.hidden = !(PRESBY && d === 'file');
      delivNote.textContent = (PRESBY && d === 'file') ? FILE_NOTE_PRESBY : '';
    }
  }

  function currentDelivery() {
    if (!HOSTING) return 'file';
    var r = sheet.querySelector('input[name="delivery"]:checked');
    return (r && r.value === 'server') ? 'server' : (r && r.value === 'file') ? 'file' : DELIVERY_DEFAULT;
  }

  function currentTerm() {
    if (!HOSTING || currentDelivery() !== 'server') return '';
    var r = sheet.querySelector('input[name="hostingTerm"]:checked');
    return (r && r.value === '3y') ? '3y' : '1y';
  }

  function deliveryText(d, term) {
    if (d === 'server') return '서버형 · ' + (term === '3y' ? '3년 선납' : '1년');
    return PRESBY ? '파일형(브라우저로 열어 씀)' : '파일형';
  }

  if (HOSTING && deliveryBox) {
    deliveryBox.hidden = false;
    deliveryRadios.forEach(function (r) {
      r.checked = r.value === DELIVERY_DEFAULT;
      r.addEventListener('change', paintDelivery);
    });
    termRadios.forEach(function (r) {
      r.addEventListener('change', paintDelivery);
    });
    paintDelivery();
  }

  /* ── 결제 방법: 지금은 무통장만 고를 수 있다(카드는 disabled) ── */
  payRadios.forEach(function (r) {
    r.addEventListener('change', function () {
      var item = r.closest('.pl-pay-item');
      var on = item && item.querySelector('input[name="pay"]');
      payRadios.forEach(function (x) {
        var it = x.closest('.pl-pay-item');
        if (it) it.classList.toggle('is-on', x.checked);
      });
    });
  });

  /* ── 칸 표시 ── */
  function mark(el, bad) {
    var box = el && el.closest ? el.closest('.pl-fld') : null;
    if (box) box.classList.toggle('is-bad', !!bad);
  }
  [aiNameEl, ytIdEl, selfNameEl, churchEl, presbEl, countEl, selfPhoneEl, addressEl,
   buyerNameEl, buyerPhoneEl, buyerChurchEl].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', function () { mark(el, false); if (buyMsg) buyMsg.hidden = true; });
  });

  function sayBuy(text) {
    if (!buyMsg) return;
    buyMsg.textContent = text || '';
    buyMsg.hidden = !text;
  }

  function digits(s) { return String(s || '').replace(/[^0-9]/g, ''); }

  /* ── 주문 접수 ── */
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    sayBuy('');
    var c = compute();
    var errs = [];
    var aiName = (aiNameEl && aiNameEl.value || '').trim();
    var ytId = (ytIdEl && ytIdEl.value || '').trim();
    var selfName = (selfNameEl && selfNameEl.value || '').trim();
    var selfChurch = (churchEl && churchEl.value || '').trim();
    var presb = (presbEl && presbEl.value || '').trim();
    var count = (countEl && countEl.value || '').trim();
    var selfPhone = (selfPhoneEl && selfPhoneEl.value || '').trim();
    var address = (addressEl && addressEl.value || '').trim();
    var bName = (buyerNameEl && buyerNameEl.value || '').trim();
    var bPhone = (buyerPhoneEl && buyerPhoneEl.value || '').trim();
    var bChurch = (buyerChurchEl && buyerChurchEl.value || '').trim();

    if (c.ai) {
      if (!aiName) { mark(aiNameEl, true); errs.push('이름을 적어 주세요.'); }
      if (!ytId) { mark(ytIdEl, true); errs.push('유튜브 아이디를 적어 주세요.'); }
    }
    if (c.self) {
      if (!selfName) { mark(selfNameEl, true); errs.push('이름을 적어 주세요.'); }
      if (!selfChurch) { mark(churchEl, true); errs.push('교회명을 적어 주세요.'); }
      if (!presb) { mark(presbEl, true); errs.push('노회를 적어 주세요.'); }
      if (!/^[0-9]{1,5}$/.test(count)) { mark(countEl, true); errs.push('성도 수는 숫자로 적어 주세요.'); }
      var sd = digits(selfPhone);
      if (!(sd.length >= 9 && sd.length <= 11)) { mark(selfPhoneEl, true); errs.push('전화번호를 확인해 주세요.'); }
      if (!address) { mark(addressEl, true); errs.push('주소를 적어 주세요.'); }
    } else {
      if (!bName) { mark(buyerNameEl, true); errs.push('이름을 적어 주세요.'); }
      var bd = digits(bPhone);
      if (!(bd.length >= 9 && bd.length <= 11)) { mark(buyerPhoneEl, true); errs.push('연락처를 확인해 주세요.'); }
      if (!bChurch) { mark(buyerChurchEl, true); errs.push('교회명을 적어 주세요.'); }
    }
    if (errs.length) { sayBuy(errs[0]); return; }
    if (!ENDPOINT) { sayBuy('지금은 주문 연결이 닿지 않습니다. 잠시 뒤 다시 해 주세요.'); return; }

    /* 결제 수단 — 지금 고를 수 있는 것은 무통장(계좌이체)뿐이다.
       나이스페이(신용카드·QR)는 MID·상점키가 채워져 isReady() 가 참이 된 뒤에만 열린다.
       준비 전에는 결제창도, 가짜 성공도 없다. */
    var paySel = sheet.querySelector('input[name="pay"]:checked');
    var payVal = paySel ? paySel.value : 'bank';
    if (payVal === 'card') {
      if (!niceReady()) {
        sayBuy('나이스페이 신용카드·QR 결제는 가맹 심사가 끝난 뒤에 열립니다. 지금은 계좌이체(무통장)로 진행해 주세요.');
        return;
      }
      sayBuy('나이스페이 결제창 연결은 승인 뒤에 켭니다. 지금은 계좌이체(무통장)로 진행해 주세요.');
      return;
    }

    var tierLabel = c.aiOk && c.self ? 'AI 목회 도구 구매자 + 미자립 교회 구매자(확인 대기)'
      : c.aiOk ? 'AI 목회 도구 구매자'
      : c.self ? '미자립 교회 구매자(확인 대기)' : '정가';

    var deposit = c.self ? selfName : bName;
    var phone = c.self ? selfPhone : bPhone;
    var delivery = currentDelivery();
    var hostingTerm = currentTerm();
    var payload = {
      action: 'order',
      purchase: 'direct',
      product: NAME,
      pay: 'bank',
      delivery: delivery,
      hostingTerm: hostingTerm,
      ai: c.ai, self: c.self,
      aiName: c.ai ? aiName : '', youtube: c.ai ? ytId : '',
      selfName: c.self ? selfName : '', churchName: c.self ? selfChurch : '',
      presbytery: c.self ? presb : '', memberCount: c.self ? count : '',
      phone: phone, address: c.self ? address : '',
      buyerName: deposit, buyerPhone: phone, buyerChurch: c.self ? selfChurch : bChurch,
      deposit: deposit,
      tier: tierLabel,
      agree: true
    };

    busy = true;
    if (buySubmit) { buySubmit.disabled = true; buySubmit.textContent = '주문하는 중…'; }
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (res) {
      busy = false;
      if (buySubmit) { buySubmit.disabled = false; buySubmit.textContent = '구매하기'; }
      if (res && res.ok) {
        showResult(res, { deposit: deposit, ai: c.ai, aiOk: res.aiOk === true, self: c.self, selfOk: res.selfOk === true,
          delivery: delivery, hostingTerm: hostingTerm });
      } else {
        sayBuy((res && res.message) ? res.message : '지금은 주문을 받지 못했습니다. 잠시 뒤 다시 해 주세요.');
      }
    }).catch(function () {
      busy = false;
      if (buySubmit) { buySubmit.disabled = false; buySubmit.textContent = '구매하기'; }
      sayBuy('주문 연결이 잠시 끊겼습니다. 다시 한 번 눌러 주세요.');
    });
  });

  /* ── 주문 결과 — 같은 창 안에서 주문번호 · 금액 · 입금 계좌 ── */
  function showResult(res, ctx) {
    var amount = (typeof res.amount === 'number' && res.amount > 0) ? res.amount : compute().amt;
    CURRENT.no = res.no || '';
    CURRENT.amount = amount;
    CURRENT.deposit = ctx.deposit || '';
    CURRENT.opened = false;
    CURRENT.qrText = '';
    if (form) form.hidden = true;
    if (result) result.hidden = false;
    setText('rcNo', CURRENT.no || '확인 중');
    setText('rcProduct', NAME);
    setText('rcDelivery', deliveryText(ctx.delivery, ctx.hostingTerm));
    setText('rcAmount', won(amount));
    setText('rcDeposit', ctx.deposit);
    var notes = [];
    if (ctx.ai) {
      notes.push(ctx.aiOk
        ? 'AI 목회 도구 구매자 할인이 적용되었습니다.'
        : 'AI 목회 도구 구매자 명부 확인 전이라 할인 전 금액으로 접수했습니다. 확인 후 등록해 드립니다.');
    }
    if (ctx.self) {
      notes.push(ctx.selfOk
        ? '미자립 교회 구매자 할인이 적용되었습니다.'
        : '미자립 교회 구매자: 목사님 확인 뒤 할인 적용 — 확인 대기 중. 지금 금액은 할인 전 금액입니다.');
    }
    if (ctx.aiOk && ctx.selfOk) notes = ['두 할인을 함께 적용했습니다.'];
    if (ctx.delivery === 'server') {
      notes.push(ctx.hostingTerm === '3y'
        ? '호스팅 기간: 3년 선납(첫해 포함) — 3년 뒤 갱신 안내를 드립니다.'
        : '호스팅 기간: 1년(첫해 포함) — 1년 뒤 갱신 안내를 드립니다.');
    } else if (PRESBY) {
      notes.push('이용 방식: 파일형 — 기간 제한·갱신 비용 없음, 브라우저로 열어 씁니다.');
    }
    setText('rcNote', notes.join(' '));
    /* 계좌이체 QR — 서버가 돌려준 주문번호·금액·상품명 그대로 QR을 만들고 대조한다 */
    renderQr(CURRENT.no, amount, NAME);
    if (getMsg) {
      getMsg.className = 'pl-get-msg';
      getMsg.textContent = '위 금액을 입금해 주시면 확인 뒤 받기 버튼이 열립니다.';
    }
    if (getBtn) { getBtn.disabled = false; getBtn.textContent = '받기'; }
    if (panel) panel.scrollTop = 0;
    writeSaved({
      no: CURRENT.no, product: NAME, key: KEY, zip: ZIP, amount: amount, deposit: CURRENT.deposit,
      at: Date.now(), delivery: ctx.delivery, hostingTerm: ctx.hostingTerm
    });
  }

  /* ── 접수해 둔 주문 — 상품(KEY)마다 하나씩 이 기기에 남긴다 ──
     닫았다 다시 열어도, 다른 상품을 산 뒤에도 이 상품의 주문번호·QR 을 그대로 다시 보여 준다. */
  var LS_KEY = 'mokoe.lastOrders.v1';
  function savedKey() { return KEY || NAME; }
  function readSaved() {
    try {
      var all = JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {};
      return all[savedKey()] || null;
    } catch (e) { return null; }
  }
  function writeSaved(entry) {
    try {
      var all = JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {};
      all[savedKey()] = entry;
      localStorage.setItem(LS_KEY, JSON.stringify(all));
      localStorage.setItem('mokoe.lastOrder.v1', JSON.stringify(entry));
    } catch (e) {}
  }
  function clearSaved() {
    try {
      var all = JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {};
      delete all[savedKey()];
      localStorage.setItem(LS_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  /* ── 닫았다 다시 열어도 같은 주문번호 — 접수해 둔 주문이 있으면 같은 QR을 다시 보여 준다 ── */
  function restoreSaved() {
    var saved = readSaved();
    if (!saved || !saved.no || saved.product !== NAME) return false;
    if (!saved.at || (Date.now() - saved.at) > 24 * 60 * 60 * 1000) return false;
    var amount = Number(saved.amount) || 0;
    if (!amount) return false;
    CURRENT.no = saved.no;
    CURRENT.amount = amount;
    CURRENT.deposit = saved.deposit || '';
    CURRENT.opened = false;
    CURRENT.qrText = '';
    if (form) form.hidden = true;
    if (result) result.hidden = false;
    setText('rcNo', CURRENT.no);
    setText('rcProduct', NAME);
    setText('rcDelivery', deliveryText(saved.delivery || currentDelivery(), saved.hostingTerm || ''));
    setText('rcAmount', won(amount));
    setText('rcDeposit', CURRENT.deposit || '—');
    setText('rcNote', '앞서 접수한 주문입니다. 같은 주문번호로 입금 QR을 다시 보여 드립니다.');
    renderQr(CURRENT.no, amount, NAME);
    if (getMsg) { getMsg.className = 'pl-get-msg'; getMsg.textContent = '위 금액을 입금해 주시면 확인 뒤 받기 버튼이 열립니다.'; }
    if (getBtn) { getBtn.disabled = false; getBtn.textContent = '받기'; }
    if (panel) panel.scrollTop = 0;
    return true;
  }

  var newOrderBtn = document.getElementById('newOrderBtn');
  if (newOrderBtn) newOrderBtn.addEventListener('click', function () {
    clearSaved();
    CURRENT = { no: '', amount: 0, deposit: '', opened: false, qrText: '' };
    if (result) result.hidden = true;
    if (form) form.hidden = false;
    if (panel) panel.scrollTop = 0;
  });

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text || '';
  }

  /* ── 받기 — 입금이 확인된 주문(paid·issued)이면 내려받기 ── */
  function openZip() {
    if (!ZIP) return;
    var a = document.createElement('a');
    a.href = 'download/files/' + ZIP;
    a.setAttribute('download', ZIP);
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 100);
  }

  if (getBtn) getBtn.addEventListener('click', function () {
    if (CURRENT.opened) { openZip(); return; }
    if (!CURRENT.no) return;
    if (!ENDPOINT) {
      if (getMsg) { getMsg.className = 'pl-get-msg is-bad'; getMsg.textContent = '지금은 주문을 확인하지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; }
      return;
    }
    getBtn.disabled = true;
    if (getMsg) { getMsg.className = 'pl-get-msg'; getMsg.textContent = '입금 확인 여부를 보고 있습니다…'; }
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'downloadOpen', no: CURRENT.no })
    }).then(function (r) { return r.json(); }).then(function (res) {
      getBtn.disabled = false;
      if (res && res.ok && res.open && (!res.key || res.key === KEY)) {
        CURRENT.opened = true;
        getBtn.textContent = '받기 · 내려받기';
        if (getMsg) { getMsg.className = 'pl-get-msg is-ok'; getMsg.textContent = '입금이 확인되었습니다. 받기를 눌러 내려받으세요.'; }
        openZip();
        return;
      }
      if (getMsg) {
        getMsg.className = 'pl-get-msg is-bad';
        getMsg.textContent = (res && res.message) || '아직 입금 확인 전입니다. 입금을 확인한 뒤 다시 눌러 주세요.';
      }
    }).catch(function () {
      getBtn.disabled = false;
      if (getMsg) { getMsg.className = 'pl-get-msg is-bad'; getMsg.textContent = '지금은 확인하지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; }
    });
  });

  /* ── 계좌 복사 (이 창 안에서만) ── */
  sheet.addEventListener('click', function (e) {
    var cp = e.target.closest ? e.target.closest('[data-copy-acct]') : null;
    if (!cp || !ACCT) return;
    copyText(ACCT.no || '', cp);
  });

  /* ── 열기·닫기 ── */
  function openSheet() {
    lastFocus = document.activeElement;
    /* 접수해 둔 주문이 있고 지금 폼이 보이면 → 같은 주문번호의 QR 결과 화면을 다시 연다 */
    if (result && result.hidden && form && !form.hidden) restoreSaved();
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    sheet.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { sheet.classList.add('is-shown'); });
    });
    var btn = panel && panel.querySelector('.pl-close');
    if (btn) setTimeout(function () { btn.focus(); }, 120);
  }

  function closeSheet() {
    sheet.classList.remove('is-shown');
    document.body.style.overflow = '';
    closeTimer = setTimeout(function () {
      sheet.classList.remove('is-open');
      closeTimer = null;
    }, 420);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  sheet.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest && t.closest('[data-close]')) closeSheet();
  });

  function onKey(e) {
    if (e.key === 'Escape' && sheet.classList.contains('is-open')) closeSheet();
  }
  document.addEventListener('keydown', onKey);

  function destroy() {
    document.removeEventListener('keydown', onKey);
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    if (document.body.style.overflow === 'hidden') document.body.style.overflow = '';
    if (sheet && sheet.parentNode) sheet.parentNode.removeChild(sheet);
  }

  update();

  return { el: sheet, open: openSheet, close: closeSheet, destroy: destroy };
  }   /* buildSheet 끝 */

  /* ── 창 하나만 살려 둔다 ──
     · 상품 페이지: #buySheet 의 data-* 로 한 번 만들어 둔다.
     · 첫 화면(#buySheet[data-multi="1"]): [바로 결제](.js-quickbuy) 단추를 누를 때
       그 단추의 data-* 로 새로 만들어 바로 연다. 페이지는 옮기지 않는다. */
  var current = null;
  function rebuild(attrs) {
    if (current) { current.destroy(); current = null; }
    current = buildSheet(attrs);
    return current;
  }
  function openFrom(el) {
    if (!el) return;
    rebuild(readAttrs(el));
    if (current) current.open();
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    var quick = t.closest('.js-quickbuy');
    if (quick) {
      e.preventDefault();
      if (quick.disabled) return;
      openFrom(quick);
      return;
    }
    if (t.closest('.js-buy')) {
      e.preventDefault();
      if (!current) {
        var m = document.getElementById('buySheet');
        if (m) rebuild(readAttrs(m));
      }
      if (current) current.open();
    }
  });

  var mountEl = document.getElementById('buySheet');
  if (mountEl && mountEl.getAttribute('data-multi') !== '1') {
    current = buildSheet(readAttrs(mountEl));
  }

  window.MJ_BUY = { openFrom: openFrom, rebuild: rebuild };
})();
