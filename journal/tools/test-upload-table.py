"""메인 맨 위 「정기 업로드표」·「AI 설교 시리즈 목록」 검증 (2026-12-13)

  실행: python3 tools/test-upload-table.py [URL]
  · 390 · 360 · 768 · 1280 네 폭에서 홈을 열고
    - 표가 인사 띠 아래 · 목회다이어리 위, 시리즈 카드가 그 아래인지
    - 왼쪽(매일)·오른쪽(매주) 두 칸이 나란한지(칸 머리 2개, 항목 7개)
    - AI 시리즈 줄 4개 · 01편만 공개·링크, 02~04 예정
    - 글자가 잘리거나 칸 밖으로 넘치지 않는지(가로 넘침 0)
    - 콘솔·페이지 에러 0 (오늘 보고 일지 JSON 404 는 이 앱이 원래 내는 것 — 따로 센다)
  · 스크린샷 shots/upload-table-{폭}.png · shots/ai-series-{폭}.png
"""
import os, sys, threading, mimetypes, http.server, socketserver, urllib.parse, json

ROOT = '/workspace/work/Church'
SHOTS = '/workspace/shots'
os.makedirs(SHOTS, exist_ok=True)
# 오늘 보고 일지(report/data/오늘.json)는 07:00 보고 일지 작업이 만든다 — 없으면 앱이 404를 낸다(이번 변경과 무관)
IGNORE_404 = ('/report/data/',)


class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        u = urllib.parse.urlsplit(self.path)
        p = urllib.parse.unquote(u.path)
        fp = os.path.join(ROOT, p.lstrip('/'))
        if p.endswith('/') or os.path.isdir(fp):
            fp = os.path.join(fp, 'index.html')
        if not os.path.isfile(fp):
            self.send_error(404)
            return
        data = open(fp, 'rb').read()
        ctype = mimetypes.guess_type(fp)[0] or 'application/octet-stream'
        if fp.endswith('.js'):
            ctype = 'application/javascript; charset=utf-8'
        elif fp.endswith('.json'):
            ctype = 'application/json; charset=utf-8'
        elif fp.endswith('.html'):
            ctype = 'text/html; charset=utf-8'
        elif fp.endswith('.css'):
            ctype = 'text/css; charset=utf-8'
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *a):
        pass


CHECK = r"""() => {
  const q = s => document.querySelector(s);
  const box = el => { if(!el) return null; const r = el.getBoundingClientRect();
    return {x:Math.round(r.x), y:Math.round(r.y+scrollY), w:Math.round(r.width), h:Math.round(r.height)}; };
  const mau = q('#sc-home .mau');
  const mas = q('#sc-home .mas');
  const grid = [...document.querySelectorAll('#sc-home .mau-grid > *')];
  const mauBox = mau ? mau.getBoundingClientRect() : null;
  const cut = [], over = [];
  document.querySelectorAll('#sc-home .mau b, #sc-home .mau-t, #sc-home .mau-sum span, #sc-home .mau-foot').forEach(el => {
    if (el.scrollWidth > el.clientWidth + 1) cut.push((el.textContent||'').trim().slice(0,24));
  });
  document.querySelectorAll('#sc-home .mau *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (mauBox && r.width && r.right > mauBox.right + 1) over.push((el.textContent||'').trim().slice(0,20));
  });
  const masRows = [...document.querySelectorAll('#sc-home .mas-it')];
  return {
    hasMau: !!mau, hasMas: !!mas,
    hero: box(q('#sc-home .mnh')),
    mau: box(mau), mas: box(mas),
    cal: box(q('#sc-home .hm-cal')),
    report: box(q('#sc-home .mntiles .mtile-feature')),
    oldPanel: !!q('#sc-home .mtile-auto'),
    caps: grid.filter(el => el.classList.contains('mau-cap')).length,
    items: grid.filter(el => el.classList.contains('mau-it')).length,
    leftX: grid.filter(el => el.classList.contains('mau-it')).filter((el,i) => i % 2 === 0).map(el => Math.round(el.getBoundingClientRect().x)),
    rightX: grid.filter(el => el.classList.contains('mau-it')).filter((el,i) => i % 2 === 1).map(el => Math.round(el.getBoundingClientRect().x)),
    itemTimes: [...document.querySelectorAll('#sc-home .mau-it .mau-t')].map(el => el.textContent),
    itemNames: [...document.querySelectorAll('#sc-home .mau-it b')].map(el => el.textContent),
    cut, over,
    sum: (q('#sc-home .mau-sum')||{}).innerText || '',
    foot: (q('#sc-home .mau-foot')||{}).innerText || '',
    masRows: masRows.length,
    masSt: masRows.map(el => (el.querySelector('.mas-st')||{}).textContent),
    masMeta: masRows.map(el => (el.querySelector('.mas-meta')||{}).textContent),
    masLinks: masRows.map(el => { const a = el.querySelector('a.mas-go'); return a ? a.getAttribute('href') : ''; }),
    masCut: [...document.querySelectorAll('#sc-home .mas-l1 b')]
      .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => (el.textContent||'').trim().slice(0,20)),
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    vw: innerWidth
  };
}"""

errs, ignored = [], []
srv = socketserver.TCPServer(('127.0.0.1', 0), H)
srv.allow_reuse_address = True
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].startswith('http') else f'http://127.0.0.1:{port}/journal/'
print('URL', URL)

from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    for label, vp in (('390', {'width': 390, 'height': 844}),
                      ('360', {'width': 360, 'height': 780}),
                      ('768', {'width': 768, 'height': 1024}),
                      ('1280', {'width': 1280, 'height': 900})):
        b = pw.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
                                     '--single-process', '--no-zygote', '--disable-software-rasterizer'])
        ctx = b.new_context(viewport=vp, device_scale_factor=2)
        p = ctx.new_page()
        p.on('pageerror', lambda e: errs.append(f'{label} pageerror: {e}'))
        p.on('console', lambda m: errs.append(f'{label} console({m.type}): {m.text}')
             if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        p.on('response', lambda r: (ignored if any(x in r.url for x in IGNORE_404) else errs)
             .append(f'{label} HTTP {r.status} {r.url}') if r.status >= 400 else None)
        p.goto(URL, wait_until='networkidle', timeout=60000)
        p.wait_for_timeout(2200)
        p.evaluate("() => App.go('home')")
        p.wait_for_timeout(1800)
        r = p.evaluate(CHECK)
        print(f'== {label}', json.dumps({k: r[k] for k in
              ('hasMau', 'hasMas', 'hero', 'mau', 'mas', 'cal', 'caps', 'items',
               'leftX', 'rightX', 'itemTimes', 'cut', 'over', 'masRows', 'masSt',
               'masLinks', 'masCut', 'overflowX')}, ensure_ascii=False))
        print(f'   합계: {r["sum"]} | {r["foot"]}')
        p.screenshot(path=f'{SHOTS}/upload-table-{label}.png')
        for sel, name in (('#sc-home .mau', 'upload-table'), ('#sc-home .mas', 'ai-series')):
            el = p.query_selector(sel)
            if el:
                el.screenshot(path=f'{SHOTS}/{name}-{label}-card.png')
        if not r['hasMau']:
            errs.append(f'{label} 정기 업로드표가 없음')
        else:
            if r['hero'] and r['mau'] and not (r['mau']['y'] >= r['hero']['y'] + r['hero']['h'] - 2):
                errs.append(f'{label} 표가 인사 띠 아래가 아님')
            if r['caps'] != 2:
                errs.append(f'{label} 칸 머리 {r["caps"]}개')
            if r['items'] != 7:
                errs.append(f'{label} 항목 {r["items"]}개')
            if len(set(r['leftX'])) != 1 or len(set(r['rightX'])) != 1 or (r['leftX'] and r['rightX'] and r['leftX'][0] >= r['rightX'][0]):
                errs.append(f'{label} 두 칸이 나란하지 않음 {r["leftX"]} {r["rightX"]}')
            if r['cut']:
                errs.append(f'{label} 표 글자 잘림: {r["cut"]}')
            if r['over']:
                errs.append(f'{label} 표 칸 밖으로 넘침: {r["over"]}')
        if not r['hasMas']:
            errs.append(f'{label} AI 설교 시리즈 카드가 없음')
        else:
            if r['masRows'] != 4:
                errs.append(f'{label} 시리즈 줄 {r["masRows"]}개')
            if r['masSt'] != ['공개', '예정', '예정', '예정']:
                errs.append(f'{label} 시리즈 상태 {r["masSt"]}')
            if r['masLinks'][0] != 'https://youtu.be/kzjcVDYyIBQ' or any(r['masLinks'][1:]):
                errs.append(f'{label} 시리즈 링크 {r["masLinks"]}')
            if r['masCut']:
                errs.append(f'{label} 시리즈 제목 잘림 {r["masCut"]}')
            if r['mau'] and r['mas'] and not (r['mas']['y'] >= r['mau']['y'] + r['mau']['h'] - 2):
                errs.append(f'{label} 시리즈 카드가 표 아래가 아님')
            if r['cal'] and r['mas'] and not (r['cal']['y'] >= r['mas']['y'] + r['mas']['h'] - 2):
                errs.append(f'{label} 시리즈 카드가 달력 위가 아님')
        if r['oldPanel']:
            errs.append(f'{label} 옛 정기 업로드 판이 남아 있음')
        if r['overflowX'] > 0:
            errs.append(f'{label} 가로 넘침 {r["overflowX"]}px')
        b.close()

print('---')
print('무시한 404(오늘 보고 일지):', json.dumps(sorted(set(ignored)), ensure_ascii=False))
print('에러:', json.dumps(errs, ensure_ascii=False, indent=1) if errs else '0건')
sys.exit(1 if errs else 0)
