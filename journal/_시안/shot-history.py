# -*- coding: utf-8 -*-
"""교회연혁 화면 시안 캡처 (모바일 390×844)
   목회일지 앱을 실제로 열어 「교회연혁」 탭을 찍는다."""
import os, sys, threading, http.server, socketserver, functools, json, time
from playwright.sync_api import sync_playwright

ROOT = '/workspace/work/Church'
OUT = '/workspace/work/Church/journal/_시안'
PORT = 0
ACTUAL_PORT = 0

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    handler = functools.partial(Handler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    global ACTUAL_PORT
    ACTUAL_PORT = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd

def main():
    httpd = serve()
    logs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2,
                            is_mobile=True, has_touch=True, locale='ko-KR')
        pg = ctx.new_page()
        pg.on('console', lambda m: logs.append((m.type, m.text)))
        pg.on('pageerror', lambda e: logs.append(('pageerror', str(e))))
        pg.goto(f'http://127.0.0.1:{ACTUAL_PORT}/journal/?tab=history', wait_until='networkidle')
        pg.wait_for_timeout(1800)
        pg.evaluate("window.scrollTo(0,0)")
        title = pg.title()
        has = pg.evaluate("!!document.querySelector('#sc-history .ch-year')")
        print('title:', title, '| history rendered:', has)
        # 1) 처음 화면 (최근 연도만 펼쳐진 상태)
        pg.screenshot(path=os.path.join(OUT,'교회연혁-시안.png'))
        # 2) 전체 화면 길이
        h = pg.evaluate("document.body.scrollHeight")
        print('scrollHeight', h)
        # 3) 교육 필터
        pg.click('[data-action="ch-cat"][data-cat="edu"]')
        pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(OUT,'교회연혁-시안-교육.png'))
        # 4) 모두 접기 → 연도 목록만
        pg.click('[data-action="ch-all"]')
        pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(OUT,'교회연혁-시안-연도목록.png'))
        # 5) 오류 확인
        cnt = pg.evaluate("document.querySelectorAll('#sc-history .ch-it').length")
        years = pg.evaluate("document.querySelectorAll('#sc-history .ch-year').length")
        print('items shown', cnt, 'year blocks', years)
        # 화면 넘침 검사
        ov = pg.evaluate("""(()=>{const el=document.documentElement;
          return {sw:el.scrollWidth, cw:el.clientWidth};})()""")
        print('overflow', ov)
        b.close()
    httpd.shutdown()
    errs=[x for x in logs if x[0] in ('error','pageerror')]
    print('console errors:', len(errs))
    for e in errs[:10]: print('  ', e)

main()
