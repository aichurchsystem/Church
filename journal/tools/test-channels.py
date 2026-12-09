"""에스더 보고 — 「채널 관리」 화면 검증 (2026-12-05)
   실행: cd work/Church/journal && python3 tools/test-channels.py
   390×844(갤럭시 폰)에서 오늘·지난 날·12편 많은 날을 열어 보고, 캡처를 남긴다.

   검사하는 것
   · 보고 화면에 채널 관리 세 줄(① 홈페이지 ② 유튜브 16:9 ③ 쇼츠·광고)이 그려진다
   · 숫자 네 칸이 자료와 같은 수다
   · 날짜를 바꾸면 채널 목록도 함께 바뀐다
   · 줄 접기·더 보기가 동작한다
   · 390px 가로 넘침 0, JS 오류·4xx 0
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import testserver
from playwright.sync_api import sync_playwright

SHOTS = '/workspace/shots/channels'
os.makedirs(SHOTS, exist_ok=True)
DATA = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'report', 'data')
errs = []


def over(pg):
    return pg.evaluate("""() => {
        const w = window.innerWidth;
        return {doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                wide: [...document.querySelectorAll('#sc-report *')]
                  .filter(e => e.getBoundingClientRect().right > w + 1)
                  .slice(0, 6).map(e => (e.className||e.tagName)+'')};
    }""")


def kpis(pg):
    return pg.evaluate("""() => [...document.querySelectorAll('.rpc-kpi')].map(k => ({
        label: k.querySelector('i').textContent.trim(),
        num: k.querySelector('b').textContent.trim(),
        sub: k.querySelector('span').textContent.trim()}))""")


def main():
    base = testserver.serve()
    url = base + '/journal/'
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(('pageerror', str(e)[:220])))
        pg.on('console', lambda m: errs.append(('console', m.text[:160])) if m.type == 'error' else None)
        pg.on('response', lambda r: errs.append(('http', r.status, r.url[-70:])) if r.status >= 400 else None)

        pg.goto(url, wait_until='load')
        pg.wait_for_function('window.__mjBooted===true', timeout=30000)
        pg.wait_for_timeout(700)
        pg.click('#sc-cover [data-action="enter"]')
        pg.wait_for_function("() => document.getElementById('sc-home').classList.contains('on')", timeout=10000)
        pg.wait_for_timeout(500)

        pg.evaluate("() => App.go('report')")
        pg.wait_for_function("() => document.querySelector('#sc-report .rpc')", timeout=20000)
        pg.wait_for_timeout(1200)

        date = pg.evaluate("() => window.RP && RP.date")
        print('보고 화면 날짜:', date)
        print('숫자 칸:', kpis(pg))
        print('가로 넘침(오늘):', over(pg))
        pg.screenshot(path=os.path.join(SHOTS, '01-오늘-전체.png'))

        # 채널 관리 부분만
        pg.evaluate("() => document.querySelector('#sc-report .rpc').scrollIntoView({block:'start'})")
        pg.wait_for_timeout(300)
        el = pg.query_selector('#sc-report .rpc')
        el.screenshot(path=os.path.join(SHOTS, '02-오늘-채널관리.png'))
        h = pg.evaluate("() => Math.round(document.querySelector('#sc-report .rpc').getBoundingClientRect().height)")
        print('채널 관리 높이(오늘):', h, 'px')

        # 유튜브 줄 '더 보기' 눌러 전체 5편
        more = pg.query_selector('#sc-report .rpc-g.g-yt .rpc-more')
        if more:
            more.click()
            pg.wait_for_timeout(300)
        pg.query_selector('#sc-report .rpc').screenshot(path=os.path.join(SHOTS, '03-오늘-유튜브-펼침.png'))
        print('유튜브 항목 수(펼친 뒤):',
              pg.evaluate("() => document.querySelectorAll('#sc-report .rpc-g.g-yt .rpc-it').length"))

        # 12-03 — 16:9 12편이 있는 날
        pg.evaluate("() => window.RP && App.ACT['rp-date']({dataset:{date:'2026-12-03'}})")
        pg.wait_for_timeout(1500)
        print('날짜 바꾼 뒤:', pg.evaluate("() => RP.date"), kpis(pg))
        print('가로 넘침(12-03):', over(pg))
        pg.query_selector('#sc-report .rpc').screenshot(path=os.path.join(SHOTS, '04-1203-채널관리.png'))
        m2 = pg.query_selector('#sc-report .rpc-g.g-yt .rpc-more')
        if m2:
            print('더 보기 단추:', m2.text_content().strip())
            m2.click()
            pg.wait_for_timeout(400)
            print('유튜브 항목 수(12편 펼침):',
                  pg.evaluate("() => document.querySelectorAll('#sc-report .rpc-g.g-yt .rpc-it').length"))
            pg.query_selector('#sc-report .rpc').screenshot(path=os.path.join(SHOTS, '05-1203-유튜브-12편.png'))

        # 12-04 — 보고 목록이 있는 날(채널은 첫 화면에 보이는지)
        pg.evaluate("() => window.RP && App.ACT['rp-date']({dataset:{date:'2026-12-04'}})")
        pg.wait_for_timeout(1500)
        print('날짜 바꾼 뒤:', pg.evaluate("() => RP.date"), kpis(pg))
        pg.screenshot(path=os.path.join(SHOTS, '06-1204-전체.png'))
        top = pg.evaluate("() => Math.round(document.querySelector('#sc-report .rpc').getBoundingClientRect().top)")
        print('12-04 채널 관리가 첫 화면에서 시작하는 높이:', top, 'px (화면 높이 844)')

        # 줄 접기
        pg.evaluate("() => { const b=document.querySelector('#sc-report .rpc-g.g-yt .rpc-gh'); b && b.click() }")
        pg.wait_for_timeout(300)
        print('접은 뒤 유튜브 항목 수:',
              pg.evaluate("() => document.querySelectorAll('#sc-report .rpc-g.g-yt .rpc-it').length"))
        pg.evaluate("() => { const b=document.querySelector('#sc-report .rpc-g.g-yt .rpc-gh'); b && b.click() }")
        pg.wait_for_timeout(200)

        # 60초 초과·광고 집행 표시가 되는지 (자료를 잠깐 바꿔 그려만 본다 — 파일은 건드리지 않음)
        pg.evaluate("""() => {
          const ch = RP.data.channels;
          ch.shorts[0].len = '1:12';
          ch.ads.push({t:'09:30', title:'유튜브 광고 집행 중 — 청소년 나라 4편', note:'예산 3만원 · 12/5~12/7', state:'집행'});
          renderReport();
        }""")
        pg.wait_for_timeout(400)
        print('60초 초과 표시:', pg.evaluate("() => document.querySelectorAll('#sc-report .rpc-60').length > 0"))
        print('쇼츠 칸 문구:', pg.evaluate("() => document.querySelectorAll('.rpc-kpi')[2].querySelector('span').textContent"))
        print('광고 줄:', pg.evaluate("() => { const w=[...document.querySelectorAll('#sc-report .rpc-sub')].find(e=>e.textContent.indexOf('광고')>=0); return w? w.textContent.trim():'(없음)' }"))
        pg.query_selector('#sc-report .rpc-g.g-sa').screenshot(path=os.path.join(SHOTS, '07-60초초과-광고.png'))
        errors_after = list(errs)

        # 다른 화면이 그대로 열리는지
        for t in ['home', 'journal', 'schedule', 'workout']:
            pg.evaluate(f"() => App.go('{t}')")
            pg.wait_for_timeout(400)
            on = pg.evaluate(f"() => document.getElementById('sc-{t}').classList.contains('on')")
            print('화면', t, '열림', on)

        b.close()

    print('오류:', errs[:10] if errs else '없음')
    print('캡처:', sorted(os.listdir(SHOTS)))


main()
