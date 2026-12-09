"""에스더 보고 일지 — 「채널 관리」 자료를 하루치 보고 JSON 에 넣는다 (2026-12-05).

목사님 지시(2026-12-05 10:41)로 에스더 보고 안에 세 줄을 둔다.
  ① 청소년 성교육 홈페이지(GV청소년선교회 · gvmission.org)  ② 유튜브 16:9  ③ 쇼츠·광고(SNS)
자료는 실제 게시 기록에서만 옮긴다. 근거를 못 찾은 칸은 비우거나 '기록 없음'으로 둔다.

근거 파일
  output/업로드-기록.md                   쇼츠·일부 16:9 (시각·제목·길이·URL·상태)
  output/완성본/16x9/업로드-기록.md        16:9 (시각·제목·길이·URL·상태)
  scheduled-actions/📰-청소년-소식-…/notes.md   홈페이지 소식 게시(커밋·건수·확인 시각)
  scheduled-actions/📣-카드뉴스-…/카드뉴스-게시-목록.md · 게시 이력
  scheduled-actions/📘-페이스북-인스타-릴스-…/notes.md
  work/청소년-나라/업로드-기록-20261205.md  청소년 나라 7편 (시각은 추정)

실행: python3 tools/gen-channels.py
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(os.path.dirname(ROOT), 'report', 'data')

CH = {'설교': '박재용 목사 설교', 'AI': 'AI 목회 도구', '청소년': '청소년 나라'}


def yt(t, title, link, ch='설교', length='', state='공개', note=''):
    d = {'t': t, 'ch': CH[ch], 'title': title, 'state': state, 'link': link}
    if length:
        d['len'] = length
    if note:
        d['note'] = note
    return d


def sh(t, title, link, length='', state='공개', note=''):
    d = {'t': t, 'title': title, 'state': state, 'link': link}
    if length:
        d['len'] = length
    if note:
        d['note'] = note
    return d


def sns(t, platform, title, link, note=''):
    d = {'t': t, 'platform': platform, 'title': title, 'link': link}
    if note:
        d['note'] = note
    return d


def web(t, title, state, note='', link='https://gvmission.org/archive.html'):
    d = {'t': t, 'title': title, 'state': state, 'note': note, 'link': link}
    return d


SITE = {'name': '청소년 성교육 홈페이지', 'site': 'GV청소년선교회 · gvmission.org',
        'news': 'https://gvmission.org/archive.html', 'edu': 'https://gvmission.org/education.html'}

C = {}

# ── 2026-11-26 (목) ─────────────────────────────────────────────
C['2026-11-26'] = {
    'updated': '21:20',
    'web': {'items': [
        web('06:40', '청소년 소식 5건 — 모두의카드 청소년 환급·학교 밖 청소년 지원 등', '게시', '커밋 75af3f4 · 27→32건'),
        web('07:15', '청소년 소식 5건 — 위기청소년 AI 1388·내신 스마트기기 부정행위 등', '게시', '커밋 41571f2 · 32→37건'),
    ]},
    'yt': [
        yt('13:41', '침노당하는 교회, 다시 설 수 있을까', 'https://youtu.be/PdwWQ1RTuJw', length='10:20', note='지정 썸네일 V7'),
        yt('21:11', '내 생각을 지지하는 세력을 찾고 있진 않나요?', 'https://youtu.be/93iVyTH-dJ8', length='0:46', note='「그 한 사람」 1편'),
    ],
    'shorts': [
        sh('14:12', '교회 오면 빠지면 안 된다면서요', 'https://youtube.com/shorts/gysk-8AGSeM', '0:47'),
        sh('19:14', '나머지 일주일 중 하루를 하나님 것이라고', 'https://youtube.com/shorts/7PTxsx3Wh_0', '0:37', note='지정 썸네일'),
    ],
    'sns': [],
    'ads': [],
}

# ── 2026-11-27 (금) ─────────────────────────────────────────────
C['2026-11-27'] = {
    'updated': '19:10',
    'web': {'items': [
        web('06:55', '청소년 소식 5건 — 2027 국가장학금·청소년건강행태조사 등', '게시', '커밋 8adb33a · 37→42건'),
        web('07:13', '조선일보 소식 4번 제목을 원문 제목으로 정정', '게시', '커밋 c76e73b'),
    ]},
    'yt': [
        yt('09:12', '듣고 싶은 말을 은혜라고 부릅니다', 'https://youtu.be/mpFcOZA-7pc', length='0:50', note='「그 한 사람」 2편'),
        yt('18:15', '하나님이 허락하지 않으면 허용되지 않습니다', 'https://youtu.be/0OAu5x-sadY', length='0:47', note='「그 한 사람」 3편 · 지정 썸네일'),
    ],
    'shorts': [
        sh('07:11', '하나님 없어도 승부는 할 수 있다는 생각', 'https://youtube.com/shorts/DC5dAgxNqKo', '0:55'),
        sh('08:46', '여리고 성공은 잊어버리십시오', 'https://youtube.com/shorts/UCwoKjfCR8c', '0:48'),
        sh('19:09', '하나님의 교회가 침노당하고 있습니다', 'https://youtube.com/shorts/taImrigDxgs', '0:44'),
    ],
    'sns': [],
    'ads': [],
}

# ── 2026-11-28 (토) ─────────────────────────────────────────────
C['2026-11-28'] = {
    'updated': '19:15',
    'web': {'items': [
        web('06:32', '청소년 소식 후보 5건 제출 — 목사님 승인 대기', '대기', '11-29 회차 5건과 함께 10건으로 게시'),
    ]},
    'yt': [
        yt('08:52', '그리스도인이 복음을 무력화시키는 시대', 'https://youtu.be/RZR6H69LpBQ', length='0:47', note='「그 한 사람」 5편 · 지정 썸네일'),
        yt('09:04', '복음은 그리스도의 종이 되는 것입니다', 'https://youtu.be/xegi2jCQJQg', note='「그 한 사람」 4편'),
    ],
    'shorts': [
        sh('08:36', '돈을 얼마나 벌었어요 뭘 했어요', 'https://youtube.com/shorts/B9mmddQCPR0', '0:36'),
        sh('08:40', '왜 예배 안 드리냐고요 다른 이유가 있는 거죠', 'https://youtube.com/shorts/O7k4I-n3fRU', '0:46'),
        sh('19:10', '교회의 여성 두 사람이 싸우고 있었습니다', 'https://youtube.com/shorts/iM5c39HpKTI', '0:49'),
        sh('19:14', '교회의 모든 갈등의 100%는 자신의 의입니다', 'https://youtube.com/shorts/fKnDhTM1RNI', '0:47'),
    ],
    'sns': [],
    'ads': [],
}

# ── 2026-11-29 (일) ─────────────────────────────────────────────
C['2026-11-29'] = {
    'updated': '19:16',
    'web': {'items': [
        web('12:20', '청소년 소식 10건 게시 — 11-28·11-29 두 회차분', '게시', '커밋 e409898 · 42→52건'),
    ]},
    'yt': [
        yt('12:16', '예배는 내 마음입니다｜반주기가 아니라 인격으로', 'https://youtu.be/jWFky6LPqzk', length='0:39', note='예배와 성장 2편'),
    ],
    'shorts': [
        sh('07:20', '아버지의 나라가 보이면 다툼은 없습니다', 'https://youtube.com/shorts/VkfOcyHyf_M', '0:47'),
        sh('08:37', '너의 관용을 모든 사람에게 알게 하라', 'https://youtube.com/shorts/hNy-1DRmDHg', '0:47'),
        sh('08:44', '아무것도 염려하지 말고', 'https://youtube.com/shorts/lTeQt5MXTU0', '0:47'),
        sh('19:11', '신앙이 무너지는 가장 큰 이유', 'https://youtube.com/shorts/hKa0qasKgno', '0:52'),
        sh('19:15', '이스라엘이 처음으로 패망을 당한 이유', 'https://youtube.com/shorts/l3lzwrjGnDc', '0:45'),
    ],
    'sns': [],
    'ads': [],
}

# ── 2026-11-30 (월) ─────────────────────────────────────────────
C['2026-11-30'] = {
    'updated': '19:11',
    'web': {'items': [
        web('06:55', '청소년 소식 5건 — 강북구 유해물질 예방교육·청소년 도박 등', '게시', '커밋 40123bd · 52→57건'),
    ]},
    'yt': [],
    'shorts': [
        sh('07:09', '신앙의 중심은 무엇입니까', 'https://youtube.com/shorts/7ZcYJJC-0iA'),
        sh('08:42', '오늘 본문은 영적 예배입니다', 'https://youtube.com/shorts/aGokIJs04vg'),
        sh('19:07', '기도는 하나님과의 영적 교류입니다', 'https://youtube.com/shorts/xNO2cdVPulQ', '0:42'),
        sh('19:10', '하나님과의 갈급함이 있습니까', 'https://youtube.com/shorts/M5wSZYuNtOI', '0:41'),
    ],
    'sns': [],
    'ads': [],
}

# ── 2026-12-01 (화) ─────────────────────────────────────────────
C['2026-12-01'] = {
    'updated': '06:35',
    'web': {'items': [
        web('06:34', '청소년 소식 5건 — 서울 고3 생애전환교육·1388 연계 협약 등', '게시', '커밋 599e366 · 57→62건'),
    ]},
    'yt': [],
    'shorts': [],
    'sns': [],
    'ads': [],
}

# ── 2026-12-02 (수) ─────────────────────────────────────────────
C['2026-12-02'] = {
    'updated': '19:21',
    'web': {'items': [
        web('07:45', '청소년 소식 5건 — 교육부 디지털 안전망·서울 무료 겨울캠프 등', '게시', '커밋 d66adb8 · 62→67건'),
    ]},
    'yt': [],
    'shorts': [
        sh('07:50', '구원받지 못한 자일까요', 'https://youtube.com/shorts/6mqRJr8D1W4', '0:35'),
        sh('07:53', '구원은 예배가 아닙니다', 'https://youtube.com/shorts/r1vQzkuamzs', '0:40'),
        sh('19:14', '기도하지 않는 교회는 소망이 없습니다', 'https://youtube.com/shorts/PUd0-vYE86Y', '0:33'),
        sh('19:20', '대림절은 그리스도의 오심을 기다리는 날', 'https://youtube.com/shorts/h2komnAnNds', '0:34'),
    ],
    'sns': [],
    'ads': [],
}

# ── 2026-12-03 (목) ─────────────────────────────────────────────
C['2026-12-03'] = {
    'updated': '11:41',
    'web': {'items': [
        web('11:39', '청소년 소식 5건 — 세계 에이즈의 날·학교 보안관 배치 등', '게시', '커밋 a8367a8 · 67→72건'),
        web('11:41', '5번 카드 원문 링크를 연합뉴스 기사로 교체', '게시', '커밋 6a07b3d'),
    ]},
    'yt': [
        yt('10:15', '교회는 나오는데 하나님이 없다면', 'https://youtu.be/KaIWBRpYY8k', length='0:40', note='성령의 힘으로 1/12'),
        yt('10:19', '신앙생활, 왜 그렇게까지 하세요?', 'https://youtu.be/nJZbLmDIgxI', length='0:20', note='성령의 힘으로 2/12'),
        yt('10:25', '교회 일꾼이 되면 안 됩니다', 'https://youtu.be/aZ-Vin_zNBM', length='0:25', note='성령의 힘으로 3/12'),
        yt('10:33', '찬양이 20대 에너지라면 30대엔 못 합니다', 'https://youtu.be/ky2O0-LvtCs', length='0:39', note='성령의 힘으로 4/12'),
        yt('10:40', '언제까지 찬양할 건가요?', 'https://youtu.be/MxcQR3Oq9I4', length='0:24', note='성령의 힘으로 5/12'),
        yt('10:43', '어둠의 권세가 하는 일', 'https://youtu.be/BPNY5zwNToQ', length='0:32', note='성령의 힘으로 6/12'),
        yt('10:47', '포기하는 게 아니라 간구가 나옵니다', 'https://youtu.be/pWdwaIj1bKw', length='0:31', note='성령의 힘으로 7/12'),
        yt('10:50', '예배가 무너지는 건 딱 한 가지', 'https://youtu.be/RfVom8iWiSA', length='0:42', note='성령의 힘으로 8/12'),
        yt('10:53', '잠이 안 와서 나온 새벽예배', 'https://youtu.be/HshSM3OWsIg', length='0:33', note='성령의 힘으로 9/12'),
        yt('10:56', '하나님을 안다는 것, 지식이 아닙니다', 'https://youtu.be/IufNh2HSdaI', length='0:53', note='성령의 힘으로 10/12'),
        yt('10:59', '골리앗을 맞힌 건 다윗이 아닙니다', 'https://youtu.be/e8J057NdO0E', length='0:36', note='성령의 힘으로 11/12'),
        yt('11:02', '교회 밖에서 크리스천인 게 더 중요합니다', 'https://youtu.be/bvCj_nZAmCA', length='0:36', note='성령의 힘으로 12/12 · 재생목록 완성'),
    ],
    'yt_note': '재생목록 「성령의 힘으로」 12편 완성',
    'shorts': [
        sh('07:46', '그리스도의 오심을 기쁨으로 영접하라', 'https://youtube.com/shorts/f3toFkAvmfE', '0:40', note='지정 썸네일'),
        sh('08:44', '누가 나의 주인이냐', 'https://youtube.com/shorts/ijdPU6v4KCg', '0:38'),
        sh('08:47', '기도하지 않는 게 얼마나 큰 죄냐면요', 'https://youtube.com/shorts/1W-3isl81iw', '0:32'),
    ],
    'sns': [],
    'ads': [],
}

# ── 2026-12-04 (금) ─────────────────────────────────────────────
C['2026-12-04'] = {
    'updated': '19:40',
    'web': {'items': [
        web('10:34', '청소년 소식 5건 — 꿈드림센터 QR 연계·고3 금융교육 등', '게시', '커밋 2958fcf · 72→77건'),
    ]},
    'yt': [],
    'shorts': [
        sh('08:47', '예수님을 만나자 삶의 가치가 바뀝니다', 'https://youtube.com/shorts/XTKQM8hyydc', '0:45'),
        sh('08:55', '이 세계는 창조주 하나님의 나라입니다', 'https://youtube.com/shorts/-25W8FHmKqE', '0:25'),
        sh('19:12', '종이라고 말할 수밖에 없는 엄청난 사건', 'https://youtube.com/shorts/r9zGYoTonHU'),
        sh('19:15', '듣고 싶은 설교만 요구할 때 강단이 무너집니다', 'https://youtube.com/shorts/bGSPNOmx5Is'),
    ],
    'sns': [
        sns('16:28', '페이스북·인스타', '릴스 1 · 언제까지 버티면서 살아갈 건데요?', 'https://www.facebook.com/reel/1157283836684847'),
        sns('16:39', '페이스북·인스타', '릴스 2 · 나보다 나를 더 잘 아시는 하나님', 'https://www.facebook.com/reel/3086122125065255'),
        sns('19:07', '페이스북·인스타', '릴스 3 · 하나님의 붙드심이 없이는 자유할 수 없습니다', 'https://www.facebook.com/reel/3397277707126058'),
        sns('19:35', '페이스북·인스타·스레드·틱톡', '카드뉴스 01 · 표지', 'https://www.facebook.com/bagjaeyong.932612/posts/pfbid07XXkEUJWU8gqVpy1ZBdNCyuzYAi43BeSnMp7BN31qgn5BNkDaeZ7vKWGmKQ1kG8Xl'),
    ],
    'ads': [],
}

# ── 2026-12-05 (토) — 오늘 ───────────────────────────────────────
C['2026-12-05'] = {
    'updated': '10:55',
    'web': {'items': [
        web('06:36', '청소년 소식 후보 5건 제출 — 자립정착금·AI 부정행위·고3 노동법 교육 등', '대기', '목사님 승인 뒤 게시 (아직 사이트에 없음)'),
    ]},
    'yt': [
        yt('08:55', '청소년 나라 | 버스비 20% 돌려받는 카드, 청소년도 됩니다', 'https://youtu.be/hIRDVqYApmw', ch='청소년', length='0:49', note='16:9 · 시각 추정'),
        yt('08:57', '청소년 나라 | 일하면 나라에서 500만 원 더, 12월 31일까지', 'https://youtu.be/zfgX1Yuw0CE', ch='청소년', length='0:49', note='16:9 · 시각 추정'),
        yt('08:59', '청소년 나라 | 학교가 힘들 때, 혼자 고민하지 않아도 됩니다', 'https://youtu.be/y-Q3-nDFlJ4', ch='청소년', length='0:47', note='16:9 · 시각 추정'),
        yt('09:00', '청소년 나라 | 수능 성적표, 언제 어디서 받을까요', 'https://youtu.be/_EfckLcXqDg', ch='청소년', length='0:50', note='16:9 · 시각 추정'),
        yt('09:17', '교회의 본질은 기도하는 곳입니다', 'https://youtu.be/5xTfH7yRWDs', length='6:14', note='자막 5곳 고쳐 다시 올림'),
    ],
    'yt_note': '16:9 대기 2편 — 대림절·그리스도의 오심(4:17), 설교3 분할합본(5:23)',
    'shorts': [
        sh('08:39', '노예와 나귀의 차이는 말할 수 있느냐', 'https://youtube.com/shorts/SOvTVYNxevU', '0:23'),
        sh('08:43', '종은 그의 삶 자체가 간섭입니다', 'https://youtube.com/shorts/tQ73SftRUkE', '0:26'),
        sh('09:02', '청소년 나라 | 일하면 나라에서 500만 원 더 (쇼츠)', 'https://youtube.com/shorts/vKzjUEKBA2I', '0:24', note='청소년 나라 · 시각 추정'),
        sh('09:03', '청소년 나라 | 학교가 힘들 때 (쇼츠)', 'https://youtube.com/shorts/nrI1AQF6T2w', '0:28', note='청소년 나라 · 시각 추정'),
        sh('09:04', '청소년 나라 | 수능 성적표 (쇼츠)', 'https://youtube.com/shorts/Ba8yJmS1vWs', '0:27', note='청소년 나라 · 시각 추정'),
    ],
    'sns': [
        sns('08:04', '페이스북·인스타', '릴스 4 · 내 마음 밭은 어디에 심겨졌나', 'https://www.facebook.com/reel/40481766034801838'),
        sns('08:36', '페이스북·인스타·스레드', '카드뉴스 02 · 46년의 자리',
            'https://www.facebook.com/bagjaeyong.932612/posts/pfbid0MJqeyoD1D1z35TJNjaTYCNqGQcw8GB5ss5bAsGAeZTEhHfAoBbhpE1NMCLs2aa5gl',
            '틱톡 건너뜀 — 세로 판 없음'),
    ],
    'ads': [],
}

# ── 하루치 파일에 넣기 ────────────────────────────────────────────
# 이미 있는 날짜 파일은 나머지를 한 글자도 바꾸지 않는다 — 그 파일들의 들여쓰기가 1칸·2칸으로
# 섞여 있어(예약 실행마다 조금씩 다름) 통째로 다시 쓰면 커밋 차이가 수백 줄이 된다.
# 그래서 마지막 '}' 앞에 "channels" 덩어리만 끼워 넣는다.
def indent_of(text):
    line = text.split('\n')[1]
    return max(1, len(line) - len(line.lstrip()))


def put(path, ch):
    text = open(path, encoding='utf-8').read()
    if '"channels"' in text:
        # 이미 있으면 손대지 않는다 — 통째로 다시 쓰면 그 파일의 한 줄짜리 객체 표기가 풀려
        # 커밋 차이가 수백 줄이 된다. 내용을 고칠 때는 JSON 을 직접 고치거나 KEY 를 지우고 다시 돌린다.
        print('skip(이미 있음)', path)
        return
    ind = indent_of(text)
    block = json.dumps(ch, ensure_ascii=False, indent=ind)
    lines = block.split('\n')
    ins = ' ' * ind + '"channels": ' + lines[0] + '\n' + \
          '\n'.join(' ' * ind + l for l in lines[1:])
    body = text.rstrip('\n')
    idx = body.rfind('}')
    head = body[:idx].rstrip()            # 마지막 값(배열·객체)까지
    tail = body[idx:]
    out = head + ',\n' + ins + '\n' + tail + ('\n' if text.endswith('\n') else '')
    open(path, 'w', encoding='utf-8').write(out)


for date, ch in C.items():
    ch['site'] = SITE['name']
    path = os.path.join(DATA, date + '.json')
    if not os.path.exists(path):
        # 오늘처럼 보고 일지가 아직 없는 날 — 채널 기록만 담는다(다음 날 7시 보고가 채운다)
        d = {'date': date, 'label': '12월 5일 토요일', 'summary': '',
             'ordered': [], 'done': [], 'pending': []}
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(d, f, ensure_ascii=False, indent=2)
            f.write('\n')
    put(path, ch)
    print('wrote', date, 'web', len(ch['web']['items']), 'yt', len(ch['yt']),
          'shorts', len(ch['shorts']), 'sns', len(ch['sns']))
