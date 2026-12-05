/* ◎ 설교 노트 — 사용 안내 (앱 안 설명서)
   ─ 허브 위 「사용 안내」로 연다. 앱을 처음 쓰는 사람이 화면만 보고 따라 할 수 있게.
   ─ 글이 늘어나도 앱 셸만 고치면 되도록, 설명은 이 파일 한 곳에 모아 둔다. */
(function(){
'use strict';
var SN = window.SNOTE = window.SNOTE || {};

var SECTIONS = [
  { h:'한눈에', rows:[
    ['1', '설교를 하나 엽니다', '허브 맨 아래 <b>＋ 새 노트 쓰기</b>, 또는 예배 분류를 눌러 <b>＋ 설교 준비 추가</b>.'],
    ['2', '본문과 원고를 씁니다', '본문 구절을 적으면 개역한글이 펼쳐지고, 원고는 블록으로 이어 씁니다.'],
    ['3', '강단에서 그대로 읽습니다', '저장하면 밝은 미리보기, 거기서 <b>낭독 시작</b>. 목록에서 카드를 눌러도 바로 낭독입니다.']
  ]},
  { h:'새 설교 만들기', p:'허브에 있는 예배 분류(새벽·주일 11시·수요·철야 등)를 눌러 들어가면 그 예배의 설교가 쌓여 있습니다. 오른쪽 위 <b>＋ 설교 준비 추가</b>로 새로 엽니다.', l:[
    '제목·설교 날짜·예배 시간·장소·본문 구절을 적습니다.',
    '<b>정보 고치기</b>를 누르면 분류·대상·키워드·설교 시간·상태(준비중·완성·보류)를 고를 수 있습니다.',
    '대상·키워드·설교 시간은 목록에서 걸러 보는 데 그대로 쓰입니다.'
  ]},
  { h:'원고 쓰기', p:'원고는 노트 앱처럼 블록으로 이어 씁니다. 글을 쓰다 <b>＋ 블록</b>으로 새 덩어리를 더하고, <b>＋ 본문 이어 쓰기</b>로 앞 블록에 이어 붙입니다.', l:[
    '본문 구절을 적으면 그 구절의 개역한글이 자동으로 펼쳐집니다. 낭독 화면에서도 말씀과 원고가 함께 보입니다.',
    '개역개정을 쓰실 때는 그 구절을 직접 붙여 넣으시면 한글과 나란히 보입니다.',
    '<b>녹음</b>은 기기 안에서만 됩니다. 서버로 보내지 않습니다.',
    '<b>교재</b>는 원고와 본문을 묶어 교재·묵상 쪽을 만들고 내려받는 자리입니다.'
  ]},
  { h:'저장과 미리보기', p:'편집 화면 오른쪽 위 <b>저장</b>을 누르면 정돈된 밝은 미리보기로 넘어갑니다. 미리보기 아래 <b>낭독 시작</b>을 누르면 강단용 화면입니다.'},
  { h:'강단에서 낭독', p:'목록에서 원고 카드를 그냥 누르면 바로 낭독 화면이 열립니다. 편집은 카드 오른쪽 아래 <b>편집</b>입니다.', l:[
    '<b>가− / 가+</b> — 글자 크기',
    '<b>명조 / 고딕</b> — 글꼴 바꾸기',
    '<b>밝게 / 어둡게</b> — 배경 바꾸기',
    '<b>줄 표시</b> — 읽던 줄을 따라가는 안내선',
    '<b>자동</b> — 원고가 천천히 저절로 내려갑니다',
    '읽던 자리는 기억해 두었다가 다시 열면 그 자리에서 시작합니다.',
    '낭독 중에는 화면이 저절로 꺼지지 않습니다.'
  ]},
  { h:'설교 찾기', l:[
    '허브 위 검색창에 한 글자만 넣어도 제목·본문 구절·대상·키워드·설교 시간·원고 내용에서 찾습니다.',
    '분류 화면에서는 상태·대상·키워드·설교 시간으로 걸러 봅니다.',
    '최근 노트는 허브 위쪽에 모입니다.'
  ]},
  { h:'절기 설교', p:'<b>절기 설교</b> 분류에서 절기(부활절·성탄절 등)를 만들고, 그 절기에 설교를 쓰거나 이미 쓴 노트를 넣을 수 있습니다. 절기별로 묶어 다시 봅니다.'},
  { h:'본문 검색 · 성구 사전', l:[
    '<b>본문 검색</b> — 개역한글 66권에서 구절을 찾습니다. 찾은 구절은 바로 원고에 넣습니다.',
    '<b>성구 사전</b> — 292가지 주제로 성경 구절을 모아 두었습니다. 주제로 구절을 고릅니다.'
  ]},
  { h:'백업과 복원', p:'자료는 이 기기 안에만 있습니다. 기기를 바꾸거나 지웠을 때를 대비해 머리줄 <b>백업</b>에서 다음을 씁니다.', l:[
    '<b>파일로 내려받기</b> — 백업 파일 하나로 저장합니다',
    '<b>텍스트로 복사</b> — 글로 복사해 두기',
    '<b>드라이브로 보내기</b> — 폰의 공유로 구글 드라이브에 보관',
    '<b>붙여넣은 내용으로 되살리기</b> — 백업한 내용을 붙여 넣어 되돌립니다'
  ]},
  { h:'홈 화면에 추가', p:'폰 브라우저에서 주소를 열고 <b>홈 화면에 추가</b>를 하면 앱처럼 아이콘으로 열립니다. 한 번 열어 두면 인터넷이 없어도 원고를 읽을 수 있습니다.'},
  { h:'알아 두실 것', l:[
    '설교 노트와 원고는 이 기기 안에만 저장됩니다. 저절로 서버로 올라가지 않습니다.',
    '그래서 기기를 바꾸실 때는 백업으로 옮겨 주세요.',
    '목회일지 앱과는 자료를 섞지 않습니다. 이 앱은 설교 노트만 담습니다.'
  ]}
];

function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c] }) }

function html(){
  var out = '<div class="sn-ov sn-manual" id="snManual" hidden>'
    + '<div class="sn-ov-h"><button class="sn-ov-btn" type="button" data-action="sn-manual-close" aria-label="닫기">✕</button>'
    + '<span class="tt">사용 안내</span><span class="sn-ov-btn ghost">설교 노트</span></div>'
    + '<div class="sn-mn-scroll"><div class="sn-mn-doc">'
    + '<div class="sn-mn-hero"><span class="kick">HOW TO USE</span><h1>설교 노트 사용 안내</h1>'
    + '<p>본문에서 강단까지 — 설교 한 편이 이 앱 하나에서 시작하고 끝납니다.</p></div>';
  SECTIONS.forEach(function(s){
    out += '<section class="sn-mn-sec"><h2>' + esc(s.h) + '</h2>';
    if(s.p) out += '<p>' + s.p + '</p>';
    if(s.rows){
      out += '<div class="sn-mn-steps">';
      s.rows.forEach(function(r){
        out += '<div class="sn-mn-step"><span class="n">' + esc(r[0]) + '</span>'
          + '<span class="tx"><b>' + esc(r[1]) + '</b><i>' + r[2] + '</i></span></div>';
      });
      out += '</div>';
    }
    if(s.l){ out += '<ul>' + s.l.map(function(t){ return '<li>' + t + '</li>' }).join('') + '</ul>' }
    out += '</section>';
  });
  out += '<div class="sn-mn-end">설교 노트</div>'
    + '</div></div></div>';
  return out;
}

SN.openManual = function(){
  var el = document.getElementById('snManual');
  if(!el){ document.body.insertAdjacentHTML('beforeend', html()); el = document.getElementById('snManual') }
  el.hidden = false;
  el.querySelector('.sn-mn-scroll').scrollTop = 0;
  document.body.style.overflow = 'hidden';
};
SN.closeManual = function(){
  var el = document.getElementById('snManual');
  if(el){ el.hidden = true; el.querySelector('.sn-mn-scroll').scrollTop = 0 }
  document.body.style.overflow = '';
};

/* Esc 로도 닫는다 (PC) */
document.addEventListener('keydown', function(e){
  if(e.key !== 'Escape') return;
  var el = document.getElementById('snManual');
  if(el && !el.hidden){ e.stopPropagation(); SN.closeManual() }
}, true);
})();
