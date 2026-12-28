#!/usr/bin/env node
// 构建抖音小站 Canvas 2D 适配工程（publish/douyin/）
// 复用主版本 src/content.js、src/flow.js、src/core.js（去除 WebAudio 合成以符合平台规则），
// 并用 tools/douyin-src/ 下的 Canvas 界面层、Feed/Detail 场景与 SDK 组成标准产物工程。
// 用法：node tools/build-douyin.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'tools', 'douyin-src');
const OUT = path.join(ROOT, 'publish', 'douyin');
const ART = path.join(ROOT, 'assets', 'art');
function write(p, data) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); }
function copyFile(a, b) { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); }
function copyDir(from, to) { fs.mkdirSync(to, { recursive: true }); for (const n of fs.readdirSync(from)) { const f = path.join(from, n), t = path.join(to, n); if (fs.statSync(f).isDirectory()) copyDir(f, t); else copyFile(f, t); } }

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(SRC, OUT);
write(path.join(OUT, 'game', 'content.js'), fs.readFileSync(path.join(ROOT, 'src', 'content.js'), 'utf8'));
write(path.join(OUT, 'game', 'flow.js'), fs.readFileSync(path.join(ROOT, 'src', 'flow.js'), 'utf8'));
let core = fs.readFileSync(path.join(ROOT, 'src', 'core.js'), 'utf8');
const i = core.indexOf('  var AudioSys = {');
const j = core.indexOf('  /* ---------------- 数据辅助', i);
const noop = `  var AudioSys = {
    ensure: function () { return null; },
    tone: function () {}, tick: function () {}, ding: function () {}, error: function () {},
    startHum: function () {}, stopHum: function () {}
  };

`;
if (i >= 0 && j > i) core = core.slice(0, i) + noop + core.slice(j);
core = core.replace('var FAST_RUNTIME = PARAM_FAST;', 'var FAST_RUNTIME = true; // 抖音小站版：加速自动演出延迟，保留全部剧情与操作');
write(path.join(OUT, 'game', 'core.js'), core);
const m = JSON.parse(fs.readFileSync(path.join(ART, 'manifest.json'), 'utf8'));
const images = {};
for (const [k, v] of Object.entries(m.images || {})) images[k] = { src: `assets/art/${k}.jpg`, w: v.w, h: v.h, alt: v.alt };
for (const k of Object.keys(m.chars || {})) { const id = `char-${k}`; if (!images[id]) images[id] = { src: `assets/art/${id}.jpg`, w: 900, h: 1200, alt: id }; }
const chars = {}; for (const k of Object.keys(m.chars || {})) chars[k] = `assets/art/char-${k}.jpg`;
const art = { version: 2, images, hotspots: m.hotspots || {}, notes: m.notes || {}, gallery: m.gallery || [], chars, avatars: {} };
write(path.join(OUT, 'game', 'art-data.js'), 'window.__ENDLESS_ART__ = ' + JSON.stringify(art) + ';\n');
fs.mkdirSync(path.join(OUT, 'assets', 'art'), { recursive: true });
for (const f of fs.readdirSync(ART)) if (f.endsWith('.jpg')) copyFile(path.join(ART, f), path.join(OUT, 'assets', 'art', f));
console.log('[douyin] built ->', OUT);
