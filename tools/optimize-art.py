#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""为多平台适配包把 26 张原画压缩为 WebP，并复制头像/图标到 publish/common/assets/art/。
主版本 assets/art 与 dist/endless-online.html 不受影响。"""
import os, glob, shutil
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'art')
OUT = os.path.join(ROOT, 'publish', 'common', 'assets', 'art')
os.makedirs(OUT, exist_ok=True)

total = 0
for f in sorted(glob.glob(os.path.join(SRC, '*.jpg'))):
    name = os.path.splitext(os.path.basename(f))[0]
    im = Image.open(f).convert('RGB')
    dst = os.path.join(OUT, name + '.webp')
    im.save(dst, 'WEBP', quality=62, method=6)
    total += os.path.getsize(dst)
for f in sorted(glob.glob(os.path.join(SRC, 'avatar-*.svg'))):
    shutil.copyfile(f, os.path.join(OUT, os.path.basename(f)))
print('webp total:', total, 'bytes', round(total / 1024 / 1024, 2), 'MiB ->', OUT)
