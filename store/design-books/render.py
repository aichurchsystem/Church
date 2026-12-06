#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""시안 하나를 한 화면 크기로 렌더한다.  예: python3 render.py B m"""
import sys, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
SHOTS = HERE / "shots"
SHOTS.mkdir(exist_ok=True)

FILES = {"A": ("시안-A-카드행.html", "카드행"), "B": ("시안-B-서재.html", "서재"), "C": ("시안-C-목록상세.html", "목록상세")}
ARGS = ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--single-process"]

opt = sys.argv[1]
size = sys.argv[2] if len(sys.argv) > 2 else "pc"
fn, slug = FILES[opt]
url = (HERE / fn).as_uri()

VP = {"pc": ({"width": 1440, "height": 1000}, 1.5), "m": ({"width": 390, "height": 844}, 2)}[size]

with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    ctx = b.new_context(viewport=VP[0], device_scale_factor=VP[1])
    pg = ctx.new_page()
    pg.goto(url, wait_until="load", timeout=30000)
    pg.wait_for_timeout(900)
    pg.add_style_tag(content=".site-head,.ribbon,.mobile-nav{display:none!important}")
    el = pg.locator("#bk-section")
    box = el.bounding_box()
    el.screenshot(path=str(SHOTS / f"{opt}-{slug}-{size}.png"))
    print(f"SHOT {opt} {size} {box['width']:.0f}x{box['height']:.0f}")
    b.close()
