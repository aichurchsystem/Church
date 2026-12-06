#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""스토어 서재 섹션 검증 — 크기·넘침·오류·모달·캡처."""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
SHOTS = HERE / "shots"
SHOTS.mkdir(exist_ok=True)
URL = (HERE / "index.html").as_uri()
ARGS = ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--disable-setuid-sandbox", "--no-zygote"]

report = {}

with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    for name, vp, dsf in [("pc", {"width": 1440, "height": 900}, 1.5),
                          ("m", {"width": 390, "height": 844}, 2)]:
        ctx = b.new_context(viewport=vp, device_scale_factor=dsf)
        pg = ctx.new_page()
        errors, failed = [], []
        pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        pg.on("requestfailed", lambda r: failed.append(r.url.split("/")[-1]))
        pg.goto(URL, wait_until="load", timeout=30000)
        pg.wait_for_timeout(1200)

        info = pg.evaluate("""() => {
          const sec = document.querySelector('#books');
          const r = sec.getBoundingClientRect();
          const h = document.querySelector('.site-head').getBoundingClientRect();
          const shelf = document.getElementById('bookShelf');
          const imgs = [...document.querySelectorAll('#bookShelf img')].map(i => ({w:i.naturalWidth, h:i.naturalHeight, cw:i.clientWidth, src:i.src.split('/').pop(), done:i.complete}));
          const cards = [...document.querySelectorAll('#bookShelf .ibook')].map(a => {
            const cr = a.querySelector('.ib-cover').getBoundingClientRect();
            return {id:a.dataset.book, w:Math.round(cr.width), h:Math.round(cr.height)};
          });
          const nav = document.querySelector('.site-head .shell');
          return {
            secH: Math.round(r.height),
            secTop: Math.round(r.top + window.scrollY),
            docW: document.documentElement.scrollWidth,
            winW: window.innerWidth,
            headOverflow: Math.round(nav.scrollWidth - nav.clientWidth),
            shelfOverflow: shelf.classList.contains('shelf-books') ? Math.round(shelf.scrollWidth - shelf.clientWidth) : 0,
            imgs, cards,
            dots: document.querySelectorAll('.shelf-dot').length,
            hint: getComputedStyle(document.querySelector('.shelf-hint').parentNode).display,
            navItems: document.querySelectorAll('.site-head .nav a').length,
            navText: document.querySelector('.site-head .nav').textContent.trim(),
            count: document.getElementById('bookCount').textContent
          };
        }""")
        info["consoleErrors"] = errors[:8]
        info["failedRequests"] = failed[:8]

        # 모달 열기
        pg.click("#bookShelf .ibook:nth-child(2)")
        pg.wait_for_timeout(500)
        modal = pg.evaluate("""() => {
          const m = document.getElementById('bookModal');
          const c = m.querySelector('.bk-modal-card');
          const t = m.querySelector('.bv-title');
          const price = m.querySelector('[data-f="price"]');
          const toc = m.querySelector('.bv-toc');
          const mail = m.querySelector('[data-mail]');
          return {open: !m.hidden, title: t.textContent, price: price.textContent,
                  tocShown: !toc.hidden, tocItems: toc.querySelectorAll('li').length,
                  mail: mail.getAttribute('href').slice(0, 60),
                  cardH: Math.round(c.getBoundingClientRect().height),
                  isbn: document.body.innerText.includes('979-')};
        }""")
        info["modal"] = modal
        pg.screenshot(path=str(SHOTS / f"modal-{name}.png"), full_page=False)
        # 닫기
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(400)
        info["modalClosed"] = pg.evaluate("() => document.getElementById('bookModal').hidden")

        pg.locator("#books").screenshot(path=str(SHOTS / f"shelf-{name}.png"))
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(400)
        pg.screenshot(path=str(SHOTS / f"page-{name}.png"), full_page=True)
        report[name] = info
        ctx.close()
    b.close()

print(json.dumps(report, ensure_ascii=False, indent=1))
