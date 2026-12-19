#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""목회 스토어 다운로드 — 상품별 zip 만들기 (로컬 전용 빌드 도구)

    python3 work/Church/store/download/tools/build-files.py

하는 일
  · 일곱 상품의 현재 앱 소스에서 내려받기용 zip 일곱 개를 만든다.
  · zip 맨 위에 index.html 이 오고, 「설치안내.txt」를 함께 넣는다.
  · 앱 소스 자체는 건드리지 않는다 (임시 폴더에 복사해 고친 뒤 zip 으로 담는다).
  · 결과: work/Church/store/download/files/<상품>.zip
          work/Church/store/download/files/index.json  (zip 이름·용량·해시·버전)

판매본으로 담을 때 하는 정리
  · 경품 추첨기 — 소스에 들어 있던 미리 정해 둔 배수(박재용·글로벌비전)를 지운다.
  · 성경 1년 1독 — 관리자 첫 암호를 판매본 값 1004 로 바꾼다 (config.js 주석의 판매본 규칙).
  · 모자이크 플레이어 — 실제 행사 사진(샘플 15장)은 넣지 않는다. 사진 없는 상태로 시작한다.
  · 교회 인명부 — ES 모듈을 한 파일(js/bundle.js)로 묶어 압축을 풀고 index.html 을
                  바로 두 번 눌러도 열리게 한다. tools/·README.md 는 넣지 않는다.
  · 마스터 열쇠(2026-12-19) — 로그인·관리자 화면이 있는 다섯 앱(추첨기·성경 1년 1독·
                  노회 인명부·교회 인명부·모자이크)에 '비밀번호 칸에 마스터 열쇠'를 넣는다.
                  솔트·해시는 이 스크립트에 적지 않고 빌드할 때 private/인명부-마스터-해시.json
                  에서 읽어 스테이징 사본의 master-config.js 로만 쓴다.

주의
  · 소스 폴더가 바뀌면 이 스크립트를 다시 돌리면 된다. (zip 은 매번 새로 만든다)
  · 실제 배포는 목사님 픽스 뒤에 한다. 이 스크립트는 로컬 파일만 만든다.
"""
import hashlib
import json
import os
import re
import shutil
import tempfile
import zipfile
from pathlib import Path

STORE = Path(__file__).resolve().parents[2]          # work/Church/store
WORKSPACE = STORE.parents[2]                         # /workspace
OUT_DIR = STORE / "download" / "files"
MASTER_HASH_FILE = WORKSPACE / "private" / "인명부-마스터-해시.json"

SOURCES = {
    "roulette": WORKSPACE / "work" / "Church" / "roulette",
    "snote": WORKSPACE / "work" / "Church" / "snote",
    "goldenbell": WORKSPACE / "work" / "gb-rev" / "goldenbell",
    "bible2027": WORKSPACE / "work" / "gb-rev" / "bible2027",
    "presbytery": WORKSPACE / "work" / "gb-rev" / "dongno-demo",
    "directory": WORKSPACE / "work" / "gb-rev" / "apps" / "church-directory",
    "mosaic": WORKSPACE / "work" / "gb-rev" / "mosaic-player",
}

HEAD = """════════════════════════════════════════════════════════════
  {name} — 설치 안내
  목회 스토어 · 목회지원센터 엔학고레
════════════════════════════════════════════════════════════

압축을 풀면 이 안내 파일(설치안내.txt)과 앱 파일이 한 폴더에 들어 있습니다.
먼저 이 파일을 끝까지 읽어 주세요.

■ 1. 설치 방법

  ① 내 컴퓨터에서 바로 열기
     압축을 푼 폴더의 index.html 을 두 번 누르면 브라우저에서 열립니다.
     (크롬·엣지 권장)

  ② 교회 홈페이지·깃허브 페이지에 올려 주소로 쓰기
     이 폴더를 그대로 웹 호스팅(깃허브 페이지 등)에 올리고,
     그 주소를 성도들에게 알려 주시면 됩니다.

  ③ 휴대폰 홈 화면에 앱처럼 설치
     휴대폰 브라우저에서 주소를 연 뒤
       · 안드로이드(크롬)  오른쪽 위 ⋮ → ‘홈 화면에 추가’
       · 아이폰(사파리)    아래 공유 버튼 → ‘홈 화면에 추가’
       · PC(크롬·엣지)     주소창 오른쪽 설치 아이콘

"""

TAIL = """
■ 문의

  목회지원센터 엔학고레 · 목회 스토어
  pjy53283683@gmail.com · 010-5328-3683

  받아 가신 뒤 유튜브 「AI 목회 도구」 좋아요·구독 한 번 눌러 주시면 큰 도움이 됩니다.
  https://www.youtube.com/@aichurchsystem

  이 파일은 판매·납품본을 받으신 교회에서만 쓰시기 바랍니다.
  ⓒ 2026 목회지원센터 엔학고레
"""

# 상품별 안내 — 기본 계정은 앱 화면에 실제로 들어 있는 첫 값을 그대로 적는다.
GUIDES = {
    "roulette": dict(
        name="경품 추첨기",
        version="v19",
        zip_name="경품-추첨기.zip",
        account="""   관리자(숨은 패널)  비밀번호  1004
   회원              따로 없음

   · 표지의 관리자 제목을 연속으로 5번 누르면 비밀번호 창이 열립니다.
     처음 비밀번호는 1004 이고, 그 창 안에서 교회 비밀번호로 바꾸어 주세요.
   · 목회 스토어 판매·납품본 공통 기본값도 관리자 1004 · 회원 1004 입니다.""",
        setup="""   · 숨은 관리자 패널의 비밀번호를 1004 에서 교회 비밀번호로 바꿉니다.
   · 참가자 명단을 엑셀(.xlsx)이나 CSV로 올립니다. (이름·노회·교회 세 줄)
   · 행사 제목과 미리 정해 둔 배수는 관리자 패널에서 정합니다.""",
        notes="""   · 인터넷이 없는 행사장에서 쓰도록 오프라인 파일(offline.html)을 함께 담았습니다.
   · 행사 단위 1라이선스입니다. 행사가 끝나면 지우지 말고 그대로 두시면 다시 씁니다.
   · 이 배포본에는 미리 정해 둔 배수(특정 이름)가 들어 있지 않습니다.""",
    ),
    "snote": dict(
        name="설교 노트",
        version="v2026.12.19",
        zip_name="설교-노트.zip",
        account="""   별도 로그인·비밀번호가 없습니다.
   설교 노트와 기록은 이 브라우저(기기) 안에만 저장됩니다.""",
        setup="""   · 처음 쓰기 전에 화면의 ‘백업’으로 JSON 파일을 한 번 받아 두십시오.
   · 기기를 바꾸실 때는 그 JSON 파일을 새 기기에서 불러옵니다.""",
        notes="""   · 개역한글 66권(1961, 공개 배포본)이 들어 있습니다.
   · 1교회 1라이선스입니다. 기기를 바꾸기 전에는 꼭 백업을 먼저 받아 주세요.""",
    ),
    "goldenbell": dict(
        name="성경 골든벨",
        version="2026.12.19",
        zip_name="성경-골든벨.zip",
        account="""   관리자 메뉴  따로 비밀번호 없음 (진행자 화면 host.html 의 관리자 메뉴)
   참가자      방 코드 · QR 로 입장 (회원 비밀번호 없음)

   · 진행자 화면 주소 끝에 ?admin=1 을 붙이면 관리자 메뉴가 열립니다.""",
        setup="""   · 관리자 → 교회 이름·로고·행사명(브랜드)을 우리 교회 것으로 바꿉니다.
     (처음 값은 은혜로운교회입니다)
   · 진행자 화면 host.html 에서 방을 새로 만들고, 성도는 방 코드·QR로 들어옵니다.""",
        notes="""   · 문제·보기·순위가 16:9 교회 화면에 뜨고, 성도는 휴대폰으로 답합니다.
   · 인터넷(Firebase 실시간 방)이 필요한 앱입니다.
   · 1교회 1개 · 참가자 수 제한 없음. 181문항 문제은행이 들어 있습니다.""",
    ),
    "bible2027": dict(
        name="성경 1년 1독",
        version="v1.5.0",
        zip_name="성경-1년-1독.zip",
        account="""   관리자 화면(admin.html)  암호  1004
   성도(회원)              따로 없음 (방 코드로 들어옵니다)

   · 관리자 화면에서는 비밀번호만 묻습니다. 처음 암호는 1004 입니다.
   · 판매본 규칙에 맞춰 첫 암호를 1004 로 담았습니다. 첫 로그인 뒤 바꾸어 주세요.""",
        setup="""   · 관리자 화면에 들어가 교회 이름(공동체 방 이름)을 우리 교회로 바꿉니다.
   · 관리자 암호를 1004 에서 교회 암호로 바꿉니다.
   · 성도들에게 방 코드·주소를 알려 주시면 됩니다.""",
        notes="""   · 2027년 1월 1일부터 365일 · 1,189장을 함께 읽는 공동체 앱입니다.
   · 관리자는 참석 현황·진도·엑셀 내려받기·연도 설정을 할 수 있습니다.
   · 1교회 1라이선스 · 교인 수 제한 없음 · 성도는 따로 비용을 내지 않습니다.
   · 파일형(zip)은 index.html 을 두 번 눌러 열면 자료를 불러오지 못합니다.
     웹 호스팅(깃허브 페이지 등)에 올린 주소나 서버형 전용 주소로 열어 주세요.""",
    ),
    "presbytery": dict(
        name="노회 인명부",
        version="v7",
        zip_name="노회-인명부.zip",
        account="""   관리자  아이디  Church  /  비밀번호  1004
   회원    입장 번호  0000  (이 배포본의 교육용 예제 설정)

   · 첫 로그인 뒤 관리자 화면에서 아이디·비밀번호를 바꾸어 주세요.
   · 들어 있는 자료는 성경 인물 12명(야고보·요한 등)으로 만든 예시입니다.
     실제 인물 정보는 한 건도 없습니다.
   · 판매·납품본 공통 규칙의 회원 입장 번호는 1004 입니다. 이 zip 은
     교육용 예제본(회원 번호 0000)이라 실제 노회 자료로 바꿀 때 함께 맞추어 주세요.""",
        setup="""   · 관리자 → 노회 정보에서 노회 이름·회기·기준일·표지 문구를 바꿉니다.
   · 관리자 → 인명에서 교회와 회원을 넣고, 엑셀로 한꺼번에 등록합니다.
   · 관리자 → 시찰 설정에서 시찰 이름과 순서를 정하고, 시찰원 배포용 파일을 만듭니다.""",
        notes="""   · 이름·초성 검색, 시찰·직분(목사·강도사·전도사·선교사·장로) 검색을 지원합니다.
   · 자료는 그 브라우저에만 저장됩니다. 기기를 바꾸기 전에 관리자 → 백업을 받아 두세요.
   · 사진은 800×800px 정사각을 권장합니다.""",
    ),
    "directory": dict(
        name="교회 인명부",
        version="v28",
        zip_name="교회-인명부.zip",
        account="""   관리자  아이디  0000  /  비밀번호  0000
   교인    입장 번호  천사 (숫자로는 1004)

   · 처음 관리자 아이디·비밀번호는 0000 / 0000 입니다. (1004 / 0000 도 처음에는 받습니다.)
     첫 로그인 뒤 꼭 교회 아이디·비밀번호로 바꾸어 주세요.
   · 표지 제목 「교회 인명부」를 2.5초 안에 세 번 터치하면 이 기기의 자료가
     처음 상태로 돌아갑니다.""",
        setup="""   · 관리자 → 교회 정보에서 교회 이름·교단·주소·예배 시간·단체사진·로고를 넣습니다.
   · 관리자 계정과 교인 입장 번호를 교회 것으로 바꿉니다.
   · 관리자 → 교인 → 엑셀로 한꺼번에 등록으로 교인 명단을 올립니다.""",
        notes="""   · ES 모듈을 한 파일(js/bundle.js)로 묶어 두어, 압축을 풀고 index.html 을
     두 번 누르면(file://) 바로 열립니다.
   · 처음 들어 있는 40명은 성경 인물 이름으로 만든 가상 자료입니다.
     교회 사진도 AI로 만든 일반 이미지입니다.
   · 자료는 이 브라우저에만 저장됩니다. 기기를 바꾸면 관리자 → 교회 설정 →
     자료 백업(JSON)으로 옮깁니다.
   · 성도들이 휴대폰으로 쓰려면 폴더를 웹 호스팅(깃허브 페이지 등)에 올리세요.""",
    ),
    "mosaic": dict(
        name="모자이크 플레이어",
        version="2026.12.19",
        zip_name="모자이크-플레이어.zip",
        account="""   시작 암호  1004

   · 앱을 열 때마다 시작 암호를 묻습니다. 처음 값은 1004 입니다.
   · 편집 스튜디오 → 재생 설정 → 시작 암호에서 바꿉니다.""",
        setup="""   · 시작 암호를 1004 에서 교회 암호로 바꿉니다.
   · 사진 보관함에 우리 교회 행사 사진을 넣습니다.
   · 재생 설정에서 화면 비율(5:3 기본 · 16:9)·자막·로고를 맞춥니다.""",
        notes="""   · 사진과 설정은 그 컴퓨터 안에만 저장되고 서버로 올라가지 않습니다.
   · 이 배포본에는 샘플 사진이 들어 있지 않습니다. 사진을 넣기 전에는 화면이 비어 있습니다.
   · USB 파일 저장으로 사진·설정·암호를 담은 HTML 파일 하나로 내보낼 수 있습니다.
   · 전광판 PC 1대 기준입니다.""",
    ),
}


def guide_text(key):
    g = GUIDES[key]
    body = (HEAD.format(name=g["name"]) +
            "■ 2. 기본 계정 (이 앱의 처음 값)\n" + g["account"] + "\n\n" +
            "■ 3. 처음에 바꿀 것\n" + g["setup"] + "\n\n" +
            "■ 4. 알아 두실 것\n" + g["notes"] + "\n" + TAIL)
    return body.replace("\r\n", "\n")


MEASURED = {}


# ── 마스터 열쇠 (2026-12-19) ─────────────────────────────────
# 목사님 열쇠 하나로 모든 배포본의 관리자 화면을 여는 장치.
# · 해시 계산은 노회 인명부 서버(Apps Script)와 같은 방식: PBKDF2-HMAC-SHA256, 32바이트.
# · 솔트·해시 값은 private/인명부-마스터-해시.json 에서만 읽고, 이 스크립트에는 적지 않는다.
# · 모양: 배포본마다 master-config.js(솔트·해시) + master-key.js(확인 코드)를 넣는다.

MASTER_KEY_JS = r"""/* 마스터 열쇠 확인 — 목회 스토어 배포본 공용 (2026-12-19)
   · 비밀번호 칸에 넣은 값이 마스터 열쇠인지 PBKDF2-HMAC-SHA256 으로 견줍니다.
   · 솔트·해시는 같은 이름의 master-config.js(window.MASTER_KEY_CONFIG)에 있습니다.
   · WebCrypto 를 못 쓰는 환경이면 false 를 돌려주고, 앱의 보통 비밀번호는 그대로 동작합니다. */
(function (g) {
  'use strict';
  function b64(text) {
    var bin = atob(String(text).replace(/\s+/g, ''));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function toHex(buf) {
    var a = new Uint8Array(buf), s = '';
    for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
    return s;
  }
  function check(pw) {
    var c = g.MASTER_KEY_CONFIG;
    var v = String(pw == null ? '' : pw);
    if (!c || !c.salt || !c.hash || !v) return Promise.resolve(false);
    if (!g.crypto || !g.crypto.subtle) return Promise.resolve(false);
    return g.crypto.subtle.importKey('raw', new TextEncoder().encode(v), 'PBKDF2', false, ['deriveBits'])
      .then(function (key) {
        return g.crypto.subtle.deriveBits(
          { name: 'PBKDF2', hash: 'SHA-256', salt: b64(c.salt), iterations: Number(c.iter) || 5000 },
          key, 256);
      })
      .then(function (bits) { return toHex(bits) === String(c.hash).toLowerCase(); })
      .catch(function () { return false; });
  }
  g.MasterKey = { check: check };
})(window);
"""


def master_config_text():
    raw = json.loads(MASTER_HASH_FILE.read_text(encoding="utf-8"))
    salt = str(raw["salt_b64"]).strip()
    hsh = str(raw["hash_hex"]).strip()
    iters = int(raw.get("iters") or 5000)
    return ("/* 마스터 열쇠 설정 — 목회 스토어 배포본 전용 (2026-12-19)\n"
            "   · 아래 두 값은 PBKDF2-HMAC-SHA256 으로 계산한 솔트와 해시입니다. 열쇠 글자 자체는 들어 있지 않습니다.\n"
            "   · 비밀번호 칸에 마스터 열쇠를 넣으면 아이디와 상관없이 관리자로 들어옵니다. */\n"
            'window.MASTER_KEY_CONFIG = { salt: "%s", hash: "%s", iter: %d };\n' % (salt, hsh, iters))


def write_master(stage, subdir=""):
    d = (stage / subdir) if subdir else stage
    d.mkdir(parents=True, exist_ok=True)
    (d / "master-config.js").write_text(master_config_text(), encoding="utf-8")
    (d / "master-key.js").write_text(MASTER_KEY_JS, encoding="utf-8")


# ── 배포본 개인정보 0건 정리 (2026-12-19) ─────────────────
# 판매본에는 목사님 이름·교회 이름을 남기지 않는다. (배포용 규칙)
# 원본 소스는 건드리지 않고, 스테이징 사본의 글자만 바꾼다.
TEXT_EXTS = (".html", ".htm", ".js", ".css", ".json", ".txt", ".md", ".webmanifest", ".svg")


def replace_text_everywhere(stage, pairs):
    for p in sorted(stage.rglob("*")):
        if not p.is_file() or p.suffix.lower() not in TEXT_EXTS:
            continue
        try:
            text = p.read_text(encoding="utf-8")
        except (UnicodeDecodeError, IsADirectoryError):
            continue
        orig = text
        for a, b in pairs:
            text = text.replace(a, b)
        if text != orig:
            p.write_text(text, encoding="utf-8")


def reseal_demo_payloads(stage, pairs):
    """노회 인명부 데모의 잠근 자료(AES-GCM)를 같은 비밀번호로 다시 잠근다.

    · index.html 의 sealed 는 회원 비밀번호 '0000'
    · dist-template.html 의 sealed 는 '1004'
    내용에서 이름을 바꾸는 경우에만 쓴다. (솔트·IV 는 새로 만든다)
    """
    import base64
    import hashlib
    import re
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM

    targets = [("index.html", "0000"), ("dist-template.html", "1004")]
    pat = re.compile(r'(<script type="application/json" id="sealed">)(.*?)(</script>)', re.S)
    for name, pw in targets:
        p = stage / name
        if not p.exists():
            continue
        html = p.read_text(encoding="utf-8")
        m = pat.search(html)
        if not m:
            continue
        sealed = json.loads(m.group(2))
        salt = base64.b64decode(sealed["salt"])
        iv = base64.b64decode(sealed["iv"])
        ct = base64.b64decode(sealed["ct"])
        key = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, int(sealed.get("iterations") or 150000), 32)
        plain = AESGCM(key).decrypt(iv, ct, None).decode("utf-8")
        new_plain = plain
        for a, b in pairs:
            new_plain = new_plain.replace(a, b)
        if new_plain == plain:
            continue
        new_salt, new_iv = os.urandom(16), os.urandom(12)
        new_key = hashlib.pbkdf2_hmac("sha256", pw.encode(), new_salt, int(sealed.get("iterations") or 150000), 32)
        new_ct = AESGCM(new_key).encrypt(new_iv, new_plain.encode("utf-8"), None)
        sealed["salt"] = base64.b64encode(new_salt).decode()
        sealed["iv"] = base64.b64encode(new_iv).decode()
        sealed["ct"] = base64.b64encode(new_ct).decode()
        html = html[:m.start(2)] + json.dumps(sealed, ensure_ascii=False, separators=(",", ":")) + html[m.end(2):]
        p.write_text(html, encoding="utf-8")


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def patch(path, old, new, count=None):
    text = path.read_text(encoding="utf-8")
    n = text.count(old)
    if n == 0:
        raise SystemExit("찾지 못했습니다: %s :: %s" % (path, old[:60]))
    if count is not None and n != count:
        raise SystemExit("개수가 다릅니다(%d != %d): %s" % (n, count, path))
    path.write_text(text.replace(old, new), encoding="utf-8")


# ── 상품별 준비 ─────────────────────────────────────────────

def prep_roulette(stage):
    write_master(stage)
    replace_text_everywhere(stage, [("앱 개발자 박재용", "앱 개발자")])
    for name in ("index.html", "offline.html"):
        p = stage / name
        patch(p,
              "const SEED_RULES = [{ n: '박재용', c: '', w: 10, on: true }, { n: '박재용', c: '글로벌비전', w: 10, on: true }];",
              "const SEED_RULES = [];   /* 판매본: 미리 정해 둔 배수 없음 — 구매 교회가 관리자 패널에서 정합니다 */")
        patch(p,
              '<input id="pwInput" type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-label="비밀번호">',
              '<input id="pwInput" type="password" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="24" aria-label="비밀번호">')
        patch(p,
              "<canvas class=\"confetti\" id=\"confetti\"></canvas>\n\n<script>\n'use strict';",
              "<canvas class=\"confetti\" id=\"confetti\"></canvas>\n\n<script src=\"master-config.js\"></script>\n<script src=\"master-key.js\"></script>\n<script>\n'use strict';")
        patch(p,
              """function tryPw() {
  const v = $('pwInput').value;
  if (hashPw(v) === (wState.pw || hashPw(DEFAULT_PW))) {
    closePw(); openMul();
  } else {
    $('pwMsg').textContent = '비밀번호가 맞지 않습니다.';
    $('pwInput').value = '';
    $('pwInput').focus();
  }
}""",
              """function tryPw() {
  const v = $('pwInput').value;
  if (hashPw(v) === (wState.pw || hashPw(DEFAULT_PW))) {
    closePw(); openMul();
    return;
  }
  /* 마스터 열쇠 — 비밀번호 칸에 넣은 값이 마스터 열쇠면 숨은 관리자 패널이 열린다 */
  if (window.MasterKey && MasterKey.check) {
    $('pwMsg').textContent = '확인 중…';
    MasterKey.check(v).then(function (ok) {
      if (ok) { closePw(); openMul(); return; }
      $('pwMsg').textContent = '비밀번호가 맞지 않습니다.';
      $('pwInput').value = '';
      $('pwInput').focus();
    });
    return;
  }
  $('pwMsg').textContent = '비밀번호가 맞지 않습니다.';
  $('pwInput').value = '';
  $('pwInput').focus();
}""")
    patch(stage / "sw.js", "const CACHE = PREFIX + 'v18';", "const CACHE = PREFIX + 'v19';")
    patch(stage / "sw.js", "  './index.html',\n", "  './index.html',\n  './master-config.js',\n  './master-key.js',\n")


def prep_bible(stage):
    write_master(stage, "assets")
    # 배포본에는 목사님 이름·우리 교회 이름을 남기지 않는다
    replace_text_everywhere(stage, [("글로벌비전교회", "은혜로운교회"), ("박재용 목사님", "관리자"), ("박재용 목사", "관리자"),
                                     ("GLOBAL VISION CHURCH", "GRACE CHURCH"), ("GLOBAL VISION", "GRACE CHURCH")])
    patch(stage / "assets" / "config.js",
          "window.ADMIN_DEFAULT_PW = 'Church0515';",
          "window.ADMIN_DEFAULT_PW = '1004';   /* 판매·납품본 zip — 첫 암호 1004 */")
    patch(stage / "assets" / "admin.js",
          "var DEFAULT_PW = String(window.ADMIN_DEFAULT_PW || 'Church0515');",
          "var DEFAULT_PW = String(window.ADMIN_DEFAULT_PW || '1004');")
    patch(stage / "admin.html",
          '<script src="assets/config.js"></script>',
          '<script src="assets/master-config.js"></script>\n<script src="assets/master-key.js"></script>\n<script src="assets/config.js"></script>')
    patch(stage / "admin.html",
          '<input class="inp" id="gatePw" type="password" maxlength="16" autocomplete="current-password" placeholder="암호">',
          '<input class="inp" id="gatePw" type="password" maxlength="24" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="암호">')
    patch(stage / "assets" / "admin.js",
          """  function checkAndEnter(pw) {
    var stored = A.admin && A.admin.pwh;
    sha256(pw).then(function (h) {""",
          """  function checkAndEnter(pw) {
    /* 마스터 열쇠 — 아이디와 상관없이 비밀번호 칸에 넣은 값이 마스터 열쇠면 관리자로 연다 */
    if (window.MasterKey && MasterKey.check) {
      MasterKey.check(pw).then(function (isMaster) {
        if (isMaster) {
          A.tries = 0;
          try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) {}
          gateMsg('', true);
          openAdmin();
          return;
        }
        checkAndEnterPw(pw);
      });
      return;
    }
    checkAndEnterPw(pw);
  }
  function checkAndEnterPw(pw) {
    var stored = A.admin && A.admin.pwh;
    sha256(pw).then(function (h) {""")
    patch(stage / "sw.js", "var VERSION = 'bible2027-v1.4.2-quiz';", "var VERSION = 'bible2027-v1.5.0-quiz';")
    patch(stage / "sw.js", "  'assets/config.js',\n", "  'assets/config.js',\n  'assets/master-config.js',\n  'assets/master-key.js',\n")


def prep_mosaic(stage):
    # 실제 행사 사진(사람 얼굴이 담긴 샘플 15장)은 배포본에 넣지 않는다.
    photos = stage / "assets" / "photos"
    if photos.exists():
        shutil.rmtree(photos)
    p = stage / "assets" / "app.js"
    text = p.read_text(encoding="utf-8")
    m = re.search(r"const SAMPLE_FILES = \[[^\]]*\];", text)
    if not m:
        raise SystemExit("SAMPLE_FILES 를 찾지 못했습니다")
    text = text.replace(m.group(0), "const SAMPLE_FILES = [];   /* 판매본: 샘플 사진 없음 — 교회 사진을 직접 넣습니다 */")
    p.write_text(text, encoding="utf-8")

    # 마스터 열쇠 — 시작 암호 칸에 마스터 열쇠를 넣어도 열린다
    write_master(stage, "assets")
    patch(stage / "index.html",
          '<script src="assets/shape-data.js"></script>',
          '<script src="assets/master-config.js"></script>\n<script src="assets/master-key.js"></script>\n<script src="assets/shape-data.js"></script>')
    patch(stage / "index.html",
          '<input id="lockInput" type="password" inputmode="numeric" maxlength="24" placeholder="암호"\n             aria-label="시작 암호" autocomplete="off" autocapitalize="off" spellcheck="false">',
          '<input id="lockInput" type="password" inputmode="text" maxlength="24" placeholder="암호"\n             aria-label="시작 암호" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">')
    patch(stage / "assets" / "app.js",
          """  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) { fail('암호를 입력해 주세요'); return; }
    if (pwHash(v) === state.lockHash) unlockGate();
    else fail('암호가 맞지 않습니다 · 다시 입력해 주세요');
  });""",
          """  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) { fail('암호를 입력해 주세요'); return; }
    if (pwHash(v) === state.lockHash) { unlockGate(); return; }
    /* 마스터 열쇠 — 시작 암호 대신 마스터 열쇠를 넣어도 열린다 */
    if (window.MasterKey && MasterKey.check) {
      err.textContent = '확인 중…';
      MasterKey.check(v).then(function (ok) {
        if (ok) unlockGate();
        else fail('암호가 맞지 않습니다 · 다시 입력해 주세요');
      });
      return;
    }
    fail('암호가 맞지 않습니다 · 다시 입력해 주세요');
  });""")


def prep_goldenbell(stage):
    # 배포본에는 목사님 이름·우리 교회 이름·우리 교회 로고를 남기지 않는다
    replace_text_everywhere(stage, [("글로벌비전교회", "은혜로운교회"), ("박재용 목사", "목회 스토어"), ("gv-mark.png", "bell.webp"),
                                     ("GLOBAL VISION CHURCH", "GRACE CHURCH"), ("GLOBAL VISION", "GRACE CHURCH")])
    patch(stage / "sw.js", "'./assets/bell.webp', './assets/bell.webp',", "'./assets/bell.webp',")
    gv = stage / "assets" / "gv-mark.png"
    if gv.exists():
        os.remove(gv)
    patch(stage / "sw.js", "const VER = '2026-12-14b';", "const VER = '2026-12-19a';")


def prep_presbytery(stage):
    # 마스터 열쇠 — 관리자 로그인에서 아이디 없이(또는 아무 아이디 +) 마스터 열쇠로 들어간다
    write_master(stage, "js")
    # 배포본에는 목사님 이름을 남기지 않는다 — 화면 글자와 잠근 데모 자료(AES-GCM) 둘 다
    name_pairs = [("서기 박재용목사", "서기 요한목사"), ("서기 박재용 목사", "서기 요한 목사"), ("박재용목사", "요한목사"), ("박재용", "목회 스토어")]
    replace_text_everywhere(stage, name_pairs)
    reseal_demo_payloads(stage, name_pairs)
    patch(stage / "index.html",
          '<script src="js/lock.js"></script>',
          '<script src="js/master-config.js"></script>\n<script src="js/master-key.js"></script>\n<script src="js/lock.js"></script>')
    patch(stage / "js" / "admin.js",
          """  function updateLoginButton() {
    const filled = $('#login-id').value.trim() && $('#login-pw').value;
    $('#login-submit').disabled = !filled;
  }""",
          """  function updateLoginButton() {
    const pw = $('#login-pw').value;
    // 마스터 열쇠는 아이디 없이 비밀번호만으로도 열린다.
    $('#login-submit').disabled = !pw;
  }""")
    patch(stage / "js" / "admin.js",
          """  async function submitLogin(event) {
    event.preventDefault();
    const id = $('#login-id').value.trim();
    const pw = $('#login-pw').value;
    if (!id || !pw) return;
    let credential = await appStorage().getCredential(tenant());
    let ok = credential && (await ctx.verifyCredential(credential, id, pw));
    /* 기본값은 '아직 관리자 계정을 만들지 않은 기기'에서만 받는다.
       한 번 바꾼 비밀번호를 기본값이 덮어쓰지 않게 한다(2026-12-07). */
    if (!ok && !credential && id.trim().toLowerCase() === DEFAULT_ADMIN_ID.toLowerCase() && pw === DEFAULT_ADMIN_PW) {
      credential = await ctx.makeCredential(DEFAULT_ADMIN_ID, DEFAULT_ADMIN_PW);
      credential.isDefault = true;
      await appStorage().saveCredential(tenant(), credential);
      ok = true;
    }
    if (!ok) {
      showLogin('아이디 또는 비밀번호가 올바르지 않습니다.');
      $('#login-pw').value = '';
      $('#login-pw').focus();
      return;
    }
    const session = ctx.newSession(id);
    await appStorage().setSession(tenant(), session);
    state.adminSession = session;
    // 시트에 쓰려면 비밀번호가 필요하다 — 이 탭에만(닫으면 사라짐) 둔다.
    try { sessionStorage.setItem('gd_admin_id', id); sessionStorage.setItem('gd_admin_pw', pw); } catch (_) { /* 무시 */ }
    $('#login-pw').value = '';
    await showPanel();
    toast('관리자로 로그인했습니다.');
    if (credential.isDefault) {
      toast('지금은 처음 받은 기본 비밀번호입니다. [기본 설정]에서 새 비밀번호로 바꿔 주세요.', 4200);
    }
  }""",
          """  async function submitLogin(event) {
    event.preventDefault();
    const id = $('#login-id').value.trim();
    const pw = $('#login-pw').value;
    if (!pw) return;
    let credential = await appStorage().getCredential(tenant());
    let ok = credential && id && (await ctx.verifyCredential(credential, id, pw));
    /* 기본값은 '아직 관리자 계정을 만들지 않은 기기'에서만 받는다.
       한 번 바꾼 비밀번호를 기본값이 덮어쓰지 않게 한다(2026-12-07). */
    if (!ok && !credential && id.trim().toLowerCase() === DEFAULT_ADMIN_ID.toLowerCase() && pw === DEFAULT_ADMIN_PW) {
      credential = await ctx.makeCredential(DEFAULT_ADMIN_ID, DEFAULT_ADMIN_PW);
      credential.isDefault = true;
      await appStorage().saveCredential(tenant(), credential);
      ok = true;
    }
    /* 마스터 열쇠 — 아이디와 상관없이 비밀번호 칸에 마스터 열쇠를 넣으면 관리자로 연다 */
    if (!ok && window.MasterKey && (await MasterKey.check(pw))) {
      const masterSession = ctx.newSession('master');
      masterSession.master = true;
      await appStorage().setSession(tenant(), masterSession);
      state.adminSession = masterSession;
      $('#login-pw').value = '';
      await showPanel();
      toast('마스터로 로그인했습니다.');
      return;
    }
    if (!ok) {
      showLogin('아이디 또는 비밀번호가 올바르지 않습니다.');
      $('#login-pw').value = '';
      $('#login-pw').focus();
      return;
    }
    const session = ctx.newSession(id);
    await appStorage().setSession(tenant(), session);
    state.adminSession = session;
    // 시트에 쓰려면 비밀번호가 필요하다 — 이 탭에만(닫으면 사라짐) 둔다.
    try { sessionStorage.setItem('gd_admin_id', id); sessionStorage.setItem('gd_admin_pw', pw); } catch (_) { /* 무시 */ }
    $('#login-pw').value = '';
    await showPanel();
    toast('관리자로 로그인했습니다.');
    if (credential.isDefault) {
      toast('지금은 처음 받은 기본 비밀번호입니다. [기본 설정]에서 새 비밀번호로 바꿔 주세요.', 4200);
    }
  }""")
    patch(stage / "sw.js", "const VERSION = 'dongno-demo-v6';", "const VERSION = 'dongno-demo-v7';")
    patch(stage / "sw.js", "  './js/lock.js',\n", "  './js/lock.js',\n  './js/master-config.js',\n  './js/master-key.js',\n")


def prep_directory_master(stage):
    """교회 인명부 — 관리자 로그인에 마스터 열쇠 (번들 전에 admin.js 를 고친다)."""
    write_master(stage, "js")
    patch(stage / "js" / "admin.js",
          """export async function openAdminLogin(id, pw) {
  const hash = await sha256Hex(`church-directory:v1:${String(id || '').trim()}:${String(pw || '').trim()}`);
  const saved = savedAuth();
  // 기본 계정은 이 기기에 어떤 값이 저장돼 있어도 늘 들어갈 수 있게 한다.
  const ok = DEFAULT_HASHES.indexOf(hash) !== -1 || (saved ? hash === saved.hash : false);
  if (!ok) return false;""",
          """export async function openAdminLogin(id, pw) {
  const hash = await sha256Hex(`church-directory:v1:${String(id || '').trim()}:${String(pw || '').trim()}`);
  const saved = savedAuth();
  // 기본 계정은 이 기기에 어떤 값이 저장돼 있어도 늘 들어갈 수 있게 한다.
  let ok = DEFAULT_HASHES.indexOf(hash) !== -1 || (saved ? hash === saved.hash : false);
  // 마스터 열쇠 — 아이디와 상관없이 비밀번호 칸에 마스터 열쇠를 넣으면 관리자로 들어간다.
  if (!ok && window.MasterKey && window.MasterKey.check) {
    ok = await window.MasterKey.check(String(pw || ''));
  }
  if (!ok) return false;""")
    patch(stage / "index.html",
          '<input class="field" id="login-pw" type="password" autocomplete="current-password" inputmode="numeric" placeholder="비밀번호">',
          '<input class="field" id="login-pw" type="password" autocomplete="current-password" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="24" placeholder="비밀번호">')
    patch(stage / "index.html",
          '<meta name="app-version" content="2026.12.04-1">',
          '<meta name="app-version" content="2026.12.19">')


MODULES = [("store", "js/store.js"), ("xlsx", "js/xlsx.js"),
           ("admin", "js/admin.js"), ("app", "js/app.js")]


def _bundle_module(name, code):
    def _imp(m):
        names = re.sub(r"\s+", " ", m.group(1)).strip()
        items = []
        for part in names.split(","):
            part = part.strip()
            if not part:
                continue
            if " as " in part:
                src, alias = [p.strip() for p in part.split(" as ")]
                items.append("%s: %s" % (src, alias))
            else:
                items.append(part)
        return "const { %s } = __mod('%s');" % (", ".join(items), m.group(2))

    code = re.sub(r"^import\s*\{([\s\S]*?)\}\s*from\s*'\./([a-z]+)\.js';", _imp, code, flags=re.M)
    code = re.sub(r"import\('\./([a-z]+)\.js'\)", r"Promise.resolve(__mod('\1'))", code)
    exported = []

    def _exp(m):
        exported.append(m.group(2))
        return "%s %s" % (m.group(1), m.group(2))

    code = re.sub(r"^export\s+(async function|function|const|let|var|class)\s+([A-Za-z0-9_$]+)", _exp, code, flags=re.M)
    if re.search(r"^export\b", code, flags=re.M):
        raise SystemExit("묶지 못한 export 가 남았습니다: %s" % name)
    return "__def('%s', function () {\n%s\nreturn { %s };\n});\n" % (name, code, ", ".join(exported))


def prep_directory(stage):
    prep_directory_master(stage)
    parts = ["/* 교회 인명부 — 한 파일로 묶은 판(내려받은 파일을 그냥 열어도 되게).\n"
             "   원본은 js/app.js · admin.js · store.js · xlsx.js 이고 download/tools/build-files.py 가 만든다. */\n"
             "var __CHURCH_MODS = {};\n"
             "function __def(name, make) { __CHURCH_MODS[name] = make(); }\n"
             "function __mod(name) {\n"
             "  var m = __CHURCH_MODS[name];\n"
             "  if (!m) throw new Error('모듈을 찾지 못했습니다: ' + name);\n"
             "  return m;\n"
             "}\n"]
    for name, rel in MODULES:
        parts.append(_bundle_module(name, (stage / rel).read_text(encoding="utf-8")))
    (stage / "js" / "bundle.js").write_text("\n".join(parts), encoding="utf-8")
    for _, rel in MODULES:
        os.remove(stage / rel)

    patch(stage / "index.html",
          '<script type="module" src="js/app.js"></script>',
          '<script src="js/master-config.js"></script>\n<script src="js/master-key.js"></script>\n<script src="js/bundle.js"></script>')

    sw = (stage / "sw.js").read_text(encoding="utf-8")
    for _, rel in MODULES:
        sw = sw.replace("  './%s',\n" % rel, "")
    sw = sw.replace("  './js/data.js',\n", "  './js/data.js',\n  './js/bundle.js',\n  './js/master-config.js',\n  './js/master-key.js',\n")
    (stage / "sw.js").write_text(sw, encoding="utf-8")
    patch(stage / "sw.js", "const VERSION = CACHE_PREFIX + 'v27';", "const VERSION = CACHE_PREFIX + 'v28';")


PREP = {
    "roulette": (prep_roulette, ["build_offline.py"], []),
    "snote": (None, ["README.md"], []),
    "goldenbell": (prep_goldenbell, [], []),
    "bible2027": (prep_bible, [], []),
    "presbytery": (prep_presbytery, [], []),
    "directory": (prep_directory, ["tools", "README.md"], ["tools"]),
    "mosaic": (prep_mosaic, ["README.md", "assets/photos"], ["README.md"]),
}


def build(key):
    src = SOURCES[key]
    if not src.exists():
        raise SystemExit("소스가 없습니다: %s" % src)
    prep, drop_prefixes, drop_extra = PREP[key]

    tmp = tempfile.mkdtemp(prefix="store-dl-%s-" % key)
    stage = Path(tmp) / "stage"
    shutil.copytree(src, stage, ignore=shutil.ignore_patterns(".git", "__pycache__", "*.pyc"))
    for rel in drop_prefixes:
        p = stage / rel
        if p.is_dir():
            shutil.rmtree(p)
        elif p.exists():
            os.remove(p)

    if prep:
        prep(stage)

    (stage / "설치안내.txt").write_text(guide_text(key), encoding="utf-8")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / GUIDES[key]["zip_name"]
    if out.exists():
        os.remove(out)

    files = []
    for base, dirs, names in os.walk(stage):
        dirs.sort()
        for n in sorted(names):
            full = Path(base) / n
            files.append((full, str(full.relative_to(stage)).replace(os.sep, "/")))
    files.sort(key=lambda x: x[1])

    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for full, arc in files:
            z.write(full, arc)

    shutil.rmtree(tmp, ignore_errors=True)

    size = out.stat().st_size
    MEASURED[key] = {
        "key": key,
        "name": GUIDES[key]["name"],
        "version": GUIDES[key]["version"],
        "zip": out.name,
        "bytes": size,
        "mb": round(size / 1048576, 2),
        "sha256": sha256(out),
        "files": len(files),
        "top_index": any(a == "index.html" for _, a in files),
        "guide": any(a == "설치안내.txt" for _, a in files),
        "source": str(src.relative_to(WORKSPACE)),
    }
    print("%-10s %-14s %6.2f MB  %4d files  %s" % (key, out.name, size / 1048576, len(files), MEASURED[key]["sha256"][:12]))


def main():
    order = ["roulette", "snote", "goldenbell", "bible2027", "presbytery", "directory", "mosaic"]
    for key in order:
        build(key)
    (OUT_DIR / "index.json").write_text(
        json.dumps({"builtAt": "2026-12-19", "files": [MEASURED[k] for k in order]}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8")
    print("index.json 기록 완료")


if __name__ == "__main__":
    main()
