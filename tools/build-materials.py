#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成《ENDLESS // 永不下线》各平台发布素材到 publish/materials/（不改主版本）。"""
import os, shutil
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'assets', 'art')
SHOTS = os.path.join(ROOT, 'tests', 'results', 'screenshots')
OUT = os.path.join(ROOT, 'publish', 'materials')
os.makedirs(os.path.join(OUT, 'shots'), exist_ok=True)

BG = (11, 13, 16)
GREEN = (62, 224, 168)
WHITE = (214, 220, 229)
MUTED = (107, 119, 133)
RED = (229, 72, 77)

def font(size, bold=True, mono=False):
    # 统一使用支持中文字形的字体，避免混排出现方框
    cands = ['C:/Windows/Fonts/msyhbd.ttc' if bold else 'C:/Windows/Fonts/msyh.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']
    for c in cands:
        if os.path.exists(c):
            try: return ImageFont.truetype(c, size)
            except Exception: pass
    return ImageFont.load_default()

def save(im, name, **kw):
    p = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, **kw)
    print(name, im.size, os.path.getsize(p))

def crop_ratio(im, ratio):
    w, h = im.size
    cur = w / h
    if cur > ratio:
        nw = int(h * ratio); x = (w - nw) // 2; return im.crop((x, 0, x + nw, h))
    nh = int(w / ratio); y = (h - nh) // 2; return im.crop((0, y, w, y + nh))

# 图标 512x512
icon = Image.open(os.path.join(ART, 'app-icon-512.png')).convert('RGB')
save(icon, 'icon-512.png', format='PNG', optimize=True)

# TapTap Play 封面 600x800（仅主视觉，无文字）
art = Image.open(os.path.join(ART, 'img-21.jpg')).convert('RGB')
tap_cover = crop_ratio(art, 3 / 4).resize((600, 800), Image.LANCZOS)
save(tap_cover, 'tap-cover-600x800.webp', format='WEBP', quality=88, method=6)
save(tap_cover, 'tap-cover-600x800.jpg', format='JPEG', quality=90, optimize=True)

def dark_gradient(im, top_alpha=190, bottom_alpha=210, frac=0.30):
    w, h = im.size
    overlay = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    top_h = int(h * frac)
    for y in range(top_h):
        a = int(top_alpha * (1 - y / top_h))
        d.line([(0, y), (w, y)], fill=(5, 7, 10, a))
    bot_h = int(h * frac)
    for y in range(bot_h):
        a = int(bottom_alpha * (y / bot_h))
        d.line([(0, h - 1 - y), (w, h - 1 - y)], fill=(5, 7, 10, a))
    return Image.alpha_composite(im.convert('RGBA'), overlay).convert('RGB')

def title_overlay(im, title_size, sub_size=None, margin_ratio=0.07):
    w, h = im.size
    d = ImageDraw.Draw(im)
    mx = int(w * margin_ratio)
    f1 = font(title_size, bold=True, mono=True)
    y = int(h * 0.055)
    d.text((mx, y), 'ENDLESS', font=f1, fill=WHITE)
    bb = d.textbbox((mx, y), 'ENDLESS', font=f1)
    tw = bb[2] - bb[0]
    d.text((mx + tw + int(title_size * 0.18), y + int(title_size * 0.08)), '永不下线', font=font(int(title_size * 0.82)), fill=GREEN)
    if sub_size:
        d.text((mx, int(h * 0.055) + int(title_size * 1.5)), '> 互动式图文解谜', font=font(sub_size), fill=GREEN)
    return im

# 小红书封面 600x800（3:4 含标题）
xhs = dark_gradient(crop_ratio(art, 3 / 4).resize((600, 800), Image.LANCZOS), top_alpha=220, bottom_alpha=200, frac=0.28)
xhs = title_overlay(xhs, 52, 18, 0.075)
save(xhs, 'cover-600x800-xhs.jpg', format='JPEG', quality=91, optimize=True)

# 抖音封面 900x1200（3:4 含标题）
dy = dark_gradient(crop_ratio(art, 3 / 4).resize((900, 1200), Image.LANCZOS), top_alpha=220, bottom_alpha=200, frac=0.28)
dy = title_overlay(dy, 76, 26, 0.075)
save(dy, 'cover-900x1200.jpg', format='JPEG', quality=91, optimize=True)

# 实机截图 780x1688（真实游戏截图）
shot_map = [
    ('390x844-01-title.png', 'shot-01-title.png'),
    ('390x844-02-prologue.png', 'shot-02-prologue.png'),
    ('390x844-04-ch1.png', 'shot-03-ch1.png'),
    ('390x844-05-cache.png', 'shot-04-cache.png'),
    ('390x844-06-finale.png', 'shot-05-finale.png'),
    ('390x844-08-ending-b.png', 'shot-06-ending-b.png'),
]
for src, dst in shot_map:
    shutil.copyfile(os.path.join(SHOTS, src), os.path.join(OUT, 'shots', dst))

def phone_shot(path, target_h, border=GREEN):
    im = Image.open(path).convert('RGB')
    w = int(im.size[0] * target_h / im.size[1])
    im = im.resize((w, target_h), Image.LANCZOS)
    framed = Image.new('RGB', (w + 8, target_h + 8), border)
    framed.paste(im, (4, 4))
    return framed

# 宣传图：单张原创主视觉 + 艺术化标题排版 + 暗角/扫描线/终端角标（避免多图拼接接缝）
def art_img(name):
    return Image.open(os.path.join(ART, name)).convert('RGB')

def fit_cover(im, w, h):
    return crop_ratio(im, w / h).resize((w, h), Image.LANCZOS)

def draw_tracked(draw, xy, text, fnt, fill, tracking=0, shadow=None, glow=None):
    x, y = xy
    if shadow:
        cx = x
        for ch in text:
            draw.text((cx + shadow[0], y + shadow[1]), ch, font=fnt, fill=shadow[2])
            cx += draw.textlength(ch, font=fnt) + tracking
    if glow:
        cx = x
        for ch in text:
            draw.text((cx + glow[0], y + glow[1]), ch, font=fnt, fill=glow[2])
            cx += draw.textlength(ch, font=fnt) + tracking
    cx = x
    for ch in text:
        draw.text((cx, y), ch, font=fnt, fill=fill)
        cx += draw.textlength(ch, font=fnt) + tracking
    return cx

def decorate(canvas, W, H, title_scale=1.0, layout='banner'):
    # 暗角 + 扫描线
    img = canvas.convert('RGBA')
    vig = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    vd = ImageDraw.Draw(vig)
    # 左侧/顶部渐变暗化
    grad_w = int(W * (0.58 if layout == 'banner' else 0.80))
    for x in range(grad_w):
        a = int((225 if layout == 'banner' else 140) * (1 - x / grad_w) ** 1.6)
        vd.line([(x, 0), (x, H)], fill=(5, 7, 10, a))
    top_h = int(H * 0.34)
    for y in range(top_h):
        a = int(170 * (1 - y / top_h))
        vd.line([(0, y), (W, y)], fill=(5, 7, 10, a))
    bottom_h = int(H * 0.22)
    for y in range(bottom_h):
        a = int(190 * (y / bottom_h))
        vd.line([(0, H - 1 - y), (W, H - 1 - y)], fill=(5, 7, 10, a))
    img = Image.alpha_composite(img, vig)
    # 细扫描线
    scan = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scan)
    step = 4 if layout == 'banner' else 5
    for y in range(0, H, step):
        sd.line([(0, y), (W, y)], fill=(0, 0, 0, 22))
    img = Image.alpha_composite(img, scan).convert('RGB')
    d = ImageDraw.Draw(img)
    # 终端角标与细边框
    m = int(46 * title_scale)
    c = 46
    col = (62, 224, 168)
    d.line([(m, m), (m + c, m)], fill=col, width=3)
    d.line([(m, m), (m, m + c)], fill=col, width=3)
    d.line([(W - m, H - m), (W - m - c, H - m)], fill=col, width=3)
    d.line([(W - m, H - m), (W - m, H - m - c)], fill=col, width=3)
    d.rectangle([m + 60, m + 60, W - m - 60, H - m - 60], outline=(40, 50, 62), width=1)
    # 标题排版
    ts = (132 if layout == 'banner' else 150) * title_scale
    f_en = font(int(ts))
    f_cn = font(int(ts * 0.78))
    if layout == 'banner':
        x, y = 110, int(H * 0.26)
        end_x = draw_tracked(d, (x, y), 'ENDLESS', f_en, (214, 220, 229), tracking=int(ts * 0.06), shadow=(6, 8, (0, 0, 0)), glow=(-3, 0, (62, 224, 168)))
        # 光标块
        d.rectangle([end_x + 6, y + int(ts * 0.10), end_x + 6 + int(ts * 0.42), y + int(ts * 0.92)], fill=(62, 224, 168))
        cy = y + int(ts * 1.16)
        draw_tracked(d, (x + 4, cy), '永不下线', f_cn, (62, 224, 168), tracking=int(ts * 0.14), shadow=(5, 7, (0, 0, 0)))
        ly = cy + int(ts * 1.06)
        d.rectangle([x + 6, ly, x + 6 + int(W * 0.30), ly + 4], fill=(62, 224, 168))
        d.rectangle([x + 6, ly + 12, x + 6 + int(W * 0.16), ly + 15], fill=(35, 42, 52))
    else:
        x, y = 150, int(H * 0.17)
        end_x = draw_tracked(d, (x, y), 'ENDLESS', f_en, (214, 220, 229), tracking=int(ts * 0.06), shadow=(7, 9, (0, 0, 0)), glow=(-3, 0, (62, 224, 168)))
        d.rectangle([end_x + 8, y + int(ts * 0.10), end_x + 8 + int(ts * 0.42), y + int(ts * 0.92)], fill=(62, 224, 168))
        cy = y + int(ts * 1.20)
        draw_tracked(d, (x + 6, cy), '永不下线', f_cn, (62, 224, 168), tracking=int(ts * 0.16), shadow=(6, 8, (0, 0, 0)))
        ly = cy + int(ts * 1.06)
        d.rectangle([x + 8, ly, x + 8 + int(W * 0.40), ly + 5], fill=(62, 224, 168))
        d.rectangle([x + 8, ly + 14, x + 8 + int(W * 0.22), ly + 18], fill=(35, 42, 52))
    return img

def make_square():
    S = 1440
    base = fit_cover(art_img('img-21.jpg'), S, S)
    return decorate(base, S, S, title_scale=1.0, layout='square')

sq = make_square()
save(sq, 'square-1440x1440.png', format='PNG', optimize=True)

def make_banner():
    W, H = 1920, 1080
    base = fit_cover(art_img('img-21.jpg'), W, H)
    return decorate(base, W, H, title_scale=1.0, layout='banner')

bn = make_banner()
save(bn, 'banner-1920x1080.png', format='PNG', optimize=True)

print('materials done ->', OUT)
