# -*- coding: utf-8 -*-
"""교회 연혁 PWA 로컬 점검 — 폰 화면(390×844)으로 실제 조작해 본다."""
import os, sys, threading, time, shutil, http.server, socketserver, functools, json

APP = '/workspace/work/Church/yunhyeok'
OUT = '/workspace/work/Church/연혁앱-시안/yh-shots'
DEMO = '/workspace/work/Church/연혁앱-시안/demo'
PORT = 8791
os.makedirs(OUT, exist_ok=True)

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def log_message(self, *a): pass

Handler = functools.partial(H, directory=APP)
class Srv(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
srv = Srv(('127.0.0.1', PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
time.sleep(0.6)

from playwright.sync_api import sync_playwright

logs = []
def shot(pg, name):
    p = os.path.join(OUT, name)
    pg.screenshot(path=p)
    print('shot', p)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR')
    pg = ctx.new_page()
    pg.on('console', lambda m: logs.append((m.type, m.text)))
    pg.on('pageerror', lambda e: logs.append(('pageerror', str(e))))

    pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
    pg.wait_for_timeout(1200)

    print('title:', pg.title())
    print('total:', pg.inner_text('#statTotal'))
    print('years:', pg.eval_on_selector_all('.yr', 'els=>els.length'))
    print('stats:', pg.eval_on_selector_all('.stat b[data-n]', 'els=>els.map(e=>e.textContent)'))
    print('install card hidden:', pg.eval_on_selector('#installCard', 'e=>e.hidden'))
    print('인스 안내:', pg.inner_text('#installCard'))
    print('overflow:', pg.evaluate('({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth})'))
    print('doc height:', pg.evaluate('document.body.scrollHeight'))
    shot(pg, '01-목록.png')

    # 2026년 기록 자세히
    pg.click('.yr.open .it >> nth=0')
    pg.wait_for_timeout(450)
    print('detail title:', pg.inner_text('#dBody h3'))
    shot(pg, '02-상세.png')
    pg.click('#detailSheet .xbtn')
    pg.wait_for_timeout(350)

    # 사진 붙일 기록 고르기
    pg.click('#btnPickPhoto')
    pg.wait_for_timeout(400)
    shot(pg, '03-사진붙일-기록고르기.png')
    pg.click('#pickSheet .iconbox')
    pg.wait_for_timeout(300)

    # 새 기록 + 사진
    pg.click('#btnNew')
    pg.wait_for_timeout(400)
    pg.fill('#fTitle', '연혁 앱 설치 감사예배')
    pg.fill('#fNote', '폰 홈 화면에 연혁 앱을 깔고 드린 감사예배입니다.')
    pg.click('#fCat .catbtn[data-cat="교회행사"]')
    pg.set_input_files('#fileEdit', [os.path.join(DEMO,'demo1.jpg')])
    pg.wait_for_timeout(500)
    shot(pg, '04-새기록.png')
    pg.click('#btnSave')
    pg.wait_for_timeout(2500)
    print('after save total:', pg.inner_text('#statTotal'))
    print('detail has photo:', pg.eval_on_selector_all('#dBody .strip img', 'e=>e.length'))
    shot(pg, '05-저장뒤-상세.png')
    pg.click('#detailSheet .xbtn')
    pg.wait_for_timeout(300)

    # 사진 붙은 기록 보기
    pg.click('#photoOnly')
    pg.wait_for_timeout(400)
    print('photo-only items:', pg.eval_on_selector_all('.it', 'e=>e.length'))
    shot(pg, '06-사진붙인기록.png')
    pg.click('#photoOnly')
    pg.wait_for_timeout(300)

    # 새로 고침 뒤 유지
    pg.reload(wait_until='load')
    pg.wait_for_timeout(1200)
    print('after reload total:', pg.inner_text('#statTotal'))

    # 서비스워커 + 오프라인
    pg.wait_for_timeout(1500)
    sw = pg.evaluate("navigator.serviceWorker.getRegistrations().then(r=>r.length)")
    print('sw registrations:', sw)
    ctx.set_offline(True)
    pg.reload(wait_until='load')
    pg.wait_for_timeout(1200)
    print('offline total:', pg.inner_text('#statTotal'))
    print('offline first item:', pg.inner_text('.yr.open .it >> nth=0'))
    shot(pg, '07-오프라인.png')
    ctx.set_offline(False)

    print('--- console ---')
    for t, m in logs:
        print(t, m[:300])
    print('errors:', len([1 for t,_ in logs if t in ('error','pageerror')]))
    b.close()
srv.shutdown()
