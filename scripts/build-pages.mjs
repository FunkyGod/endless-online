#!/usr/bin/env node
// Cloudflare Pages 构建入口：生成单文件成品，并输出 dist/index.html 作为站点首页。
// 用法：node scripts/build-pages.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build.mjs')], { cwd: ROOT, stdio: 'inherit' });
const src = path.join(ROOT, 'dist', 'endless-online.html');
const dst = path.join(ROOT, 'dist', 'index.html');
fs.copyFileSync(src, dst);
console.log('[build-pages] dist/index.html <- dist/endless-online.html', fs.statSync(dst).size, 'B');
