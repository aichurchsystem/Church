import subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path('.').resolve(); OUT=ROOT/'shots-preview'; OUT.mkdir(exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8096'],cwd=str(ROOT),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1.2)
try:
    with sync_playwright() as p:
        b=p.chromium.launch()
        for name,vw,vh,dsf in [('pc',1440,1000,1),('m',390,844,2)]:
            ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=dsf); pg=ctx.new_page()
            errs=[]; pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
            pg.goto('http://127.0.0.1:8096/index.html',wait_until='load'); pg.wait_for_timeout(900)
            pg.evaluate("() => { const t=document.getElementById('mqTrack'); if(t){t.style.animation='none'; t.style.transform='none';} }")
            pg.wait_for_timeout(300)
            box=pg.locator('.pl-marquee').bounding_box()
            pg.screenshot(path=str(OUT/f'top-{name}.png'), clip={'x':0,'y':max(0,box['y']-56),'width':vw,'height':min(vh, box['height']+80)})
            print(name,'errors',errs[:2])
            ctx.close()
        b.close()
finally: srv.terminate()
