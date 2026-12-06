#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""문맥 컷 — 히어로 끝 + 서재 + 다음 섹션이 한 화면에 보이는 뷰포트 캡처."""
import pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
SHOTS = HERE / "shots"
URL = (HERE / "index.html").as_uri()
ARGS = ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--disable-setuid-sandbox", "--no-zygote"]

with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    for name, vp, dsf in [("pc", {"width": 1440, "height": 900}, 1.5), ("m", {"width": 390, "height": 844}, 2)]:
        ctx = b.new_context(viewport=vp, device_scale_factor=dsf)
        pg = ctx.new_page()
        pg.goto(URL, wait_until="load")
        pg.wait_for_timeout(900)
        top = pg.evaluate("() => Math.round(document.getElementById('books').getBoundingClientRect().top + window.scrollY)")
        pg.evaluate(f"() => window.scrollTo(0, {max(0, top - 70)})")
        pg.wait_for_timeout(500)
        pg.screenshot(path=str(SHOTS / f"context-{name}.png"))
        print(name, "ok", top)
        ctx.close()
    b.close()
