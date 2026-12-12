"""배포된 목회일지(GitHub Pages)에서 두 카드가 실제로 뜨는지 확인 (2026-12-13)
   실행: python3 tools/test-live-upload-table.py
   · https://aichurchsystem.github.io/Church/journal/ 을 390·768 폭으로 열어
     정기 업로드표(칸 2·항목 7)·AI 설교 시리즈(줄 4)를 확인하고 스크린샷을 남긴다.
"""
import json
from playwright.sync_api import sync_playwright

URL = 'https://aichurchsystem.github.io/Church/journal/'
SHOTS = '/workspace/shots'
errs = []
with sync_playwright() as pw:
    for label, vp in (('390', {'width': 390, 'height': 844}), ('768', {'width': 768, 'height': 1024})):
        b = pw.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
                                     '--single-process', '--no-zygote', '--disable-software-rasterizer'])
        ctx = b.new_context(viewport=vp, device_scale_factor=2)
        p = ctx.new_page()
        p.on('pageerror', lambda e: errs.append(f'{label} pageerror {e}'))
        p.on('response', lambda r: errs.append(f'{label} {r.status} {r.url}')
             if r.status >= 400 and '/report/data/' not in r.url else None)
        p.goto(URL, wait_until='networkidle', timeout=60000)
        p.wait_for_timeout(2600)
        p.evaluate("() => App.go('home')")
        p.wait_for_timeout(2200)
        r = p.evaluate("""() => ({
          ver: (document.querySelector('meta[name=app-version]')||{}).content,
          sw: (navigator.serviceWorker && navigator.serviceWorker.controller) ? '제어됨' : '없음',
          mau: !!document.querySelector('#sc-home .mau'),
          cap: [...document.querySelectorAll('#sc-home .mau-cap')].length,
          items: [...document.querySelectorAll('#sc-home .mau-it')].length,
          times: [...document.querySelectorAll('#sc-home .mau-it .mau-t')].map(e => e.textContent),
          mas: !!document.querySelector('#sc-home .mas'),
          rows: document.querySelectorAll('#sc-home .mas-it').length,
          st: [...document.querySelectorAll('#sc-home .mas .mas-st')].map(e => e.textContent),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
        })""")
        print(label, json.dumps(r, ensure_ascii=False))
        p.screenshot(path=f'{SHOTS}/live-home-{label}.png')
        for sel, name in (('#sc-home .mau', 'live-upload-table'), ('#sc-home .mas', 'live-ai-series')):
            el = p.query_selector(sel)
            if el:
                el.screenshot(path=f'{SHOTS}/{name}-{label}-card.png')
        if not (r['mau'] and r['cap'] == 2 and r['items'] == 7 and r['mas'] and r['rows'] == 4):
            errs.append(f'{label} 배포 화면에 카드가 덜 보임 {r}')
        if r['overflow'] > 0:
            errs.append(f'{label} 가로 넘침 {r["overflow"]}')
        ctx.close()
        b.close()
print('errs', json.dumps(errs, ensure_ascii=False) if errs else '0건')
