#!/usr/bin/env python3
"""index.html → offline.html (파일 하나로 인터넷 없이 실행되는 판).

2026-12-04 밤 다시 만듦 — 오프라인 판이 옛 스냅숏이라 새 폭죽(FW_STYLES C·D·E)이
빠져 있었다. 이제는 index.html을 그때그때 변환해 만든다.

바뀌는 것
  1) <title>경품 추첨기 (오프라인)</title> + 안내 주석
  2) manifest·apple-touch-icon 링크 제거 (파일 하나로 들고 다니므로)
  3) <body> 바로 뒤에 window.__NO_SW__ = true; window.__OFFLINE_FILE__ = true;
그 밖의 CSS·스크립트는 index.html과 100% 같다.
"""
import re, pathlib, sys

d = pathlib.Path(__file__).parent
src = (d / "index.html").read_text(encoding="utf-8")
out = src

out = out.replace("<title>경품 추첨기</title>",
                  "<title>경품 추첨기 (오프라인)</title>\n"
                  "<!-- 이 파일 하나로 인터넷 없이 실행됩니다. 서버·설치가 필요 없습니다. -->", 1)
out = re.sub(r'\n<link rel="manifest"[^>]*>', '', out, count=1)
out = re.sub(r'\n<link rel="apple-touch-icon"[^>]*>', '', out, count=1)
out = out.replace("<body>\n",
                  "<body>\n<script>window.__NO_SW__ = true; window.__OFFLINE_FILE__ = true;</script>\n", 1)

assert "__NO_SW__" in out
assert '<link rel="manifest"' not in out
assert "FW_PICK" in out
(d / "offline.html").write_text(out, encoding="utf-8")

dst = pathlib.Path("/workspace/downloads/비너스-경품추첨기-오프라인.html")
dst.write_text(out, encoding="utf-8")
print("offline.html", len(out.encode()), "bytes →", dst)
