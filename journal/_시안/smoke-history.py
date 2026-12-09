# -*- coding: utf-8 -*-
"""교회연혁 화면 점검 — 시안 캡처 + 다른 탭이 깨지지 않았는지 확인"""
import os, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright

ROOT = '/workspace/work/Church'
OUT = '/workspace/work/Church/journal/_시안'
PORT = 0
ACTUAL = 0

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    global ACTUAL
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Handler, directory=ROOT))
    ACTUAL = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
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
        pg.on('response', lambda r: logs.append(('404', r.url)) if r.status>=400 else None)
        pg.goto(f'http://127.0.0.1:{ACTUAL}/journal/?tab=history', wait_until='networkidle')
        pg.wait_for_timeout(1600)
        pg.evaluate("window.scrollTo(0,0)")
        pg.screenshot(path=os.path.join(OUT,'교회연혁-시안.png'))
        # 분류 필터 — 교육
        pg.click('[data-action="ch-cat"][data-cat="edu"]')
        pg.wait_for_timeout(500)
        pg.evaluate("window.scrollTo(0,0)")
        pg.screenshot(path=os.path.join(OUT,'교회연혁-시안-교육.png'))
        # 모두 접기
        pg.click('[data-action="ch-all"]')
        pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(OUT,'교회연혁-시안-연도목록.png'))
        # 한 해만 펼치기(1997~2011 구간 확인용) — 전체로 돌리고 2019 펼침
        pg.click('[data-action="ch-cat"][data-cat="all"]')
        pg.wait_for_timeout(400)
        pg.click('[data-action="ch-year"][data-year="2019"]')
        pg.wait_for_timeout(400)
        pg.evaluate("window.scrollTo(0,600)")
        pg.screenshot(path=os.path.join(OUT,'교회연혁-시안-연도펼침.png'))

        # 탭 구성 확인
        tabs = pg.evaluate("Array.from(document.querySelectorAll('#tabs .tab')).map(b=>b.textContent.trim())")
        print('tabs:', tabs)
        # 다른 탭 정상 여부
        for t in ['home','report','journal','calendar','sermons','food']:
            pg.evaluate(f"window.App.go('{t}')")
            pg.wait_for_timeout(350)
            ok = pg.evaluate(f"!!document.querySelector('#sc-{t}') && document.querySelector('#sc-{t}').innerHTML.trim().length>0")
            print(' tab', t, 'rendered:', ok)
        # 홈 타일에서 교회연혁 누르기
        pg.evaluate("window.App.go('home')")
        pg.wait_for_timeout(400)
        has_tile = pg.evaluate("!!document.querySelector('[data-action=\"tab\"][data-tab=\"history\"]')")
        print('home tile for history:', has_tile)
        # 뒤로 가기
        pg.evaluate("window.App.go('home')")
        pg.wait_for_timeout(500)
        pg.evaluate("document.querySelector('.mntiles').scrollIntoView({block:'center'})")
        pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(OUT,'교회연혁-시안-홈타일.png'))
        pg.evaluate("window.App.go('history')")
        pg.wait_for_timeout(500)
        pg.evaluate("window.App.back()")
        pg.wait_for_timeout(400)
        print('after back tab:', pg.evaluate("window.App.D.ui.tab"))
        b.close()
    httpd.shutdown()
    errs = [x for x in logs if x[0] in ('error','pageerror','404')]
    print('console errors:', len(errs))
    for e in errs[:8]: print('  ', e)

main()
