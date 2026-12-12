# -*- coding: utf-8 -*-
"""실제 미니앱과 같은 길(window.initialData + api/state 막힘)로도 화면이 서는지 확인."""
import os, sys, json, threading, time, shutil, urllib.request
APP='/workspace/work/Church/history-app'; OUT='/workspace/work/Church/연혁앱-시안'
DATA=os.path.join(OUT,'_demo-data2')
if os.path.exists(DATA): shutil.rmtree(DATA)
os.environ['DATA_DIR']=DATA
sys.path.insert(0,APP); import app as srv
threading.Thread(target=lambda: srv.app.run(host='127.0.0.1',port=8781,threaded=True),daemon=True).start()
time.sleep(1)
boot=json.loads(urllib.request.urlopen('http://127.0.0.1:8781/api/load').read())
print('load keys', list(boot), 'items', len(boot['items']))
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)
    pg=ctx.new_page()
    pg.add_init_script("window.initialData=%s;" % json.dumps(boot, ensure_ascii=False))
    pg.route("**/api/state", lambda r: r.abort())
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:8781/',wait_until='networkidle'); pg.wait_for_timeout(1000)
    print('items render', pg.evaluate("document.querySelectorAll('.it').length"))
    print('years', pg.evaluate("document.querySelectorAll('.yr').length"))
    print('open', pg.evaluate("[...document.querySelectorAll('.yr.open')].map(e=>e.dataset.year)"))
    print('stats', pg.evaluate("document.getElementById('statTotal').textContent"))
    print('errors', errs)
    b.close()
shutil.rmtree(DATA, ignore_errors=True)
