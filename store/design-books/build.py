#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""도서 섹션 시안 A·B·C 생성 — 2026-12-04
store.css / store-gold.css 를 그대로 얹고, 책 섹션만 books.css 로 더한다.
"""
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
COV = "covers/"

BOOKS = [
    dict(key="window", title="하나님의 창", sub="The Window of God — 알기 쉬운 조직신학",
         one="조직신학 8부 30장 · 청소년 신앙 질문 50문 50답",
         meta="416쪽 · A5", badge=("개정판 준비중", "is-rev"), img="하나님의-창.jpg"),
    dict(key="swan", title="21세기 미운 오리 새끼", sub="오리인 줄 알았는데, 하나님의 백조였어",
         one="상처를 낫게 하는 것은 세월이 아니라 은혜입니다",
         meta="320쪽 · A5", badge=("12.29 출간 예정", "is-soon"), img="21세기-미운-오리-새끼.jpg"),
    dict(key="p380", title="380년의 지혜, 오늘을 답하다", sub="Westminster Shorter Catechism",
         one="웨스트민스터 소요리문답을 오늘의 언어로",
         meta="443쪽 · A5", badge=("판매중", "is-on"), img="380년의-지혜.jpg"),
    dict(key="big", title="하나님의 빅 픽처", sub="God's Big Picture",
         one="성경 66권을 하나의 이야기로 꿰는 안내",
         meta="185쪽 · A5", badge=("판매중", "is-on"), img="하나님의-빅-픽처.jpg"),
    dict(key="light", title="빛을 삼킨 소년", sub="The Boy Who Swallowed the Light",
         one="장편 판타지 소설 — 빛과 어둠의 충돌, 복음의 파노라마",
         meta="386쪽 · A5", badge=("판매중", "is-on"), img="빛을-삼킨-소년.jpg"),
    dict(key="health", title="청소년 건강백서", sub="현장에서 쓰는 청소년 건강 안내",
         one="청소년의 몸과 생활을 다루는 건강 안내서",
         meta="172쪽 · B6", badge=("판매중", "is-on"), img="청소년-건강백서.jpg"),
    dict(key="ai", title="AI 시대의 설교자", sub="The Preacher in the Age of AI",
         one="프롬프트에서 에이전트까지, 무엇을 맡기고 무엇을 지킬 것인가",
         meta="서지 확인 중", badge=("출간 준비", "is-prep"), img=None),
]
N = len(BOOKS)

def badge(b):
    txt, cls = b["badge"]
    return f'<span class="bk-badge {cls}">{txt}</span>'

def navish(cls=""):
    return ""

CHROME_TOP = """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#12100C">
<title>{title}</title>
<link rel="stylesheet" href="../assets/css/store.css">
<link rel="stylesheet" href="../assets/css/store-gold.css">
<link rel="stylesheet" href="books.css">
</head>
<body>

<div style="background:#2A1A10;border-bottom:1px solid rgba(201,169,109,.5);color:#F0DDB0;font:600 12.5px/1.5 Pretendard,sans-serif;padding:8px 16px;text-align:center;letter-spacing:.01em">
  디자인 시안 {opt} · {optname} — 실제 스토어에는 아직 반영하지 않았습니다. 가격은 모두 &lsquo;미정&rsquo;입니다.
</div>

<div class="ribbon"><div class="shell">
  <span><b>교회 인명부</b> 시범 발급 중</span><span class="dot"></span>
  <span>가상 인물 12명 <b>무료 체험</b> 공개</span><span class="dot"></span>
  <span>1교회 1라이선스</span>
</div></div>

<header class="site-head"><div class="shell">
  <a class="brand" href="#">
    <span class="seal"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v18M6.4 9.4h11.2" stroke="#1B2E44" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="9.2" stroke="#1B2E44" stroke-width="1.1" opacity=".45"/></svg></span>
    <span><span class="brand-name brand-name-lg">목회 도구 <em class="brand-store">스토어</em></span></span>
  </a>
  <nav class="nav" id="nav"><a href="#">교회 인명부</a><a href="#">성경 1년 1독</a><a href="#">골든벨</a><a href="#">추첨기</a><a href="#">설교 노트</a><a href="#" class="is-on">책</a><a href="#">요금</a></nav>
  <div class="head-cta"><a class="btn btn-gold btn-sm" href="#">구매 문의</a></div>
</div></header>

<section class="hero"><div class="shell"><div class="hero-grid">
  <div class="hero-copy">
    <p class="eyebrow">목회 도구 스토어</p>
    <h1 class="display">교회가 바로 쓰는<br><span class="gold">목회 도구</span></h1>
    <p class="hero-lead">교회 인명부, 성경 1년 1독, 성경 골든벨, 경품 추첨기, 설교 노트. 목사님이 교회 현장에서 직접 쓰시던 프로그램을 그대로 옮겼습니다. 이제 그 옆에 책도 함께 놓았습니다.</p>
    <div class="hero-actions">
      <a class="btn btn-gold" href="#">구매 문의하기</a>
      <a class="btn btn-line" href="#">무료 체험 열어보기</a>
    </div>
    <dl class="spec-grid">
      <div class="spec"><dt>프로그램</dt><dd>인명부 · 통독 · 골든벨 · 추첨기 · 설교 노트</dd></div>
      <div class="spec"><dt>책</dt><dd>박재용 목사 저서 7권</dd></div>
      <div class="spec"><dt>형태</dt><dd>설치형 웹앱(PWA)</dd></div>
      <div class="spec"><dt>결제</dt><dd>무통장 입금</dd></div>
    </dl>
  </div>
  <div class="hero-visual">
    <figure class="phone">
      <div class="phone-screen"><img src="../assets/img/directory-phone-cover.png" alt="교회 인명부 표지 화면" width="860" height="1800"></div>
    </figure>
    <div class="hero-badge"><div><span>12명</span>무료 체험<br>데모 공개</div></div>
    <div class="hero-caption"><span>교회 전용 주소</span><b>목회도구.kr/c/gvch2601</b><i>주소 형식 예시</i></div>
  </div>
</div></div></section>
"""

FOOT = """
<footer class="site-foot"><div class="shell">
  <div class="foot-bar" style="margin-top:0;border-top:0;padding-top:0">
    <span>© 2026 박재용. 목회도구 스토어. · 디자인 시안 {opt}</span>
    <span>이 화면은 시안입니다. 실제 스토어에는 아직 반영하지 않았습니다.</span>
  </div>
</div></footer>
</body>
</html>
"""


def chip(opt):
    return f'<span class="shelf-count" style="border-style:dashed">시안 {opt}</span>'


def a_body():
    cards = []
    for b in BOOKS:
        if b["img"]:
            cover = f'<div class="bk-cover">{badge(b)}<img src="{COV}{b["img"]}" alt="『{b["title"]}』 표지" width="704" height="1000"></div>'
        else:
            cover = f'<div class="bk-cover">{badge(b)}<div class="bk-board"><span>{b["title"]}</span></div></div>'
        cards.append(f"""    <article class="bk-card">
      <a class="bk-hit" href="#" aria-label="『{b['title']}』 자세히"></a>
      {cover}
      <div class="bk-body">
        <h3 class="bk-title">{b['title']}</h3>
        <p class="bk-one">{b['one']}</p>
        <p class="bk-meta">{b['meta']}</p>
      </div>
      <div class="bk-foot"><span>가격 미정</span><span class="bk-go">자세히 →</span></div>
    </article>""")
    cards.append("""    <article class="bk-card bk-card--ask">
      <div class="bk-body">
        <p class="bk-meta">교회 · 단체</p>
        <h3>여러 권이 필요하시면</h3>
        <p>성도·수련회·강의 교재로 한꺼번에 필요하시면 수량과 주소를 적어 보내 주세요. 금액은 확인해 문자로 안내드립니다.</p>
        <a class="btn btn-line btn-sm" href="#">묶음 문의</a>
      </div>
    </article>""")
    return f"""
<section class="section bkA" id="bk-section"><div class="shell">
  <div class="sec-head">
    <div>
      <p class="eyebrow">책 · 박재용 목사의 책</p>
      <h2 class="sec-title">프로그램 옆에 책을 놓았습니다</h2>
      <p class="sec-lead">교회 현장에서 쓰고 가르치며 쓴 책 일곱 권입니다. 표지를 누르면 책 소개와 차례를 보실 수 있습니다.</p>
    </div>
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">{chip('A')}<a class="sec-more" href="#">책 전체 보기</a></div>
  </div>
  <div class="bk-grid">
{chr(10).join(cards)}
  </div>
</div></section>
"""


def b_body():
    items = []
    for b in BOOKS:
        if b["img"]:
            cover = f'<div class="ib-cover"><img src="{COV}{b["img"]}" alt="『{b["title"]}』 표지" width="704" height="1000"></div>'
        else:
            cover = f'<div class="ib-board"><span>{b["title"]}</span></div>'
        sobj = b["badge"][0]
        soon = ' is-soon' if b["badge"][1] in ("is-soon",) else ''
        items.append(f"""      <a class="ibook" href="#">
        {cover}
        <div class="ib-meta"><span class="ib-t">{b['title']}</span><span class="ib-s{soon}">{sobj}</span></div>
      </a>""")
    return f"""
<section class="shelf" id="bk-section"><div class="shell">
  <div class="shelf-head">
    <div>
      <p class="eyebrow">서재 · 박재용 목사의 책</p>
      <h2 class="shelf-title">설교 준비하던 책상에서, 이 서가로</h2>
      <p class="shelf-lead">교회 현장에서 쓰고 가르치며 쓴 책 일곱 권입니다. 표지를 누르면 책 소개와 차례가 열립니다.</p>
    </div>
    <div style="display:flex;align-items:center;gap:8px">
      {chip('B')}
      <span class="shelf-count"><b>{N}</b><span style="margin-left:1px">권</span></span>
    </div>
  </div>
  <div class="shelf-stage">
    <div class="shelf-books">
{chr(10).join(items)}
    </div>
  </div>
  <p class="shelf-hint">옆으로 넘겨 보세요 →</p>
</div></section>
"""


def c_body():
    rows = []
    for i, b in enumerate(BOOKS):
        if b["img"]:
            th = f'<img src="{COV}{b["img"]}" alt="" width="34" height="48">'
        else:
            th = '<div class="bd">준비</div>'
        on = " is-on" if b["key"] == "window" else ""
        rows.append(f"""      <a class="brow{on}" href="#">
        {th}
        <span><span class="brow-t">{b['title']}</span><span class="brow-m">{b['badge'][0]} · {b['meta']}</span></span>
      </a>""")
    toc = [
        ("Ⅰ", "잘못된 첫 단추 — 성경을 몰라 겪는 아픔"),
        ("Ⅱ", "믿음의 기초 — 종교 · 계시 · 성경"),
        ("Ⅲ", "하나님을 알아가는 여정 — 하나님 · 사역"),
        ("Ⅳ", "인간과 하나님의 관계 — 인간 · 죄 · 은혜"),
        ("Ⅴ", "예수님 — 그리스도 · 사역"),
        ("Ⅵ", "구원 — 구원 · 부르심 · 회심 · 믿음 · 칭의 · 성화 · 견인"),
        ("Ⅶ", "교회 — 교회 · 정치 · 권세 · 은혜의 방편 · 성례"),
        ("Ⅷ", "영원한 소망 — 죽음 · 중간 · 종말론 · 재림 · 심판"),
    ]
    toc_html = "\n".join(f'          <li><b>{n}</b><span>{t}</span></li>' for n, t in toc)
    return f"""
<section class="section bkC" id="bk-section"><div class="shell">
  <div class="sec-head">
    <div>
      <p class="eyebrow">책 · 박재용 목사의 책</p>
      <h2 class="sec-title">책 한 권을 펼쳐 보는 화면</h2>
      <p class="sec-lead">왼쪽에서 책을 고르면 오른쪽에 그 책의 표지·서지·차례가 펼쳐집니다. 지금은 『하나님의 창』을 골라 둔 상태입니다.</p>
    </div>
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">{chip('C')}<a class="sec-more" href="#">책 전체 보기</a></div>
  </div>

  <div class="detail">
    <div class="bk-list">
      <p class="bk-list-h">책 목록 · {N}권</p>
{chr(10).join(rows)}
    </div>

    <div class="bk-view">
      <div class="bv-top">
        <div class="bv-cover">
          <img src="{COV}하나님의-창.jpg" alt="『하나님의 창』 표지 — 크림 바탕·금색 창틀 안의 한강 야경" width="704" height="1000">
        </div>
        <div class="bv-copy">
          <div class="bv-head">
            <p class="bv-kicker">조직신학 <span class="pill">개정판 준비중</span></p>
            <h3 class="bv-title">하나님의 창</h3>
            <p class="bv-sub">The Window of God — 알기 쉬운 조직신학</p>
          </div>
          <div class="bv-rest">
            <p class="bv-lead">하나님이 세상을 보시는 창으로 우리 삶을 다시 읽습니다. 종교·계시·성경에서 시작해 하나님·인간·구원·교회·영원한 소망까지 여덟 부로 이어지고, 각 장 끝에 &lsquo;함께 생각해보는 질문&rsquo;이 붙습니다.</p>
            <dl class="bv-facts">
              <div><dt>쪽수</dt><dd>416쪽</dd></div>
              <div><dt>판형</dt><dd>A5 148×210</dd></div>
              <div><dt>초판</dt><dd>2024.12.13</dd></div>
              <div><dt>ISBN</dt><dd>979-11-4196-723-9</dd></div>
            </dl>
            <div class="bv-actions">
              <span class="bv-price">가격 <b>미정</b> · 북토리 개정판 준비 중</span>
              <a class="btn btn-gold btn-sm" href="#">개정판 소식 받기</a>
              <a class="btn btn-line btn-sm" href="#">차례·본문 미리보기</a>
            </div>
          </div>
        </div>
      </div>
      <div class="bv-toc">
        <p class="bv-toc-h">차례 — 8부 30장</p>
        <ul class="toc8">
{toc_html}
        </ul>
        <p class="bv-toc-note">에필로그 · 청소년 신앙적 질문 50문 50답 410쪽</p>
      </div>
    </div>
  </div>
</div></section>
"""

OPTS = {
    "A": ("카드 행", "프로그램 카드와 같은 그리드에 책 카드를 나란히 놓는 안", a_body()),
    "B": ("서재", "메인 위쪽에 책장처럼 표지를 세우는 띠 섹션", b_body()),
    "C": ("목록 + 상세", "책 목록과 한 권의 상세 화면을 한 쪽에 담는 안", c_body()),
}

for opt, (name, title, body) in OPTS.items():
    html = CHROME_TOP.format(title=f"목회도구 스토어 — 도서 섹션 시안 {opt} ({name})", opt=opt, optname=name)
    html += body
    html += FOOT.format(opt=opt)
    slug = {'A': '카드행', 'B': '서재', 'C': '목록상세'}[opt]
    p = HERE / f'시안-{opt}-{slug}.html'
    p.write_text(html, encoding="utf-8")
    print("wrote", p.name, len(html))
