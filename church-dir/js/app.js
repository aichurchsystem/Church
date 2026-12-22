/**
 * app.js — 교회 인명부의 화면.
 *
 * 표지 → 이름 검색 → 인물 상세. 예배·교육·광고 안내 시트, 직분별 명단 시트.
 * 관리자 화면은 admin.js 에 있고, 여기서는 로그인 확인과 화면 전환만 맡는다.
 */

import {
  state, unitLabel, unitName, activeRanks, memberById, rankIndex, todayISO, reset
} from './store.js';
import {
  initAdmin, renderAdmin, openAdminLogin, isLoggedIn, resetAuth, resetEntryCode,
  checkEntryCode, isEntryOpen, markEntryOpen, clearEntrySession
} from './admin.js';
import {
  initCloud, getChurchCode, checkMembership, joinChurch, isJoinedFlag, subscribeRoster,
  touchLastSeen, cloudStatus, onRoster, onCloudStatus, suspendSync,
  retryConnection, lastJoinedCode, isJoinedFlagFor, PLANS, won, SUPPORT
} from './cloud.js';

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

const SIL = '<svg class="pf-sil" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
  + '<circle cx="12" cy="8.1" r="4.2"/><path d="M3.6 22c0-4.6 3.8-7.9 8.4-7.9s8.4 3.3 8.4 7.9z"/></svg>';

/** 사진 틀 — 사진이 없거나 깨지면 실루엣만 남는다. */
function photoBox(m, cls) {
  const src = m && m.photo;
  return '<span class="pf ' + cls + '">' + SIL
    + (src ? '<img src="' + esc(src) + '" alt="" onerror="this.remove()">' : '')
    + '</span>';
}

/* ══════════ 이름 검색 ══════════
   · 이름은 글자 그대로, 그리고 초성(ㄱㄴㄷ…ㅎ)으로도 찾는다.
   · 초성은 이름에만 — 직분·셀은 글자 그대로만 맞춘다.
   · 입력에 초성이 섞여도 된다(예: 박ㅈㅇ).            */

const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ',
  'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const JAMO = /[ㄱ-ㅎ]/;

const compact = (value) => String(value == null ? '' : value).replace(/\s+/g, '').toLowerCase();

/** 한글 음절을 초성으로, 나머지 글자는 그대로. 홍길동 → ㅎㄱㄷ */
function toChosung(text) {
  return Array.from(text).map((ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) return CHO[Math.floor((code - 0xac00) / 588)];
    return ch;
  }).join('');
}

function matchesName(name, query) {
  const q = compact(query);
  if (!q) return true;
  const n = compact(name);
  if (n.includes(q)) return true;               // 글자 그대로
  if (!JAMO.test(q)) return false;              // 초성이 없으면 여기서 끝
  return toChosung(n).includes(toChosung(q));    // 초성 연속 일치(앞·중간)
}

/** 검색 한 사람 — 이름(글자·초성) / 직분 / 셀 */
function matchesMember(m, query) {
  const q = compact(query);
  if (!q) return false;
  if (matchesName(m.name, q)) return true;
  if (compact(m.rank).includes(q)) return true;
  if (compact(unitName(m.unit)).includes(q)) return true;
  if (compact(m.dept).includes(q)) return true;
  return false;
}

const searchState = { q: '', rank: '', dept: '', sort: 'name' };

/* ══════════ 예배 · 교육 · 광고 ══════════ */

const DAY_JOIN = (days) => {
  const j = (days || []).join('');
  if (j === '월화수목금') return '월~금';
  if (j === '월화수목금토') return '월~토';
  if (j === '월화수목금토일') return '매일';
  return j;
};

/** 예배 안내 — 켜 둔 항목 전부 (주일 1·2부, 새벽, 수요, 금요심야, 오후, 부서) */
function worshipLines() {
  const W = state.worship || {};
  const out = [];

  if (W.sunday && W.sunday.on !== false) {
    const parts = (W.sunday.parts || []).filter((p) => p.on !== false && p.time);
    if (parts.length) {
      out.push({
        name: '주일예배',
        time: parts.map((p) => (p.part ? p.part + ' ' : '') + p.time).join(' · '),
        place: W.sunday.place
      });
    }
  }
  if (W.dawn && W.dawn.on !== false && W.dawn.time) {
    out.push({
      name: '새벽예배',
      time: W.dawn.time + (W.dawn.days && W.dawn.days.length ? ' · ' + DAY_JOIN(W.dawn.days) : ''),
      place: W.dawn.place
    });
  }
  if (W.wednesday && W.wednesday.on !== false && W.wednesday.time) {
    out.push({ name: '수요예배', time: W.wednesday.time, place: W.wednesday.place });
  }
  if (W.friday && W.friday.on !== false && W.friday.time) {
    out.push({ name: '금요심야예배', time: W.friday.time, place: W.friday.place });
  }
  if (W.sundayPm && W.sundayPm.on !== false && W.sundayPm.time) {
    out.push({ name: W.sundayPm.name || '오후예배', time: W.sundayPm.time, place: W.sundayPm.place });
  }
  (W.depts || []).forEach((d) => {
    if (d.on !== false && d.name && d.time) out.push({ name: d.name, time: d.time, place: d.place });
  });
  return out;
}

/** 이번 주 광고 — 기간 안에 든 것만, 대표가 맨 앞 */
function activeAds() {
  const today = todayISO();
  const list = (state.ads || []).filter((a) => {
    if (a.on === false) return false;
    if (!a.period) return true;
    const m = String(a.period).split('~').map((x) => x.trim());
    if (m.length !== 2 || !m[0] || !m[1]) return true;
    return today >= m[0] && today <= m[1];
  });
  const featured = list.find((a) => a.featured);
  return featured ? [featured].concat(list.filter((a) => a !== featured)) : list;
}

/* ══════════ 표지 ══════════ */

function applyPhotoShape(w, h) {
  const page = $('#page-cover');
  const img = $('#cover-photo-img');
  if (!page) return;
  if (!w || !h) {
    page.style.setProperty('--ar', '1.67');
    page.style.removeProperty('--photo-url');
    if (img) img.style.objectPosition = '50% 45%';
    return;
  }
  const ar = w / h;
  page.style.setProperty('--ar', String(Math.round(ar * 1000) / 1000));
  if (img) img.style.objectPosition = ar >= 1.15 ? '50% 45%' : '50% 30%';
}

/** 첫 화면 왼쪽 칸 — 담임 + 사람이 있는 직분만(빈 칸 없음) */
function coverLeftCells() {
  const cells = [];
  const roster = state.roster;
  const senior = memberById(roster.seniorId)
    || state.members.find((m) => m.group === 'lead')
    || null;

  if (senior) {
    cells.push({
      kind: 'lead',
      label: roster.seniorLabel || '담임 목사',
      members: [senior],
      rank: senior.rank
    });
  }

  (roster.coverRanks || []).forEach((rank) => {
    if (senior && rank === senior.rank) {
      /* 담임이 이미 그 직분의 첫 칸 — 같은 직분의 다른 사람만 따로 */
      const rest = state.members.filter((m) => m.rank === rank
        && m.group !== 'staff' && m.id !== senior.id);
      if (!rest.length) return;
      cells.push({ kind: 'rank', label: rank, members: rest, rank });
      return;
    }
    const list = state.members.filter((m) => m.rank === rank && m.group !== 'staff');
    if (!list.length) return;              // 사람이 없으면 빈 칸을 두지 않는다
    cells.push({ kind: 'rank', label: rank, members: list, rank });
  });

  return cells;
}

function sortedByName(list) {
  return list.slice().sort((a, b) => a.name.localeCompare(b.name, 'ko'));
}

function coverStaff() {
  const ids = state.roster.staffIds || [];
  const all = state.members.filter((m) => m.group === 'staff');
  const ordered = [];
  ids.forEach((id) => {
    const m = all.find((x) => x.id === id);
    if (m && !ordered.includes(m)) ordered.push(m);
  });
  all.forEach((m) => { if (!ordered.includes(m)) ordered.push(m); });
  return ordered;
}

function renderCoverRoll() {
  const showRank = state.roster.showRank !== false;
  const cells = coverLeftCells();
  const staff = coverStaff();
  const roll = $('#cover-roll');
  if (!roll) return;

  const cellHtml = (cell, i) => {
    /* 직분 표시를 끄면 이름만 — 다만 인원수로 접은 줄은 직분 이름이 있어야 뜻이 산다 */
    const hideRank = cell.kind !== 'lead' && !showRank;
    return '<button type="button" class="scene-cell' + (cell.kind === 'lead' ? ' is-lead' : '')
      + (i >= 2 ? ' is-wide' : '') + '" data-cell="' + i + '" data-hide-rank="' + (hideRank ? '1' : '0') + '">'
      + '<span class="rk">' + esc(cell.label) + '</span>'
      + '<span class="nm"></span>'
      + '</button>';
  };

  const staffItems = staff.slice(0, 4).map((m) => ({ member: m, more: 0 }));
  if (staff.length > 4) {
    staffItems[3] = { member: null, more: staff.length - 3 };
  }

  const staffHtml = staffItems.map((item) => {
    if (!item.member) {
      return '<li><button type="button" class="scene-staff-more" data-staff-more="1">'
        + '외 ' + item.more + '명</button></li>';
    }
    return '<li data-staff="' + esc(item.member.id) + '">'
      + '<span class="nm">' + esc(item.member.name) + '</span>'
      + (showRank && item.member.rank ? '<span class="rk">' + esc(item.member.rank) + '</span>' : '')
      + '</li>';
  }).join('');

  roll.classList.toggle('no-staff', staff.length === 0);
  roll.innerHTML =
    '<div class="scene-org-left">' + cells.map(cellHtml).join('') + '</div>'
    + '<div class="scene-org-div" aria-hidden="true"></div>'
    + '<div class="scene-org-right">'
    +   (staff.length
      ? '<p class="scene-org-cap">' + esc(state.roster.staffLabel || '부교역자') + '</p>'
        + '<ul class="scene-org-staff">' + staffHtml + '</ul>'
      : '')
    + '</div>';

  roll.dataset.cells = JSON.stringify(cells.map((c) => ({
    kind: c.kind,
    rank: c.rank || '',
    ids: c.members.map((m) => m.id),
    names: c.members.map((m) => m.name)
  })));

  fitCells();
}

/** 넘치면 이름을 줄이고 ‘외 N명’으로 접는다. 그래도 넘치면 ‘12명’. */
const measureCanvas = document.createElement('canvas');
const measureCtx = measureCanvas.getContext('2d');

function textWidth(text, el) {
  const cs = getComputedStyle(el);
  measureCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} / ${cs.lineHeight} ${cs.fontFamily}`;
  const spacing = parseFloat(cs.letterSpacing) || 0;
  return measureCtx.measureText(text).width + spacing * String(text).length;
}

function fitCells() {
  const roll = $('#cover-roll');
  if (!roll) return;
  const specs = JSON.parse(roll.dataset.cells || '[]');
  const maxNames = Math.max(1, Number(state.roster.maxNames) || 3);
  const foldAt = Math.max(2, Number(state.roster.foldAt) || 15);

  $$('.scene-cell', roll).forEach((el, index) => {
    const spec = specs[index];
    if (!spec) return;
    const nm = el.querySelector('.nm');
    const label = el.querySelector('.rk');
    if (!nm) return;
    if (label && el.dataset.hideRank === '1') label.style.display = 'none';
    let labelWidth = label && label.style.display !== 'none' ? label.getBoundingClientRect().width + 5 : 0;
    let room = el.clientWidth - labelWidth - 1;
    const names = spec.names;
    const total = names.length;

    const setText = (shown) => {
      const rest = total - shown.length;
      if (!shown.length) {
        /* 이름 없이 인원수만 — 직분 이름을 함께 보여 준다 */
        if (label && label.style.display === 'none') {
          label.style.display = '';
          labelWidth = label.getBoundingClientRect().width + 5;
          room = el.clientWidth - labelWidth - 1;
        }
        nm.textContent = `${total}명`;
        return;
      }
      nm.textContent = shown.join(' · ') + (rest > 0 ? ` 외 ${rest}명` : '');
    };

    /* 아주 많은 직분은 처음부터 인원수로 */
    if (total > foldAt) {
      setText([]);
      return;
    }

    const limit = Math.min(maxNames, total);
    for (let count = limit; count >= 1; count -= 1) {
      setText(names.slice(0, count));
      if (textWidth(nm.textContent, nm) <= room) return;
    }
    /* 이름 하나 + ‘외 N명’도 안 들어가면 인원수만 */
    if (total > 1) setText([]);
    else setText(names);
  });

  /* 오른쪽 부교역자 — 아주 긴 이름만 두 줄 폭을 넘지 않게 자른다 */
  $$('.scene-org-staff .nm', roll).forEach((nm) => {
    nm.style.maxWidth = '82px';
    nm.style.overflow = 'hidden';
    nm.style.textOverflow = 'ellipsis';
  });
}

function renderCoverInfo() {
  const c = state.church;
  $('#cover-title').textContent = c.title || '교회 인명부';
  $('#cover-denom').textContent = c.denomination || '';
  $('#cover-term').textContent = c.asOf || '';
  $('#cover-addr').textContent = c.address || '';
  $('#privacy-text').textContent = c.privacyShort || c.privacy || '';
  $('#login-org').textContent = c.name || '';

  const img = $('#cover-photo-img');
  const blank = $('#cover-photo-blank');
  const box = $('#cover-photo');
  const page = $('#page-cover');
  if (c.photo) {
    img.hidden = false;
    blank.hidden = true;
    box.classList.add('has-img');
    img.onload = function onload() { applyPhotoShape(this.naturalWidth, this.naturalHeight); };
    img.onerror = function onerror() {
      this.hidden = true;
      blank.hidden = false;
      box.classList.remove('has-img');
      applyPhotoShape(0, 0);
    };
    img.src = c.photo;
    if (img.complete && img.naturalWidth) applyPhotoShape(img.naturalWidth, img.naturalHeight);
    /* 사진 주소는 css 파일 기준이 아니라 앱 기준으로 (css/ 안에서 풀리지 않게) */
    page.style.setProperty('--photo-url', 'url("' + new URL(c.photo, document.baseURI).href + '")');
  } else {
    img.hidden = true;
    img.removeAttribute('src');
    blank.hidden = false;
    box.classList.remove('has-img');
    applyPhotoShape(0, 0);
  }
}

function renderCoverAds() {
  const ads = activeAds();
  const featured = ads[0] || null;
  const banner = $('#cover-banner');
  banner.hidden = !featured;
  if (featured) {
    $('#cover-banner-title').textContent = featured.title;
    banner.dataset.ad = featured.title;
  }
  const rest = ads.slice(1, 3);
  $('#cover-ad-more').innerHTML = rest.map((a) => {
    const t = a.title.length > 16 ? a.title.slice(0, 16).replace(/\s+\S*$/, '') : a.title;
    return '<button type="button" class="scene-ad-mini" data-ad="' + esc(a.title) + '">'
      + '<span class="scene-ad-mini-dot" aria-hidden="true"></span>' + esc(t) + '</button>';
  }).join('');
  const dot = $('#ads-dot');
  dot.textContent = ads.length ? String(ads.length) : '';
  dot.hidden = !ads.length;
}

export function renderCover() {
  renderCoverInfo();
  renderCoverRoll();
  renderCoverAds();
}

/* ══════════ 표지 안내 시트 ══════════ */

const SHEET_TITLE = { worship: '예배 안내', education: '교육 안내', ads: '이번 주 광고', ad: '이번 주 광고' };

function worshipHTML() {
  const lines = worshipLines();
  if (!lines.length) return '<p class="cv-empty">등록된 예배 안내가 없습니다.</p>';
  return '<ul class="cv-list">' + lines.map((w) => '<li>'
    + '<span class="cv-li-name">' + esc(w.name) + '</span>'
    + '<span class="cv-li-val">' + esc(w.time)
    + (w.place ? ' <span class="cv-li-sub">' + esc(w.place) + '</span>' : '') + '</span>'
    + '</li>').join('') + '</ul>';
}

function educationHTML() {
  const list = (state.education || []).filter((e) => e.on !== false && e.name);
  if (!list.length) return '<p class="cv-empty">등록된 교육 안내가 없습니다.</p>';
  return '<ul class="cv-edu-list">' + list.map((e) => {
    const meta = [e.target, e.when, e.place, e.teacher].filter(Boolean)
      .map((v) => '<span>' + esc(v) + '</span>').join('');
    return '<li><span class="cv-edu-name">' + esc(e.name) + '</span>'
      + (meta ? '<span class="cv-edu-meta">' + meta + '</span>' : '') + '</li>';
  }).join('') + '</ul>';
}

function adsHTML(list) {
  if (!list.length) return '<p class="cv-empty">이번 주 광고가 없습니다.</p>';
  return '<ul class="cv-ad-list">' + list.map((a) => '<li class="cv-ad">'
    + (a.image ? '<span class="cv-ad-thumb"><img src="' + esc(a.image) + '" alt=""></span>' : '')
    + '<p class="cv-ad-title">' + esc(a.title) + '</p>'
    + (a.summary ? '<p class="cv-ad-sum">' + esc(a.summary) + '</p>' : '')
    + (a.period ? '<p class="cv-ad-period">' + esc(String(a.period).replace(/-/g, '.')) + '</p>' : '')
    + '</li>').join('') + '</ul>';
}

function openCoverSheet(kind, adTitle) {
  const ads = activeAds();
  let body = '';
  if (kind === 'worship') body = worshipHTML();
  else if (kind === 'education') body = educationHTML();
  else if (kind === 'ads') body = adsHTML(ads);
  else if (kind === 'ad') {
    const one = ads.filter((a) => a.title === adTitle);
    body = adsHTML(one.length ? one : ads.slice(0, 1));
  }
  $('#cv-sheet-title').textContent = SHEET_TITLE[kind] || '안내';
  $('#cv-sheet-body').innerHTML = body;
  $('#cover-sheet-layer').hidden = false;
  document.body.classList.add('sheet-open');
  $$('.scene-link').forEach((b) => {
    const on = b.dataset.sheet === kind;
    b.classList.toggle('is-open', on);
    b.setAttribute('aria-expanded', String(on));
  });
  $('#cv-sheet-body').scrollTop = 0;
}

function closeCoverSheet() {
  $('#cover-sheet-layer').hidden = true;
  document.body.classList.remove('sheet-open');
  $$('.scene-link').forEach((b) => {
    b.classList.remove('is-open');
    b.setAttribute('aria-expanded', 'false');
  });
}

/* ══════════ 직분별 명단 시트 ══════════ */

function memberCountByRank(rank) {
  return state.members.filter((m) => m.rank === rank).length;
}

function rankSheetHTML(focusRank) {
  const ranks = state.ranks.map((r) => r.name);
  state.members.forEach((m) => { if (m.rank && !ranks.includes(m.rank)) ranks.push(m.rank); });
  const groups = ranks
    .map((rank) => ({ rank, list: sortedByName(state.members.filter((m) => m.rank === rank)) }))
    .filter((g) => g.list.length);

  if (!groups.length) return '<p class="cv-empty">등록된 교인이 없습니다.</p>';

  return groups.map((g) => '<section class="rank-group" data-rank="' + esc(g.rank) + '"'
    + (focusRank === g.rank ? ' id="rank-focus"' : '') + '>'
    + '<div class="rank-group-head"><span class="rank-group-name">' + esc(g.rank) + '</span>'
    + '<span class="rank-group-count">' + g.list.length + '명</span></div>'
    + '<div class="rank-names">' + g.list.map((m) => {
      const u = unitName(m.unit);
      return '<button type="button" class="rank-name" data-id="' + esc(m.id) + '">'
        + esc(m.name) + (u ? '<span class="u">' + esc(u) + '</span>' : '') + '</button>';
    }).join('') + '</div></section>').join('');
}

function openRankSheet(rank) {
  $('#rank-sheet-title').textContent = '교회 직분별 명단';
  $('#rank-sheet-body').innerHTML = rankSheetHTML(rank);
  $('#rank-layer').hidden = false;
  document.body.classList.add('sheet-open');
  const focus = $('#rank-focus');
  const bodyEl = $('#rank-sheet-body');
  if (focus) bodyEl.scrollTop = Math.max(0, focus.offsetTop - bodyEl.offsetTop - 6);
}

/* ══════════ 검색 결과 ══════════ */

function filteredMembers() {
  let list = state.members.slice();
  if (searchState.q) list = list.filter((m) => matchesMember(m, searchState.q));
  else return { list: [], hasQuery: false };
  if (searchState.rank) list = list.filter((m) => m.rank === searchState.rank);
  if (searchState.dept) list = list.filter((m) => m.dept === searchState.dept);
  if (searchState.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  if (searchState.sort === 'rank') {
    list.sort((a, b) => rankIndex(a.rank) - rankIndex(b.rank) || a.name.localeCompare(b.name, 'ko'));
  }
  return { list, hasQuery: true };
}

function memberCard(m) {
  const sub = [m.rank, unitName(m.unit)].filter(Boolean).join(' · ');
  return '<button type="button" class="member-card" role="listitem" data-id="' + esc(m.id) + '"'
    + ' aria-label="' + esc(m.name) + ' 정보 보기">'
    + photoBox(m, 'avatar')
    + '<span class="member-main">'
    +   '<span class="member-name">' + esc(m.name) + '</span>'
    +   '<span class="member-sub">' + esc(sub) + '</span>'
    + '</span>'
    + '<span class="member-tail"><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></span>'
    + '</button>';
}

function renderResults() {
  const chip = (val, label, on, attr) => '<button type="button" class="chip' + (on ? ' is-on' : '')
    + '" ' + attr + '="' + esc(val) + '">' + esc(label) + '</button>';

  $('#chips-rank').innerHTML = chip('', '전체', !searchState.rank, 'data-rank')
    + activeRanks().map((r) => chip(r, r, searchState.rank === r, 'data-rank')).join('');
  $('#chips-dept').innerHTML = chip('', '전체', !searchState.dept, 'data-dept')
    + (state.church.departments || []).map((d) => chip(d, d, searchState.dept === d, 'data-dept')).join('');

  const { list, hasQuery } = filteredMembers();
  $('#result-summary').innerHTML = hasQuery
    ? '검색 결과 <b>' + list.length + '</b>명'
    : '이름으로 검색해 주세요';

  $('#member-list').innerHTML = hasQuery ? list.map(memberCard).join('') : '';

  const empty = $('#member-empty');
  if (!hasQuery) {
    empty.hidden = true;
  } else if (!list.length) {
    empty.hidden = false;
    empty.querySelector('.empty-title').textContent = '찾는 이름이 없습니다';
    empty.querySelector('.empty-sub').textContent = '';
  } else {
    empty.hidden = true;
  }
}

/* ══════════ 인물 상세 ══════════ */

const fmtDate = (value) => {
  if (!value) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일` : value;
};

export function openDetail(id) {
  const m = memberById(id);
  if (!m) return;
  const card = $('#detail-layer .cv-card');
  const box = $('#detail-avatar');

  if (m.photo) {
    card.classList.remove('no-photo');
    box.innerHTML = '<img src="' + esc(m.photo) + '" alt="' + esc(m.name) + '">';
  } else {
    card.classList.add('no-photo');
    box.innerHTML = '';
  }

  $('#detail-name').textContent = m.name;

  const rows = [];
  const push = (label, value, kind) => { if (value) rows.push({ label, value, kind }); };
  push('직분', m.rank);
  push(state.labels.baptizedAt || '세례일', fmtDate(m.baptizedAt));
  push(state.labels.registeredAt || '교회 등록일', fmtDate(m.registeredAt));
  push('전화번호', m.mobile || m.phone, 'tel');
  push(state.labels.address || '주소', m.address);

  $('#detail-info').innerHTML = rows.map((r) => {
    const value = r.kind === 'tel'
      ? '<a href="tel:' + String(r.value).replace(/[^0-9+]/g, '') + '">' + esc(r.value) + '</a>'
      : esc(r.value);
    return '<div class="row"><dt>' + esc(r.label) + '</dt><dd>' + value + '</dd></div>';
  }).join('');

  $('#detail-layer').hidden = false;
  document.body.classList.add('sheet-open');
}

function closeDetail() {
  $('#detail-layer').hidden = true;
  document.body.classList.remove('sheet-open');
}

/* ══════════ 화면 전환 ══════════ */

export function showView(name) {
  const isAdmin = name === 'admin';
  $('#view-directory').hidden = isAdmin;
  $('#view-admin').hidden = !isAdmin;
  $('#page-cover').hidden = name !== 'cover';
  $('#page-results').hidden = name !== 'results';
  document.body.dataset.page = isAdmin ? 'admin' : name;
  const c = state.church;
  $('#privacy-text').textContent = name === 'cover'
    ? (c.privacyShort || c.privacy || '')
    : (c.privacy || '');
  if (name !== 'cover') $('#cover-q').value = '';
  document.body.classList.remove('sheet-open');
  window.scrollTo(0, 0);
}

function goResults(query) {
  searchState.q = query || '';
  $('#q-result').value = searchState.q;
  renderResults();
  showView('results');
  /* 표지에서 치던 글자를 결과 화면 검색창이 이어받는다 */
  const box = $('#q-result');
  try {
    box.focus();
    const end = box.value.length;
    box.setSelectionRange(end, end);
  } catch (error) { /* 무시 */ }
}

function openSearch() {
  searchState.q = '';
  searchState.rank = '';
  searchState.dept = '';
  $('#q-result').value = '';
  $('#filter-body').hidden = true;
  $('#filter-toggle').setAttribute('aria-expanded', 'false');
  $('#filter-toggle').classList.remove('is-open');
  renderResults();
  showView('results');
  setTimeout(() => { try { $('#q-result').focus(); } catch (e) { /* 무시 */ } }, 60);
}

/* ══════════ 관리자 문 ══════════ */

let pendingAdminTab = 'member';

function openAdmin(tab) {
  pendingAdminTab = tab || 'member';
  if (isLoggedIn()) {
    showView('admin');
    renderAdmin(pendingAdminTab);
    return;
  }
  $('#login-layer').hidden = false;
  $('#login-error').hidden = true;
  $('#login-id').value = '';
  $('#login-pw').value = '';
  document.body.classList.add('sheet-open');
  setTimeout(() => { try { $('#login-id').focus(); } catch (e) { /* 무시 */ } }, 80);
}

function closeLogin() {
  $('#login-layer').hidden = true;
  document.body.classList.remove('sheet-open');
}

/* ══════════ 표지 화면 연결 ══════════ */

function bindCover() {
  const cq = $('#cover-q');
  cq.addEventListener('input', () => {
    if (cq.value.trim()) { const value = cq.value; cq.value = ''; goResults(value); }
  });
  cq.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); goResults(cq.value.trim()); }
  });

  $('#cover-banner').addEventListener('click', (e) => {
    openCoverSheet('ad', e.currentTarget.dataset.ad || '');
  });
  $('#cover-ad-more').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ad]');
    if (b) openCoverSheet('ad', b.dataset.ad);
  });

  $$('.scene-link').forEach((b) => b.addEventListener('click', () => openCoverSheet(b.dataset.sheet)));
  $('#cv-sheet-close').addEventListener('click', closeCoverSheet);
  $('#cover-sheet-layer').addEventListener('click', (e) => {
    if (e.target.id === 'cover-sheet-layer') closeCoverSheet();
  });

  $('#cover-roll').addEventListener('click', (e) => {
    const more = e.target.closest('[data-staff-more]');
    if (more) { openRankSheet(''); return; }
    const staff = e.target.closest('[data-staff]');
    if (staff) { openDetail(staff.dataset.staff); return; }
    const cell = e.target.closest('[data-cell]');
    if (!cell) return;
    const specs = JSON.parse($('#cover-roll').dataset.cells || '[]');
    const spec = specs[Number(cell.dataset.cell)];
    if (!spec) return;
    if (spec.kind === 'lead' || spec.ids.length === 1) openDetail(spec.ids[0]);
    else openRankSheet(spec.rank);
  });

  $('#rank-sheet-close').addEventListener('click', () => {
    $('#rank-layer').hidden = true;
    document.body.classList.remove('sheet-open');
  });
  $('#rank-layer').addEventListener('click', (e) => {
    if (e.target.id === 'rank-layer') {
      $('#rank-layer').hidden = true;
      document.body.classList.remove('sheet-open');
    }
  });
  $('#rank-sheet-body').addEventListener('click', (e) => {
    const b = e.target.closest('.rank-name');
    if (!b) return;
    $('#rank-layer').hidden = true;
    openDetail(b.dataset.id);
  });
}

function bindResults() {
  $('#results-back').addEventListener('click', () => showView('cover'));
  $('#q-result').addEventListener('input', (e) => {
    searchState.q = e.target.value.trim();
    renderResults();
  });
  $('#q-result').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
  $('#sort').addEventListener('change', (e) => { searchState.sort = e.target.value; renderResults(); });

  $('#filter-toggle').addEventListener('click', () => {
    const body = $('#filter-body');
    const open = body.hidden;
    body.hidden = !open;
    $('#filter-toggle').setAttribute('aria-expanded', String(open));
    $('#filter-toggle').classList.toggle('is-open', open);
  });
  $('#chips-rank').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rank]');
    if (b) { searchState.rank = b.dataset.rank; renderResults(); }
  });
  $('#chips-dept').addEventListener('click', (e) => {
    const b = e.target.closest('[data-dept]');
    if (b) { searchState.dept = b.dataset.dept; renderResults(); }
  });
  $('#member-list').addEventListener('click', (e) => {
    const card = e.target.closest('.member-card');
    if (card) openDetail(card.dataset.id);
  });
  $('#detail-close').addEventListener('click', closeDetail);
  $('#detail-layer').addEventListener('click', (e) => {
    if (e.target.id === 'detail-layer') closeDetail();
  });
}

function bindAdminGate() {
  /* 잠깐 떴다 사라지는 안내 — 전체 초기화에 쓴다(1.8초). */
  function toastReset(message) {
    const box = $('#toast');
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
    box.classList.add('is-on');
    clearTimeout(box._t);
    clearTimeout(box._t2);
    box._t = setTimeout(() => {
      box.classList.remove('is-on');
      box._t2 = setTimeout(() => { box.hidden = true; }, 220);
    }, 1800);
  }

  /* 전체 초기화 — 이 기기에 저장된 인명부·관리자 계정·입장 번호를 처음 상태로 */
  const hardReset = () => {
    try {
      resetAuth();
      resetEntryCode();
      reset();
    } catch (error) { /* 무시 */ }
    try {
      suspendSync();
      Object.keys(localStorage).forEach((k) => {
        if (k.indexOf('church-directory') === 0) localStorage.removeItem(k);
      });
      sessionStorage.clear();
    } catch (error) { /* 무시 */ }
    $('#login-layer').hidden = true;
    document.body.classList.remove('sheet-open');
    renderCover();
    showView('cover');
    toastReset('초기화되었습니다 · 관리자 Church / 0000');
  };

  $('#open-admin').addEventListener('click', () => openAdmin('member'));

  /* 표지 제목 「교회 인명부」를 2.5초 안에 세 번 터치하면 초기화 */
  const titleEl = $('#cover-title');
  if (titleEl) {
    let taps = 0;
    let timer = 0;
    titleEl.style.cursor = 'default';
    titleEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!taps) timer = setTimeout(() => { taps = 0; }, 2500);
      taps += 1;
      if (taps >= 3) {
        clearTimeout(timer);
        taps = 0;
        hardReset();
      }
    });
  }

  const resetBtn = $('#login-reset');
  if (resetBtn) resetBtn.addEventListener('click', hardReset);

  $('#login-cancel').addEventListener('click', closeLogin);
  $('#login-layer').addEventListener('click', (e) => {
    if (e.target.id === 'login-layer') closeLogin();
  });
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = await openAdminLogin($('#login-id').value, $('#login-pw').value);
    if (!ok) {
      $('#login-error').textContent = '아이디 또는 비밀번호가 맞지 않습니다.';
      $('#login-error').hidden = false;
      return;
    }
    closeLogin();
    showView('admin');
    renderAdmin(pendingAdminTab);
  });
  $('#admin-to-cover').addEventListener('click', () => { renderCover(); showView('cover'); });
  $('#admin-logout').addEventListener('click', () => {
    import('./admin.js').then((mod) => mod.logout());
    showView('cover');
    renderCover();
  });
}

/* ══════════ 교인 입장 번호 문 ══════════ */

/* 교회별 서버에 붙어 있는 기기면 서버 명단을 따라가고 마지막 접속을 남긴다. */
function startServerSync() {
  const st = cloudStatus();
  if (!getChurchCode() || !st.joined) return;
  subscribeRoster();
  touchLastSeen();
}

/* ══════════ 서버 연결 안내 · 호스팅 만료 화면 ══════════
   index.html 을 고치지 않고 여기서 요소와 스타일을 만들어 붙인다.
   · 끊김 안내 띠: '서버에 연결하지 못했습니다 — 마지막으로 받은 자료'
   · 만료 차단 화면: 호스팅 기간이 끝나면 서버 자료를 볼 수 없다 (다시 확인 버튼)
   · 만료 30일 전 팝업: 하루 한 번, 닫을 수 있다 — 1년 3만 원 / 3년 선납 6만 원 */

let srvBannerEl = null;
let expBlockEl = null;
let expPopEl = null;

function ensureUiStyle() {
  if (document.getElementById('srv-ui-style')) return;
  const st = document.createElement('style');
  st.id = 'srv-ui-style';
  st.textContent = [
    '.srv-banner{position:relative;z-index:5;margin:0 0 10px;padding:10px 12px;border-radius:12px;background:#FFF6E0;border:1px solid #E6D4AE;color:#6F5322;display:flex;gap:10px;align-items:center;justify-content:space-between;font-size:12.5px;line-height:1.5}',
    '.srv-banner[hidden]{display:none}',
    '.srv-banner b{display:block;font-size:13px;color:#5A4318}',
    '.srv-banner span{display:block;font-size:11.5px;color:#7A6435;margin-top:2px}',
    '.srv-banner.is-off{background:#FBF0ED;border-color:#EBC7BE}',
    '.srv-banner.is-off b{color:#8E3B2E}',
    '.srv-banner.is-off span{color:#9A5A4A}',
    '.srv-banner button{flex:none;border:1px solid #C9A96D;background:#fff;color:#5A4318;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer}',
    '.srv-banner button[hidden]{display:none}',
    '.exp-block{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;padding:22px;background:radial-gradient(120% 80% at 50% 0%,#234268 0%,#16293F 45%,#0F2036 100%)}',
    '.exp-block[hidden]{display:none}',
    '.exp-block-card{width:100%;max-width:360px;text-align:center;padding:30px 24px 24px;border-radius:22px;background:linear-gradient(165deg,rgba(255,255,255,.075),rgba(255,255,255,.02));border:1px solid rgba(233,204,150,.24);box-shadow:0 24px 60px -28px rgba(0,0,0,.85)}',
    '.exp-block-ico{width:42px;height:42px;color:#E6D4AE;margin:0 auto 12px}',
    '.exp-block-title{margin:0;font-family:var(--serif);font-size:21px;font-weight:700;color:#FFF9EC;letter-spacing:.01em}',
    '.exp-block-text{margin:10px 0 0;font-size:13px;line-height:1.7;color:rgba(246,241,228,.78)}',
    '.exp-block-box{margin:16px 0 0;padding:12px 14px;border-radius:12px;border:1px solid rgba(233,204,150,.28);background:rgba(6,14,24,.35);font-size:12.5px;line-height:1.65;color:#F6E9C9}',
    '.exp-block-box b{color:#FFF3D6}',
    '.exp-block-actions{margin-top:16px;display:flex;gap:8px;justify-content:center}',
    '.exp-block-actions button{padding:10px 16px;border-radius:10px;border:1px solid rgba(233,204,150,.4);background:transparent;color:#F3E5C6;font-size:12.5px;font-weight:700;cursor:pointer}',
    '.exp-pop-box{padding-bottom:8px;border-radius:18px}',
    '.exp-pop-price{margin:10px 0 0;padding:10px 12px;border-radius:10px;background:#F8F1E0;border:1px solid #E6D4AE;font-size:13px;font-weight:700;color:#6F5322;text-align:center}',
    '.exp-pop-note{margin:8px 0 0;font-size:11.5px;color:#7A6435}'
  ].join('\n');
  document.head.appendChild(st);
}

function clockText(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function ensureServerBanner() {
  if (srvBannerEl && document.body.contains(srvBannerEl)) return srvBannerEl;
  const page = document.getElementById('page-cover');
  if (!page) return null;
  ensureUiStyle();
  const host = page.querySelector('.scene-inner') || page;
  srvBannerEl = document.createElement('div');
  srvBannerEl.id = 'srv-banner';
  srvBannerEl.className = 'srv-banner';
  srvBannerEl.setAttribute('role', 'status');
  srvBannerEl.hidden = true;
  srvBannerEl.innerHTML = '<div class="srv-banner-txt"><b id="srv-banner-title"></b><span id="srv-banner-sub"></span></div>'
    + '<button type="button" id="srv-banner-retry">다시 연결</button>';
  host.insertBefore(srvBannerEl, host.firstChild);
  srvBannerEl.querySelector('#srv-banner-retry').addEventListener('click', async () => {
    const btn = srvBannerEl.querySelector('#srv-banner-retry');
    btn.disabled = true;
    btn.textContent = '연결 중…';
    try { await retryConnection(); } catch (error) { /* 무시 */ }
    btn.disabled = false;
    btn.textContent = '다시 연결';
    updateServerBanner();
    updateExpiryUi();
  });
  return srvBannerEl;
}

function updateServerBanner() {
  const el = ensureServerBanner();
  if (!el) return;
  const st = cloudStatus();
  let show = false;
  let retry = false;
  let title = '';
  let sub = '';
  if (st.code && !st.expired) {
    const hasCache = st.joined || isJoinedFlag() || isJoinedFlagFor(st.code);
    if (st.conn === 'offline' && hasCache) {
      show = true;
      retry = true;
      title = st.lastSync ? '서버에 연결하지 못했습니다 — 마지막으로 받은 자료' : '서버에 연결하지 못했습니다 — 이 기기에 저장된 자료';
      sub = st.lastSync
        ? ('마지막 받은 시각 ' + clockText(st.lastSync) + ' · 인터넷이 연결되면 최신 자료를 다시 받습니다.')
        : '인터넷이 연결되면 교회 서버에서 명단을 받아 옵니다.';
    } else if (st.conn === 'connected' && st.joined && st.rosterState === 'empty' && st.role !== 'admin') {
      show = true;
      title = '교회 서버에 아직 명단이 올라오지 않았습니다';
      sub = '관리자 기기에서 명단을 올리면 여기에 보입니다.';
    }
  }
  el.hidden = !show;
  el.classList.toggle('is-off', show && st.conn === 'offline');
  if (!show) return;
  el.querySelector('#srv-banner-title').textContent = title;
  el.querySelector('#srv-banner-sub').textContent = sub;
  el.querySelector('#srv-banner-retry').hidden = !retry;
}

function ensureExpiryBlock() {
  if (expBlockEl && document.body.contains(expBlockEl)) return expBlockEl;
  ensureUiStyle();
  expBlockEl = document.createElement('div');
  expBlockEl.id = 'expiry-block';
  expBlockEl.className = 'exp-block';
  expBlockEl.hidden = true;
  expBlockEl.setAttribute('role', 'alertdialog');
  expBlockEl.setAttribute('aria-modal', 'true');
  expBlockEl.setAttribute('aria-labelledby', 'exp-block-title');
  expBlockEl.innerHTML = '<div class="exp-block-card">'
    + '<svg class="exp-block-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="4.2" y="10.2" width="15.6" height="10.4" rx="3"></rect><path d="M8.2 10.2V7.6a3.8 3.8 0 0 1 7.6 0v2.6"></path><circle cx="12" cy="15.2" r="1.35"></circle><path d="M12 16.5v1.9"></path></svg>'
    + '<h2 class="exp-block-title" id="exp-block-title">호스팅 기간이 끝났습니다</h2>'
    + '<p class="exp-block-text" id="exp-block-text"></p>'
    + '<div class="exp-block-box" id="exp-block-box"></div>'
    + '<div class="exp-block-actions"><button type="button" id="exp-block-retry">다시 확인</button></div>'
    + '</div>';
  document.body.appendChild(expBlockEl);
  expBlockEl.querySelector('#exp-block-retry').addEventListener('click', async () => {
    const btn = expBlockEl.querySelector('#exp-block-retry');
    btn.disabled = true;
    btn.textContent = '확인 중…';
    try { await retryConnection(); } catch (error) { /* 무시 */ }
    btn.disabled = false;
    btn.textContent = '다시 확인';
    updateExpiryUi();
  });
  return expBlockEl;
}

function updateExpiryUi() {
  const el = ensureExpiryBlock();
  if (!el) return;
  const st = cloudStatus();
  if (!st.expired) { el.hidden = true; return; }
  const exp = st.expiry || {};
  const m = st.meta || {};
  const churchName = m.name || (state.church && state.church.name) || '';
  el.querySelector('#exp-block-text').textContent = exp.date
    ? (churchName ? churchName + '의 ' : '') + '인명부 서버 이용 기간이 ' + exp.date + '에 끝났습니다. 계속 사용하시려면 갱신해 주세요.'
    : '인명부 서버 이용 기간이 끝났습니다. 계속 사용하시려면 갱신해 주세요.';
  const prices = (PLANS || []).map((p) => p.label + ' ' + won(p.price)).join(' · ');
  el.querySelector('#exp-block-box').innerHTML = '<b>갱신 안내</b> — ' + esc(prices)
    + '<br>문의 — ' + esc(SUPPORT.name) + ' · ' + esc(SUPPORT.email);
  el.hidden = false;
  if (expPopEl) expPopEl.hidden = true;
}

function ensureExpiryPopup() {
  if (expPopEl && document.body.contains(expPopEl)) return expPopEl;
  ensureUiStyle();
  expPopEl = document.createElement('div');
  expPopEl.id = 'expiry-popup';
  expPopEl.className = 'layer';
  expPopEl.hidden = true;
  expPopEl.innerHTML = '<div class="sheet confirm-sheet exp-pop-box" role="dialog" aria-modal="true" aria-labelledby="exp-pop-title">'
    + '<h2 class="confirm-title" id="exp-pop-title"></h2>'
    + '<p class="confirm-text" id="exp-pop-text"></p>'
    + '<p class="exp-pop-price" id="exp-pop-price">갱신: 1년 3만 원 / 3년 선납 6만 원</p>'
    + '<p class="exp-pop-note" id="exp-pop-note"></p>'
    + '<div class="sheet-foot"><button type="button" class="btn-ghost" id="exp-pop-close">닫기</button></div>'
    + '</div>';
  document.body.appendChild(expPopEl);
  expPopEl.querySelector('#exp-pop-close').addEventListener('click', () => {
    expPopEl.hidden = true;
    document.body.classList.remove('sheet-open');
  });
  return expPopEl;
}

/** 만료 30일 전부터 — 앱을 열 때 하루 한 번만 팝업을 띄운다(관리자·교인 기기 모두, 닫기 가능). */
function maybeShowExpiryPopup() {
  const st = cloudStatus();
  if (!st.code || st.expired) return;
  if (!st.joined && !isEntryOpen()) return;
  const exp = st.expiry || {};
  if (exp.state !== 'soon' || exp.days == null) return;
  const key = 'church-directory-dist:expiry-popup:' + st.code;
  const today = todayISO();
  try {
    if (localStorage.getItem(key) === today) return;
    localStorage.setItem(key, today);
  } catch (error) { return; }
  const el = ensureExpiryPopup();
  el.querySelector('#exp-pop-title').textContent = exp.days <= 0 ? '호스팅 기간이 오늘 만료됩니다' : '호스팅 기간이 ' + exp.days + '일 남았습니다';
  el.querySelector('#exp-pop-text').textContent = exp.days <= 0
    ? '오늘까지입니다. 기간이 지나면 서버 자료가 차단되니 갱신해 주세요.'
    : exp.date + '까지입니다. 기간이 지나면 서버 자료가 차단되니 갱신해 주세요.';
  el.querySelector('#exp-pop-note').textContent = '문의 — ' + SUPPORT.name + ' · ' + SUPPORT.email;
  el.hidden = false;
  document.body.classList.add('sheet-open');
}

function bindEntryGate() {
  const gate = $('#gate');
  if (!gate) return;

  const openGate = () => {
    gate.hidden = false;
    document.body.classList.add('sheet-open');
    setTimeout(() => { try { $('#gate-code').focus(); } catch (e) { /* 무시 */ } }, 120);
  };
  const closeGate = () => {
    gate.hidden = true;
    document.body.classList.remove('sheet-open');
  };

  const churchCode = getChurchCode();
  const st = cloudStatus();
  const gateFoot = gate.querySelector('.gate-foot');
  if (gateFoot && churchCode) {
    gateFoot.innerHTML = '교회코드 <b>' + esc(churchCode) + '</b><br>번호를 잊으셨으면 교회 관리자에게 문의해 주세요.';
  }

  /* 교회코드를 잘못 적은 주소로 열었을 때 — 이 기기가 전에 들어가 있던 교회로 돌아가는 길 */
  const lastCode = lastJoinedCode();
  if (churchCode && !st.joined && lastCode && lastCode !== churchCode
      && isJoinedFlagFor(lastCode) && !gate.querySelector('#gate-back')) {
    const card = gate.querySelector('.gate-card');
    if (card) {
      const wrap = document.createElement('div');
      wrap.id = 'gate-back-wrap';
      wrap.style.marginTop = '12px';
      wrap.innerHTML = '<button type="button" id="gate-back" style="border:1px solid rgba(233,204,150,.4);background:transparent;color:#F3E5C6;border-radius:9px;padding:8px 12px;font-size:12px;font-weight:700;cursor:pointer">지난번 보던 교회로 돌아가기 (' + esc(lastCode) + ')</button>';
      card.insertBefore(wrap, gateFoot || null);
      wrap.querySelector('#gate-back').addEventListener('click', () => {
        try {
          const u = new URL(location.href);
          u.searchParams.set('c', lastCode);
          location.href = u.toString();
        } catch (error) { location.href = location.pathname + '?c=' + encodeURIComponent(lastCode); }
      });
    }
  }

  /* 서버 교회로 이미 들어온 기기(people/{uid})는 입장 번호를 다시 묻지 않는다. */
  const allowed = (churchCode && st.joined) || isEntryOpen();
  if (allowed) {
    closeGate();
    startServerSync();
  } else {
    openGate();
  }

  const fail = (message) => {
    const err = $('#gate-err');
    if (err && message) err.textContent = message;
    err.hidden = false;
    gate.classList.remove('shake');
    void gate.offsetWidth;
    gate.classList.add('shake');
    $('#gate-code').value = '';
    $('#gate-code').focus();
  };

  $('#gate-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const value = $('#gate-code').value;
    $('#gate-err').hidden = true;
    const code = getChurchCode();
    if (code) {
      const res = await joinChurch(code, value);
      if (res.ok) {
        markEntryOpen();
        closeGate();
        renderCover();
        fitCells();
        startServerSync();
      } else {
        fail(res.error || '교회코드 또는 입장 번호가 맞지 않습니다.');
      }
      return;
    }
    if (await checkEntryCode(value)) {
      markEntryOpen();
      closeGate();
      renderCover();
      fitCells();
    } else {
      fail('입장 번호가 맞지 않습니다.');
    }
  });

  $('#gate-code').addEventListener('input', () => { $('#gate-err').hidden = true; });
}

/* ══════════ 설치 · 공통 창 ══════════ */

let installPrompt = null;

function bindInstall() {
  const layer = $('#install-layer');
  const close = () => { layer.hidden = true; document.body.classList.remove('sheet-open'); };
  $('#install-close').addEventListener('click', close);
  layer.addEventListener('click', (e) => { if (e.target.id === 'install-layer') close(); });
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    const now = $('#install-now');
    if (now) now.hidden = false;
  });
  $('#install-now').addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    $('#install-now').hidden = true;
    close();
  });
}

export function openInstall() {
  $('#install-layer').hidden = false;
  document.body.classList.add('sheet-open');
  $('#install-now').hidden = !installPrompt;
}

/* 확인 창 — 되돌리기 어려운 일 앞에서 한 번 묻는다 */
export function askConfirm(title, text, yesLabel) {
  return new Promise((resolve) => {
    $('#confirm-title').textContent = title;
    $('#confirm-text').textContent = text;
    $('#confirm-yes').textContent = yesLabel || '확인';
    $('#confirm-layer').hidden = false;
    document.body.classList.add('sheet-open');

    const done = (value) => {
      $('#confirm-layer').hidden = true;
      document.body.classList.remove('sheet-open');
      $('#confirm-yes').removeEventListener('click', onYes);
      $('#confirm-no').removeEventListener('click', onNo);
      resolve(value);
    };
    const onYes = () => done(true);
    const onNo = () => done(false);
    $('#confirm-yes').addEventListener('click', onYes);
    $('#confirm-no').addEventListener('click', onNo);
  });
}

export function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  box.hidden = false;
  box.classList.add('is-on');
  clearTimeout(box._t);
  clearTimeout(box._t2);
  box._t = setTimeout(() => {
    box.classList.remove('is-on');
    box._t2 = setTimeout(() => { box.hidden = true; }, 220);
  }, 2300);
}

/* ══════════ 시작 ══════════ */

function bindGlobalKeys() {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#login-layer').hidden) { closeLogin(); return; }
    if (!$('#confirm-layer').hidden) { $('#confirm-no').click(); return; }
    if (!$('#photo-help-layer').hidden) { $('#photo-help-layer').hidden = true; document.body.classList.remove('sheet-open'); return; }
    if (!$('#install-layer').hidden) { $('#install-layer').hidden = true; document.body.classList.remove('sheet-open'); return; }
    if (!$('#member-layer').hidden) { $('#member-cancel').click(); return; }
    if (!$('#rank-layer').hidden) { $('#rank-sheet-close').click(); return; }
    if (!$('#cover-sheet-layer').hidden) { closeCoverSheet(); return; }
    if (!$('#detail-layer').hidden) closeDetail();
  });

  $$('[data-photo-help]').forEach((b) => b.addEventListener('click', () => {
    $('#photo-help-layer').hidden = false;
    document.body.classList.add('sheet-open');
  }));
  $('#photo-help-close').addEventListener('click', () => {
    $('#photo-help-layer').hidden = true;
    document.body.classList.remove('sheet-open');
  });
  $('#photo-help-layer').addEventListener('click', (e) => {
    if (e.target.id === 'photo-help-layer') {
      $('#photo-help-layer').hidden = true;
      document.body.classList.remove('sheet-open');
    }
  });
}

async function boot() {
  /* 교회별 서버(?c=<교회코드>) — 먼저 이 기기가 그 교회에 들어와 있는지 확인한다. */
  try {
    await initCloud();
    if (getChurchCode()) await checkMembership();
  } catch (error) { /* 서버가 없어도 기기 저장만으로 열린다 */ }

  bindEntryGate();
  renderCover();
  renderResults();
  bindCover();
  bindResults();
  bindAdminGate();
  bindInstall();
  bindGlobalKeys();
  initAdmin({ renderCover, openDetail, showView, openInstall, openSearch, toast, ask: askConfirm });

  /* 서버 명단이 바뀌면 화면을 다시 그린다. */
  onRoster(() => {
    renderCover();
    if (!$('#page-results').hidden) renderResults();
    if (!$('#view-admin').hidden) { try { renderAdmin(); } catch (error) { /* 무시 */ } }
    updateServerBanner();
  });
  onCloudStatus(() => {
    updateServerBanner();
    updateExpiryUi();
    maybeShowExpiryPopup();
  });
  updateServerBanner();
  updateExpiryUi();
  maybeShowExpiryPopup();

  const p = new URLSearchParams(location.search);
  if (p.get('view') === 'admin') openAdmin(p.get('tab') || 'member');
  else if (p.get('view') === 'results') goResults(p.get('q') || '');
  else if (p.get('view') === 'detail') {
    goResults(p.get('q') || '');
    openDetail(p.get('id') || 'm01');
  } else if (p.get('view') === 'sheet') {
    showView('cover');
    openCoverSheet(p.get('sheet') || 'worship');
  }
  window.addEventListener('resize', () => { if (!$('#page-cover').hidden) fitCells(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitCells());

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

document.body.classList.add('frame-b');
boot().catch(() => { /* 어떤 이유로든 화면은 열린다 */ });
