# -*- coding: utf-8 -*-
"""연혁 앱 로컬 점검: 플라스크를 띄우고 폰 화면(390×844)으로 실제 조작해 본다."""
import os, sys, json, threading, time, shutil, subprocess
APP = '/workspace/work/Church/history-app'
OUT = '/workspace/work/Church/연혁앱-시안'
DATA = os.path.join(OUT, '_demo-data')
DEMO = os.path.join(OUT, 'demo')
PORT = 8771

if os.path.exists(DATA):
    shutil.rmtree(DATA)
os.environ['DATA_DIR'] = DATA
sys.path.insert(0, APP)
import app as srv
from flask import send_from_directory
FONTS = '/workspace/work/Church/연혁앱-시안/fonts'
@srv.app.get('/preview-font/<path:name>')
def _pf(name):
    return send_from_directory(FONTS, name)

threading.Thread(target=lambda: srv.app.run(host='127.0.0.1', port=PORT, threaded=True, debug=False), daemon=True).start()
time.sleep(1.2)

import urllib.request
print('load:', urllib.request.urlopen(f'http://127.0.0.1:{PORT}/api/load').status)

from playwright.sync_api import sync_playwright

logs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='ko-KR')
    pg = ctx.new_page()
    pg.on('console', lambda m: logs.append((m.type, m.text)))
    pg.on('pageerror', lambda e: logs.append(('pageerror', str(e))))
    pg.goto(f'http://127.0.0.1:{PORT}/', wait_until='networkidle')
    pg.add_style_tag(content="""
      @font-face{font-family:'Hahmlet';src:url('/preview-font/Hahmlet.ttf') format('truetype');font-weight:100 900}
      @font-face{font-family:'Pretendard';src:url('/preview-font/Pretendard.woff2') format('woff2');font-weight:45 920}
    """)
    pg.evaluate("document.fonts.ready")
    pg.wait_for_timeout(1500)

    def overflow():
        return pg.evaluate("()=>({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth})")

    print('title:', pg.title())
    print('years:', pg.evaluate("document.querySelectorAll('.yr').length"),
          'items:', pg.evaluate("document.querySelectorAll('.it').length"))
    print('overflow:', overflow(), 'bodyH', pg.evaluate("document.body.scrollHeight"))
    pg.screenshot(path=os.path.join(OUT, '01-목록.png'))

    # 사진 붙이기: 2026년 '교육원 건립을 위한 예배 (현천)' 항목의 카메라
    pg.evaluate("""()=>{const its=[...document.querySelectorAll('.it')];
        const it=its.find(a=>a.querySelector('.it-title').textContent.includes('교육원 건립'));
        it.scrollIntoView({block:'center'});}""")
    pg.wait_for_timeout(300)
    pg.click('.it:has-text("교육원 건립을 위한 예배 (현천)") [data-act="camera"]')
    pg.wait_for_timeout(200)
    pg.set_input_files('#filePick', [os.path.join(DEMO,'demo1.jpg'), os.path.join(DEMO,'demo2.jpg'), os.path.join(DEMO,'demo3.jpg')])
    for _ in range(60):
        pg.wait_for_timeout(250)
        if not pg.evaluate("document.getElementById('busy').classList.contains('on')"):
            break
    pg.wait_for_timeout(600)
    print('toast:', pg.evaluate("document.getElementById('toast').textContent"))
    print('stats:', pg.evaluate("({p:document.getElementById('photoCount').textContent, w:document.getElementById('withPhoto').textContent})"))
    pg.screenshot(path=os.path.join(OUT, '02-사진붙임-목록.png'))

    # 항목 상세
    pg.wait_for_timeout(2800)
    pg.click('.it:has-text("교육원 건립을 위한 예배 (현천)") .it-title')
    pg.wait_for_timeout(900)
    pg.screenshot(path=os.path.join(OUT, '03-상세-사진.png'))
    print('detail imgs:', pg.evaluate("document.querySelectorAll('#dStage img').length"),
          'thumbs:', pg.evaluate("""(()=>{const its=[...document.querySelectorAll('.it')];
            const it=its.find(a=>a.querySelector('.it-title').textContent.includes('교육원 건립'));
            return it?it.querySelectorAll('.thumbs img').length:-1})()"""))

    # 사진 정리 화면
    pg.click('#btnSort')
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(OUT, '04-사진정리.png'))
    pg.click('#btnSortDone')
    pg.click('[data-close="detail"]')
    pg.wait_for_timeout(400)

    # 새 기록
    pg.click('#btnNew')
    pg.wait_for_timeout(500)
    pg.fill('#fTitle', '교육원 헌당예배')
    pg.fill('#fNote', '오랜 기도 끝에 교육원 건물을 세우고 첫 예배를 드림')
    pg.click('#fCat .catbtn[data-cat="교회행사"]')
    pg.wait_for_timeout(200)
    pg.screenshot(path=os.path.join(OUT, '05-새기록.png'))
    pg.click('#btnSave')
    for _ in range(40):
        pg.wait_for_timeout(250)
        if not pg.evaluate("document.getElementById('busy').classList.contains('on')"):
            break
    pg.wait_for_timeout(900)
    print('after save, detail open:', pg.evaluate("document.getElementById('detailSheet').classList.contains('open')"),
          '| title:', pg.evaluate("document.querySelector('#dBody h3')?.textContent"))
    pg.screenshot(path=os.path.join(OUT, '06-저장뒤-상세.png'))
    pg.click('[data-close="detail"]')
    pg.wait_for_timeout(300)

    # 거르개·검색
    pg.click('.pill[data-cat="선교"]')
    pg.wait_for_timeout(400)
    print('filtered items:', pg.evaluate("document.querySelectorAll('.it').length"), 'overflow', overflow())
    pg.screenshot(path=os.path.join(OUT, '07-선교거르개.png'))
    pg.click('.pill[data-cat="전체"]')
    pg.fill('#q', '성탄')
    pg.wait_for_timeout(400)
    print('search 성탄:', pg.evaluate("document.querySelectorAll('.it').length"))
    pg.screenshot(path=os.path.join(OUT, '08-검색.png'))
    pg.fill('#q', '')
    pg.wait_for_timeout(300)

    # 사진 크게 보기
    pg.click('#btnPickPhoto')
    pg.wait_for_timeout(400)
    pg.fill('#pq', '교육원 건립')
    pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(OUT, '09-기록고르기.png'))
    pg.click('.pickitem >> nth=0')
    pg.wait_for_timeout(600)
    print('pick sheet closed:', not pg.evaluate("document.getElementById('pickSheet').classList.contains('open')"))

    # 저장된 값 확인
    d = json.load(open(os.path.join(DATA, 'history.json')))
    print('db items', len(d['items']), 'photos', d['photos'])
    files = sorted(os.listdir(os.path.join(DATA, 'photos')))
    sizes = {f: os.path.getsize(os.path.join(DATA, 'photos', f)) for f in files}
    print('photo files', sizes)

    # 다시 열어 사진이 남아 있는지
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(900)
    print('after reload photoCount', pg.evaluate("document.getElementById('photoCount').textContent"))

    # 다크 모드
    pg.emulate_media(color_scheme='dark')
    pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(OUT, '10-다크.png'))
    pg.emulate_media(color_scheme='light')

    b.close()

errs = [x for x in logs if x[0] in ('error', 'pageerror')]
print('console errors:', len(errs))
for e in errs[:10]:
    print('  ', e)
