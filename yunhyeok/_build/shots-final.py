# -*- coding: utf-8 -*-
"""최종 화면 캡처(깨끗한 저장소) + manifest/아이콘 확인."""
import os, json, urllib.request
OUT='/workspace/work/Church/연혁앱-시안/yh-shots'
Y='https://aichurchsystem.github.io/Church/yunhyeok/'
from playwright.sync_api import sync_playwright

for f in ['manifest.json','sw.js','icons/icon-192.png','icons/icon-512.png','icons/icon-180.png',
          'icons/maskable-192.png','icons/maskable-512.png','fonts/Hahmlet-700-sub.woff2','app.js',
          'seed-church-history.js','data/church-history.json','']:
    r=urllib.request.urlopen(Y+f)
    print(r.status, r.headers.get('content-type'), f or '(폴더)')

ARGS=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=1',
      '--disable-features=Translate,BackForwardCache,OptimizationHints,MediaRouter,InterestFeedContentSuggestions',
      '--js-flags=--max-old-space-size=256']
def shot(pg,n):
    p=os.path.join(OUT,n)
    try: pg.screenshot(path=p); print('shot',p)
    except Exception as e: print('shot failed',n,type(e).__name__)

with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2,
                      is_mobile=True, has_touch=True, locale='ko-KR')
    pg=ctx.new_page()
    logs=[]
    pg.on('console', lambda m: logs.append((m.type,m.text)))
    pg.on('pageerror', lambda e: logs.append(('pageerror',str(e))))
    pg.goto(Y, wait_until='load'); pg.wait_for_timeout(1800)
    print('fresh total:', pg.inner_text('#statTotal'), '| photos:', pg.inner_text('#photoOnly'))
    shot(pg,'01-목록.png')
    # 2026 펼친 기록 자세히
    pg.click('.yr.open .it >> nth=0'); pg.wait_for_timeout(600)
    shot(pg,'02-상세.png')
    pg.click('#detailSheet .xbtn'); pg.wait_for_timeout(300)
    # 새 기록 판
    pg.click('#btnNew'); pg.wait_for_timeout(500)
    shot(pg,'03-새기록.png')
    pg.click('#editSheet .iconbox'); pg.wait_for_timeout(300)
    # 사진 붙일 기록 고르기
    pg.click('#btnPickPhoto'); pg.wait_for_timeout(500)
    shot(pg,'04-사진붙일-기록고르기.png')
    pg.click('#pickSheet .iconbox'); pg.wait_for_timeout(300)
    # 설치 카드 확대
    el=pg.query_selector('#installCard')
    el.screenshot(path=os.path.join(OUT,'05-설치안내.png')); print('shot install card')
    print('doc height:', pg.evaluate('document.body.scrollHeight'))
    print('errors:', [t for t,m in logs if t in ('error','pageerror')])
    b.close()
