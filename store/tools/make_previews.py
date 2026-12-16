#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""추천 배너용 앱 화면 미리보기 6장 (600x400, 배너 오른쪽 칸을 꽉 채우는 비율)."""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

IMG = "assets/img"
OUT = "assets/img/apps"
W, H = 600, 400


def cover(im, w, h):
    s = max(w / im.size[0], h / im.size[1])
    im = im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.LANCZOS)
    left = (im.size[0] - w) // 2
    top = (im.size[1] - h) // 2
    return im.crop((left, top, left + w, top + h))


def rounded(im, r):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], radius=r, fill=255)
    out = im.convert("RGBA")
    out.putalpha(mask)
    return out


def backdrop(path):
    """같은 화면을 흐리게 깔아 빈 곳을 채운다."""
    im = Image.open(path).convert("RGB")
    bg = cover(im, W, H).filter(ImageFilter.GaussianBlur(34))
    bg = ImageEnhance.Brightness(bg).enhance(0.52)
    bg = ImageEnhance.Color(bg).enhance(0.9)
    bg = bg.convert("RGBA")
    # 위는 밝게, 아래로 갈수록 어둡게
    veil = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(veil)
    for y in range(H):
        a = int(10 + 120 * (y / H))
        d.line([(0, y), (W, y)], fill=(12, 10, 7, a))
    bg.alpha_composite(veil)
    return bg


def shadow(canvas, box, blur=24, alpha=180, dy=14):
    sh = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle(
        [box[0], box[1] + dy, box[2], box[3] + dy], radius=14, fill=(0, 0, 0, alpha))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur)))


def hair(canvas, box, alpha=110):
    ImageDraw.Draw(canvas).rounded_rectangle(box, radius=13, outline=(201, 169, 109, alpha), width=2)


def wide(path, out):
    """누르는 화면 하나를 배너 칸 가득 — 가장 크게."""
    im = cover(Image.open(path).convert("RGB"), W, H).convert("RGBA")
    # 위쪽에 은은한 빛, 왼쪽은 배너 글과 이어지도록 살짝 어둡게
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([-W * .3, -H * .9, W * .9, H * .5], fill=(255, 240, 205, 26))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(60)))
    im.convert("RGB").save(out, quality=93)


def phones(paths, out, ph=382, gap=16):
    c = backdrop(paths[0])
    imgs = []
    for p in paths:
        im = Image.open(p).convert("RGB")
        w = round(im.size[0] * ph / im.size[1])
        imgs.append(rounded(im.resize((w, ph), Image.LANCZOS), 16))
    total = sum(i.size[0] for i in imgs) + gap * (len(imgs) - 1)
    x = (W - total) // 2
    y = (H - ph) // 2
    for im in imgs:
        box = (x, y, x + im.size[0], y + im.size[1])
        shadow(c, box, blur=26, alpha=190, dy=12)
        c.alpha_composite(im, (x, y))
        hair(c, box)
        x += im.size[0] + gap
    c.convert("RGB").save(out, quality=93)


wide(f"{IMG}/roulette-169-win.png", f"{OUT}/prev-01-roulette.jpg")
phones([f"{IMG}/snote-phone-home.png", f"{IMG}/snote-phone-verses.png", f"{IMG}/snote-phone-write.png"],
       f"{OUT}/prev-02-snote.jpg", ph=386, gap=14)
wide(f"{IMG}/goldenbell-04-question.jpg", f"{OUT}/prev-03-goldenbell.jpg")
phones([f"{IMG}/bible-phone-home.png"], f"{OUT}/prev-04-bible2027.jpg", ph=394)
wide(f"{IMG}/directory-pc-cover.png", f"{OUT}/prev-05-directory.jpg")
wide(f"{IMG}/mosaic-play.jpg", f"{OUT}/prev-06-mosaic.jpg")
print("OK")
