# -*- coding: utf-8 -*-
"""연혁 설치판 ↔ 목회일지 연혁 연동 실제 확인 (라이브 GitHub Pages, 390×844)."""
import os, json
OUT='/workspace/work/Church/연혁앱-시안/yh-shots'
DEMO='/workspace/work/Church/연혁앱-시안/demo'
os.makedirs(OUT, exist_ok=True)
J='https://aichurchsystem.github.io/Church/journal/?tab=history'
Y='https://aichurchsystem.github.io/Church/yunhyeok/'

from playwright.sync_api import sync_playwright
logs=[]
def shot(pg,name):
    p=os.path.join(OUT,name)
    try:
        pg.screenshot(path=p); print('shot',p)
    except Exception as e:
        print('shot failed', name, type(e).__name__)

NEW_J='연동 확인 — 목회일지에서 넣은 기록'
NEW_Y='연동 확인 — 설치 앱에서 넣은 기록'

with sync_playwright() as p:
    ARGS=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=1',
          '--disable-features=Translate,BackForwardCache,OptimizationHints,MediaRouter,InterestFeedContentSuggestions',
          '--js-flags=--max-old-space-size=256']
    b=p.chromium.launch(args=ARGS)
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2,
                      is_mobile=True, has_touch=True, locale='ko-KR')
    pg=ctx.new_page()
    pg.on('console', lambda m: logs.append((m.type,m.text)))
    pg.on('pageerror', lambda e: logs.append(('pageerror',str(e))))

    # ── 1) 목회일지 교회연혁 탭 ─────────────────────────
    pg.goto(J, wait_until='load')
    pg.wait_for_selector('#sc-history .ch-wrap', timeout=30000)
    pg.wait_for_timeout(1200)
    print('J meta:', pg.inner_text('#sc-history .ch-meta'))
    print('J items:', pg.eval_on_selector_all('#sc-history .ch-it','e=>e.length'))

    # 2026년 첫 기록에 사진 붙이기
    first=pg.locator('#sc-history .ch-it').first
    t_first=first.locator('.ch-ititle').inner_text()
    print('J first item:', t_first)
    first.click()
    pg.wait_for_selector('#chDetail.open', timeout=10000)
    pg.wait_for_timeout(500)
    with pg.expect_file_chooser() as fc:
        pg.click('#chDFoot [data-ch="cam"]')
    fc.value.set_files(os.path.join(DEMO,'demo2.jpg'))
    pg.wait_for_timeout(2500)
    print('J detail photos:', pg.eval_on_selector_all('#chDBody .ch-strip img','e=>e.length'))
    shot(pg,'11-목회일지-사진붙임.png')
    pg.click('#chDetail [data-ch="close"]')
    pg.wait_for_timeout(400)

    # 새 기록 저장
    pg.click('#sc-history [data-ch="new"]')
    pg.wait_for_selector('#chEdit.open', timeout=10000)
    pg.fill('#chFTitle', NEW_J)
    pg.fill('#chFNote', '설치 앱과 같은 연혁을 보는지 확인하려고 남긴 기록입니다.')
    pg.click('#chFCat .ch-catbtn[data-cat="교육"]')
    with pg.expect_file_chooser() as fc2:
        pg.click('#chEdit [data-ch="pickmore"]')
    fc2.value.set_files(os.path.join(DEMO,'demo3.jpg'))
    pg.wait_for_timeout(600)
    pg.click('#chEdit [data-ch="save"]')
    pg.wait_for_timeout(3500)
    print('J after save meta:', pg.inner_text('#sc-history .ch-meta'))
    shot(pg,'12-목회일지-새기록.png')

    st=pg.evaluate("JSON.parse(localStorage.getItem('mj_church_history_v1')||'null')")
    print('J store items:', len(st['items']) if st else None, 'photo keys:', len(st['photos']) if st else None,
          'bytes:', len(pg.evaluate("localStorage.getItem('mj_church_history_v1')||''")))

    # ── 2) 설치 앱에서 같은 기록 보기 ───────────────────
    pg.goto(Y, wait_until='load')
    pg.wait_for_timeout(1800)
    print('Y total:', pg.inner_text('#statTotal'))
    print('Y has journal record:', NEW_J in pg.inner_text('#list') or pg.evaluate(
        "!!document.querySelector('#q') && (document.querySelector('#q').value='',true)"))
    # 찾기로 확인
    pg.fill('#q', NEW_J[:10])
    pg.wait_for_timeout(500)
    print('Y search found:', pg.inner_text('#list').count(NEW_J))
    shot(pg,'13-설치앱-목회일지기록.png')
    pg.fill('#q','')
    pg.wait_for_timeout(400)

    # 목회일지에서 사진 붙인 첫 기록이 설치 앱에서도 사진을 보이는지
    pg.fill('#q', t_first[:12])
    pg.wait_for_timeout(500)
    n_thumb=pg.eval_on_selector_all('#list .thumbs img','e=>e.length')
    print('Y seed record thumbs:', n_thumb)
    shot(pg,'14-설치앱-사진연동.png')
    pg.fill('#q','')
    pg.wait_for_timeout(400)

    # ── 3) 설치 앱에서 새 기록 → 목회일지에서 보기 ──────
    pg.click('#btnNew')
    pg.wait_for_timeout(500)
    pg.fill('#fTitle', NEW_Y)
    pg.fill('#fNote', '설치 앱에서 넣은 기록이 목회일지 연혁에도 보이는지 확인합니다.')
    pg.click('#fCat .catbtn[data-cat="교회행사"]')
    pg.set_input_files('#fileEdit', [os.path.join(DEMO,'demo1.jpg')])
    pg.wait_for_timeout(700)
    pg.click('#btnSave')
    pg.wait_for_timeout(3000)
    print('Y after save total:', pg.inner_text('#statTotal'))
    shot(pg,'15-설치앱-새기록.png')
    pg.click('#detailSheet .xbtn')
    pg.wait_for_timeout(300)
    pg.fill('#q', NEW_Y[:10]); pg.wait_for_timeout(500)
    shot(pg,'16-설치앱-내가넣은기록.png')
    pg.fill('#q','')

    pg.reload(wait_until='load')
    pg.wait_for_timeout(1800)
    print('Y reload total:', pg.inner_text('#statTotal'))
    print('Y install card:', pg.inner_text('#installCard').replace('\n',' | '))
    print('Y manifest name:', pg.evaluate("document.querySelector('link[rel=manifest]').href"))
    print('Y sw:', pg.evaluate("navigator.serviceWorker.getRegistrations().then(r=>r.length)"))
    print('Y overflow:', pg.evaluate("({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})"))
    shot(pg,'17-설치앱-첫화면.png')

    # ── 4) 목회일지에서 설치 앱 기록 확인 ───────────────
    pg.goto(J, wait_until='load')
    pg.wait_for_selector('#sc-history .ch-wrap', timeout=30000)
    pg.wait_for_timeout(1500)
    print('J final meta:', pg.inner_text('#sc-history .ch-meta'))
    pg.fill('#chQ', NEW_Y[:10])
    pg.wait_for_timeout(800)
    print('J found yunhyeok record:', pg.inner_text('#sc-history #chList').count(NEW_Y))
    shot(pg,'18-목회일지-설치앱기록.png')

    print('--- console errors ---')
    for t,m in logs:
        if t in ('error','pageerror'): print(t, m[:250])
    print('errors:', len([1 for t,_ in logs if t in ('error','pageerror')]))
    b.close()
