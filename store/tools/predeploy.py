#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""목회 스토어 — 배포 전 게이트 (2026-12-23)

한 번에 점검합니다:
  ① 누수: 공개 store/ 안에 유료 zip · 유료 index.json · 관리자 키 · 비밀번호 문자열이 없는지
  ② 링크: 모든 HTML 의 내부 상대 링크·자산이 실제 파일로 있는지
  ③ CSS 변수: 쓰는 var(--t-*) 가 어느 CSS 에서든 정의돼 있는지
  ④ 자리표시: '평점 준비 중' 같은 빈 자리표시가 남아 있지 않은지
  ⑤ 옛 경로·옛 문구: order.html·verify.html·@aimokhoetool·tel:이메일·시범 발급 등
  --live 를 주면 실제 서버도 확인합니다(관리자 입구 · 주문 조회 · 유료 zip 차단 · 무료 파일).

쓰는 법:
  python3 store/tools/predeploy.py                 # 정적 점검만
  STORE_ADMIN_PW='…' python3 store/tools/predeploy.py --live
  STORE_ADMIN_KEY_FILE=/workspace/private/store-admin-key.txt ... --live

비밀번호·서버 키는 이 파일에 적지 않습니다(환경변수 또는 저장소 밖 파일에서만 읽습니다).
결과는 projects/목회스토어/배포-로그.md 에 한 줄로 남기는 규칙입니다(README 참고).
"""
import argparse, json, os, re, sys, urllib.parse, urllib.request
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))
STORE = os.path.abspath(os.path.join(HERE, '..'))
EXEC = 'https://script.google.com/macros/s/AKfycbwwDuv6FR03aUWF9qBEfRSUnidnydrZHoNF0lobUxXw4JIfObZLTBjwfjWq08um0nApBQ/exec'
LIVE_BASE = 'https://aichurchsystem.github.io/Church/store/'
PAID_ZIPS = ['경품-추첨기.zip', '교회-인명부.zip', '노회-인명부.zip', '모자이크-플레이어.zip', '설교-노트.zip', '성경-1년-1독.zip', '성경-골든벨.zip']

fails, passes = [], []


def ok(name, cond, detail=''):
    (passes if cond else fails).append(name)
    print(('  ○ ' if cond else '  × ') + name + (' — ' + str(detail)[:200] if detail != '' else ''))


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        for k, v in attrs:
            if k in ('href', 'src') and v:
                self.links.append((tag, v))


def walk_store():
    for root, dirs, files in os.walk(STORE):
        rel = os.path.relpath(root, STORE)
        if any(p in rel.split(os.sep) for p in ['shots', 'downloads', 'banner-samples', 'design-books', 'shots-polish-20261217', 'shots-preview', 'shots-간편구매-20261222', 'shots-구매창-20261218', 'shots-구매창-2차-20261218', 'shots-다운로드', 'shots-모자이크-미리보기-20261219', 'shots-모자이크-배너-20261218', '_shots-이용방식-20261218', 'symbol-시안-20261222', 'assets_gold_backup_20261216']):
            dirs[:] = []
            continue
        for fn in files:
            yield os.path.join(root, fn), rel, fn


def check_static(args):
    print('① 누수 점검')
    zips = []
    for path, rel, fn in walk_store():
        if fn.lower().endswith('.zip'):
            zips.append(os.path.relpath(path, STORE))
    bad_zip = [z for z in zips if not z.replace('\\', '/').startswith('free/')]
    ok('free/ 밖의 zip 0개', not bad_zip, bad_zip)
    ok('download/files 폴더 없음', not os.path.exists(os.path.join(STORE, 'download', 'files')))
    old = [x for x in ['assets/download/교회-인명부-v28.zip', 'assets/download/교회-인명부-v26.zip'] if os.path.exists(os.path.join(STORE, x))]
    ok('assets/download 옛 사본(v28·v26) 없음', not old, old)

    keys = set()
    if args.admin_key_file and os.path.exists(args.admin_key_file):
        txt = open(args.admin_key_file, encoding='utf-8').read()
        keys |= set(re.findall(r'\b[0-9a-f]{32}\b', txt))
    hx = []
    pwleak = []
    secret = os.environ.get('STORE_ADMIN_PW', '')
    for path, rel, fn in walk_store():
        if not fn.endswith(('.js', '.html', '.json', '.css', '.xml', '.txt', '.md', '.py')):
            continue
        t = open(path, encoding='utf-8', errors='ignore').read()
        relp = os.path.relpath(path, STORE).replace('\\', '/')
        if '/tools/' in relp or relp.startswith('tools/'):
            continue  # 옛 빌드 도구(실행 안 함)는 이 점검에서 뺀다
        if (secret and secret in t) or re.search(r"(?<![A-Za-z_])(?:ADMIN_PW|INITIAL_PW|var PW)\s*=\s*['\"]", t):
            pwleak.append(relp)
        for k in keys:
            if k in t:
                hx.append(os.path.relpath(path, STORE))
    ok('공개 파일에 관리자 비밀번호 문자열 없음', not pwleak, pwleak)
    ok('공개 파일에 32자리 서버 키 없음', not hx, hx)

    print('② 내부 링크·자산')
    missing = []
    for path, rel, fn in walk_store():
        if not fn.endswith('.html'):
            continue
        p = Links()
        try:
            p.feed(open(path, encoding='utf-8', errors='ignore').read())
        except Exception:
            continue
        for tag, v in p.links:
            v0 = v.strip()
            if not v0 or v0.startswith(('#', 'http://', 'https://', 'mailto:', 'tel:', 'data:', 'javascript:', '//')):
                continue
            u = urllib.parse.unquote(v0.split('#')[0].split('?')[0])
            if not u:
                continue
            target = os.path.normpath(os.path.join(os.path.dirname(path), u))
            if not os.path.exists(target):
                missing.append(os.path.relpath(path, STORE) + ' → ' + v0)
    ok('깨진 내부 링크·자산 0개', not missing, missing[:8])

    print('③ CSS 변수')
    defined = set()
    used = set()
    for path, rel, fn in walk_store():
        if fn.endswith('.css') or fn.endswith('.html'):
            t = open(path, encoding='utf-8', errors='ignore').read()
            defined |= set(re.findall(r'(--[a-zA-Z0-9_-]+)\s*:', t))
            used |= set(re.findall(r'var\(\s*(--[a-zA-Z0-9_-]+)', t))
    unknown = sorted(u for u in used - defined if u.startswith('--t-'))
    ok('쓰는 --t-* 변수 모두 정의됨', not unknown, unknown[:12])

    print('④ 자리표시·옛 문구')
    ph, oldcopy = [], []
    pat_ph = ['평점 준비 중', '★★★★★', '준비 중 — 곧']
    pat_old = ['href="order.html"', 'href="verify.html"', 'aimokhoetool', 'tel:pjy', 'Church / 1004', '시범 발급', '신청 후 문자로 안내', 'download/files', "var(--t-card,"]
    for path, rel, fn in walk_store():
        if not fn.endswith(('.html', '.js', '.json')):
            continue
        t = open(path, encoding='utf-8', errors='ignore').read()
        for s in pat_ph:
            if s in t: ph.append(os.path.relpath(path, STORE) + ' · ' + s)
        for s in pat_old:
            if s in t: oldcopy.append(os.path.relpath(path, STORE) + ' · ' + s)
    ok('빈 자리표시 0건', not ph, ph[:8])
    ok('옛 경로·옛 문구 0건', not oldcopy, oldcopy[:8])

    sw = open(os.path.join(STORE, 'sw.js'), encoding='utf-8').read()
    ok('sw.js VERSION 있음', bool(re.search(r"VERSION\s*=\s*'store-v", sw)))


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def live_post(payload, timeout=150):
    """Apps Script 웹앱 POST — 302 Location 을 GET 으로 다시 불러 결과를 받습니다."""
    data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
    r = urllib.request.Request(EXEC, data=data, headers={'Content-Type': 'text/plain;charset=utf-8'})
    try:
        urllib.request.build_opener(_NoRedirect).open(r, timeout=timeout)
        return {}
    except urllib.error.HTTPError as e:
        loc = e.headers.get('Location')
    if not loc:
        return {}
    for _ in range(3):
        try:
            with urllib.request.urlopen(loc, timeout=timeout) as resp:
                return json.loads(resp.read().decode('utf-8'))
        except Exception:
            continue
    return {}


def http_code(url):
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            return r.status, len(r.read())
    except urllib.error.HTTPError as e:
        return e.code, 0
    except Exception:
        return 0, 0


def check_live(args):
    print('⑤ 실제 서버 (라이브)')
    pw = os.environ.get('STORE_ADMIN_PW', '')
    key = os.environ.get('STORE_ADMIN_KEY', '')
    if args.admin_key_file and os.path.exists(args.admin_key_file) and not key:
        m = re.search(r'관리자 키:\s*([0-9a-f]{32})', open(args.admin_key_file, encoding='utf-8').read())
        if m: key = m.group(1)

    ok('live: 유료 zip 7종 404', all(http_code(LIVE_BASE + 'download/files/' + urllib.parse.quote(z))[0] == 404 for z in PAID_ZIPS))
    ok('live: download/files/index.json 404', http_code(LIVE_BASE + 'download/files/index.json')[0] == 404)
    ok('live: 교회-인명부-v28.zip 404', http_code(LIVE_BASE + 'assets/download/' + urllib.parse.quote('교회-인명부-v28.zip'))[0] == 404)
    code, n = http_code(LIVE_BASE + 'free/' + urllib.parse.quote('성탄배너-4장.zip'))
    ok('live: 무료 나눔 zip 200', code == 200 and n > 100000, (code, n))
    ok('live: 유료방 페이지 200', http_code(LIVE_BASE + 'download/index.html')[0] == 200)

    if pw:
        r = live_post({'action': 'adminLogin', 'pw': pw})
        ok('live: adminLogin(마스터키) ok', r.get('ok') is True and bool(r.get('session')), {k: r.get(k) for k in ('ok', 'expiresSec')})
        if r.get('session'):
            r2 = live_post({'action': 'orderList', 'key': r['session']})
            ok('live: 세션으로 orderList ok', r2.get('ok') is True, r2.get('code'))
            r3 = live_post({'action': 'orderList', 'key': 'wrong-key'})
            ok('live: 틀린 키 auth 거절', r3.get('ok') is False and r3.get('code') == 'auth')
    else:
        print('  · STORE_ADMIN_PW 없음 → 관리자 입구 확인을 건너뜁니다')

    if key:
        r = live_post({'action': 'orderList', 'key': key})
        ok('live: 32자리 서버 키로 orderList ok', r.get('ok') is True, r.get('code'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--live', action='store_true')
    ap.add_argument('--admin-key-file', default='')
    args = ap.parse_args()
    check_static(args)
    if args.live:
        check_live(args)
    print('\n결과: 통과 %d · 실패 %d' % (len(passes), len(fails)))
    if fails:
        print('실패: ' + ' / '.join(fails))
    return 0 if not fails else 1


if __name__ == '__main__':
    sys.exit(main())
