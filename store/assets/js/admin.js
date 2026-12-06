/* 목회도구 스토어 — 관리자 (구매자 목록 · 상세 · 내보내기)
   서버 없음. 화면 안의 예시 데이터(가상 인물)로만 움직인다. */
(function () {
  'use strict';

  /* ── 기준일 (시안 데이터가 2026-12-04 00:31까지 들어 있음) ── */
  var NOW = new Date('2026-12-04T00:31:00+09:00');
  var PAGE = 10;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ── 모바일 레일 ── */
  var menuBtn = $('#admMenu'), rail = $('#admRail');
  if (menuBtn && rail) {
    menuBtn.addEventListener('click', function () {
      var open = rail.classList.toggle('is-on');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    rail.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') rail.classList.remove('is-on');
    });
  }

  var toast = $('#toast'), toastTimer;
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2600);
  }

  /* ── 데이터 ── */
  var raw = $('#ordData');
  var ORDERS = [];
  if (raw) { try { ORDERS = JSON.parse(raw.textContent); } catch (e) { ORDERS = []; } }
  var byNo = {};
  ORDERS.forEach(function (o) { byNo[o.no] = o; });

  var tbody = $('#ordBody');
  if (!tbody) return;

  var q = $('#q'), period = $('#period'), seg = $('#segStatus');
  var countEl = $('#ordCount'), emptyEl = $('#ordEmpty'), pagerEl = $('.pager');
  var state = { q: '', st: 'all', period: period ? period.value : 'month', page: 1 };

  function inPeriod(row) {
    var ts = new Date(row.getAttribute('data-ts').replace(' ', 'T') + ':00+09:00');
    if (state.period === 'all') return true;
    if (state.period === 'month') {
      return ts.getFullYear() === NOW.getFullYear() && ts.getMonth() === NOW.getMonth();
    }
    var days = state.period === '90' ? 90 : 30;
    return (NOW - ts) / 86400000 <= days;
  }
  function matchesQ(row) {
    if (!state.q) return true;
    return (row.getAttribute('data-search') || '').toLowerCase().indexOf(state.q) > -1;
  }

  function setStatus(st) {
    state.st = st;
    $$('button', seg).forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-st') === st); });
  }

  function render() {
    var rows = $$('tr', tbody);
    var base = rows.filter(function (r) { return inPeriod(r) && matchesQ(r); });

    /* 상태별 개수 — 기간·검색만 적용한 수 (필터 버튼에 표시) */
    var counts = { all: base.length, wait: 0, paid: 0, done: 0, void: 0 };
    base.forEach(function (r) { counts[r.getAttribute('data-st')] += 1; });
    $$('button', seg).forEach(function (b) {
      var k = b.getAttribute('data-st');
      var n = b.querySelector('b');
      if (n) n.textContent = counts[k];
    });

    var show = base.filter(function (r) { return state.st === 'all' || r.getAttribute('data-st') === state.st; });
    var pages = Math.max(1, Math.ceil(show.length / PAGE));
    if (state.page > pages) state.page = pages;
    var from = (state.page - 1) * PAGE, to = from + PAGE;

    rows.forEach(function (r) { r.style.display = 'none'; });
    show.slice(from, to).forEach(function (r) { r.style.display = ''; });

    if (emptyEl) emptyEl.style.display = show.length ? 'none' : 'block';
    if (countEl) countEl.textContent = show.length ? (show.length + '건 중 ' + (from + 1) + '–' + Math.min(to, show.length)) : '0건';

    if (pagerEl) {
      pagerEl.innerHTML = '<span class="of">‹</span>' +
        Array.apply(null, { length: pages }).map(function (_, i) {
          return '<a href="#" data-p="' + (i + 1) + '"' + (i + 1 === state.page ? ' class="on"' : '') + '>' + (i + 1) + '</a>';
        }).join('') + '<span class="of">›</span><span class="per-page">10개씩</span>';
      $$('[data-p]', pagerEl).forEach(function (a) {
        a.addEventListener('click', function (e) { e.preventDefault(); state.page = +a.getAttribute('data-p'); render(); });
      });
    }
  }

  if (q) q.addEventListener('input', function () { state.q = q.value.trim().toLowerCase(); state.page = 1; render(); });
  if (period) period.addEventListener('change', function () { state.period = period.value; state.page = 1; render(); });
  if (seg) seg.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    setStatus(b.getAttribute('data-st'));
    state.page = 1;
    render();
  });

  /* 주소에서 상태 지정 (?f=wait / #paid) */
  var want = (location.search.match(/[?&]f=([a-z]+)/) || [])[1] || location.hash.replace('#', '');
  if (want && ['wait', 'paid', 'done', 'void'].indexOf(want) > -1) setStatus(want);

  render();

  /* ── 연락처 가리기 ── */
  var maskBtn = $('#maskBtn');
  var masked = true;
  function applyMask() {
    $$('.tel .v', tbody).forEach(function (v) {
      var full = v.getAttribute('data-full');
      v.textContent = masked ? maskTel(full) : full;
    });
    if (maskBtn) maskBtn.setAttribute('aria-pressed', masked ? 'true' : 'false');
    var shTel = $('#shTel');
    if (shTel) shTel.textContent = masked ? maskTel(shTel.getAttribute('data-full')) : shTel.getAttribute('data-full');
    var rev = $('[data-reveal]');
    if (rev) rev.textContent = masked ? '전체 보기' : '가리기';
  }
  function maskTel(t) { var p = t.split('-'); return p[0] + '-****-' + p[2]; }
  if (maskBtn) maskBtn.addEventListener('click', function () { masked = !masked; applyMask(); });
  applyMask();

  /* ── 상세 시트 ── */
  var sheet = $('#sheet'), mask = $('#sheetMask'), shBody = $('#shBody');
  var current = null;

  function openSheet(no) {
    var o = byNo[no];
    if (!o) return;
    current = o;
    $('#shNo').textContent = o.no;
    $('#shName').innerHTML = esc(o.name) + ' <span class="st ' + stCls(o.pay) + '">' + stLabel(o.pay) + '</span>';
    $('#shSub').textContent = o.church + ' · 주문 ' + o.ts;

    var discount = o.list_price - o.amount;
    var dl = [];
    dl.push('<dt>이름</dt><dd>' + esc(o.name) + ' <span class="soft">' + esc(o.role || '—') + '</span></dd>');
    dl.push('<dt>교회</dt><dd>' + esc(o.church) + '</dd>');
    dl.push('<dt>연락처</dt><dd><span id="shTel" data-full="' + esc(o.tel) + '">' + maskTel(o.tel) +
      '</span> <button type="button" class="reveal" data-reveal>전체 보기</button></dd>');
    dl.push('<dt>이메일</dt><dd>' + esc(o.email) + '</dd>');

    var rowsHtml = '<tr><td>' + esc(o.product) + '<span class="d">' + esc(o.tier) + ' · 정가 ' + fmt(o.list_price) + '원</span></td>' +
      '<td>' + o.qty + '</td><td>' + fmt(discount > 0 ? o.amount + discount : o.amount) + '</td></tr>' +
      (discount > 0 ? '<tr><td>할인</td><td></td><td>−' + fmt(discount) + '</td></tr>' : '') +
      '<tr class="total"><td>결제 금액</td><td></td><td>' + fmt(o.amount) + '원</td></tr>';

    var pd = [];
    pd.push('<dt>입금자명</dt><dd>' + (o.deposit ? esc(o.deposit) + (o.deposit === o.name ? ' <span class="soft">담당자와 같음</span>' : ' <span class="soft">담당자와 다름</span>') : '<span class="soft">입금 전</span>') + '</dd>');
    pd.push('<dt>입금상태</dt><dd><span class="st ' + stCls(o.pay) + '">' + stLabel(o.pay) + '</span>' +
      (o.pay_at ? ' <span class="soft">' + esc(o.pay_at) + '</span>' : '') + '</dd>');
    pd.push('<dt>배포 방식</dt><dd>' + (o.deploy === 'wait' ? '<span class="soft">아직 발급 전</span>' : (o.deploy === 'file' ? '오프라인 파일' : o.deploy === 'link' ? '전용 주소 + 관리자 계정' : '<span class="soft">—</span>')) + '</dd>');
    pd.push('<dt>배포 링크</dt><dd>' + (o.link ? '<span>' + esc(o.link) + '</span><button type="button" class="copy" data-copy="' + esc(o.link) + '">복사</button>' : '<span class="soft">—</span>') + '</dd>');
    pd.push('<dt>라이선스 키</dt><dd>' + (o.license ? '<span style="font-family:ui-monospace,Menlo,monospace;font-size:11.5px">' + esc(o.license) + '</span><button type="button" class="copy" data-copy="' + esc(o.license) + '">복사</button>' : '<span class="soft">—</span>') + '</dd>');
    pd.push('<dt>사용기간</dt><dd>' + (o.end ? esc(o.start) + ' ~ ' + esc(o.end) : '<span class="soft">배포하면 채워집니다</span>') + '</dd>');

    var tl = [{ t: o.ts, label: '주문서 접수 (동의 체크 포함)', by: '웹앱' }]
      .concat((o.extra || []).slice())
      .sort(function (a, b) { return a.t < b.t ? -1 : 1; });

    shBody.innerHTML =
      '<div class="blk"><h4>주문자 <span class="r">' + esc(o.ts) + '</span></h4><dl class="dl">' + dl.join('') + '</dl></div>' +
      '<div class="blk"><h4>주문 내역</h4><table class="mini-tbl"><thead><tr><th>상품</th><th>수량</th><th>금액</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="blk"><h4>입금 · 배포 <span class="r">입금 확인 뒤 발급</span></h4><dl class="dl">' + pd.join('') + '</dl>' +
      '<p class="note-line">' + esc(o.hint) + '</p></div>' +
      '<div class="blk"><h4>요청사항</h4><p style="font-size:12px;line-height:1.6;color:#33475A">' + esc(o.request || '—') + '</p></div>' +
      '<div class="blk"><h4>처리 기록 <span class="r">기록 시트에 함께 남습니다</span></h4><ul class="tl">' +
      tl.map(function (e, i) {
        return '<li' + (i === tl.length - 1 ? ' class="now"' : '') + '><span class="t">' + esc(e.t.slice(5)) + '</span><b>' + esc(e.label) + '</b>' + (e.by ? ' <span class="by">' + esc(e.by) + '</span>' : '') + '</li>';
      }).join('') + '</ul></div>' +
      '<div class="blk"><h4>관리자 메모 <span class="r">관리자만 봄</span></h4>' +
      '<textarea id="shMemo" style="width:100%;font:inherit;font-size:12px;line-height:1.5;border:1px solid rgba(27,53,85,.18);border-radius:8px;padding:7px 9px;min-height:44px;color:#22374B;background:#FFF">' + esc(o.memo) + '</textarea>' +
      '<div style="display:flex;justify-content:flex-end;margin-top:5px"><button type="button" class="btn btn-line-dark btn-sm" data-save>메모 저장</button></div></div>' +
      '<div class="blk" style="border-bottom:0;padding-bottom:0"><p class="note-line" style="margin-top:0"><b>개인정보</b> — 연락처 전체 보기는 처리 기록에 남습니다. 여기서 본 정보는 배포와 A/S 목적으로만 씁니다.</p></div>';

    $$('tr', tbody).forEach(function (r) { r.classList.toggle('is-on', r.getAttribute('data-no') === no); });
    sheet.classList.add('is-on');
    sheet.setAttribute('aria-hidden', 'false');
    mask.classList.add('is-on');
    applyMask();
  }

  function closeSheet() {
    sheet.classList.remove('is-on');
    sheet.setAttribute('aria-hidden', 'true');
    mask.classList.remove('is-on');
    $$('tr', tbody).forEach(function (r) { r.classList.remove('is-on'); });
    current = null;
  }

  function stLabel(k) { return { wait: '입금대기', paid: '입금확인', done: '배포완료', void: '환불·취소' }[k] || ''; }
  function stCls(k) { return 'st--' + k; }

  tbody.addEventListener('click', function (e) {
    var tr = e.target.closest('tr');
    if (tr && tr.getAttribute('data-no')) openSheet(tr.getAttribute('data-no'));
  });
  if (mask) mask.addEventListener('click', closeSheet);
  var x = $('#sheetX');
  if (x) x.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSheet(); closeExport(); }
  });

  shBody.addEventListener('click', function (e) {
    if (e.target.matches('[data-reveal]')) {
      masked = !masked;
      applyMask();
      say(masked ? '연락처를 가렸습니다' : '연락처 전체 보기 — 처리 기록에 남습니다');
    }
    if (e.target.matches('[data-copy]')) {
      var v = e.target.getAttribute('data-copy');
      var done = function () { say('복사했습니다 — ' + v); };
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, done);
      else done();
    }
    if (e.target.matches('[data-save]')) say('메모를 저장했습니다 (시안 — 실제로 저장되지 않습니다)');
    if (e.target.closest('.sheet-foot') === null && e.target.matches('[data-act]')) { /* noop */ }
  });

  $$('.sheet-foot [data-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!current) return;
      var act = b.getAttribute('data-act');
      if (act === 'pay') say(current.name + ' · 입금 확인 — 시안이라 기록만 남기고 넘어갑니다');
      if (act === 'deploy') say('배포 완료 처리 — 라이선스 키와 사용기간이 채워집니다 (시안)');
      if (act === 'sms') say('문자 보내기 — 시안이라 발송하지 않습니다');
      if (act === 'cancel') say('주문 취소 — 사유를 적는 창이 열립니다 (시안)');
    });
  });

  /* ── 엑셀 내보내기 ── */
  var modal = $('#exportModal');
  function closeExport() { if (modal) modal.classList.remove('is-on'); }
  var exBtn = $('#exportBtn');
  if (exBtn && modal) {
    exBtn.addEventListener('click', function () {
      var rows = $$('tr', tbody).filter(function (r) { return r.style.display !== 'none'; });
      var stName = { all: '전체 상태', wait: '입금대기', paid: '입금확인', done: '배포완료', void: '취소·환불' }[state.st];
      var pName = { all: '전체 기간', month: '이번 달', '30': '최근 30일', '90': '최근 3개월' }[state.period];
      $('#exCond').textContent = pName + ' · ' + stName + (state.q ? ' · "' + state.q + '"' : '');
      $('#exCount').textContent = rows.length + '건';
      modal.classList.add('is-on');
    });
  }
  var exCancel = $('#exCancel');
  if (exCancel) exCancel.addEventListener('click', closeExport);
  if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeExport(); });

  var exGo = $('#exGo');
  if (exGo) exGo.addEventListener('click', function () {
    var maskOn = $('#exMask') && $('#exMask').checked;
    var stName = { all: '전체 상태', wait: '입금대기', paid: '입금확인', done: '배포완료', void: '취소·환불' }[state.st];
    var pName = { all: '전체 기간', month: '이번 달', '30': '최근 30일', '90': '최근 3개월' }[state.period];
    var rows = $$('tr', tbody).filter(function (r) { return r.style.display !== 'none'; })
      .map(function (r) { return byNo[r.getAttribute('data-no')]; })
      .filter(Boolean);
    var head = ['주문번호', '접수시각', '이름', '교회', '연락처', '이메일', '상품', '수량', '금액', '입금자명', '입금상태', '입금확인시각', '배포방식', '배포링크', '라이선스키', '사용기간', '요청사항', '메모'];
    var depName = { wait: '입금대기', paid: '입금확인', done: '배포완료', void: '취소·환불' };
    var dvName = { wait: '', link: '전용 주소', file: '파일 전달', none: '' };
    var lines = rows.map(function (o) {
      return [o.no, o.ts, o.name, o.church, (maskOn ? maskTel(o.tel) : o.tel), o.email, o.product, o.qty,
        Number(o.amount) || 0, o.deposit || '', depName[o.pay], o.pay_at || '', dvName[o.deploy], o.link || '',
        o.license || '', o.end ? (o.start + ' ~ ' + o.end) : '', o.request || '', o.memo || ''];
    });
    if (!window.XlsxExport) { say('엑셀 저장 부품을 찾지 못했습니다. 새로고침해 주세요'); return; }
    var total = lines.reduce(function (a, r) { return a + (r[8] || 0); }, 0);
    XlsxExport.save({
      filename: '목회도구-구매자-' + new Date().toISOString().slice(0, 10) + '.xlsx',
      sheets: [
        {
          name: '주문',
          title: '목회도구 스토어 · 주문 ' + lines.length + '건' + (maskOn ? ' (연락처 가림)' : ''),
          header: head,
          rows: lines,
          numColumns: [7, 8],
          dateColumns: [1, 11],
          widths: [14, 17, 12, 20, 15, 24, 24, 6, 11, 12, 10, 17, 12, 30, 20, 24, 30, 26]
        },
        {
          name: '요약',
          title: '주문 요약 · ' + pName + ' · ' + stName,
          header: ['항목', '값'],
          rows: [
            ['주문', lines.length + '건'],
            ['합계 금액', total + '원'],
            ['입금 확인', lines.filter(function (r) { return r[10] === '입금확인'; }).length + '건'],
            ['배포 완료', lines.filter(function (r) { return r[10] === '배포완료'; }).length + '건'],
            ['내보낸 시각', new Date().toLocaleString('ko-KR')]
          ],
          widths: [16, 26]
        }
      ]
    });
    closeExport();
    say(rows.length + '건을 내보냈습니다 · ' + (maskOn ? '연락처 가림' : '연락처 포함'));
  });

  /* ── 주소로 상세 바로 열기 (?order=GV-…) ── */
  var openNo = (location.search.match(/[?&]order=([A-Za-z0-9\-]+)/) || [])[1];
  if (openNo && byNo[openNo]) setTimeout(function () { openSheet(openNo); }, 120);
})();
