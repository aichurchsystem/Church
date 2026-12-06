#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""서재 섹션 2차 검증 — 내비 폭별 넘침, 차례 없는 책, 딥링크, 넘김·스냅."""
import json, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
SHOTS = HERE / "shots"
URL = (HERE / "index.html").as_uri()
ARGS = ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--disable-setuid-sandbox", "--no-zygote"]
out = {"widths": {}, "checks": {}}

with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    # 1) 내비 폭별 머리 넘침
    for w in [921, 960, 1000, 1024, 1080, 1120, 1180, 1280, 1440]:
        ctx = b.new_context(viewport={"width": w, "height": 900})
        pg = ctx.new_page()
        pg.goto(URL, wait_until="load"); pg.wait_for_timeout(500)
        out["widths"][w] = pg.evaluate("""() => {
          const head = document.querySelector('.site-head .shell');
          const nav = document.querySelector('.site-head .nav');
          const cta = document.querySelector('.head-cta');
          const navR = nav.getBoundingClientRect(), ctaR = cta.getBoundingClientRect();
          return {headOver: Math.round(head.scrollWidth - head.clientWidth),
                  navW: Math.round(navR.width),
                  gap: Math.round(ctaR.left - navR.right),
                  doc: document.documentElement.scrollWidth, win: window.innerWidth};
        }""")
        ctx.close()

    # 2) 모바일: 넘김·스냅·점 이동, 차례 없는 책, 딥링크
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    pg = ctx.new_page()
    pg.goto(URL, wait_until="load"); pg.wait_for_timeout(700)

    snap = pg.evaluate("() => getComputedStyle(document.getElementById('bookShelf')).scrollSnapType")
    pg.evaluate("() => document.getElementById('bookShelf').scrollBy({left: 400})")
    pg.wait_for_timeout(700)
    moved = pg.evaluate("""() => {
      const s = document.getElementById('bookShelf');
      const dots = [...document.querySelectorAll('.shelf-dot')].map(d => d.classList.contains('is-on') ? 1 : 0).join('');
      return {left: Math.round(s.scrollLeft), dots};
    }""")
    out["checks"]["mobileScroll"] = {"snapType": snap, **moved}
    pg.locator("#books").screenshot(path=str(SHOTS / "shelf-m-scrolled.png"))

    # 차례 없는 책 (청소년 건강백서)
    pg.evaluate("() => document.getElementById('bookShelf').scrollTo({left:0})")
    pg.wait_for_timeout(300)
    pg.evaluate("""() => { const a=[...document.querySelectorAll('.ibook')].find(x=>x.dataset.book==='youth-health'); a.click(); }""")
    pg.wait_for_timeout(400)
    out["checks"]["noToc"] = pg.evaluate("""() => {
      const m=document.getElementById('bookModal');
      return {title: m.querySelector('.bv-title').textContent,
              tocHidden: m.querySelector('.bv-toc').hidden,
              subHidden: m.querySelector('.bv-sub').hidden,
              price: m.querySelector('[data-f="price"]').textContent,
              facts: [...m.querySelectorAll('.bv-facts dd')].map(d=>d.textContent)};
    }""")
    pg.screenshot(path=str(SHOTS / "modal-m-notoc.png"))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)

    # 키보드 열기 (Enter)
    pg.evaluate("() => { document.querySelector('.ibook').focus(); }")
    pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
    out["checks"]["keyboardOpen"] = pg.evaluate("() => ({open: !document.getElementById('bookModal').hidden, focus: document.activeElement.className})")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    out["checks"]["focusBack"] = pg.evaluate("() => document.activeElement.dataset.book || document.activeElement.className")
    ctx.close()

    # 3) 딥링크
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    pg = ctx.new_page()
    pg.goto(URL + "#book-ai-preacher", wait_until="load"); pg.wait_for_timeout(800)
    out["checks"]["deepLink"] = pg.evaluate("""() => {
      const m=document.getElementById('bookModal');
      return {open: !m.hidden, title: m.querySelector('.bv-title').textContent,
              tocHidden: m.querySelector('.bv-toc').hidden,
              cover: m.querySelector('.bv-cover img').naturalWidth};
    }""")
    pg.goto(URL, wait_until="load"); pg.wait_for_timeout(400)
    pg.click("text=책")
    pg.wait_for_timeout(900)
    out["checks"]["navJump"] = pg.evaluate("""() => {
      const r = document.getElementById('books').getBoundingClientRect();
      return {top: Math.round(r.top), hash: location.hash};
    }""")
    ctx.close()
    b.close()

print(json.dumps(out, ensure_ascii=False, indent=1))
