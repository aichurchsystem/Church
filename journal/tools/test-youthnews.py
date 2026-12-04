"""「청소년 뉴스 활성화 방안」 리포트 화면 검증 — 2026-12-04
   실행: cd work/Church/journal && python3 tools/test-youthnews.py [URL]
   인자가 없으면 로컬 폴더를 띄워 390×844(폰)에서 검사한다.

   검사하는 것
   · 메인 아래 줄·보고 화면 위 줄에서 화면이 열린다
   · 원고 5편이 펼쳐지고, 글자 크기 바꾸기·복사 단추가 있다
   · 운영안 8갈래·재고 20편·결정 8건·남은 일 5건이 자료와 같은 수로 그려진다
   · 390px 가로 넘침 0, JS 오류·4xx 0
   · 다른 화면(홈·보고·목회다이어리·일지·스케줄·운동)이 그대로 열린다
   · 기존 localStorage 자료(일지·설교)가 손상되지 않는다
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import testserver
from playwright.sync_api import sync_playwright

SHOTS = '/workspace/shots'
os.makedirs(SHOTS, exist_ok=True)
ARG = sys.argv[1] if len(sys.argv) > 1 else ''
errs = []


def over(pg):
    return pg.evaluate("""() => ({
        doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        body: document.body.scrollWidth - document.documentElement.clientWidth,
        wide: [...document.querySelectorAll('#sc-youthnews *')]
            .filter(e => e.getBoundingClientRect().right > window.innerWidth + 1)
            .slice(0, 6).map(e => e.className || e.tagName)
    })""")


def main():
    base = ARG or testserver.serve()
    url = base + '/journal/' if not ARG else ARG
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(('pageerror', str(e)[:220])))
        pg.on('console', lambda m: errs.append(('console', m.text[:160])) if m.type == 'error' else None)
        pg.on('response', lambda r: errs.append(('http', r.status, r.url[-70:])) if r.status >= 400 else None)

        pg.goto(url, wait_until='load')
        pg.wait_for_function('window.__mjBooted===true', timeout=30000)
        pg.wait_for_timeout(900)
        # 표지 → 메인
        pg.click('#sc-cover [data-action="enter"]')
        pg.wait_for_function("() => document.getElementById('sc-home').classList.contains('on')", timeout=10000)
        pg.wait_for_timeout(700)

        # 기존 자료를 심어 두고, 이 화면을 다녀온 뒤에도 그대로인지 본다
        pg.evaluate("""() => {
          const D = App.D;
          D.journal.push({id:'yntest1', date:App.todayKey(), text:'기존 일지 보존 확인', scope:'church'});
          D.sermons.push({id:'yntest2', theme:'sun', date:'2026-12-06', title:'보존 확인 설교'});
          App.save();
        }""")

        # ① 메인 → 청소년 뉴스
        n_home = pg.evaluate('() => document.querySelectorAll(\'#sc-home [data-action="go-youthnews"]\').length')
        print('① 메인 입구:', n_home)
        pg.click('#sc-home [data-action="go-youthnews"]')
        pg.wait_for_function("() => document.getElementById('sc-youthnews').classList.contains('on')", timeout=10000)
        pg.wait_for_timeout(900)
        head = pg.evaluate("""() => {
          const el = document.getElementById('sc-youthnews');
          return {
            on: [...document.querySelectorAll('.screen.on')].map(s=>s.id),
            h2: (el.querySelector('.yn-hero h2')||{}).textContent||'',
            kpi: el.querySelectorAll('.yn-kpi').length,
            tabs: [...el.querySelectorAll('.yn-t')].map(b=>b.textContent.trim()),
            scripts: el.querySelectorAll('.yn-s').length,
            week: (el.querySelector('.yn-weekbar')||{}).textContent||'',
            foot: (el.querySelector('.yn-foot')||{}).textContent||''
          };
        }""")
        print('① 화면:', json.dumps(head, ensure_ascii=False))
        print('① 넘침:', json.dumps(over(pg), ensure_ascii=False))
        pg.screenshot(path=f'{SHOTS}/yn-1-list.png')

        # ② 1편 펼치기 · 글자 크기 · 복사 단추
        pg.click('#sc-youthnews .yn-s:nth-of-type(1) .yn-shead')
        pg.wait_for_timeout(500)
        s1 = pg.evaluate("""() => {
          const a = document.querySelector('#sc-youthnews .yn-s.on');
          const lines = [...a.querySelectorAll('.yn-line')];
          return {
            lines: lines.length,
            first: (lines[0]||{}).textContent||'',
            px: lines.length ? parseFloat(getComputedStyle(lines[0]).fontSize) : 0,
            lh: lines.length ? getComputedStyle(lines[0]).lineHeight : '',
            why: !!a.querySelector('.yn-why'),
            cards: a.querySelectorAll('.yn-cards li').length,
            desc: ((a.querySelector('.yn-desc')||{}).textContent||'').slice(0, 40),
            copy: a.querySelectorAll('[data-action="yn-copy"]').length,
            fs: !!a.querySelector('.yn-fs')
          };
        }""")
        print('② 1편:', json.dumps(s1, ensure_ascii=False))
        pg.wait_for_timeout(700)
        pg.screenshot(path=f'{SHOTS}/yn-2-script.png')
        pg.locator('#sc-youthnews .yn-s.on .yn-read').screenshot(path=f'{SHOTS}/yn-2a-read.png')

        pg.click('#sc-youthnews .yn-s.on .yn-fs')
        pg.wait_for_timeout(400)
        print('② 글자 크게:', pg.evaluate("""() => {
          const a = document.querySelector('#sc-youthnews .yn-s.on');
          const l = a.querySelector('.yn-line');
          return {lines:a.querySelectorAll('.yn-line').length,
                  px:parseFloat(getComputedStyle(l).fontSize),
                  label:(a.querySelector('.yn-fs')||{}).textContent||''};
        }"""))
        pg.screenshot(path=f'{SHOTS}/yn-2b-big.png')
        pg.click('#sc-youthnews .yn-s.on .yn-fs')   # 보통으로 되돌리기
        pg.wait_for_timeout(300)

        # ③ 운영안
        pg.click('#sc-youthnews .yn-t[data-tab="plan"]')
        pg.wait_for_timeout(500)
        plan = pg.evaluate("""() => {
          const el = document.getElementById('sc-youthnews');
          return {secs: el.querySelectorAll('.yn-sec').length,
                  open: el.querySelectorAll('.yn-sec.on').length,
                  secTitles: [...el.querySelectorAll('.yn-sech span')].map(s=>s.textContent.trim()).slice(0,3),
                  pt: (el.querySelector('.yn-open .yn-oh em')||{}).textContent||'',
                  rows: el.querySelectorAll('.yn-tr').length,
                  lists: el.querySelectorAll('.yn-list li').length};
        }""")
        print('③ 운영안:', json.dumps(plan, ensure_ascii=False))
        print('③ 넘침:', json.dumps(over(pg), ensure_ascii=False))
        pg.screenshot(path=f'{SHOTS}/yn-3-plan.png')

        pg.click('#sc-youthnews .yn-sec:nth-of-type(3) .yn-sech')
        pg.wait_for_timeout(400)
        pg.click('#sc-youthnews .yn-sech[data-action="yn-stock"]')
        pg.wait_for_timeout(500)
        print('③ 재고:', pg.evaluate("""() => {
          const el = document.getElementById('sc-youthnews');
          return {stk: el.querySelectorAll('.yn-stk').length,
                  first: (el.querySelector('.yn-stk')||{}).textContent||''};
        }"""))
        pg.screenshot(path=f'{SHOTS}/yn-4-stock.png')

        # ④ 정할 것·할 일
        pg.click('#sc-youthnews .yn-t[data-tab="todo"]')
        pg.wait_for_timeout(500)
        todo = pg.evaluate("""() => {
          const el = document.getElementById('sc-youthnews');
          return {dec: el.querySelectorAll('.yn-dec').length,
                  opts: el.querySelectorAll('.yn-opts span').length,
                  rec: el.querySelectorAll('.yn-rec').length,
                  pend: el.querySelectorAll('.yn-pend').length,
                  done: el.querySelectorAll('.yn-done').length,
                  ownerEs: el.querySelectorAll('.yn-ph i.me').length};
        }""")
        print('④ 정할 것:', json.dumps(todo, ensure_ascii=False))
        print('④ 넘침:', json.dumps(over(pg), ensure_ascii=False))
        pg.screenshot(path=f'{SHOTS}/yn-5-todo.png', full_page=True)

        # ⑤ 다른 화면이 그대로인지 (탭 이동)
        for tid in ['home', 'calendar', 'journal', 'schedule', 'counsel', 'sermons', 'vehicle', 'food', 'report', 'workout']:
            pg.evaluate("""(t) => {
              const b=document.querySelector('#tabs .tab[data-tab="'+t+'"]');
              if(b)b.click();
            }""", tid)
            pg.wait_for_timeout(420)
            st = pg.evaluate("""(t) => {
              const el = document.getElementById('sc-'+t);
              return {t:t, on:!!el && el.classList.contains('on'),
                      len:(el||{innerHTML:''}).innerHTML.length,
                      bg: getComputedStyle(document.body).backgroundColor,
                      reportLink: t!=='report' ? null : !!document.querySelector('#sc-report [data-action=\\"go-youthnews\\"]')};
            }""", tid)
            print('⑤ 탭:', json.dumps(st, ensure_ascii=False))
            if tid == 'home':
                pg.screenshot(path=f'{SHOTS}/yn-6-home.png')
            if tid == 'report':
                pg.screenshot(path=f'{SHOTS}/yn-6-report.png')

        # ⑥ 보고 화면 위 줄로도 열린다 + 자료 보존
        pg.click('#tabs .tab[data-tab="report"]')
        pg.wait_for_timeout(600)
        pg.click('#sc-report [data-action="go-youthnews"]')
        pg.wait_for_timeout(500)
        keep = pg.evaluate("""() => ({
          on: [...document.querySelectorAll('.screen.on')].map(s=>s.id),
          journal: (App.D.journal||[]).filter(j=>j.id==='yntest1').length,
          sermon: (App.D.sermons||[]).filter(s=>s.id==='yntest2').length,
          stored: !!localStorage.getItem('mj.yn.plan'),
          storedKpi: ((JSON.parse(localStorage.getItem('mj.yn.plan')||'{}').kpi)||[]).length
        })""")
        print('⑥ 보고 입구·보존:', json.dumps(keep, ensure_ascii=False))

        # ⑦ 주소로 바로 열기
        pg2 = ctx.new_page()
        pg2.on('pageerror', lambda e: errs.append(('pageerror2', str(e)[:200])))
        pg2.goto(url.rstrip('/') + '/?tab=youthnews', wait_until='load')
        pg2.wait_for_timeout(1600)
        print('⑦ ?tab=youthnews:', pg2.evaluate("""() => ({
          on: [...document.querySelectorAll('.screen.on')].map(s=>s.id),
          h2: ((document.querySelector('#sc-youthnews .yn-hero h2')||{}).textContent)||''
        })"""))
        pg2.wait_for_function("() => window.__mjBooted===true", timeout=20000)

        # ⑧ 큰 화면(1280)에서도 깨지지 않는지
        ctx2 = b.new_context(viewport={'width': 1280, 'height': 900})
        pg3 = ctx2.new_page()
        pg3.on('pageerror', lambda e: errs.append(('pageerror3', str(e)[:200])))
        pg3.goto(url.rstrip('/') + '/?tab=youthnews', wait_until='load')
        pg3.wait_for_function('window.__mjBooted===true', timeout=25000)
        pg3.wait_for_timeout(1200)
        print('⑧ 1280:', pg3.evaluate("""() => ({
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          kpi: document.querySelectorAll('#sc-youthnews .yn-kpi').length,
          kpiRow: getComputedStyle(document.querySelector('#sc-youthnews .yn-kpis')).display
        })"""))
        pg3.click('#sc-youthnews .yn-s .yn-shead')
        pg3.wait_for_timeout(600)
        pg3.screenshot(path=f'{SHOTS}/yn-7-wide.png')

        b.close()
    print('오류:', json.dumps(errs, ensure_ascii=False))


if __name__ == '__main__':
    main()
