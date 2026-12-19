/* 둘로스 에이전트판 — A안(대화 중심) 앱 스크립트 (우리 AI · 사용량 · 리셋 쿠폰) */
(function () {
  'use strict';

  var APP_VERSION = '1.1.0';
  var EDITION = 'agent';
  /* 앱이 놓인 폴더를 기준으로 삼는다 — /agent/ 이든 /Church/doulos-preview/agent/ 이든 그대로 맞는다 */
  var EDITION_PATH = new URL('./', location.href).pathname;
  /* 시험용 미리보기(정적 호스팅) — index.html에서 window.DOULOS_PREVIEW = true 를 먼저 준다 */
  var PREVIEW = !!window.DOULOS_PREVIEW;
  var STORE_URL = 'https://aichurchsystem.github.io/Church/store/';
  /* 두 판이 같은 주소(origin)를 쓰므로 저장소 열쇠도 판마다 나눠 둔다 */
  var LS = {
    token: 'doulos.agent.token.v1',
    device: 'doulos.agent.device_id.v1',
    thread: 'doulos.agent.thread.v1',
    coupon: 'doulos.agent.coupon_prompted.v1'
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nf(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function fmtMan(n) {
    n = Number(n || 0);
    if (n >= 10000 && n % 10000 === 0) return (n / 10000).toLocaleString('ko-KR') + '만 자';
    return nf(n) + '자';
  }
  function icon(id, cls) { return '<svg class="ico ' + (cls || '') + '"><use href="#' + id + '"/></svg>'; }
  function mascotImg(state, cls) {
    var src = state === 'work' ? 'img/mascot/avatar-work.png' : state === 'hi' ? 'img/mascot/avatar-hi.png' : 'img/mascot/avatar.png';
    return '<img class="' + (cls || '') + '" src="' + src + '" alt="둘로스" draggable="false">';
  }
  function uid() { return 'c' + Math.random().toString(36).slice(2, 9); }

  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function dateLabel(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일'; }
  function timeLabel(d) {
    var h = d.getHours(), ampm = h < 12 ? '오전' : '오후', h12 = h % 12 || 12, m = String(d.getMinutes()).padStart(2, '0');
    return ampm + ' ' + h12 + ':' + m;
  }
  function mdLabel(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function shortDate(iso) {
    if (!iso) return '';
    var d = new Date(iso); if (isNaN(d)) return '';
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }
  function cmpVer(a, b) {
    var pa = String(a || '0').split('.').map(Number), pb = String(b || '0').split('.').map(Number);
    for (var i = 0; i < 3; i++) { var x = pa[i] || 0, y = pb[i] || 0; if (x !== y) return x > y ? 1 : -1; }
    return 0;
  }

  var S = {
    token: localStorage.getItem(LS.token) || '',
    license: null,
    usage: null,
    mode: 'ai',
    limitDismissed: false,
    thread: [],
    attachment: null,
    sending: false,
    sites: [],
    schedule: null,
    version: { version: APP_VERSION, ai_available: false, mcp_url: location.origin + '/mcp' },
    mcpUrl: location.origin + '/mcp',
    aiAvailable: false,
    modalOnClose: null,
    cardData: {},
    recorder: null,
    autonomy: 'semi'
  };
  var AUTONOMY_LABEL = { ask: '묻기형', semi: '반자율', auto: '완전자율' };

  /* ── API ─────────────────────────────────────────── */
  function api(path, opts) {
    if (PREVIEW) return Promise.reject(new Error('preview'));
    opts = opts || {};
    var headers = Object.assign({ 'Content-Type': 'application/json', 'X-Doulos-Edition': EDITION }, opts.headers || {});
    if (opts.auth !== false && S.token) headers['Authorization'] = 'Bearer ' + S.token;
    return fetch(path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, ok: res.ok, data: data }; });
    });
  }

  /* ── 토스트 ──────────────────────────────────────── */
  function toast(msg, ms) {
    var el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, (ms || 2400) - 300);
    setTimeout(function () { el.remove(); }, ms || 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); resolve();
      } catch (e) { reject(e); }
    });
  }

  /* ── 기기 이름 ────────────────────────────────────── */
  function deviceId() {
    var v = localStorage.getItem(LS.device);
    if (!v) {
      v = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'dev-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      localStorage.setItem(LS.device, v);
    }
    return v;
  }
  function deviceName() {
    var ua = navigator.userAgent || '';
    var b = /Edg\//.test(ua) ? 'Edge' : (/Chrome\//.test(ua) && !/Chromium\//.test(ua)) ? 'Chrome' : (/Safari\//.test(ua) && !/Chrome\//.test(ua)) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : '브라우저';
    var o = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
    // Headless 시험 브라우저의 Linux 표기는 'PC'로 묶는다
    if (o === 'Linux') o = 'PC';
    return (b + (o ? ' · ' + o : '')).trim();
  }

  /* ── 부팅 ────────────────────────────────────────── */
  function boot() {
    setGreetClock();
    setInterval(setGreetClock, 30000);
    registerSW();
    if (PREVIEW) { enterPreview(); return; }
    fetch('/api/version?edition=' + EDITION, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (v) {
      S.version = v; S.aiAvailable = !!v.ai_available; S.mcpUrl = v.mcp_url || S.mcpUrl;
      checkVersionBanner();
    }).catch(function () { /* 오프라인 */ });
    if (S.token) {
      api('/api/auth/me').then(function (r) {
        if (r.status === 200 && r.data && r.data.ok) { enterApp(r.data); return; }
        localStorage.removeItem(LS.token); S.token = '';
        showLogin();
      }).catch(function () { showLogin(); });
    } else {
      showLogin();
    }
    setInterval(refreshVersion, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshVersion(); });
  }

  /* 시험용 미리보기 — 서버가 없어도 앱 화면이 열리게 하고, 서버 기능은 서버 연결 뒤라고 안내한다 */
  function enterPreview() {
    S.version = { version: APP_VERSION, ai_available: false };
    enterApp({
      license: { code: 'PREVIEW', code_masked: '시험용 미리보기', customer: '목회자', church: '시험용 미리보기 · 서버 연결 전',
        plan_label: '시험판', autonomy: 'semi', devices: [], devices_used: 0, max_devices: 2 },
      usage: null
    });
    var st = $('#usage-state'); if (st) st.textContent = '서버 연결 전';
    var un = $('#usage-note'); if (un) un.textContent = '서버 연결 뒤 표시됩니다';
    var b = $('#upd-banner');
    if (b) {
      $('#upd-banner-txt').textContent = '시험용 미리보기입니다 — 대화 기능은 서버 연결 뒤에 열립니다';
      var bb = $('#upd-banner-btn'); if (bb) bb.style.display = 'none';
      b.classList.remove('hidden');
    }
  }

  function refreshVersion() {
    if (PREVIEW || !S.license) return;
    fetch('/api/version?edition=' + EDITION, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (v) {
      S.version = v; S.aiAvailable = !!v.ai_available;
      checkVersionBanner();
    }).catch(function () {});
  }

  function checkVersionBanner() {
    var v = S.version && S.version.version;
    if (v && cmpVer(v, APP_VERSION) > 0) {
      $('#upd-banner-txt').textContent = '새 버전 v' + v + '이 나왔습니다 — 지금 갱신하시면 새 화면으로 바뀝니다';
      $('#upd-banner').classList.remove('hidden');
    } else {
      $('#upd-banner').classList.add('hidden');
    }
  }

  function hardReload() {
    var jobs = [];
    if ('serviceWorker' in navigator) {
      jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
    }
    if (window.caches && caches.keys) {
      jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
    }
    Promise.all(jobs).catch(function () {}).then(function () {
      location.reload();
    });
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register(EDITION_PATH + 'sw.js', { scope: EDITION_PATH }).catch(function () {});
  }

  function setGreetClock() {
    var d = new Date();
    var el = $('#greet-date');
    if (el) el.textContent = dateLabel(d) + ' · ' + timeLabel(d);
  }

  /* ── 로그인 ──────────────────────────────────────── */
  function showLogin() {
    $('#boot').classList.add('hidden');
    $('#app').classList.add('hidden');
    $('#login').classList.remove('hidden');
    setGreetClock();
    setTimeout(function () { var i = $('#login-code'); if (i) i.focus(); }, 60);
  }

  function formatCode(raw) {
    var s = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.length > 15) s = s.slice(0, 15);
    if (s.indexOf('DLS') === 0) {
      var rest = s.slice(3), out = 'DLS';
      for (var i = 0; i < rest.length; i += 4) out += '-' + rest.slice(i, i + 4);
      return out;
    }
    return s;
  }

  function loginError(msg, extra) {
    var el = $('#login-err');
    el.innerHTML = esc(msg) + (extra ? '<small>' + esc(extra) + '</small>' : '');
    el.classList.remove('hidden');
  }

  function doLogin(ev) {
    if (ev) ev.preventDefault();
    var input = $('#login-code'), btn = $('#login-btn');
    var code = input.value.trim();
    $('#login-err').classList.add('hidden');
    if (!code) { loginError('라이선스 코드를 입력해 주세요.'); input.focus(); return; }
    btn.disabled = true; btn.textContent = '확인 중…';
    api('/api/auth/login', {
      method: 'POST', auth: false,
      body: { code: code, device_id: deviceId(), device_name: deviceName(), edition: EDITION }
    }).then(function (r) {
      btn.disabled = false; btn.innerHTML = '시작하기 ' + icon('i-arrow', 'ico-sm');
      if (r.status === 200 && r.data.ok) {
        S.token = r.data.token; localStorage.setItem(LS.token, S.token);
        input.value = '';
        enterApp(r.data);
        return;
      }
      var extra = '';
      if (r.data.error === 'device_limit' && r.data.devices) {
        extra = '등록된 기기: ' + r.data.devices.map(function (d) { return d.name + ' (' + shortDate(d.first_seen) + ')'; }).join(', ');
      }
      loginError(r.data.message || '로그인하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', extra);
    }).catch(function () {
      btn.disabled = false; btn.innerHTML = '시작하기 ' + icon('i-arrow', 'ico-sm');
      loginError('서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.');
    });
  }

  /* ── 앱 진입 ─────────────────────────────────────── */
  function enterApp(data) {
    S.license = data.license;
    S.usage = data.usage;
    S.mcpUrl = data.mcp_url || S.mcpUrl;
    S.aiAvailable = data.ai_available !== undefined ? !!data.ai_available : S.aiAvailable;
    // 에이전트판은 언제나 서버 AI로 대화한다(서버에 AI 키가 없으면 체험 모드로 내려앉는다)
    S.mode = 'ai';
    S.limitDismissed = false;

    loadThread();
    S.autonomy = (S.license && S.license.autonomy) || 'semi';
    $('#login').classList.add('hidden');
    $('#boot').classList.add('hidden');
    $('#app').classList.remove('hidden');
    renderSideUser();
    renderUsage(S.usage);
    renderMode();
    renderAutonomy();
    renderThread();
    loadSchedule();
    loadSites();
    loadIntegrations();
    checkVersionBanner();
  }

  function exitToLogin() {
    closeDrawer();
    closeModal();
    S.license = null; S.thread = []; S.token = '';
    localStorage.removeItem(LS.token);
    showLogin();
  }

  function doLogout() {
    if (PREVIEW) { closeModal(); toast('시험용 미리보기입니다 — 로그인은 서버 연결 뒤에 합니다'); return; }
    api('/api/auth/logout', { method: 'POST' }).catch(function () {}).then(function () {
      exitToLogin();
      toast('로그아웃했습니다');
    });
  }

  /* ── 사이드: 사용자 ──────────────────────────────── */
  function renderSideUser() {
    var lic = S.license; if (!lic) return;
    var name = lic.customer || '목사님';
    var church = lic.church || '';
    var initial = (name.replace(/\s*(목사|전도사|강도사)$/, '').trim()[0]) || '둘';
    $('#side-name').textContent = name;
    $('#side-church').textContent = church;
    $('#side-avatar').textContent = initial;
    $('#top-avatar-txt').textContent = initial;
    $('#m-avatar').textContent = initial;
    $('#m-name').textContent = name;
    $('#greet-title').innerHTML = esc(name) + '님,<br>무엇을 도와드릴까요?';
    $('#side-ver').textContent = 'v' + APP_VERSION;
    document.title = '둘로스 · 목회 비서 — ' + name;
  }

  /* ── 사이드: 오늘 일정 ──────────────────────────── */
  function loadSchedule() {
    if (PREVIEW) { renderTimeline({ events: [], source: 'preview' }); return Promise.resolve(); }
    return api('/api/schedule').then(function (r) {
      if (r.status === 401) { exitToLogin(); return; }
      if (r.data && r.data.data) renderTimeline(r.data.data);
    }).catch(function () {});
  }
  function loadSites() {
    if (PREVIEW) return Promise.resolve();
    return api('/api/sites').then(function (r) {
      if (r.data && r.data.ok) S.sites = r.data.sites || [];
    }).catch(function () {});
  }

  var CONN_ICON = {
    phone: 'i-chat', browser: 'i-globe', document: 'i-mail', image: 'i-scan', directions: 'i-globe',
    weather: 'i-news', schedule: 'i-cal', x: 'i-news', parking: 'i-globe', danggeun: 'i-news',
    video: 'i-video', youtube: 'i-video', webtoon: 'i-webtoon'
  };
  var CONN_PROMPT = {
    phone: '전화 걸어 줘',
    browser: '브라우저로 페이지 찾아 줘 — 주소: https://',
    document: '문서 만들어 줘 — 제목: ',
    image: '표지 이미지 만들어 줘 — ',
    directions: '길찾기 알려 줘 — ',
    weather: '오늘 날씨 알려 줘',
    schedule: '예약 실행 목록 보여 줘',
    x: '트위터에서 찾아 줘 — ',
    parking: '주차장 찾아 줘 — ',
    danggeun: '당근마켓에서 찾아 줘 — ',
    video: '영상 만들어 줘 — ',
    youtube: '유튜브에 올려 줘 — ',
    webtoon: '웹툰 만들어 줘 — '
  };
  var PREVIEW_INTEGRATIONS = [
    ['phone', '전화 걸기'], ['browser', '브라우저'], ['document', '문서 만들기'], ['image', '이미지·사진'],
    ['directions', '길찾기'], ['weather', '날씨 알기'], ['schedule', '예약 실행'], ['x', 'X 검색'],
    ['parking', '모두의 주차장'], ['danggeun', '당근마켓 검색'], ['video', '영상 만들기'],
    ['youtube', '유튜브 업로드'], ['webtoon', '웹툰 만들기']
  ];
  function loadIntegrations() {
    if (PREVIEW) {
      var pul = $('#conn-list');
      pul.innerHTML = PREVIEW_INTEGRATIONS.map(function (x) {
        return '<li><button type="button" data-conn="' + esc(x[0]) + '" title="' + esc(x[1] + ' · 서버 연결 뒤') + '">' +
          '<i class="conn-dot sim"></i>' +
          '<svg class="ico"><use href="#' + (CONN_ICON[x[0]] || 'i-chat') + '"/></svg>' +
          '<span class="conn-name">' + esc(x[1]) + '</span>' +
          '<span class="conn-mode">서버 연결 뒤</span></button></li>';
      }).join('');
      $('#conn-count').textContent = '0 / ' + PREVIEW_INTEGRATIONS.length + ' 연결';
      return Promise.resolve();
    }
    return fetch('/api/integrations', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.integrations) return;
      S.integrations = j.integrations;
      var ul = $('#conn-list');
      ul.innerHTML = j.integrations.map(function (it) {
        return '<li><button type="button" data-conn="' + esc(it.id) + '" title="' + esc(it.name + ' · ' + it.mode) + '">' +
          '<i class="conn-dot ' + (it.live ? 'live' : 'sim') + '"></i>' +
          '<svg class="ico"><use href="#' + (CONN_ICON[it.id] || 'i-chat') + '"/></svg>' +
          '<span class="conn-name">' + esc(it.name) + '</span>' +
          '<span class="conn-mode">' + esc(it.mode) + '</span></button></li>';
      }).join('');
      $('#conn-count').textContent = (j.live_count || 0) + ' / ' + (j.total || 10) + ' 연결';
    }).catch(function () {});
  }

  function renderTimeline(d) {
    S.schedule = d;
    var connected = d.source === 'google_calendar';
    var st = $('#cal-status');
    st.innerHTML = '<i class="dot-live' + (connected ? '' : ' demo') + '"></i>' + (connected ? '구글 캘린더' : '데모 일정');
    if (PREVIEW) st.innerHTML = '<i class="dot-live demo"></i>서버 연결 전';
    $('#btn-cal-txt').textContent = connected ? '구글 캘린더 연결됨 · 관리' : '구글 캘린더 연동';
    $('#btn-cal').classList.toggle('on', connected);
    var ul = $('#tlv');
    if (!d.events || !d.events.length) {
      ul.innerHTML = '<li class="tlv-empty">오늘 등록된 일정이 없습니다</li>';
      return;
    }
    ul.innerHTML = d.events.map(function (e) {
      var sub = [e.location, e.relative].filter(Boolean).join(' · ');
      return '<li class="' + esc(e.status) + '"><span class="tm">' + esc(e.start) + '</span><span class="rail"><i></i></span>' +
        '<span class="tx"><b>' + esc(e.title) + '</b><span>' + esc(sub) + '</span></span></li>';
    }).join('');
  }

  function fmtPrice(p) { return Number(p) === 20000 ? '2만 원' : nf(p) + '원'; }

  /* ── 사이드: 사용량 (비율 막대만 — 자 수 숫자는 화면에 쓰지 않는다) ── */
  function renderUsage(u) {
    if (!u) return;
    S.usage = u;
    var pct = Math.max(0, Math.min(100, Number(u.percent || 0)));
    var bar = $('#usage-bar');
    bar.setAttribute('aria-valuenow', String(Math.round(pct)));
    $('#usage-fill').style.width = pct + '%';
    var box = $('#usage-box');
    box.classList.toggle('warn', pct >= 80 && !u.exhausted);
    box.classList.toggle('full', !!u.exhausted);
    $('#usage-state').textContent = u.exhausted ? '다 쓰셨습니다'
      : pct >= 80 ? '조금 남았습니다' : pct >= 50 ? '절반쯤 남았습니다' : '넉넉히 남았습니다';
    $('#usage-note').textContent = u.exhausted ? '다 쓰면 리셋 쿠폰으로 이어 쓰기' : '매일 새벽 4시 초기화';
    $('#btn-coupon').textContent = u.exhausted ? '리셋 쿠폰 등록 →' : '리셋 쿠폰 사서 이어 쓰기';
    $('#usage-box').title = '오늘 사용량 · 매일 새벽 4시 초기화';
    if (u.exhausted) { if (!S.limitDismissed) showAgentLimitNotice(u); }
    else hideLimitNotice();
  }

  /* ── 한도 소진 안내 (오늘 사용량을 다 썼을 때) ───────────── */
  function hideLimitNotice() {
    var el = $('#limit-notice');
    if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
  }
  function showAgentLimitNotice(u) {
    var el = $('#limit-notice'); if (!el) return;
    var store = (S.version && S.version.store_url) || STORE_URL;
    el.innerHTML = '<div class="limit-in">' +
      '<span class="limit-ic">' + icon('i-ticket') + '</span>' +
      '<div class="limit-tx"><b>오늘 사용량을 다 썼어요</b>' +
      '<p>새벽 4시에 다시 채워지거나 리셋 쿠폰을 사서 이어 쓰실 수 있어요.</p>' +
      '<span class="limit-sub">리셋 쿠폰 — 1장 2,500원 · 10장 2만 원 · 목회 스토어에서 삽니다</span></div>' +
      '<div class="limit-acts">' +
      '<button type="button" class="limit-btn primary" id="limit-coupon">리셋 쿠폰 등록</button>' +
      '<a class="limit-btn" href="' + esc(store) + '" target="_blank" rel="noopener">목회 스토어에서 사기</a>' +
      '<button type="button" class="limit-btn" id="limit-wait">새벽 4시까지 기다리기</button>' +
      '</div></div>';
    el.classList.remove('hidden');
    var bc = $('#limit-coupon'); if (bc) bc.onclick = function () { openCouponModal(S.usage); };
    var bw = $('#limit-wait'); if (bw) bw.onclick = function () { S.limitDismissed = true; hideLimitNotice(); toast('새벽 4시에 사용량이 다시 채워집니다'); };
  }

  /* ── 사이드: 이 판(둘로스 에이전트) 상태 ─────────────── */
  function modeLabel() {
    if (PREVIEW) return '시험용 미리보기';
    return S.aiAvailable ? '둘로스 AI 연결됨' : '둘로스 AI · 체험 모드';
  }
  function renderMode() {
    if (!S.license) return;
    var label = modeLabel();
    $('#top-pill-txt').textContent = label;
    $('#foot-pill-txt').textContent = label;
    $('#foot-note').textContent = PREVIEW
      ? '시험용 미리보기 — 대화 기능은 서버 연결 뒤에 열립니다 · 대화 내용은 이 기기에만 저장됩니다'
      : (S.aiAvailable ? '둘로스 AI에 연결됨' : '둘로스 AI 체험 모드 — 서버에 AI 키가 연결되지 않았습니다') + ' · 대화 내용은 이 컴퓨터에만 저장됩니다';
    var ph = $('#composer-input');
    ph.placeholder = '무엇이든 말로 시키세요 — 예) 오늘 일정 정리해 줘';
  }

  /* ── 자율성 등급 ─────────────────────────────────── */
  function renderAutonomy() {
    $$('.aut-opt').forEach(function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-autonomy') === S.autonomy ? 'true' : 'false');
    });
    $('#autonomy-status').textContent = AUTONOMY_LABEL[S.autonomy] || '반자율';
  }
  function setAutonomy(level) {
    if (!S.license || !AUTONOMY_LABEL[level]) return;
    S.autonomy = level;
    if (S.license) S.license.autonomy = level;
    renderAutonomy();
    if (PREVIEW) { toast('시험용 미리보기 — 등급은 서버 연결 뒤에 저장됩니다'); return; }
    api('/api/settings', { method: 'POST', body: { autonomy: level } }).then(function (r) {
      if (r.status === 200 && r.data && r.data.ok) toast('자율성 등급을 ‘' + AUTONOMY_LABEL[level] + '’으로 바꿨습니다 (결제는 언제나 확인 후에만)');
      else toast('등급을 저장하지 못했습니다');
    }).catch(function () { toast('등급을 저장하지 못했습니다'); });
  }

  /* ── 대화 저장 ───────────────────────────────────── */
  function loadThread() {
    S.thread = [];
    try {
      var raw = JSON.parse(localStorage.getItem(LS.thread) || 'null');
      if (raw && raw.code === S.license.code && Array.isArray(raw.items)) S.thread = raw.items;
    } catch (e) { S.thread = []; }
  }
  function persistThread() {
    try {
      localStorage.setItem(LS.thread, JSON.stringify({ code: S.license.code, items: S.thread.filter(function (m) { return !m.pending; }).slice(-40) }));
    } catch (e) {}
  }

  /* ── 스레드 렌더링 ───────────────────────────────── */
  function bubbleTextEl(text) {
    var p = document.createElement('p');
    p.className = 'msg-text';
    p.textContent = text || '';
    return p;
  }

  function welcomeHTML() {
    return '<div class="msg ai"><span class="ai-avatar">' + mascotImg('hi') + '</span><div><div class="bubble">' +
      '<p>평안하세요, ' + esc((S.license && S.license.customer) || '목사님') + '님. 오늘은 무엇을 도와드릴까요?</p>' +
      '<ul class="ai-list">' +
      '<li><span class="num">1</span><span><b>오늘 일정</b> — 구글 캘린더의 오늘 일정을 정리해 드립니다</span></li>' +
      '<li><span class="num">2</span><span><b>소식지</b> — 원고를 받아 소식지 8쪽 초안과 8줄 요약을 만듭니다</span></li>' +
      '<li><span class="num">3</span><span><b>웹 검사</b> — 홈페이지의 링크·오류·모바일 화면을 점검합니다</span></li>' +
      '</ul>' +
      '<p>둘로스 에이전트판 — ChatGPT·클로드 유료 구독 없이 둘로스 AI가 대화·검색·도구 실행을 맡습니다. 하루 기본 사용량은 무료이고 매일 새벽 4시에 다시 채워집니다.</p>' +
      '<p>아래 추천 말을 누르거나, 무엇이든 말로 시켜 주세요. 정부24 정책·공고도 찾아 드립니다.</p>' +
      '</div><div class="stamp">둘로스</div></div></div>';
  }

  function renderThread() {
    var inner = $('#thread-inner');
    inner.innerHTML = '';
    var sep = document.createElement('div');
    sep.className = 'day-sep';
    sep.textContent = '오늘 · ' + timeLabel(new Date());
    inner.appendChild(sep);
    if (!S.thread.length) {
      var wrap = document.createElement('div');
      wrap.innerHTML = welcomeHTML();
      inner.appendChild(wrap.firstChild);
      return;
    }
    S.thread.forEach(function (m) { inner.appendChild(buildMessageEl(m)); });
  }

  function buildMessageEl(m) {
    if (m.role === 'user') {
      var el = document.createElement('div');
      el.className = 'msg user';
      var attHtml = m.att ? '<div class="att-tag">' + icon('i-clip') + esc(m.att.name) + ' · ' + nf(m.att.chars) + '자</div>' : '';
      el.innerHTML = '<div><div class="bubble">' + attHtml + '<div class="msg-text"></div></div><div class="stamp">' + esc(timeLabel(new Date(m.time || Date.now()))) + '</div></div>';
      el.querySelector('.msg-text').textContent = m.text || '';
      return el;
    }
    var wrap = document.createElement('div');
    wrap.className = 'msg ai';
    var errCls = m.err ? ' err' : '';
    var avState = m.pending ? 'work' : (m.err ? 'base' : 'base');
    wrap.innerHTML = '<span class="ai-avatar">' + mascotImg(avState) + '</span><div style="min-width:0;flex:1"><div class="bubble' + errCls + '">' +
      '<p class="msg-text"></p><div class="notice hidden"></div><div class="cards"></div></div>' +
      '<div class="stamp"></div></div>';
    var bubble = wrap.querySelector('.bubble');
    var textEl = wrap.querySelector('.msg-text');
    var noticeEl = wrap.querySelector('.notice');
    var cardsEl = wrap.querySelector('.cards');
    var stampEl = wrap.querySelector('.stamp');
    if (m.pending && !m.text) {
      textEl.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    } else {
      textEl.textContent = m.text || '';
    }
    if (m.text) textEl.style.whiteSpace = 'pre-wrap';
    if (m.notice) { noticeEl.textContent = m.notice; noticeEl.classList.remove('hidden'); }
    (m.cards || []).forEach(function (c) { var ce = buildCardEl(c); if (ce) cardsEl.appendChild(ce); });
    if (m.pending) { stampEl.textContent = ''; }
    else stampEl.textContent = timeLabel(new Date(m.time || Date.now())) + (m.stamp ? ' · ' + m.stamp : '');
    return wrap;
  }

  function appendMessage(m, opts) {
    var inner = $('#thread-inner');
    if ($('.day-sep', inner) === null) renderThread();
    var el = buildMessageEl(m);
    inner.appendChild(el);
    if (opts && opts.typing && el.querySelector('.msg-text')) {
      el.querySelector('.msg-text').innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    }
    scrollBottom();
    return el;
  }

  function scrollBottom() {
    var th = $('#thread');
    if (window.innerWidth <= 900) {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    } else {
      th.scrollTop = th.scrollHeight;
    }
  }

  /* ── 결과 카드 ───────────────────────────────────── */
  function registerCard(data) {
    var k = uid();
    S.cardData[k] = data;
    if (Object.keys(S.cardData).length > 60) {
      var first = Object.keys(S.cardData)[0]; delete S.cardData[first];
    }
    return k;
  }

  function buildCardEl(card) {
    if (!card || !card.type || !card.data) return null;
    var d = card.data, html = '';
    try {
      if (card.type === 'schedule') html = cardSchedule(d);
      else if (card.type === 'newsletter') html = cardNewsletter(d);
      else if (card.type === 'inspect') html = cardInspect(d);
      else if (card.type === 'gov') html = cardGov(d);
      else if (card.type === 'news') html = cardNews(d);
      else if (card.type === 'policy') html = cardPolicy(d);
      else if (card.type === 'site') html = cardSite(d);
      else if (card.type === 'reservation') html = cardReservation(d);
      else html = cardGeneric(card.type, d);
    } catch (e) { console.warn('card render failed:', card.type, e && e.message); html = ''; }
    if (!html) return null;
    var div = document.createElement('div');
    div.innerHTML = html;
    return div.firstChild;
  }

  function cardSchedule(d) {
    var connected = d.source === 'google_calendar';
    var items = (d.events || []).map(function (e) {
      var sub = [e.location, (e.end && !e.all_day) ? '~' + e.end : ''].filter(Boolean).join(' · ');
      return '<li class="' + esc(e.status) + '"><span class="tm">' + esc(e.start) + '</span>' +
        '<span class="tx"><b>' + esc(e.title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</span>' +
        (e.relative ? '<span class="state">' + esc(e.relative) + '</span>' : '') + '</li>';
    }).join('');
    return '<div class="res-card rc-schedule">' +
      '<div class="rc-head"><span class="rc-ico">' + icon('i-cal') + '</span>' +
      '<div><b>' + esc(d.date_label || '오늘 일정') + ' · ' + (d.count || 0) + '건</b><span>' + (connected ? '구글 캘린더에서 가져온 일정' : '데모 일정') + '</span></div>' +
      '<span class="tag ' + (connected ? 'gold">구글 캘린더' : '">데모 일정') + '</span></div>' +
      (items ? '<ul class="rc-tlv">' + items + '</ul>' : '<p class="rc-note">등록된 일정이 없습니다.</p>') +
      (d.note ? '<p class="rc-note">' + esc(d.note) + '</p>' : '') +
      (connected ? '' : '<div class="bubble-actions"><button type="button" data-act="open-cal">구글 캘린더 연동하기 →</button></div>') +
      '</div>';
  }

  function cardNewsletter(d) {
    var k = registerCard(d);
    var list = (d.summary8 || []).map(function (s, i) {
      return '<li><span class="num">' + (i + 1) + '</span><span>' + esc(s) + '</span></li>';
    }).join('');
    return '<div class="res-card rc-newsletter">' +
      '<div class="rc-head"><span class="th"><img src="img/newsletter.jpg" alt="소식지 초안"></span>' +
      '<div><b>' + esc(d.title) + ' · ' + (d.page_count || 8) + '쪽</b><span>' + esc(d.church) + ' · ' + esc(d.date_label || '') + (d.used_sample ? ' · 예시 원고' : '') + '</span></div></div>' +
      '<ul class="ai-list rc-list">' + list + '</ul>' +
      '<details class="rc-more"><summary>8쪽 전체 초안 보기</summary><pre>' + esc(d.markdown || '') + '</pre></details>' +
      '<div class="bubble-actions"><button type="button" data-copy-card="' + k + '">' + icon('i-copy') + '초안 복사</button>' +
      '<button type="button" data-chip="실제 소식 원고로 소식지 초안을 다시 만들어 줘">원고 넣어 다시 만들기</button></div>' +
      '</div>';
  }

  function cardInspect(d) {
    var g = 'g' + esc(d.grade || 'B');
    var m = [
      ['상태', 'HTTP ' + d.status, d.status < 400 ? 'ok' : 'bad'],
      ['응답', (Number(d.response_ms || 0) / 1000).toFixed(2) + '초', d.response_ms > 3000 ? 'bad' : 'ok'],
      ['HTTPS', d.https ? '적용' : '미적용', d.https ? 'ok' : 'bad'],
      ['제목', (d.title ? d.title : '(없음)'), d.title ? ((d.title_length || 0) > 60 ? 'mid' : 'ok') : 'bad'],
      ['모바일 화면', d.viewport ? '설정됨' : '설정 없음', d.viewport ? 'ok' : 'bad'],
      ['이미지 alt', (d.images_missing_alt || 0) + ' / ' + (d.images_total || 0) + ' 없음', d.images_missing_alt ? 'mid' : 'ok'],
      ['링크', nf(d.links_total || 0) + '개 · 깨짐 ' + ((d.broken_links || []).length), (d.broken_links || []).length ? 'bad' : 'ok'],
      ['H1 제목', (d.h1_count || 0) + '개', d.h1_count === 1 ? 'ok' : (d.h1_count ? 'mid' : 'bad')],
      ['공유 미리보기', (d.og_title && d.og_image) ? '있음' : '없음', (d.og_title && d.og_image) ? 'ok' : 'mid']
    ].map(function (x) { return '<div><span>' + x[0] + '</span><b class="' + x[2] + '">' + esc(x[1]) + '</b></div>'; }).join('');
    var issues = (d.issues || []).map(function (it) {
      return '<li><i class="sev ' + esc(it.severity) + '"></i><span><b>' + esc(it.message) + '</b><span class="fix">→ ' + esc(it.fix) + '</span></span></li>';
    }).join('');
    return '<div class="res-card rc-inspect">' +
      '<div class="rc-head"><span class="rc-ico score ' + g + '">' + esc(d.score) + '<small>점</small></span>' +
      '<div><b>' + esc(d.final_url || d.url) + '</b><span>HTTP ' + esc(d.status) + ' · ' + (Number(d.response_ms || 0) / 1000).toFixed(2) + '초 · ' + (d.https ? 'HTTPS' : 'HTTP') + ' · ' + esc(d.grade) + '등급</span></div></div>' +
      '<div class="rc-metrics">' + m + '</div>' +
      (issues ? '<ul class="rc-issues">' + issues + '</ul>' : '<p class="rc-note">고칠 점은 찾지 못했습니다.</p>') +
      '<div class="bubble-actions"><a href="' + esc(d.final_url || d.url) + '" target="_blank" rel="noopener">' + icon('i-external') + '사이트 열기 →</a></div>' +
      '</div>';
  }

  function cardGov(d) {
    var steps = (d.steps || []).map(function (s) {
      return '<li class="' + (s.direct ? 'direct' : '') + '"><span class="num">' + s.n + '</span><span>' + esc(s.title) + (s.direct ? '<em>본인 직접</em>' : '') + '</span></li>';
    }).join('');
    var prep = (d.prep || []).map(function (p) { return '<i>' + esc(p) + '</i>'; }).join('');
    var notes = (d.notes || []).map(function (n) { return '<p class="rc-note">※ ' + esc(n) + '</p>'; }).join('');
    return '<div class="res-card rc-gov">' +
      '<div class="rc-head"><span class="rc-ico">' + icon('i-gov') + '</span>' +
      '<div><b>' + esc(d.name) + '</b><span>' + esc(d.agency) + '</span></div><span class="tag navy">본인 인증 필요</span></div>' +
      '<div class="rc-kv">' +
      '<div><span>신청 경로</span><b>' + esc(d.online) + '</b></div>' +
      '<div><span>수수료</span><b>' + esc(d.fee) + '</b></div>' +
      '<div><span>처리</span><b>' + esc(d.duration) + '</b></div>' +
      '</div>' +
      '<ol class="rc-steps">' + steps + '</ol>' +
      '<div class="rc-chips"><b>준비물</b>' + prep + '</div>' +
      notes + (d.login_note ? '<p class="rc-note">※ ' + esc(d.login_note) + '</p>' : '') +
      '</div>';
  }

  function cardNews(d) {
    var items = (d.items || []).map(function (it, i) {
      return '<li><a href="' + esc(it.link) + '" target="_blank" rel="noopener">' +
        '<span class="n">' + (i + 1) + '</span><span class="tt"><b>' + esc(it.title) + '</b>' +
        '<span>' + esc(it.source || '출처') + (it.published_label ? ' · ' + esc(it.published_label) : '') + '</span></span>' + icon('i-external', 'exico') + '</a></li>';
    }).join('');
    return '<div class="res-card rc-news">' +
      '<div class="rc-head"><span class="rc-ico">' + icon('i-news') + '</span>' +
      '<div><b>‘' + esc(d.query) + '’ 최신 소식</b><span>Google News · ' + (d.count || 0) + '건</span></div></div>' +
      '<ul class="rc-newslist">' + items + '</ul>' +
      '<div class="bubble-actions"><button type="button" data-chip="정부24 정책 공고 찾아줘">정부24 정책·공고 찾아보기 →</button></div>' +
      '</div>';
  }

  function cardPolicy(d) {
    var items = (d.items || []).map(function (it, i) {
      return '<li><a href="' + esc(it.link) + '" target="_blank" rel="noopener">' +
        '<span class="n">' + (i + 1) + '</span><span class="tt"><b>' + esc(it.title) + '</b>' +
        '<span>' + esc([it.source || '', it.published_label || '', it.kind || ''].filter(Boolean).join(' · ')) + '</span>' +
        (it.summary ? '<span class="sum">' + esc(it.summary) + '</span>' : '') +
        '</span>' + icon('i-external', 'exico') + '</a></li>';
    }).join('');
    return '<div class="res-card rc-news rc-policy">' +
      '<div class="rc-head"><span class="rc-ico">' + icon('i-gov') + '</span>' +
      '<div><b>‘' + esc(d.query || '정부24 공고') + '’ 정책·공고</b><span>대한민국 정책브리핑 · Google News · ' + (d.count || 0) + '건</span></div></div>' +
      '<ul class="rc-newslist">' + items + '</ul>' +
      '<p class="rc-note">※ 신청 자격과 기간은 원문에서 꼭 확인하세요.</p>' +
      '<div class="bubble-actions"><button type="button" data-chip="교계 뉴스 요약">교계 뉴스 요약 →</button></div>' +
      '</div>';
  }

  function cardReservation(d) {
    var st = d.status || 'simulated';
    var tag = st === 'needs_approval' ? '<span class="tag red">승인 필요</span>'
      : st === 'simulated' ? '<span class="tag green">가상 예약</span>'
      : st === 'need_info' ? '<span class="tag">정보 필요</span>' : '<span class="tag">도우미</span>';
    var kv = '';
    if (d.place) kv += '<div><span>예약처</span><b>' + esc(d.place) + '</b></div>';
    if (d.when) kv += '<div><span>일시</span><b>' + esc(d.when) + (d.who ? ' · ' + esc(d.who) : '') + '</b></div>';
    if (!d.when && d.party_size) kv += '<div><span>인원</span><b>' + d.party_size + '명</b></div>';
    if (d.name && d.action !== 'help' && d.action !== 'check') kv += '<div><span>예약자</span><b>' + esc(d.name) + '</b></div>';
    if (d.reservation_no) kv += '<div><span>예약번호</span><b>' + esc(d.reservation_no) + ' (가상)</b></div>';
    var steps = (d.steps || []).map(function (s) {
      return '<li class="' + (s.direct ? 'direct' : '') + '"><span class="num">' + s.n + '</span><span>' + esc(s.text || s.title || '') + (s.direct ? '<em>본인 직접</em>' : '') + '</span></li>';
    }).join('');
    var actions = '';
    if (d.requires_approval) {
      actions += '<div class="rc-approve">' + icon('i-check', 'ico-xs') + '<span>' + esc(d.approval_text || d.title || '') + ' <b>승인은 언제나 확인 후에만 진행합니다.</b></span></div>';
    }
    var chips = [];
    if (d.place && (d.action === 'book' || d.action === 'change')) {
      chips.push('<button type="button" data-chip="' + esc(d.place) + ' 예약 취소해 줘">예약 취소</button>');
      chips.push('<button type="button" data-chip="' + esc(d.place) + ' 예약 변경 — 12월 26일 오후 5시, ' + (d.party_size || 1) + '명">예약 변경</button>');
    }
    if (d.action === 'cancel' || d.action === 'change') {
      chips.push('<button type="button" data-chip="미용실 예약 잡아줘 — 12월 25일 오후 3시 30분, 1명">새로 예약 잡기</button>');
    }
    if (d.action === 'help' || d.action === 'need_info') {
      chips.push('<button type="button" data-chip="미용실 예약 잡아줘 — 12월 25일 오후 3시 30분, 1명">예시로 잡아 보기</button>');
    }
    if (chips.length) actions += '<div class="bubble-actions">' + chips.join('') + '</div>';
    return '<div class="res-card rc-resv">' +
      '<div class="rc-head"><span class="rc-ico">' + icon('i-reserve') + '</span>' +
      '<div><b>' + esc(d.title || d.action_label || '예약') + '</b><span>' + esc(d.place || d.action_label || '예약 도우미') + '</span></div>' + tag + '</div>' +
      (kv ? '<div class="rc-kv">' + kv + '</div>' : '') +
      (steps ? '<ol class="rc-steps">' + steps + '</ol>' : '') +
      (d.note ? '<p class="rc-note">※ ' + esc(d.note) + '</p>' : '') +
      actions + '</div>';
  }

  function cardGeneric(type, d) {
    var META = {
      call: { ico: 'i-chat', title: '전화 걸기', tag: d.status === 'needs_approval' ? ['tag red', '승인 필요'] : d.status === 'simulated' ? ['tag green', '통화 시뮬레이션'] : ['tag gold', '연결됨'] },
      browser: { ico: 'i-globe', title: '브라우저', tag: ['tag green', '읽기 시연'] },
      document: { ico: 'i-mail', title: '문서', tag: ['tag gold', d.format || 'PDF'] },
      image: { ico: 'i-scan', title: '이미지', tag: ['tag green', '생성'] },
      directions: { ico: 'i-globe', title: '길찾기', tag: ['tag', '시뮬레이션'] },
      weather: { ico: 'i-news', title: '날씨', tag: ['tag gold', '실시간'] },
      job: { ico: 'i-cal', title: '예약 실행', tag: ['tag gold', '예약'] },
      x: { ico: 'i-news', title: 'X(트위터)', tag: ['tag', '시뮬레이션'] },
      parking: { ico: 'i-globe', title: '모두의 주차장', tag: ['tag', '시뮬레이션'] },
      danggeun: { ico: 'i-news', title: '당근마켓', tag: ['tag', '시뮬레이션'] },
      video: { ico: 'i-video', title: '영상 만들기', tag: ['tag gold', '대본·표지'] },
      youtube: { ico: 'i-video', title: '유튜브 업로드', tag: d.status === 'needs_approval' ? ['tag red', '승인 필요'] : ['tag green', '시뮬레이션'] },
      webtoon: { ico: 'i-webtoon', title: '웹툰', tag: ['tag gold', '초안'] }
    };
    var meta = META[type] || { ico: 'i-chat', title: '둘로스', tag: ['tag', ''] };
    var tag = meta.tag[1] ? '<span class="' + meta.tag[0] + '">' + esc(meta.tag[1]) + '</span>' : '';
    var sub = '', kv = [], lines = [], extra = '';

    if (type === 'call') {
      sub = esc(d.place || '전화') + (d.phone_display ? ' · ' + esc(d.phone_display) : '');
      if (d.purpose_label) kv.push(['용건', d.purpose_label]);
      if (d.when) kv.push(['일시', d.when + (d.party_size ? ' · ' + d.party_size + '명' : '')]);
      if (d.call_id) kv.push(['통화 번호', d.call_id]);
      if (d.summary) extra += '<p class="rc-note">' + esc(d.summary) + '</p>';
      if (d.script) extra += '<div class="rc-script"><b>첫마디</b>' + esc(d.opening || '') + esc(d.script) + '</div>';
      if (d.requires_approval) extra += '<div class="rc-approve">' + icon('i-check', 'ico-xs') + '<span>' + esc(d.approval_text || '전화를 걸까요?') + ' <b>전화는 목적·번호를 확인한 뒤에만 겁니다.</b></span></div>';
    } else if (type === 'browser') {
      sub = esc(d.title || d.url || '페이지');
      (d.matches || []).forEach(function (s) { lines.push(s); });
    } else if (type === 'document') {
      sub = esc(d.title || '문서');
      extra += '<div class="rc-files">' + (d.files || []).map(function (f) {
        return '<a href="' + esc(f.url) + '" target="_blank" rel="noopener"><b>' + esc(f.label) + '</b><span>' + esc(f.url.split('/').pop()) + ' · ' + f.size_kb + 'KB</span>' + icon('i-external') + '</a>';
      }).join('') + '</div>';
    } else if (type === 'image') {
      sub = esc(d.prompt || '만든 이미지');
      extra += '<div class="rc-shot"><img src="' + esc(d.url) + '" alt="만든 이미지"></div>';
    } else if (type === 'directions') {
      sub = esc(d.origin) + ' → ' + esc(d.destination);
      kv.push(['방법', d.mode || '']);
    } else if (type === 'weather') {
      sub = esc(d.place || '') + ' 현재 ' + esc(d.current ? d.current.desc : '') + ' ' + (d.current ? d.current.temp : '') + '°C';
      if (d.daily && d.daily.length) {
        extra += '<div class="rc-wx">' + d.daily.map(function (x) {
          return '<div><span>' + esc(x.date.slice(5)) + '</span><b>' + esc(x.desc) + '</b><em>' + x.min + '° / ' + x.max + '°</em></div>';
        }).join('') + '</div>';
      }
    } else if (type === 'job') {
      var job = d.job || null;
      sub = job ? esc(job.at_label || '') : '예약 실행';
      kv.push(['할 일', job ? job.task : (d.status || '')]);
      kv.push(['상태', job ? '대기' : (d.status || '')]);
    } else if (type === 'video') {
      sub = esc(d.title || '영상') + ' · ' + esc(d.ratio || '') + ' · 약 ' + (d.seconds || 0) + '초';
      (d.scenes || []).forEach(function (sc) { lines.push('[' + sc.seconds + '초] ' + sc.text); });
      if (d.poster_url) extra += '<div class="rc-shot"><img src="' + esc(d.poster_url) + '" alt="영상 표지"></div>';
    } else if (type === 'youtube') {
      sub = esc(d.title || '유튜브 업로드');
      kv.push(['공개 범위', { private: '비공개', unlisted: '일부 공개', public: '공개' }[d.privacy] || d.privacy || '']);
      if (d.publish_at) kv.push(['예약', d.publish_at]);
      kv.push(['채널', d.connected ? '연결됨' : '연결 필요(OAuth)']);
      if (d.requires_approval) extra += '<div class="rc-approve">' + icon('i-check', 'ico-xs') + '<span>' + esc(d.approval_text || '올릴까요?') + ' <b>영상 게시는 확인 후에만 합니다.</b></span></div>';
    } else if (type === 'webtoon') {
      sub = esc(d.title || '웹툰') + ' · ' + (d.panels ? d.panels.length : 0) + '컷';
      (d.panels || []).slice(0, 4).forEach(function (p) { lines.push(p.n + '컷 · ' + p.scene); });
      if (d.url) extra += '<div class="bubble-actions"><a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + icon('i-external') + '세로로 이어 보기 →</a></div>';
    } else {
      sub = esc(d.query || d.place || '검색');
    }
    if (d.note) lines.push('※ ' + d.note);
    if (kv.length) extra += '<div class="rc-kv">' + kv.map(function (x) {
      return '<div><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>';
    }).join('') + '</div>';
    if (lines.length) extra += '<ul class="rc-lines">' + lines.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>';
    if (type === 'image' || type === 'document' || type === 'video') {
      extra += '<div class="bubble-actions"><a href="' + esc(d.url || (d.files && d.files[0] && d.files[0].url) || '#') + '" target="_blank" rel="noopener">' + icon('i-external') + '열어 보기 →</a></div>';
    }
    return '<div class="res-card rc-' + esc(type) + '">' +
      '<div class="rc-head"><span class="rc-ico">' + icon(meta.ico) + '</span>' +
      '<div><b>' + esc(meta.title) + '</b><span>' + sub + '</span></div>' + tag + '</div>' + extra + '</div>';
  }

  function cardSite(d) {
    var pages = (d.pages || []).map(function (p) { return '<i>' + esc(p) + '</i>'; }).join('');
    return '<div class="res-card rc-site">' +
      '<div class="rc-head"><span class="th"><img src="img/website.jpg" alt="홈페이지 뼈대"></span>' +
      '<div><b>' + esc(d.church) + ' 홈페이지' + (d.created ? ' 뼈대' : '') + '</b><span>' + esc(d.url) + '</span></div>' +
      '<span class="tag gold">' + esc(d.slug) + '.kr</span></div>' +
      '<div class="rc-pages">' + pages + '</div>' +
      '<p class="rc-note">' + esc(d.note || '') + '</p>' +
      '<div class="bubble-actions"><a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + icon('i-external') + '웹 페이지 열기 →</a>' +
      '<button type="button" data-chip="홈페이지 점검해줘 — 주소: ' + esc(d.url) + '">이 페이지 웹 검사</button></div>' +
      '</div>';
  }

  /* ── 메시지 보내기 ──────────────────────────────── */
  function setSending(b) {
    S.sending = b;
    var btn = $('#btn-send');
    btn.disabled = b;
    btn.style.opacity = b ? '.55' : '';
  }

  function friendHistory() {
    return S.thread.filter(function (m) { return !m.pending && (m.role === 'user' || m.role === 'ai') && !m.err; })
      .slice(-12).map(function (m) { return { role: m.role === 'user' ? 'user' : 'assistant', content: m.text || '' }; });
  }

  function sendMessage(text) {
    text = String(text || '').trim();
    var att = S.attachment;
    if (S.sending) return;
    if (!text && !att) { toast('할 말을 입력해 주세요'); $('#composer-input').focus(); return; }
    if (!S.license) return;
    if (!text) text = '첨부한 원고를 봐 주세요.';

    var history = friendHistory();
    var userMsg = { role: 'user', text: text, att: att ? { name: att.name, chars: att.chars } : null, time: Date.now() };
    S.thread.push(userMsg);
    if ($('#thread-inner .msg') === null || S.thread.length === 1) renderThread();
    else appendMessage(userMsg);

    var attPayload = att ? { name: att.name, text: att.text } : undefined;
    S.attachment = null; renderAttachChips();
    var ta = $('#composer-input'); ta.value = ''; autosize(ta);
    setSending(true);

    var aiMsg = { role: 'ai', text: '', cards: [], time: Date.now(), pending: true, stamp: '' };
    S.thread.push(aiMsg);
    var aiEl = appendMessage(aiMsg, { typing: true });
    var textEl = aiEl.querySelector('.msg-text');
    var noticeEl = aiEl.querySelector('.notice');
    var cardsEl = aiEl.querySelector('.cards');
    var stampEl = aiEl.querySelector('.stamp');
    var bubbleEl = aiEl.querySelector('.bubble');

    if (PREVIEW) {
      finishAi(aiMsg, aiEl, { err: false, text: '시험용 미리보기입니다. 대화 기능은 서버 연결 뒤에 열립니다.' });
      setSending(false);
      return;
    }

    var body = { message: text, mode: 'ai', edition: EDITION, history: history, stream: true };
    if (attPayload) body.attachment = attPayload;

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + S.token, 'Accept': 'text/event-stream' },
      body: JSON.stringify(body)
    }).then(function (res) {
      if (res.status === 401) {
        S.thread.pop(); setSending(false); exitToLogin(); toast('다시 로그인해 주세요'); return;
      }
      if (res.status === 402) {
        return res.json().then(function (j) {
          S.limitDismissed = false;
          if (j.usage) renderUsage(j.usage);
          finishAi(aiMsg, aiEl, { err: true, text: j.message || '오늘 사용량을 다 썼어요. 새벽 4시에 다시 채워지거나 리셋 쿠폰을 사서 이어 쓰실 수 있어요.' });
          setSending(false);
          showAgentLimitNotice(j.usage || S.usage);
        });
      }
      if (!res.ok || !res.body) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          finishAi(aiMsg, aiEl, { err: true, text: j.message || '요청을 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.' });
          setSending(false);
        });
      }
      var reader = res.body.getReader(), dec = new TextDecoder('utf-8'), buf = '';
      var gotDone = false;
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) { if (!gotDone) finalize(); return; }
          buf += dec.decode(r.value, { stream: true });
          var idx;
          while ((idx = buf.indexOf('\n\n')) >= 0) {
            var block = buf.slice(0, idx); buf = buf.slice(idx + 2);
            handleBlock(block);
          }
          return pump();
        });
      }
      function handleBlock(block) {
        var ev = 'message', dataLines = [];
        block.split('\n').forEach(function (line) {
          if (line.indexOf('event:') === 0) ev = line.slice(6).trim();
          else if (line.indexOf('data:') === 0) dataLines.push(line.slice(5).trim());
        });
        var data = {};
        try { data = JSON.parse(dataLines.join('\n') || '{}'); } catch (e) { return; }
        if (ev === 'meta') {
          if (data.notice) { aiMsg.notice = data.notice; noticeEl.textContent = data.notice; noticeEl.classList.remove('hidden'); }
          aiMsg.stamp = data.mode === 'ai' ? (S.aiAvailable ? '둘로스 AI' : '둘로스 AI · 체험 모드') : data.mode === 'ai-limit' ? '둘로스 AI · 한도 소진' : '도구 실행';
        } else if (ev === 'delta') {
          if (aiMsg.pending) { aiMsg.pending = false; textEl.innerHTML = ''; }
          aiMsg.text += data.text || '';
          textEl.style.whiteSpace = 'pre-wrap';
          textEl.textContent = aiMsg.text;
          scrollBottom();
        } else if (ev === 'card') {
          if (aiMsg.pending) { aiMsg.pending = false; textEl.innerHTML = ''; }
          aiMsg.cards.push(data);
          var ce = buildCardEl(data);
          if (ce) { cardsEl.appendChild(ce); scrollBottom(); }
        } else if (ev === 'usage') {
          if (data.usage) renderUsage(data.usage);
        } else if (ev === 'done') {
          gotDone = true; finalize(data);
        }
      }
      function finalize() {
        var av = aiEl.querySelector('.ai-avatar img'); if (av) av.src = 'img/mascot/avatar.png';
        if (!aiMsg.text && !aiMsg.cards.length && !aiMsg.err) {
          aiMsg.text = '응답을 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.'; aiMsg.err = true; bubbleEl.classList.add('err');
          textEl.textContent = aiMsg.text;
        }
        aiMsg.pending = false;
        aiMsg.time = Date.now();
        if (textEl.querySelector('.typing')) textEl.innerHTML = '';
        if (!aiMsg.text) textEl.style.display = 'none';
        stampEl.textContent = timeLabel(new Date(aiMsg.time)) + (aiMsg.stamp ? ' · ' + aiMsg.stamp : '');
        persistThread();
        setSending(false);
        scrollBottom();
        if (S.usage && S.usage.exhausted && !S.limitDismissed) showAgentLimitNotice(S.usage);
      }
      return pump();
    }).catch(function () {
      finishAi(aiMsg, aiEl, { err: true, text: '서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.' });
      setSending(false);
    });
  }

  function finishAi(aiMsg, aiEl, opts) {
    aiMsg.pending = false; aiMsg.time = Date.now();
    var av = aiEl.querySelector('.ai-avatar img'); if (av) av.src = 'img/mascot/avatar.png';
    aiMsg.text = opts.text || '';
    aiMsg.err = !!opts.err;
    var te = aiEl.querySelector('.msg-text');
    te.innerHTML = ''; te.textContent = aiMsg.text;
    aiEl.querySelector('.bubble').classList.toggle('err', !!opts.err);
    aiEl.querySelector('.stamp').textContent = timeLabel(new Date(aiMsg.time)) + ' · 둘로스';
    persistThread();
    scrollBottom();
  }


  /* ── 입력창 ──────────────────────────────────────── */
  function autosize(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(120, Math.max(24, ta.scrollHeight)) + 'px';
  }

  function renderAttachChips() {
    var box = $('#attach-chips');
    if (!S.attachment) { box.classList.add('hidden'); box.innerHTML = ''; $('#composer-box').classList.remove('attached'); return; }
    box.classList.remove('hidden');
    $('#composer-box').classList.add('attached');
    box.innerHTML = '<span class="attach-chip">' + icon('i-clip') + '<span>' + esc(S.attachment.name) + '</span><em>' + nf(S.attachment.chars) + '자</em>' +
      '<button type="button" id="attach-remove" aria-label="첨부 지우기">' + icon('i-x') + '</button></span>';
    $('#attach-remove').onclick = function () { S.attachment = null; renderAttachChips(); };
  }

  function onFilePicked(ev) {
    var f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    if (f.size > 600 * 1024) { toast('파일이 너무 큽니다. 600KB 이하의 텍스트 파일(원고·메모)을 넣어 주세요'); return; }
    var okExt = /\.(txt|md|markdown|csv|json|text)$/i.test(f.name) || /^text\//.test(f.type);
    if (!okExt) { toast('텍스트 파일(.txt·.md)만 첨부할 수 있습니다'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var txt = String(fr.result || '');
      var capped = txt.length > 60000;
      S.attachment = { name: f.name, text: txt.slice(0, 60000), chars: txt.length };
      renderAttachChips();
      toast(capped ? ('원고가 길어 앞 60,000자만 씁니다 (전체 ' + nf(txt.length) + '자)') : ('첨부했습니다 · ' + f.name + ' (' + nf(txt.length) + '자)'));
      $('#composer-input').focus();
    };
    fr.onerror = function () { toast('파일을 읽지 못했습니다'); };
    fr.readAsText(f, 'utf-8');
  }

  function startMic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('이 브라우저는 음성 입력을 지원하지 않습니다. 크롬·엣지에서 써 보세요'); return; }
    if (S.recorder) { try { S.recorder.stop(); } catch (e) {} S.recorder = null; return; }
    var rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = false; rec.maxAlternatives = 1;
    rec.onresult = function (e) {
      var t = e.results[0][0].transcript;
      var ta = $('#composer-input'); ta.value = (ta.value ? ta.value + ' ' : '') + t; autosize(ta); ta.focus();
    };
    rec.onend = function () { S.recorder = null; $('#btn-mic').style.color = ''; };
    rec.onerror = function (e) { S.recorder = null; $('#btn-mic').style.color = ''; toast('음성 입력을 쓸 수 없습니다 (' + (e.error || '오류') + ')'); };
    try { rec.start(); S.recorder = rec; $('#btn-mic').style.color = 'var(--gold-deep)'; toast('듣고 있습니다… 말씀해 주세요'); }
    catch (e) { S.recorder = null; toast('음성 입력을 시작하지 못했습니다'); }
  }

  /* ── 도구 7가지 버튼 ─────────────────────────────── */
  function toolPrompt(name) {
    var slug = (S.license && S.license.site_slug) || 'church';
    switch (name) {
      case 'schedule': return '오늘 일정 알려줘';
      case 'site': return '우리 교회 홈페이지 만들어 줘 (주소: ' + slug + '.kr)';
      case 'newsletter': return '이번 주 소식지 초안 만들어 줘';
      case 'gov': return '정부24 서류 신청 — 주민등록등본';
      case 'news': return '교계 뉴스 요약';
      case 'reservation': return '예약 도와줘';
      case 'video': return '영상 만들어 줘 — ';
      case 'webtoon': return '웹툰 만들어 줘 — ';
      default: return null;
    }
  }
  function runTool(name) {
    closeDrawer();
    if (name === 'chat') {
      $('#composer-input').focus();
      toast('무엇이든 말로 시켜 주세요');
      return;
    }
    if (name === 'inspect') {
      if (S.sites && S.sites.length) { sendMessage('홈페이지 점검해줘 — 주소: ' + S.sites[0].url); return; }
      var ta = $('#composer-input');
      ta.value = '홈페이지 점검해줘 — 주소: https://'; autosize(ta); ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
      toast('점검할 홈페이지 주소를 입력해 주세요. 예) https://bitnaru.kr');
      return;
    }
    var p = toolPrompt(name);
    if (p) sendMessage(p);
  }

  /* ── 모달 ────────────────────────────────────────── */
  function openModal(html, onClose) {
    $('#modal-body').innerHTML = html;
    S.modalOnClose = onClose || null;
    $('#modal').classList.remove('hidden');
    var first = $('#modal-body input, #modal-body button');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) {} }, 40);
  }
  function closeModal() {
    if ($('#modal').classList.contains('hidden')) return;
    $('#modal').classList.add('hidden');
    $('#modal-body').innerHTML = '';
    var cb = S.modalOnClose; S.modalOnClose = null;
    if (cb) cb();
  }

  function openCalendarModal() {
    var connected = S.schedule && S.schedule.source === 'google_calendar';
    var html = '<div class="m-eyebrow">' + (connected ? '구글 캘린더 연결됨' : '구글 캘린더 연동') + '</div>' +
      '<h2>오늘 일정을 구글 캘린더에서<br>가져옵니다</h2>' +
      '<p class="m-lead">구글 캘린더의 ‘비공개 주소(iCal)’를 붙여넣으면 오늘 일정을 사이드와 대화에서 그대로 정리해 드립니다. ' +
      '주소는 이 코드에만 저장됩니다.</p>' +
      '<ol class="m-steps">' +
      '<li><span class="num">1</span><span>구글 캘린더(calendar.google.com) 오른쪽 위 <b>톱니바퀴(설정)</b>를 누릅니다.</span></li>' +
      '<li><span class="num">2</span><span>왼쪽 <b>내 캘린더의 캘린더</b>에서 일정을 고르고 <b>캘린더 통합</b>을 엽니다.</span></li>' +
      '<li><span class="num">3</span><span><b>비공개 주소의 iCal 형식</b>을 복사합니다. (…/basic.ics 로 끝납니다)</span></li>' +
      '<li><span class="num">4</span><span>아래에 붙여넣고 <b>연동하기</b>를 누릅니다.</span></li>' +
      '</ol>' +
      '<h3>캘린더 주소</h3>' +
      '<div class="m-field"><input id="ics-url" type="url" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" spellcheck="false"><button type="button" class="btn-navy" id="ics-save">연동하기</button></div>' +
      '<div class="m-error hidden" id="ics-err"></div>' +
      '<div class="m-actions">' +
      (connected ? '<button type="button" class="btn-line" id="ics-clear">연결 해제 (데모 일정 보기)</button>' : '') +
      '<button type="button" class="btn-line" id="ics-close">닫기</button>' +
      '</div>' +
      '<p class="m-note">지금은 <b>데모 일정</b>으로 보여 드리고 있습니다. 연결 전에도 모든 기능을 그대로 써 보실 수 있습니다.</p>';
    openModal(html);
    function save() {
      var url = $('#ics-url').value.trim();
      var err = $('#ics-err'); err.classList.add('hidden');
      if (!url) { err.textContent = '캘린더 주소를 붙여넣어 주세요.'; err.classList.remove('hidden'); return; }
      var btn = $('#ics-save'); btn.disabled = true; btn.textContent = '확인 중…';
      api('/api/calendar', { method: 'POST', body: { ics_url: url } }).then(function (r) {
        btn.disabled = false; btn.textContent = '연동하기';
        if (r.status === 200 && r.data.ok) {
          closeModal(); toast(r.data.message || '구글 캘린더를 연결했습니다'); loadSchedule();
        } else {
          err.textContent = r.data.message || '연동하지 못했습니다. 주소를 확인해 주세요.'; err.classList.remove('hidden');
        }
      }).catch(function () { btn.disabled = false; btn.textContent = '연동하기'; err.textContent = '서버에 연결하지 못했습니다.'; err.classList.remove('hidden'); });
    }
    $('#ics-save').onclick = save;
    $('#ics-url').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } };
    $('#ics-close').onclick = closeModal;
    var clr = $('#ics-clear');
    if (clr) clr.onclick = function () {
      api('/api/calendar', { method: 'DELETE' }).then(function () { closeModal(); toast('구글 캘린더 연결을 해제했습니다'); loadSchedule(); });
    };
  }

  function openCouponModal(usage) {
    usage = usage || S.usage || {};
    var store = (S.version && S.version.store_url) || STORE_URL;
    var opts = (S.version && S.version.coupons) || [
      { id: 'single', label: '리셋 쿠폰 1장', price_krw: 2500, desc: '오늘 하루치를 한 번 더' },
      { id: 'bundle', label: '리셋 쿠폰 10장', price_krw: 20000, desc: '하루치 열 번 더 · 한 장에 2,000원꼴' }
    ];
    var tests = (S.version && S.version.test_coupons) || [];
    var cards = opts.map(function (o, i) {
      var unit = o.id === 'bundle' ? '리셋 쿠폰 10장 · 오늘 하루치를 열 번 더' : '리셋 쿠폰 1장 · 오늘 하루치를 한 번 더';
      return '<div class="coupon-card' + (i > 0 ? ' alt' : '') + '"><span class="ic">' + icon('i-ticket') + '</span>' +
        '<div><b>' + esc(unit) + '</b><span>' + esc(o.desc || '') + '</span></div><em>' + fmtPrice(o.price_krw) + '</em></div>';
    }).join('');
    var html = '<div class="m-eyebrow">둘로스 에이전트 · 리셋 쿠폰</div>' +
      '<h2>' + (usage.exhausted ? '오늘 사용량을 다 쓰셨습니다' : '리셋 쿠폰으로 이어 쓰기') + '</h2>' +
      '<p class="m-lead">둘로스 에이전트는 하루 기본 사용량이 무료이고, 매일 새벽 4시에 다시 채워집니다. ' +
      '그 전에 더 쓰시려면 <b>리셋 쿠폰</b>을 사서 오늘 하루치를 한 번 더 채우세요. 같은 날 여러 장도 됩니다.</p>' +
      '<div class="store-row"><span>쿠폰 사는 곳 — <b>목회 스토어</b></span>' +
      '<a class="btn-line store-link" href="' + esc(store) + '" target="_blank" rel="noopener">' + icon('i-external') + '목회 스토어 열기</a></div>' +
      cards +
      '<h3>쿠폰 코드 등록</h3>' +
      '<div class="m-field"><input id="coupon-input" type="text" placeholder="CPN-XXXX-XXXX-XXXX" maxlength="24" spellcheck="false" autocomplete="off"><button type="button" class="btn-navy" id="coupon-save">쿠폰 등록</button></div>' +
      '<div class="m-error hidden" id="coupon-err"></div><div class="m-ok hidden" id="coupon-ok"></div>' +
      (tests.length ? '<p class="test-coupon">로컬 시연용 테스트 쿠폰: ' + tests.map(function (c) { return '<code data-fill="' + esc(c) + '">' + esc(c) + '</code>'; }).join(' ') + ' (눌러서 채우기)</p>' : '') +
      '<div class="m-actions"><button type="button" class="btn-line" id="coupon-close">닫기</button></div>' +
      '<p class="m-note">스토어에서 쿠폰을 산 뒤 받은 코드를 이곳에 넣으면 오늘 하루치가 더 채워집니다. 쿠폰이 없으면 내일 새벽 4시에 자동으로 다시 채워질 때까지 지금 남은 양까지만 쓸 수 있습니다. ' +
      '쿠폰 한 장은 한 번만 쓸 수 있고, 결제(쿠폰 구매)는 어떤 자율성 등급에서도 먼저 여쭙고 승인을 받은 뒤에만 진행합니다.</p>';
    openModal(html);
    $$('#modal-body [data-fill]').forEach(function (el) {
      el.onclick = function () { $('#coupon-input').value = el.getAttribute('data-fill'); $('#coupon-input').focus(); };
    });
    function redeem() {
      var code = $('#coupon-input').value.trim();
      var err = $('#coupon-err'), ok = $('#coupon-ok');
      err.classList.add('hidden'); ok.classList.add('hidden');
      if (!code) { err.textContent = '쿠폰 코드를 입력해 주세요.'; err.classList.remove('hidden'); return; }
      var btn = $('#coupon-save'); btn.disabled = true; btn.textContent = '확인 중…';
      api('/api/usage/coupon', { method: 'POST', body: { coupon: code } }).then(function (r) {
        btn.disabled = false; btn.textContent = '쿠폰 등록';
        if (r.status === 200 && r.data.ok) {
          S.limitDismissed = false;
          if (r.data.usage) renderUsage(r.data.usage);
          ok.textContent = r.data.message || '쿠폰을 등록했습니다.'; ok.classList.remove('hidden');
          $('#coupon-input').value = '';
          refreshVersion();
          toast(r.data.message || '쿠폰을 등록했습니다.');
        } else {
          err.textContent = r.data.message || '쿠폰을 등록하지 못했습니다.'; err.classList.remove('hidden');
        }
      }).catch(function () { btn.disabled = false; btn.textContent = '쿠폰 등록'; err.textContent = '서버에 연결하지 못했습니다.'; err.classList.remove('hidden'); });
    }
    $('#coupon-save').onclick = redeem;
    $('#coupon-input').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); redeem(); } };
    $('#coupon-close').onclick = closeModal;
  }

  function openAccountModal() {
    var lic = S.license || {};
    var devices = (lic.devices || []).map(function (d) {
      return '<div class="device-row"><b>' + esc(d.name) + '</b><span>' + esc(shortDate(d.first_seen)) + ' 등록</span></div>';
    }).join('') || '<p class="m-note">등록된 기기가 없습니다.</p>';
    var html = '<div class="m-eyebrow">계정 · 기기</div>' +
      '<h2>' + esc(lic.customer || '') + '</h2>' +
      '<p class="m-lead">' + esc(lic.church || '') + ' · ' + esc(lic.plan_label || '') + '<br>자율성 등급: ' + esc(AUTONOMY_LABEL[lic.autonomy || S.autonomy] || '반자율') + ' (결제는 언제나 확인 후에만)</p>' +
      '<div class="copy-row"><b>코드</b><span>' + esc(lic.code_masked || '') + '</span><button type="button" class="copy-btn" id="acc-copy-code">' + icon('i-copy') + '전체 코드 복사</button></div>' +
      '<h3>등록된 기기 ' + (lic.devices_used || 0) + ' / ' + (lic.max_devices || 2) + '대</h3>' + devices +
      '<p class="m-note">기기를 바꾸시려면 구매처에 문의해 주세요. 대화 내용은 이 컴퓨터에만 저장되고 서버에는 남지 않습니다.</p>' +
      '<div class="m-actions"><button type="button" class="btn-danger" id="acc-logout">' + icon('i-logout') + ' 로그아웃</button><button type="button" class="btn-line" id="acc-close">닫기</button></div>';
    openModal(html);
    $('#acc-copy-code').onclick = function () { copyText(lic.code || '').then(function () { toast('라이선스 코드를 복사했습니다'); }).catch(function () { toast('복사하지 못했습니다'); }); };
    $('#acc-close').onclick = closeModal;
    $('#acc-logout').onclick = function () { closeModal(); doLogout(); };
  }

  function openGuideModal() {
    var html = '<div class="m-eyebrow">둘로스 에이전트</div>' +
      '<h2>둘로스 에이전트 안내</h2>' +
      '<p class="m-lead">둘로스 에이전트는 ChatGPT·클로드 유료 구독 없이 <b>우리 AI로 대화</b>하는 목회 비서입니다. ' +
      '구매하시면 라이선스 코드 한 개를 받고, 코드 하나에 기기 1~2대까지 등록됩니다.</p>' +
      '<h3>값</h3>' +
      '<div class="plan-grid">' +
      '<div class="hl"><span>프로그램 값</span><b>무료</b></div>' +
      '<div><span>하루 기본 사용량</span><b>무료 · 매일 새벽 4시 초기화</b></div>' +
      '<div><span>리셋 쿠폰 1장</span><b>2,500원 · 오늘 하루치를 한 번 더</b></div>' +
      '<div><span>리셋 쿠폰 10장</span><b>2만 원 · 하루치 열 번 더</b></div>' +
      '</div>' +
      '<p class="m-note">하루 기본 사용량을 다 쓰면 그날은 그 자리에서 멈춥니다. 매일 새벽 4시에 다시 채워지고, ' +
      '그 전에 더 쓰시려면 목회 스토어에서 리셋 쿠폰을 사서 받은 코드를 앱의 ‘리셋 쿠폰 등록’에 넣습니다.</p>' +
      '<div class="m-actions"><button type="button" class="btn-line" id="guide-close">닫기</button></div>';
    openModal(html);
    $('#guide-close').onclick = closeModal;
  }

  /* ── 모바일 드로어 ──────────────────────────────── */
  function openDrawer() { $('#app').classList.add('side-open'); $('#drawer-ov').classList.remove('hidden'); }
  function closeDrawer() { $('#app').classList.remove('side-open'); $('#drawer-ov').classList.add('hidden'); }

  /* ── 이벤트 연결 ────────────────────────────────── */
  function bind() {
    $('#login-form').addEventListener('submit', doLogin);
    $('#login-code').addEventListener('input', function (e) {
      var pos = e.target.selectionStart;
      var before = e.target.value;
      var f = formatCode(before);
      if (f !== before) e.target.value = f;
      $('#login-err').classList.add('hidden');
    });
    $('#login-help').addEventListener('click', openGuideModal);

    // 사이드
    $('#side-user').addEventListener('click', openAccountModal);
    $('#top-avatar').addEventListener('click', openAccountModal);
    $('#btn-cal').addEventListener('click', openCalendarModal);
    $('#btn-coupon').addEventListener('click', function () { openCouponModal(S.usage); });
    $$('.aut-opt').forEach(function (b) { b.addEventListener('click', function () { setAutonomy(b.getAttribute('data-autonomy')); }); });
    $('#btn-new').addEventListener('click', function () {
      if (!S.thread.length) { $('#composer-input').focus(); return; }
      S.thread = []; persistThread(); renderThread(); toast('새 대화를 시작합니다'); $('#composer-input').focus();
    });
    $('#logo-home').addEventListener('click', function (e) { e.preventDefault(); });
    $('#logo-home-m').addEventListener('click', function (e) { e.preventDefault(); });
    $('#btn-drawer-close').addEventListener('click', closeDrawer);
    $('#drawer-ov').addEventListener('click', closeDrawer);
    $('#btn-menu').addEventListener('click', openDrawer);
    $('#m-user').addEventListener('click', openDrawer);

    // 도구 목록
    $$('[data-tool]').forEach(function (b) { b.addEventListener('click', function () { runTool(b.getAttribute('data-tool')); }); });
    // 연결 목록
    $('#conn-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-conn]'); if (!b) return;
      closeDrawer();
      var id = b.getAttribute('data-conn');
      var pre = CONN_PROMPT[id] || '';
      if (pre.indexOf('—') > 0 || pre.endsWith('— ')) {
        var ta = $('#composer-input'); ta.value = pre; autosize(ta); ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
        toast('할 내용을 이어서 적어 주세요');
        return;
      }
      sendMessage(pre);
    });

    // 추천 말 칩
    $('#chips').addEventListener('click', function (e) {
      var c = e.target.closest('.chip'); if (c) sendMessage(c.getAttribute('data-chip'));
    });

    // 스레드 안 버튼(카드 동작)
    $('#thread-inner').addEventListener('click', function (e) {
      var chip = e.target.closest('[data-chip]');
      if (chip) { sendMessage(chip.getAttribute('data-chip')); return; }
      var cp = e.target.closest('[data-copy-card]');
      if (cp) {
        var d = S.cardData[cp.getAttribute('data-copy-card')];
        if (d && d.markdown) copyText(d.markdown).then(function () { toast('소식지 초안을 복사했습니다'); }).catch(function () { toast('복사하지 못했습니다'); });
        return;
      }
      var act = e.target.closest('[data-act]');
      if (act && act.getAttribute('data-act') === 'open-cal') openCalendarModal();
    });

    // 입력
    var ta = $('#composer-input');
    ta.addEventListener('input', function () { autosize(ta); });
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendMessage(ta.value); }
    });
    $('#btn-send').addEventListener('click', function () { sendMessage(ta.value); });
    $('#btn-attach').addEventListener('click', function () { $('#file-input').click(); });
    $('#file-input').addEventListener('change', onFilePicked);
    $('#btn-mic').addEventListener('click', startMic);

    // 버전 알림
    $('#upd-banner-btn').addEventListener('click', hardReload);

    // 모달
    $('#modal-x').addEventListener('click', closeModal);
    $('#modal-back').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeModal(); closeDrawer(); }
    });
  }

  document.addEventListener('DOMContentLoaded', function () { bind(); boot(); });
})();
