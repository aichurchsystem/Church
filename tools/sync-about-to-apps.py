# -*- coding: utf-8 -*-
"""글로벌비전교회 홈페이지 「소개」(about.html) → 교회 연혁 앱(yunhyeok)·목회일지(journal) 자료 맞추기

   기준 원본: work/gvch-home-bg/about.html  (탭 05 교회 연혁 · 06 학습·세례 명단 · 07 교역자 부임·사임)
   만드는 것 (두 앱에 똑같이 한 벌씩):
     · data/church-history.json    — 교회 연혁 140건 (about.html #history 그대로)
     · data/church-records.json    — 학습·세례 명단 8건 + 교역자 부임·사임 22건 (#baptism · #pastors 그대로)
     · seed-church-history.js      — 위 연혁 JSON 을 오프라인용으로 그대로 실은 것 (window.SEED_CHURCH_HISTORY)
     · seed-church-records.js      — 위 기록 JSON 을 오프라인용으로 그대로 실은 것 (window.SEED_CHURCH_RECORDS)

   원칙
     · 홈페이지의 날짜(dateLabel)·분류(category)·제목(title)·비고(note)를 한 글자도 바꾸지 않는다.
       날짜 문자열에서 정렬용 date(2011-07-17)만 기계적으로 뽑는다(기간 '7. 17~30'은 시작일).
     · 시드 ID 는 앱과 같은 셈법(날짜|제목 djb2 → base36)을 쓰고, 겹치는지 검사해 알린다.
       → 앱이 사진·기록 자리를 만들 때와 같은 규칙(날짜|제목 해시).
     · 앱의 사용자 기록(localStorage 'mj_church_history_v1')·사진은 건드리지 않는다.
       시드(원본)만 새로 쓴다. 제목이 바뀐 연혁 항목은 시드 ID 가 바뀌므로 몇 건인지 알린다.

   쓰기:  python3 work/Church/tools/sync-about-to-apps.py
   보기만: python3 work/Church/tools/sync-about-to-apps.py --dry-run
   원본 바꿔 보기: --about <about.html 경로>
"""
import argparse
import html
import json
import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
CHURCH = os.path.dirname(BASE)                    # work/Church
WORK = os.path.dirname(CHURCH)                    # work
DEFAULT_ABOUT = os.path.join(WORK, "gvch-home-bg", "about.html")
APPS = [os.path.join(CHURCH, "yunhyeok"), os.path.join(CHURCH, "journal")]

SEED_VER = "20261227a"
GENERATED_AT = "2026-12-27"

HIST_CATS = ["선교", "교육", "교회행사", "교역자"]
BAP_TAGS = ["학습", "세례", "입교", "유아세례"]
PAS_TAGS = ["부임", "사임", "임직"]

GROUPS = [
    ("baptism", "학습·세례 명단", "연도·날짜별 — 학습·세례·입교·유아세례 받은 이들",
     "홈페이지 학습·세례 명단", BAP_TAGS),
    ("pastors", "교역자 부임·사임", "연도·날짜별 — 교역자 부임·사임·임직",
     "홈페이지 교역자 부임·사임", PAS_TAGS),
]


def clean_text(s):
    """태그를 걷어내고 엔티티를 풀되, 글이 바뀌지 않게 공백은 다듬지 않는다(양끝만)."""
    s = re.sub(r"<br\s*/?>", "\n", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    return s.strip()


def parse_date(label):
    """'1997. 3. 23' → 1997-03-23 · '2010. 10.' → 2010-10 · '2011. 7. 17~30' → 2011-07-17"""
    m = re.match(r"^\s*(\d{4})\.\s*(\d{1,2})\.(?:\s*(\d{1,2}))?", label)
    if not m:
        raise ValueError("날짜를 읽지 못했습니다: %r" % label)
    y, mo, d = int(m.group(1)), int(m.group(2)), m.group(3)
    if d:
        return "%04d-%02d-%02d" % (y, mo, int(d))
    return "%04d-%02d" % (y, mo)


def section(src, sid):
    m = re.search(r'<section[^>]*id="%s".*?</section>' % sid, src, re.S)
    if not m:
        raise ValueError("about.html 에 #%s 구역이 없습니다" % sid)
    return m.group(0)


def parse_items(sec, sid):
    """<li><span class="hd">날짜</span><span class="hc">분류</span><strong>제목</strong>[<p>비고</p>]</li>"""
    out = []
    for li in re.findall(r"<li>(.*?)</li>", sec, re.S):
        m = re.match(
            r'\s*<span class="hd">(.*?)</span>\s*<span class="hc">(.*?)</span>\s*<strong>(.*?)</strong>(.*)',
            li, re.S)
        if not m:
            raise ValueError("[%s] 항목 모양을 읽지 못했습니다: %r" % (sid, li[:120]))
        hd, hc, title, rest = m.groups()
        pm = re.search(r"<p>(.*?)</p>", rest, re.S)
        note = clean_text(pm.group(1)) if pm else ""
        date_label = clean_text(hd)
        category = clean_text(hc)
        title = clean_text(title)
        out.append({
            "dateLabel": date_label,
            "category": category,
            "title": title,
            "note": note,
        })
    return out


def to_item(x, source, tags=None):
    date = parse_date(x["dateLabel"])
    it = {
        "year": int(date[:4]),
        "date": date,
        "sort": date,
        "dateLabel": x["dateLabel"],
        "category": x["category"],
        "title": x["title"],
        "note": x["note"],
        "source": source,
    }
    if tags is not None:
        # 분류 글자('학습·세례·입교')를 '·' 로 갈라 태그로 쓴다 — 글자는 그대로 둔다
        it_tags = [t.strip() for t in x["category"].split("·") if t.strip()]
        it["tags"] = it_tags
    return it


def old_history_items():
    """지금 앱에 들어 있는 연혁(고치기 전). 시드 ID·날짜를 지키는 데만 쓴다."""
    p = os.path.join(APPS[0], "data", "church-history.json")
    try:
        return json.load(open(p, encoding="utf-8")).get("items", [])
    except Exception:  # noqa: BLE001
        return []


def build_payloads(about_path):
    src = open(about_path, encoding="utf-8").read()
    old = old_history_items()
    old_by_label = {(x.get("dateLabel"), x.get("title")): x for x in old}

    # 05 교회 연혁
    hist_raw = parse_items(section(src, "history"), "history")
    hist_items = [to_item(x, "홈페이지 연혁") for x in hist_raw]
    # 날짜 글자(dateLabel)와 제목이 그대로인 항목은 앱에 있던 정밀한 date(예: 2016-09-11)를 지킨다
    # → 날짜|제목 시드 ID 가 그대로 남아 붙여 둔 사진이 어긋나지 않는다.
    for it in hist_items:
        prev = old_by_label.get((it["dateLabel"], it["title"]))
        if prev and str(prev.get("date", "")).startswith(it["date"]):
            it["date"] = prev["date"]
            it["sort"] = prev.get("sort", prev["date"])
    cats = []
    for it in hist_items:
        if it["category"] not in cats:
            cats.append(it["category"])
    bad = [c for c in cats if c not in HIST_CATS]
    if bad:
        raise ValueError("연혁에 모르는 분류가 있습니다: %r" % bad)
    hist_json = {
        "church": "글로벌비전교회",
        "range": "%s ~ %s" % (hist_items[0]["date"], hist_items[-1]["date"]),
        "categories": HIST_CATS,
        "generatedAt": GENERATED_AT,
        "count": len(hist_items),
        "items": hist_items,
    }

    # 06 학습·세례 명단 · 07 교역자 부임·사임
    groups = {}
    for key, title, subtitle, source, tag_order in GROUPS:
        raw = parse_items(section(src, key), key)
        items = [to_item(x, source, tags=True) for x in raw]
        # 알려진 태그만 남기고, 묶음 안 태그 순서를 tag_order 로 통일
        for it in items:
            unknown = [t for t in it["tags"] if t not in tag_order]
            if unknown:
                raise ValueError("[%s] 모르는 분류: %r" % (key, unknown))
            it["tags"] = [t for t in tag_order if t in it["tags"]]
        present = [t for t in tag_order if any(t in it["tags"] for it in items)]
        groups[key] = {
            "key": key,
            "title": title,
            "subtitle": subtitle,
            "range": "%s ~ %s" % (items[0]["date"], items[-1]["date"]),
            "count": len(items),
            "tags": present,
            "items": items,
        }
    rec_json = {
        "church": "글로벌비전교회",
        "title": "교회 기록 — 학습·세례 명단 · 교역자 부임·사임",
        "source": "글로벌비전교회 홈페이지 「소개」 06·07 탭 (work/gvch-home-bg/about.html)",
        "generatedAt": GENERATED_AT,
        "groups": groups,
    }
    return hist_json, rec_json


def js_utf16_units(s):
    b = s.encode("utf-16-le")
    return [b[i] | (b[i + 1] << 8) for i in range(0, len(b), 2)]


def seed_id(item):
    """앱(app.js · view-history.js)의 seedId 와 같은 셈법 — 날짜|제목 → djb2 → base36."""
    s = "%s|%s" % (item.get("date", ""), item.get("title", ""))
    h = 5381
    for u in js_utf16_units(s):
        h = (((h * 33) & 0xFFFFFFFF) ^ u) & 0xFFFFFFFF
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    if h == 0:
        return "s0"
    out = ""
    while h:
        out = digits[h % 36] + out
        h //= 36
    return "s" + out


def seed_js(var_name, ver_var, data, header):
    body = json.dumps(data, ensure_ascii=False, indent=1)
    return (header
            + "window.%s='%s';\n" % (ver_var, SEED_VER)
            + "window.%s=%s;\n" % (var_name, body))


HIST_HEADER = (
    "/* 교회연혁 자료 (data/church-history.json 을 그대로 실은 것)\n"
    "   앱이 인터넷 없이 열려야 해서 JSON 대신 이 파일로 함께 싣는다.\n"
    "   기준 원본은 글로벌비전교회 홈페이지 「소개 — 교회 연혁」(work/gvch-home-bg/about.html)이고,\n"
    "   두 앱(Church/yunhyeok · Church/journal)이 같은 자료를 쓴다.\n"
    "   자료를 고칠 때는 홈페이지를 고친 뒤\n"
    "   python3 work/Church/tools/sync-about-to-apps.py 로 두 앱의 JSON·시드를 함께 새로 만든다. */\n"
)

REC_HEADER = (
    "/* 교회 기록 자료 — 학습·세례 명단 · 교역자 부임·사임 (data/church-records.json 을 그대로 실은 것)\n"
    "   홈페이지 「소개」 06·07 탭(work/gvch-home-bg/about.html)을 한 글자도 바꾸지 않고 옮겼다.\n"
    "   원본: data/church-records.json · 다시 만들기: python3 work/Church/tools/sync-about-to-apps.py */\n"
)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--about", default=DEFAULT_ABOUT)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    hist_json, rec_json = build_payloads(args.about)

    # 시드 ID 겹침 검사 (연혁 140 + 세례 8 + 교역자 22)
    #   한 묶음 안에서 겹치면 멈춘다(사진·기록 자리가 부딪힘).
    #   다른 묶음과 겹치는 것은 같은 날 같은 사건이 두 목록에 함께 적힌 경우라 알려만 준다
    #   (예: 연혁 '김성미 강도사 목사 임직' = 교역자 목록 '김성미 강도사 목사 임직').
    ids = {}
    dup_in = []
    cross = []
    for it in hist_json["items"]:
        sid = seed_id(it)
        if sid in ids:
            dup_in.append((sid, "history", it["date"], it["title"]))
        ids[sid] = ("history", it["date"], it["title"])
    for gk, g in rec_json["groups"].items():
        own = {}
        for it in g["items"]:
            sid = seed_id(it)
            if sid in own:
                dup_in.append((sid, gk, it["date"], it["title"]))
            own[sid] = 1
            if sid in ids and ids[sid][0] != gk:
                cross.append((sid, gk, it["date"], it["title"], ids[sid]))
            ids[sid] = (gk, it["date"], it["title"])

    # 예전 연혁 시드와 견주어 제목·날짜가 바뀌어 시드 ID 가 바뀐 항목을 알린다
    old = old_history_items()
    changed_titles = []
    if old:
        old_ids = {seed_id(x) for x in old}
        new_ids = {seed_id(x) for x in hist_json["items"]}
        changed_titles = [x for x in old if seed_id(x) not in new_ids]

    print("교회 연혁 %d건 (%s)" % (hist_json["count"], hist_json["range"]))
    for gk, g in rec_json["groups"].items():
        print("%s %d건 (%s) · 분류 %s" % (g["title"], g["count"], g["range"], " / ".join(g["tags"])))
    print("한 묶음 안 시드 ID 겹침:", len(dup_in))
    for d in dup_in:
        print("   !", d)
    print("다른 묶음과 같은 시드 ID(같은 사건):", len(cross))
    for d in cross:
        print("   i", d[1], d[2], d[3], "←", d[4][0])
    print("제목·날짜가 바뀌어 시드 ID 가 바뀐 연혁 항목: %d건" % len(changed_titles))
    for x in changed_titles:
        print("   ~", x["dateLabel"], x["title"])

    if dup_in:
        print("한 묶음 안 시드 ID 가 겹쳐 멈춥니다.")
        sys.exit(1)
    if args.dry_run:
        print("--dry-run 이라 파일은 쓰지 않았습니다.")
        return

    hist_seed = seed_js("SEED_CHURCH_HISTORY", "SEED_CHURCH_HISTORY_V", hist_json, HIST_HEADER)
    rec_seed = seed_js("SEED_CHURCH_RECORDS", "SEED_CHURCH_RECORDS_V", rec_json, REC_HEADER)
    hist_text = json.dumps(hist_json, ensure_ascii=False, indent=1) + "\n"
    rec_text = json.dumps(rec_json, ensure_ascii=False, indent=1) + "\n"

    for app in APPS:
        data = os.path.join(app, "data")
        os.makedirs(data, exist_ok=True)
        files = {
            os.path.join(data, "church-history.json"): hist_text,
            os.path.join(data, "church-records.json"): rec_text,
            os.path.join(app, "seed-church-history.js"): hist_seed,
            os.path.join(app, "seed-church-records.js"): rec_seed,
        }
        for path, text in files.items():
            with open(path, "w", encoding="utf-8") as f:
                f.write(text)
            print("  wrote", os.path.relpath(path, WORK), len(text.encode("utf-8")), "bytes")


if __name__ == "__main__":
    main()
