/* cloud.js — 하나인 홈페이지 서버 (Netlify Function + Netlify Blobs)
 *
 * 2026-12-22: Firebase(gd27-checkin)가 사라져 앱스크립트로 바꿨다가, 같은 날 Netlify Function 서버로 옮겼습니다.
 * · 한 서버가 두 기관(센터·협동조합)의 서버이고, cloud-config.js 의 site 코드로 자료를 나눕니다.
 * · 주소는 cloud-config.js 의 apiUrl 한 곳입니다. 비어 있으면 서버 없이 data/*.json 파일만으로 동작합니다.
 * · 요청: fetch POST(text/plain, JSON) → { action, site, token?, … }
 *     공개  content · photos · siteInfo · qnaSubmit · memberRegister · applySubmit · memberLogin
 *           boardPostEdit · boardPostDelete (운영자·관리자, 또는 글 비밀번호)
 *     회원  logout · me · memberChangePassword · memberWithdraw
 *     운영자  saveContent · deleteContent · savePhoto · deletePhoto · boardPostAdd/Edit/Delete
 *             qnaList · memberList · applyList (관리자가 회원 중에서 지정)
 *     관리  login · saveContent · deleteContent · savePhoto · deletePhoto
 *           qnaList/Update/Delete · memberList/Update/Delete · memberSetRole · applyList/Update/Delete · csv
 *           changeAdminPassword · createSite
 * · 관리자 들어가기: 아이디 Church / 처음 비밀번호 0000, 바꾸면 0000 은 막힙니다.
 *   마스터키(대소문자 무시, 아이디 없이)는 어느 사이트든 관리자로 통과합니다.
 *   해시 규칙(2026-12-22 확정 · 노회 인명부와 같은 꼴, cloud-config.js 의 auth):
 *     관리자  sha256(auth.salt + ':' + 'Church' + ':' + 비밀번호)   → adminProof
 *     마스터  sha256(auth.masterSalt + 대소문자·공백을 지운 비밀번호) → masterProof
 *   게시글 비밀번호만 PBKDF2-SHA256(같은 소금·10만 번, 소문자) proof 를 씁니다.
 *   해시 값(관리자 기본 해시·마스터 해시)은 서버에만 있습니다.
 * · 관리자 표는 localStorage 에 토큰으로만 둡니다(원래 비밀번호는 저장하지 않습니다).
 * · 이 파일은 두 사이트에서 글자 그대로 같습니다. 기관 차이는 cloud-config.js 에서 옵니다.
 */
(function () {
  'use strict';
  const CFG = window.HN_CLOUD || {};
  const SITE = CFG.site || '';
  const NET_MS = 15000;
  const SKEY = 'hn-cloud-session:' + SITE;
  const MKEY = 'hn-cloud-member:' + SITE;   /* 회원 로그인 표 — 관리자 표(SKEY)와 따로 둔다 */

  /* ── 시험용 갈고리: 같은 기기에서 모의 서버를 붙일 때만 씁니다 ── */
  function apiUrl() {
    const f = window.__HN_API_URL__;
    return String((f != null ? f : CFG.apiUrl) || '').trim();
  }
  function hasSdk() { return !!apiUrl() && !!SITE; }

  function enc(s) { return new TextEncoder().encode(String(s == null ? '' : s)); }
  function withTimeout(p, ms, msg) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(msg || 'timeout')), ms);
      Promise.resolve(p).then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
    });
  }
  function b64ToBuf(b64) {
    const bin = atob(String(b64 || ''));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bufToHex(buf) {
    const a = new Uint8Array(buf); let s = '';
    for (let i = 0; i < a.length; i++) s += a[i].toString(16).padStart(2, '0');
    return s;
  }

  /** 비밀번호 → 글 비밀번호 proof (PBKDF2-HMAC-SHA256, 대소문자 무시) — 게시글 전용 */
  async function proof(pw) {
    const m = CFG.master || {};
    if (!window.crypto || !crypto.subtle) throw new Error('이 브라우저에서는 암호 계산(crypto.subtle)을 쓸 수 없습니다. https 주소로 열어 주세요.');
    const key = await crypto.subtle.importKey('raw', enc(String(pw == null ? '' : pw).trim().toLowerCase()), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: b64ToBuf(m.salt), iterations: Number(m.iters || 100000), hash: 'SHA-256' }, key, 256);
    return bufToHex(bits);
  }

  /* ── 관리자·마스터 해시 (노회 인명부와 같은 SHA-256 꼴) ── */
  async function sha256Hex(text) {
    if (!window.crypto || !crypto.subtle) throw new Error('이 브라우저에서는 암호 계산(crypto.subtle)을 쓸 수 없습니다. https 주소로 열어 주세요.');
    const buf = await crypto.subtle.digest('SHA-256', enc(String(text == null ? '' : text)));
    return bufToHex(buf);
  }
  function authCfg() { return CFG.auth || {}; }
  function normPw(v) { return String(v == null ? '' : v).replace(/\s+/g, '').toLowerCase(); }
  /** 관리자 해시 — sha256(salt + ':' + 'Church' + ':' + 비밀번호) */
  async function adminProof(pw, id) {
    const a = authCfg();
    return sha256Hex(String(a.salt || 'hanain-server:v1') + ':' + String(id || a.adminId || 'Church').trim() + ':' + String(pw == null ? '' : pw).trim());
  }
  /** 마스터 해시 — sha256(masterSalt + 대소문자·공백을 지운 비밀번호) */
  async function masterProof(pw) {
    const a = authCfg();
    return sha256Hex(String(a.masterSalt || 'hanain-server:master:v1:') + normPw(pw));
  }

  /* ── 관리자 세션(토큰) ── */
  function getSess() { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } }
  function setSess(s) { try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch (e) { /* 무시 */ } }

  /* ── 회원 세션(토큰) — 관리자 표와 따로 둔다 ── */
  function getMember() { try { return JSON.parse(localStorage.getItem(MKEY) || 'null'); } catch (e) { return null; } }
  function setMember(s) { try { s ? localStorage.setItem(MKEY, JSON.stringify(s)) : localStorage.removeItem(MKEY); } catch (e) { /* 무시 */ } }
  function memberToken() { const s = getMember(); return (s && s.token) || ''; }

  function apiErr(out) {
    const e = new Error((out && out.message) || 'error');
    e.code = (out && out.code) || 'error';
    e.userMessage = (out && out.message) || '';
    return e;
  }

  /** JSONP(읽기 전용 대비) — fetch 가 막힐 때만 씁니다 */
  let cbSeq = 0;
  function jsonpCall(payload, ms) {
    return new Promise((resolve, reject) => {
      const url = apiUrl();
      const name = '__hn_cb_' + Date.now().toString(36) + (++cbSeq);
      const q = ['action=' + encodeURIComponent(payload.action), 'site=' + encodeURIComponent(payload.site || ''),
        'callback=' + name, 'd=' + encodeURIComponent(JSON.stringify(payload))].join('&');
      const s = document.createElement('script');
      let done = false;
      const t = setTimeout(() => { fin(); reject(new Error('timeout')); }, ms || NET_MS);
      function fin() { if (done) return; done = true; clearTimeout(t); try { delete window[name]; } catch (e) {} if (s.parentNode) s.parentNode.removeChild(s); }
      window[name] = (obj) => { fin(); resolve(obj); };
      s.onerror = () => { fin(); reject(new Error('network')); };
      s.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + q;
      document.head.appendChild(s);
    });
  }

  /** 서버 한 번 부르기. opts.readOnly 이면 fetch 실패 시 JSONP 로 한 번 더 시도. */
  async function call(action, data, opts) {
    opts = opts || {};
    if (!apiUrl() || !SITE) throw new Error('no-config');
    const payload = Object.assign({ action: action, site: SITE }, data || {});
    const sess = getSess();
    if (!opts.noToken && sess && sess.token && !('token' in payload)) payload.token = sess.token;
    const ms = opts.timeout || NET_MS;
    try {
      const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : 0;
      const res = await fetch(apiUrl(), {
        method: 'POST', redirect: 'follow', signal: ctrl ? ctrl.signal : undefined,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('http ' + res.status);
      const text = await res.text();
      let out = null;
      try { out = JSON.parse(text); } catch (e) { throw new Error('bad response'); }
      return out;
    } catch (e1) {
      if (opts.readOnly) {
        try { return await jsonpCall(payload, ms); } catch (e2) { /* 아래에서 원래 오류로 */ }
      }
      const err = new Error(e1 && e1.name === 'AbortError' ? 'timeout' : String((e1 && e1.message) || e1));
      err.code = err.message;
      throw err;
    }
  }
  function unwrap(out) {
    if (!out || out.ok !== true) throw apiErr(out || { code: 'empty', message: '서버 응답이 비었습니다.' });
    return out;
  }

  function errText(e) {
    if (e && e.userMessage) return e.userMessage;
    const code = (e && (e.code || e.message)) || '';
    if (/auth|permission|forbidden|권한/i.test(code)) return '권한이 없습니다. 관리자 비밀번호가 맞는지 확인해 주세요.';
    if (/no-config|설정/i.test(code)) return '서버 주소(cloud-config.js 의 apiUrl)가 아직 비어 있습니다.';
    if (/unavailable|offline|failed|network|timeout|연결|abort|http /i.test(code)) return '서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.';
    return '처리하지 못했습니다. (' + (e && e.message ? e.message : code) + ')';
  }

  /** 'cloud:{pid}' 꼴 그림 주소를 사진(dataURL)로 바꾼다. */
  function resolveDeep(v, photos) {
    if (typeof v === 'string') {
      if (v.slice(0, 6) === 'cloud:') { const id = v.slice(6); return photos[id] || ''; }
      return v;
    }
    if (Array.isArray(v)) return v.map(x => resolveDeep(x, photos));
    if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = resolveDeep(v[k], photos); return o; }
    return v;
  }

  /** 서버에 담긴 자료를 D 에 얹는다. 서버에 못 붙으면 false — 파일(data/*.json) 그대로 보여 준다. */
  async function applyTo(D) {
    const out = { ok: false, docs: 0, photos: 0, error: '' };
    if (navigator.onLine === false) { out.error = 'offline'; D.__cloud = out; return out; }
    if (!hasSdk()) { out.error = 'no-config'; D.__cloud = out; return out; }
    try {
      const r = await call('content', {}, { readOnly: true });
      const content = (r && r.content) || {};
      const keys = Object.keys(content);
      const need = {};
      keys.forEach(k => {
        const s = JSON.stringify(content[k] == null ? null : content[k]);
        const re = /cloud:([a-z0-9_-]{4,40})/g; let m;
        while ((m = re.exec(s))) need[m[1]] = true;
      });
      const pids = Object.keys(need);
      let photos = {};
      /* 사진은 4장씩 나눠 부릅니다 — 한 응답이 서버 응답 크기 한도(6MB)를 넘지 않게 */
      for (let i = 0; i < pids.length; i += 4) {
        const pr = await call('photos', { pids: pids.slice(i, i + 4) }, { readOnly: true });
        const got = (pr && pr.photos) || {};
        for (const k in got) photos[k] = got[k];
      }
      if (pids.length) out.photos = Object.keys(photos).length;
      for (const k of keys) {
        let target = '';
        if (k.indexOf('data-') === 0) target = k.slice(5);
        else if (k.indexOf('board-') === 0) target = k.slice(6);
        if (!target || !content[k]) continue;
        D[target] = resolveDeep(content[k], photos);
        out.docs++;
      }
      out.ok = true;
    } catch (e) {
      out.error = errText(e);
      out.code = (e && (e.code || e.message)) || String(e);
    }
    D.__cloud = out;
    return out;
  }

  /* ───────────── 공개 접수 ───────────── */

  /** 문의 접수 */
  async function submitQna(o) {
    const clean = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
    const doc = {
      name: clean(o.name, 60), tel: clean(o.tel, 40), type: clean(o.type, 40),
      title: clean(o.title, 120), message: clean(o.message, 2000), hp: clean(o.hp, 40)
    };
    if (!doc.name || !doc.title || !doc.message) throw new Error('이름·제목·내용을 모두 적어 주세요.');
    return unwrap(await call('qnaSubmit', doc, { noToken: true }));
  }

  /** 회원 등록 — 이름 · 연락처 · 아이디 · 비밀번호 */
  async function memberRegister(o) {
    const clean = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
    const doc = { name: clean(o.name, 40), tel: clean(o.tel, 40), relation: clean(o.relation, 60), memo: clean(o.memo, 500) };
    if (!doc.name || !doc.tel) throw new Error('이름과 연락처를 적어 주세요.');
    if (o.login) { const lg = clean(o.login, 20).toLowerCase(); if (!/^[a-z0-9][a-z0-9_.-]{3,19}$/.test(lg)) throw new Error('아이디는 영문 소문자·숫자로 4~20자로 정해 주세요.'); doc.login = lg; }
    if (o.password) {
      const pw = String(o.password);
      if (pw.length < 8) throw new Error('비밀번호는 8자 이상으로 정해 주세요.');
      doc.pwProof = await proof(pw.trim());
    }
    return unwrap(await call('memberRegister', doc, { noToken: true }));
  }

  /* ───────────── 회원 로그인 · 내 정보 ───────────── */

  /** 회원 로그인 — 아이디(또는 연락처) + 비밀번호(PBKDF2 proof). 성공하면 회원 세션을 이 기기에 둔다. */
  async function memberLogin(login, pw) {
    const lg = String(login == null ? '' : login).trim();
    const raw = String(pw == null ? '' : pw);
    if (!lg) throw new Error('아이디를 적어 주세요.');
    if (!raw) throw new Error('비밀번호를 적어 주세요.');
    const out = await call('memberLogin', { login: lg, proof: await proof(raw.trim()) }, { noToken: true });
    if (out && out.ok) {
      setMember({
        token: out.token, role: out.role || 'member', memberId: out.memberId || '',
        login: out.login || lg, name: out.name || '', status: out.status || 'pending',
        approved: out.approved === true || out.role === 'editor'
      });
      return { ok: true, role: out.role || 'member' };
    }
    return { ok: false, code: (out && out.code) || 'auth', error: (out && out.message) || '아이디 또는 비밀번호가 맞지 않습니다.' };
  }

  /** 이 기기의 회원 세션을 서버에 확인하고, 운영자 지정·승인 상태를 새로 받는다. */
  async function memberMe() {
    const s = getMember();
    if (!s || !s.token || !hasSdk()) return { ok: false };
    const out = await call('me', { token: s.token }, { noToken: true, timeout: 8000 });
    if (out && out.ok) {
      const m = out.member || {};
      const role = out.role || 'member';
      const next = Object.assign({}, s, {
        role: role, memberId: m.id || s.memberId || '', login: m.login || s.login || '',
        name: m.name || s.name || '', status: m.status || s.status || 'pending',
        approved: role === 'editor' || m.status === 'approved'
      });
      setMember(next);
      return { ok: true, role: role, member: m };
    }
    if (out && out.code === 'auth') setMember(null);
    return { ok: false, code: (out && out.code) || 'auth' };
  }

  async function memberLogout() {
    const s = getMember();
    try { if (s && s.token) await call('logout', { token: s.token }, { noToken: true, timeout: 6000 }); } catch (e) { /* 무시 */ }
    setMember(null);
  }

  async function memberChangePassword(newPw) {
    const raw = String(newPw == null ? '' : newPw);
    if (raw.length < 8) throw new Error('비밀번호는 8자 이상으로 정해 주세요.');
    return unwrap(await call('memberChangePassword', { token: memberToken(), proof: await proof(raw.trim()) }, { noToken: true }));
  }

  async function memberWithdraw() {
    return unwrap(await call('memberWithdraw', { token: memberToken() }, { noToken: true }));
  }

  /** 신청 접수 — 자원봉사 · 후원 · 이용 · 조합원 등 */
  async function applySubmit(o) {
    const clean = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
    const doc = {
      kind: clean(o.kind, 30) || '일반 신청', name: clean(o.name, 40), tel: clean(o.tel, 40),
      email: clean(o.email, 80), message: clean(o.message, 2000), extra: o.extra == null ? '' : o.extra
    };
    if (!doc.name || !doc.tel || !doc.message) throw new Error('이름·연락처·신청 내용을 모두 적어 주세요.');
    return unwrap(await call('applySubmit', doc, { noToken: true }));
  }

  /* ───────────── 게시글 (공개 글쓰기·수정·삭제 — 글 비밀번호) ───────────── */

  /* 게시판은 회원 세션(운영자) 또는 관리자 세션 토큰으로 쓴다. 글 비밀번호는 예전 글 호환으로 받는다. */
  function boardToken() { return memberToken() || ((getSess() || {}).token || ''); }
  async function boardPostAdd(o) {
    const data = { board: o.board, title: o.title, writer: o.writer || '', body: o.body };
    if (o.password) {
      const pw = String(o.password).trim();
      if (pw.length < 4) throw new Error('글 비밀번호를 4자 이상으로 정해 주세요.');
      data.passwordProof = await proof(pw);
    }
    const tok = boardToken(); if (tok) data.token = tok;
    return unwrap(await call('boardPostAdd', data, { noToken: true }));
  }
  async function boardPostEdit(o) {
    const patch = {};
    if (o.title != null) patch.title = o.title;
    if (o.body != null) patch.body = o.body;
    if (o.writer != null) patch.writer = o.writer;
    const data = { board: o.board, id: o.id, patch: patch };
    if (o.password) data.passwordProof = await proof(String(o.password).trim());
    const tok = boardToken(); if (tok) data.token = tok;
    return unwrap(await call('boardPostEdit', data, { noToken: true }));
  }
  async function boardPostDelete(o) {
    const data = { board: o.board, id: o.id };
    if (o.password) data.passwordProof = await proof(String(o.password).trim());
    const tok = boardToken(); if (tok) data.token = tok;
    return unwrap(await call('boardPostDelete', data, { noToken: true }));
  }

  /* ───────────── 관리자 ───────────── */

  /** 이 기기가 이미 관리자로 들어와 있는지 — 있으면 role 을 돌려준다. */
  async function myRole() {
    const sess = getSess();
    if (!sess || !sess.token || !hasSdk()) return '';
    try {
      const out = await call('me', {}, { timeout: 8000 });
      if (out && out.ok) return out.role || 'admin';
      if (out && out.code === 'auth') setSess(null);
      return '';
    } catch (e) { return ''; }
  }

  /** 관리자 들어가기 — 아이디 Church(고정) + 비밀번호 하나. 사이트 관리자 비밀번호 또는 마스터키. */
  async function login(pw, id) {
    const a = authCfg();
    const out = await call('login', {
      id: String(id || a.adminId || 'Church'),
      adminProof: await adminProof(pw, id),
      masterProof: await masterProof(pw)
    }, { noToken: true });
    if (out && out.ok) {
      setSess({ token: out.token, role: out.role });
      return { ok: true, role: out.role || 'admin' };
    }
    return { ok: false, error: (out && out.message) || '아이디 또는 비밀번호가 맞지 않습니다.' };
  }

  async function logout() {
    const sess = getSess();
    try { if (sess && sess.token) await call('logout', { token: sess.token }, { noToken: true, timeout: 6000 }); } catch (e) { /* 무시 */ }
    setSess(null);
  }

  async function getSite() {
    const out = await call('siteInfo', {}, { readOnly: true });
    return Object.assign({ _exists: !!(out && out.ok) }, out || {});
  }

  /** 기관 문서 만들기 — 마스터로 들어온 기기만. 처음 관리자 계정은 Church / 0000. */
  async function createSite(name, adminPw) {
    const p = await adminProof(adminPw || '0000');
    return unwrap(await call('createSite', { name: name, proof: p }));
  }

  async function changeAdminPassword(newPw) {
    const p = await adminProof(newPw);
    return unwrap(await call('changeAdminPassword', { proof: p }));
  }

  async function loadContent() {
    const out = await call('content', {}, { readOnly: true });
    return (out && out.content) || {};
  }
  async function loadPhotos() {
    const out = await call('photos', {}, { readOnly: true });
    return (out && out.photos) || {};
  }
  async function saveContent(key, obj) {
    if (navigator.onLine === false) throw new Error('offline');
    const json = JSON.stringify(obj);
    if (json.length > 850000) throw new Error('내용이 너무 큽니다(사진은 사진 칸으로 올려 주세요).');
    return unwrap(await call('saveContent', { key: key, json: json }));
  }
  async function deleteContent(key) { return unwrap(await call('deleteContent', { key: key })); }

  async function savePhoto(pid, dataUrl, name) {
    if (navigator.onLine === false) throw new Error('offline');
    if (!/^[a-z0-9_-]{4,40}$/.test(pid)) throw new Error('사진 이름이 잘못됐습니다.');
    if (String(dataUrl).length > 880000) throw new Error('사진이 너무 큽니다. 더 작은 사진을 골라 주세요.');
    return unwrap(await call('savePhoto', { pid: pid, dataUrl: dataUrl, name: String(name || '').slice(0, 80) }));
  }
  async function deletePhoto(pid) { return unwrap(await call('deletePhoto', { pid: pid })); }

  async function listQna() { const out = await call('qnaList', {}); return (out && out.items) || []; }
  async function updateQna(id, patch) { return unwrap(await call('qnaUpdate', { id: id, patch: patch })); }
  async function deleteQna(id) { return unwrap(await call('qnaDelete', { id: id })); }

  async function listMembers() { const out = await call('memberList', {}); return (out && out.items) || []; }
  async function updateMember(id, patch) { return unwrap(await call('memberUpdate', { id: id, patch: patch })); }
  async function deleteMember(id) { return unwrap(await call('memberDelete', { id: id })); }
  /** 운영자 지정/해제 — 관리자만. role: 'editor' | 'member' */
  async function setMemberRole(id, role) { return unwrap(await call('memberSetRole', { id: id, role: role })); }

  async function listApply() { const out = await call('applyList', {}); return (out && out.items) || []; }
  async function updateApply(id, patch) { return unwrap(await call('applyUpdate', { id: id, patch: patch })); }
  async function deleteApply(id) { return unwrap(await call('applyDelete', { id: id })); }

  /** 관리자 목록 CSV — { filename, csv } */
  async function csv(kind) { return unwrap(await call('csv', { kind: kind })); }

  window.HNCloud = {
    cfg: CFG, site: SITE,
    hasSdk: hasSdk, apiUrl: apiUrl, init: () => Promise.resolve(true), applyTo: applyTo, resolveDeep: resolveDeep,
    proof: proof, adminProof: adminProof, masterProof: masterProof, sha256Hex: sha256Hex, errText: errText,
    submitQna: submitQna, memberRegister: memberRegister, applySubmit: applySubmit,
    memberLogin: memberLogin, memberMe: memberMe, memberLogout: memberLogout, getMember: getMember,
    memberChangePassword: memberChangePassword, memberWithdraw: memberWithdraw,
    boardPostAdd: boardPostAdd, boardPostEdit: boardPostEdit, boardPostDelete: boardPostDelete,
    myRole: myRole, login: login, logout: logout,
    getSite: getSite, createSite: createSite, changeAdminPassword: changeAdminPassword,
    loadContent: loadContent, loadPhotos: loadPhotos, saveContent: saveContent, deleteContent: deleteContent,
    savePhoto: savePhoto, deletePhoto: deletePhoto,
    listQna: listQna, updateQna: updateQna, deleteQna: deleteQna,
    listMembers: listMembers, updateMember: updateMember, deleteMember: deleteMember, setMemberRole: setMemberRole,
    listApply: listApply, updateApply: updateApply, deleteApply: deleteApply,
    csv: csv
  };
})();
