#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""설교 노트 문서 n-sn_heb01 을 「히브리서 강의」(cat:'heb') 에서
   「강해 설교 › 히브리서」(cat:'expo', sub:'히브리서') 로 옮긴다.  (2026-12-11 목사님 지시)

   앱(view-sermon-notes.js + journal-sync.js)이 쓰는 필드·해시 규칙을 그대로 따른다.
   · d  : 노트 JSON (JSON.stringify 와 같은 모양 — 구분자 없음, 유니코드 그대로)
   · h  : contentHash (updatedAt·blocksAt·syncedAt·_h 는 빼고 stable 문자열의 djb2→36진)
   · u  : 마지막으로 바뀐 때(밀리초). 서버가 이 기기 사본보다 새것이면 앱이 내려받는다.
   원문은 고치기 전에 backups/ 에 그대로 남긴다.

   사용: python3 move_heb_note.py           (고치기만 하고 되읽어 확인)
        python3 move_heb_note.py --dry     (읽기만)
"""
import json, os, sys, time, datetime, importlib.util, urllib.parse

SNSRC = '/workspace/work/대림절-설교/_upload/sn.py'
DOC = 'n-sn_heb01'
HERE = os.path.dirname(os.path.abspath(__file__))
BK = '/workspace/work/설교노트-백업'

spec = importlib.util.spec_from_file_location('sn', SNSRC)
sn = importlib.util.module_from_spec(spec); spec.loader.exec_module(sn)

def get_full(doc):
    return sn.get_doc(sn.SUB + '/' + urllib.parse.quote(doc))

def now_iso():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')

def main(dry=False):
    g = get_full(DOC)
    f = g.get('fields', {})
    old = json.loads(sn.dec(f.get('d')) or '{}')
    old_h = sn.dec(f.get('h')); old_u = sn.dec(f.get('u')); old_dev = sn.dec(f.get('dev'))
    print('지금 — cat:%r sub:%r title:%r h:%s u:%s dev:%s' % (old.get('cat'), old.get('sub'), old.get('title'), old_h, old_u, old_dev))

    os.makedirs(BK, exist_ok=True)
    stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    path = os.path.join(BK, '%s-before-%s.json' % (DOC, stamp))
    with open(path, 'w', encoding='utf-8') as fp:
        json.dump({'doc': DOC, 'fields': {k: sn.dec(v) for k, v in f.items()}, 'note': old}, fp, ensure_ascii=False, indent=1)
    print('고치기 전 원문 저장:', path)

    if old.get('cat') == 'expo' and old.get('sub') == '히브리서':
        print('이미 expo/히브리서 입니다. 그대로 둡니다.')
        return

    rec = dict(old)
    rec['cat'] = 'expo'
    rec['sub'] = '히브리서'
    if not rec.get('theme'):
        rec['theme'] = 'ext'
    rec['updatedAt'] = now_iso()

    h = sn.content_hash(rec, sn.NO_HASH)
    j = sn.js_json(rec)
    u = int(time.time() * 1000)
    print('바꾼 뒤 — cat:%r sub:%r h:%s u:%s bytes:%d' % (rec['cat'], rec['sub'], h, u, len(j.encode())))
    if dry:
        print('(--dry) 쓰지 않았습니다.')
        return

    fields = {'id': rec.get('id') or 'sn_heb01', 'k': 'n', 'h': h, 'u': u, 'd': j,
              'del': False, 'dev': 'es20261211hub', 'v': 1}
    sn.patch(sn.SUB + '/' + urllib.parse.quote(DOC), fields)
    print('PATCH 완료')

    g2 = get_full(DOC)
    f2 = g2.get('fields', {})
    back = json.loads(sn.dec(f2.get('d')) or '{}')
    bh = sn.dec(f2.get('h')); bu = sn.dec(f2.get('u')); bdev = sn.dec(f2.get('dev'))
    print('되읽음 — cat:%r sub:%r title:%r passage:%r status:%r' % (back.get('cat'), back.get('sub'), back.get('title'), back.get('passage'), back.get('status')))
    print('        h:%s (다시 계산한 해시와 같음: %s) u:%s dev:%s' % (bh, sn.content_hash(back, sn.NO_HASH) == bh, bu, bdev))
    print('        본문 길이: before %d / after %d · 같은가: %s' % (len(old.get('body') or ''), len(back.get('body') or ''), (old.get('body') or '') == (back.get('body') or '')))
    kept = ['title', 'big', 'key', 'fcf', 'christ', 'body', 'blocks']
    print('        보존 확인:', ', '.join('%s=%s' % (k, '같음' if old.get(k) == back.get(k) else '다름!') for k in kept if k in old))
    print('        바뀐 필드:', [k for k in set(list(old.keys()) + list(back.keys())) if old.get(k) != back.get(k)])

if __name__ == '__main__':
    main('--dry' in sys.argv[1:])
