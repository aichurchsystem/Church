# -*- coding: utf-8 -*-
"""스토어 다운로드 아이콘 7종 — 풀 컬러 판(검은 바탕 타일 위 컬러 로고)."""
import pathlib

OUT = pathlib.Path(__file__).parent

HEAD = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" role="img" aria-label="{label}">
  <defs>
    <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#22242B"/><stop offset="1" stop-color="#121318"/>
    </linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity=".10"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
{extra}
  </defs>
  <rect x="1" y="1" width="94" height="94" rx="23" fill="url(#tile)"/>
  <rect x="1" y="1" width="94" height="46" rx="23" fill="url(#sheen)"/>
'''
TAIL = '''</svg>
'''


def write(name, label, extra, body):
    (OUT / name).write_text(HEAD.format(label=label, extra=extra.strip('\n')) + body + TAIL, encoding='utf-8')


# 01 룰렛 -------------------------------------------------------------
wheel = []
cols = ['#E4573D', '#F2913D', '#F5D14B', '#57B36B', '#4C8DF0', '#9B6BF0']
import math
cx, cy, r = 48, 50, 27
for i, c in enumerate(cols):
    a0 = math.radians(-90 + i * 60)
    a1 = math.radians(-90 + (i + 1) * 60)
    x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
    x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
    wheel.append(f'  <path d="M{cx} {cy} L{x0:.2f} {y0:.2f} A{r} {r} 0 0 1 {x1:.2f} {y1:.2f} Z" fill="{c}"/>')

write('01-roulette.svg', '경품 추첨기', '''    <radialGradient id="hub" cx=".35" cy=".3" r=".8">
      <stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D8DCE4"/>
    </radialGradient>''', f'''  <g>
{chr(10).join(wheel)}
    <circle cx="48" cy="50" r="27" fill="none" stroke="#FFFFFF" stroke-opacity=".9" stroke-width="3"/>
    <circle cx="48" cy="50" r="10" fill="url(#hub)"/>
    <circle cx="48" cy="50" r="4" fill="#E4573D"/>
    <path d="M48 12 L53 23 L43 23 Z" fill="#FFFFFF"/>
  </g>
''')

# 02 설교 노트 ---------------------------------------------------------
write('02-snote.svg', '설교 노트', '''    <linearGradient id="cov" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#34C08A"/><stop offset="1" stop-color="#12876D"/>
    </linearGradient>
    <linearGradient id="pen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFD75E"/><stop offset="1" stop-color="#F2A03D"/>
    </linearGradient>''', '''  <rect x="22" y="16" width="50" height="64" rx="7" fill="url(#cov)"/>
  <rect x="22" y="16" width="12" height="64" rx="6" fill="#0F6B58"/>
  <rect x="36" y="30" width="28" height="4" rx="2" fill="#FFFFFF" fill-opacity=".92"/>
  <rect x="36" y="42" width="28" height="4" rx="2" fill="#FFFFFF" fill-opacity=".72"/>
  <rect x="36" y="54" width="20" height="4" rx="2" fill="#FFFFFF" fill-opacity=".52"/>
  <g transform="rotate(38 68 62)">
    <rect x="64" y="34" width="9" height="34" rx="3" fill="url(#pen)"/>
    <rect x="64" y="60" width="9" height="8" fill="#E4573D"/>
    <path d="M64 68 L68.5 78 L73 68 Z" fill="#F7F2E6"/>
  </g>
''')

# 03 골든벨 ------------------------------------------------------------
write('03-goldenbell.svg', '성경 골든벨', '''    <linearGradient id="bell" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFE38A"/><stop offset=".5" stop-color="#F2C14E"/><stop offset="1" stop-color="#C98E1E"/>
    </linearGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5B9CF5"/><stop offset="1" stop-color="#2D5BD1"/>
    </linearGradient>''', '''  <circle cx="48" cy="47" r="31" fill="url(#ring)"/>
  <path d="M33 60 C33 46 37 36 48 30 C59 36 63 46 63 60 Z" fill="url(#bell)"/>
  <rect x="28" y="59" width="40" height="6" rx="3" fill="#E4573D"/>
  <circle cx="48" cy="70" r="5" fill="#F2C14E" stroke="#B87F16" stroke-width="1.5"/>
  <path d="M48 30 L48 22" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-opacity=".85"/>
''')

# 04 성경 읽기 ---------------------------------------------------------
write('04-bible2027.svg', '성경 읽기', '''    <linearGradient id="bk" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4C8DF0"/><stop offset="1" stop-color="#1F4FA8"/>
    </linearGradient>''', '''  <rect x="20" y="16" width="56" height="64" rx="8" fill="url(#bk)"/>
  <rect x="28" y="16" width="6" height="64" fill="#163B80"/>
  <rect x="38" y="30" width="30" height="4" rx="2" fill="#FFFFFF" fill-opacity=".9"/>
  <rect x="38" y="42" width="30" height="4" rx="2" fill="#FFFFFF" fill-opacity=".7"/>
  <rect x="38" y="54" width="22" height="4" rx="2" fill="#FFFFFF" fill-opacity=".5"/>
  <circle cx="66" cy="62" r="13" fill="#F5D14B"/>
  <path d="M66 55 L66 69 M59 62 L73 62" stroke="#1F4FA8" stroke-width="3.2" stroke-linecap="round"/>
''')

# 05 교회 인명부 --------------------------------------------------------
write('05-directory.svg', '교회 인명부', '''    <linearGradient id="card" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3A3F4B"/><stop offset="1" stop-color="#22262E"/>
    </linearGradient>''', '''  <rect x="18" y="18" width="60" height="60" rx="9" fill="#FBF7EE"/>
  <rect x="18" y="18" width="60" height="14" rx="7" fill="#E4573D"/>
  <rect x="18" y="26" width="60" height="6" fill="#E4573D"/>
  <circle cx="34" cy="48" r="7" fill="#4C8DF0"/>
  <circle cx="48" cy="45" r="7.5" fill="#F2913D"/>
  <circle cx="62" cy="49" r="6.5" fill="#57B36B"/>
  <path d="M22 68 C26 60 42 60 46 68 Z" fill="#4C8DF0" fill-opacity=".9"/>
  <path d="M38 68 C42 58 56 58 60 68 Z" fill="#F2913D" fill-opacity=".9"/>
  <path d="M54 68 C58 62 68 62 72 68 Z" fill="#57B36B" fill-opacity=".9"/>
''')

# 06 모자이크 ----------------------------------------------------------
mcols = ['#E4573D', '#F2913D', '#F5D14B', '#57B36B', '#4C8DF0', '#9B6BF0', '#2EC4B6', '#F5D14B', '#E4573D']
tiles = []
for i, c in enumerate(mcols):
    gx, gy = i % 3, i // 3
    x = 22 + gx * 18
    y = 22 + gy * 18
    op = '' if i != 4 else ' stroke="#FFFFFF" stroke-width="2"'
    tiles.append(f'  <rect x="{x}" y="{y}" width="15" height="15" rx="3.5" fill="{c}"{op}/>')

write('06-mosaic.svg', '모자이크 플레이어', '', '\n'.join(tiles) + '\n')

# 07 노회 인명부 -------------------------------------------------------
write('07-presbytery.svg', '노회 인명부', '''    <linearGradient id="ind" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7B6BF0"/><stop offset="1" stop-color="#3B2FA8"/>
    </linearGradient>''', '''  <rect x="18" y="16" width="60" height="64" rx="9" fill="url(#ind)"/>
  <rect x="18" y="16" width="60" height="13" rx="7" fill="#F5D14B"/>
  <rect x="18" y="22" width="60" height="7" fill="#F5D14B"/>
  <path d="M48 40 L48 58 M41 47 L55 47" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
  <rect x="27" y="64" width="42" height="3.5" rx="1.75" fill="#FFFFFF" fill-opacity=".85"/>
  <rect x="27" y="71" width="28" height="3.5" rx="1.75" fill="#FFFFFF" fill-opacity=".6"/>
''')

print('done')
