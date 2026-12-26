# -*- coding: utf-8 -*-
"""data/church-history.json → seed-church-history.js (옛 도구)
   앱은 인터넷 없이도 열려야 해서 JSON 을 그대로 자바스크립트에 실어 둔다.
   2026-12-27부터 기준 원본은 work/gvch-home-bg/about.html —
   python3 work/Church/tools/sync-about-to-apps.py 를 쓴다(연혁·세례 명단·교역자 목록을 함께 만든다)."""
import json, os

base = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(base, "..", "data", "church-history.json")
dst = os.path.join(base, "..", "seed-church-history.js")
d = json.load(open(src, encoding="utf-8"))
body = json.dumps(d, ensure_ascii=False, indent=1)
head = ("/* 교회연혁 자료 (data/church-history.json 을 그대로 실은 것)\n"
        "   앱은 인터넷이 없어도 열려야 해서 JSON 대신 이 파일로 함께 싣는다.\n"
        "   자료를 고칠 때는 data/church-history.json 과 이 파일을 함께 새로 만든다\n"
        "   (python3 _시안/build-history.py → python3 _시안/make-seed.py). */\n")
open(dst, "w", encoding="utf-8").write(head +
    "window.SEED_CHURCH_HISTORY_V='20261207b';\nwindow.SEED_CHURCH_HISTORY=" + body + ";\n")
print("wrote", dst, os.path.getsize(dst), "bytes;", len(d["items"]), "items")
