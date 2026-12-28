#!/usr/bin/env node
// 构建单文件成品 dist/endless-online.html（内联 CSS / JS / 全部美术资源）
// v1.1：动态读取 manifest.images（img-01..21 + char-*）+ 头像 + gallery/chars/notes/hotspots
// 用法：node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'dist');
const OUT_FILE = path.join(OUT_DIR, 'endless-online.html');
const ART_DIR = path.join(ROOT, 'assets', 'art');

const BASE_IMG_IDS = [
  'img-01', 'img-02', 'img-03', 'img-04', 'img-05', 'img-06', 'img-07', 'img-08',
  'img-09', 'img-10', 'img-11', 'img-12', 'img-13', 'img-14', 'img-15', 'img-16',
  'img-17', 'img-18', 'img-19', 'img-20', 'img-21'
];
const CHAR_KEYS = ['ash', 'mika', '0x04', 'you', 'k'];
const CHAR_IDS = CHAR_KEYS.map((k) => `char-${k}`);
const REQUIRED_IMG_IDS = [...BASE_IMG_IDS, ...CHAR_IDS];
const AVATAR_KEYS = ['ash', 'mika', '0x04', '0x04-synced', 'you'];
const EXT_CANDIDATES = ['png', 'jpg', 'jpeg', 'webp', 'svg'];

const IMG_DEFAULTS = {
  'img-01': { w: 1000, h: 750, alt: '序章：旧机房 ROOM-009 登录终端/监控画面，满屏雪花噪点。' },
  'img-02': { w: 900, h: 1600, alt: '第一章走廊监控：左墙公告板、顶部日光灯与尽头带密码锁的铁门。' },
  'img-03': { w: 1000, h: 750, alt: '第一章铁门特写：锈蚀铁门、密码锁与门牌 3__。' },
  'img-04': { w: 900, h: 1000, alt: '第一章休息室：四张行军床与床边五双旧鞋，最右一双带焦痕。' },
  'img-05': { w: 1000, h: 750, alt: '第二章被踩皱的纸条，中央留白用于叠加文字。' },
  'img-06': { w: 900, h: 1000, alt: '第二章破损绿屏旧 CRT 终端机，屏幕映出模糊人影。' },
  'img-07': { w: 1000, h: 750, alt: '第三章烧焦一角的机房平面图：1 号应急出口、3 号机柜与电源室。' },
  'img-08': { w: 900, h: 1600, alt: '终章极暗弧面 CRT 玻璃与绿色光标余辉。' },
  'img-09': { w: 1000, h: 750, alt: '第一章走廊公告板特写：受潮起皱的纸张、褪色值班表与玻璃裂缝。' },
  'img-10': { w: 1000, h: 750, alt: 'B1层错误日志打印件：旧打印纸、水渍与红笔圈注。' },
  'img-11': { w: 900, h: 1000, alt: '第五双鞋特写：系紧的鞋带与灰黑焦痕。' },
  'img-12': { w: 900, h: 1600, alt: '第二章更暗的循环走廊监控画面：顶灯余光与地面纸条。' },
  'img-13': { w: 1000, h: 750, alt: '系统快照差异档案：左右双栏对比与红笔圈划。' },
  'img-14': { w: 1000, h: 750, alt: '2019-11-14 机房火灾夜监控残帧：3 号机柜浓烟与暗红火光。' },
  'img-15': { w: 1000, h: 750, alt: 'K 的运维工位桌面：值班表、工牌、对讲机与 CRT 绿光。' },
  'img-16': { w: 1000, h: 750, alt: '0x04 摊牌原画：屏幕内外完全对称的两个背影。' },
  'img-17': { w: 900, h: 1200, alt: 'SERVER-00 核心机柜间：黑色机柜阵列与中央绿色旧 CRT。' },
  'img-18': { w: 1000, h: 750, alt: '结局 A《替身登出》原画：走出 Room-009 后回望终端前的另一个你。' },
  'img-19': { w: 1000, h: 750, alt: '结局 B《永久维护》原画：空荡机房里亮着同一张空椅的屏幕。' },
  'img-20': { w: 1000, h: 750, alt: '结局 C《断电》原画：机柜熄灭后，清晨的光从 1 号应急出口透入。' },
  'img-21': { w: 900, h: 1600, alt: '标题主视觉：B1 走廊深处的四个背影与尽头铁门的绿光。' },
  'char-ash': { w: 900, h: 1200, alt: 'Ash：灰蓝冷调，旧外套、战术背包与工牌挂绳的侧影。' },
  'char-mika': { w: 900, h: 1200, alt: 'Mika：低饱和暗粉，耳机与旧便携终端，脸侧带雪花侵蚀。' },
  'char-0x04': { w: 900, h: 1200, alt: '0x04：黑底虚线轮廓与亮绿终端噪点，五官空白。' },
  'char-you': { w: 900, h: 1200, alt: '“你”：亮绿终端光映在侧脸，手端旧终端站在熄灯走廊。' },
  'char-k': { w: 900, h: 1200, alt: 'K：疲惫的运维背影与停在电闸上的手，背景是烧焦值班表。' }
};

function readJSON(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}
function fileSize(p) {
  try { return fs.statSync(p).size; } catch { return 0; }
}
function mimeOf(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.gif') return 'image/gif';
  return 'application/octet-stream';
}
function findArtFile(id, preferred) {
  try {
    if (preferred) {
      const p = path.isAbsolute(preferred) ? preferred : path.join(ROOT, preferred);
      if (fs.existsSync(p) && fileSize(p) > 0) return p;
    }
  } catch {}
  for (const ext of EXT_CANDIDATES) {
    const p = path.join(ART_DIR, `${id}.${ext}`);
    if (fs.existsSync(p) && fileSize(p) > 0) return p;
  }
  return null;
}
function toDataUri(file) {
  const buf = fs.readFileSync(file);
  return `data:${mimeOf(file)};base64,${buf.toString('base64')}`;
}

const manifest = readJSON(path.join(ART_DIR, 'manifest.json')) || {};
const manifestImages = manifest.images && typeof manifest.images === 'object' ? manifest.images : {};
const manifestChars = manifest.chars && typeof manifest.chars === 'object' ? manifest.chars : {};
const manifestGallery = Array.isArray(manifest.gallery) ? manifest.gallery : [];

// id 顺序：manifest.images 的键 → 必需列表 → 其它键
const idSet = [];
function addId(id) { if (id && !idSet.includes(id)) idSet.push(id); }
Object.keys(manifestImages).forEach(addId);
REQUIRED_IMG_IDS.forEach(addId);
Object.keys(manifestChars).forEach((k) => addId(`char-${k}`));
Object.keys(manifestImages).forEach((id) => {
  if (!IMG_DEFAULTS[id]) IMG_DEFAULTS[id] = { w: 1000, h: 1000, alt: id };
});

const devArt = {
  version: manifest.version || 1,
  images: {}, hotspots: manifest.hotspots || {}, notes: manifest.notes || {},
  gallery: manifestGallery, chars: {}, avatars: {}
};
const distArt = {
  version: manifest.version || 1,
  images: {}, hotspots: manifest.hotspots || {}, notes: manifest.notes || {},
  gallery: manifestGallery, chars: {}, avatars: {}
};
const warnings = [];
const missingIds = [];

for (const id of idSet) {
  const m = manifestImages[id] || {};
  let preferred = m.src;
  if (!preferred && id.indexOf('char-') === 0) preferred = manifestChars[id.slice(5)];
  const file = findArtFile(id, preferred);
  const def = IMG_DEFAULTS[id] || { w: 1000, h: 1000, alt: id };
  if (file) {
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    const w = m.w || def.w, h = m.h || def.h, alt = m.alt || def.alt;
    devArt.images[id] = { src: rel, w, h, alt };
    distArt.images[id] = { src: toDataUri(file), w, h, alt };
    if (id.indexOf('char-') === 0) {
      devArt.chars[id.slice(5)] = rel;
      distArt.chars[id.slice(5)] = distArt.images[id].src;
    }
  } else if (REQUIRED_IMG_IDS.includes(id)) {
    missingIds.push(id);
  }
}
// chars：优先 manifest.chars 原始路径（若对应文件存在）；否则已由 char-* 图推导
for (const k of CHAR_KEYS) {
  const cid = `char-${k}`;
  if (!distArt.images[cid]) continue;
  if (manifestChars[k]) {
    const f = findArtFile(cid, manifestChars[k]);
    if (f) devArt.chars[k] = path.relative(ROOT, f).split(path.sep).join('/');
  }
  if (!devArt.chars[k]) devArt.chars[k] = devArt.images[cid].src;
  if (!distArt.chars[k]) distArt.chars[k] = distArt.images[cid].src;
}

for (const key of AVATAR_KEYS) {
  const preferred = manifest.avatars && manifest.avatars[key];
  const file = findArtFile(`avatar-${key}`, preferred);
  if (file) {
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    devArt.avatars[key] = rel;
    distArt.avatars[key] = toDataUri(file);
  } else {
    warnings.push(`缺少头像 avatar-${key}（将使用内置 SVG 兜底）`);
  }
}
if (missingIds.length) {
  warnings.push(`缺少 ${missingIds.length} 张原画：${missingIds.join(', ')}（运行时使用内置 SVG 占位兜底；美术落盘后重跑 build 即可内联）`);
}
if (manifest.version !== 2) {
  warnings.push(`manifest.json version=${manifest.version == null ? '?' : manifest.version}（尚未升级到 v2；沿用可用字段）`);
}

// 写开发用素材映射（相对路径，供根目录 index.html 使用）
const devJs = `/* 由 scripts/build.mjs 自动生成；请勿手改 */\nwindow.__ENDLESS_DEV_ART__ = ${JSON.stringify(devArt, null, 2)};\n`;
fs.writeFileSync(path.join(ROOT, 'src', 'art-data.js'), devJs, 'utf8');

// 读取并内联
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8');
const linkTag = `<link rel="stylesheet" href="src/styles.css">`;
if (!html.includes(linkTag)) warnings.push(`index.html 未找到 ${linkTag}`);
html = html.replace(linkTag, `<style>\n${css}\n</style>`);

// 内联美术 JSON 放入 <head>，避免占用 <body> 文本节点（减少测试探针/无障碍树对 5MB base64 的重复扫描）
const artJson = JSON.stringify(distArt).replace(/<\/script/gi, '<\\/script');
if (!html.includes('</head>')) warnings.push('index.html 未找到 </head>');
html = html.replace(
  '</head>',
  `  <script>window.__ENDLESS_ART__ = ${artJson};</script>\n</head>`
);
html = html.replace(/<script src="src\/art-data\.js"><\/script>\s*/, '');

const scriptFiles = ['content.js', 'core.js', 'ui.js', 'overlays.js', 'flow.js', 'app.js'];
for (const f of scriptFiles) {
  const js = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').replace(/<\/script/gi, '<\\/script');
  const tag = `<script src="src/${f}"></script>`;
  if (!html.includes(tag)) warnings.push(`index.html 未找到 ${tag}`);
  html = html.replace(tag, `<script>\n/* ---- ${f} ---- */\n${js}\n</script>`);
}
if (/<script\s+src=|<link\s+rel="stylesheet"\s+href="src\//i.test(html)) {
  warnings.push('仍有未内联的本地脚本/样式引用，请检查 index.html');
}
html = html.replace('<!doctype html>', '<!doctype html>\n<!-- 《ENDLESS // 永不下线》单文件离线成品 · built by scripts/build.mjs -->');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_FILE, html, 'utf8');
const bytes = Buffer.byteLength(html, 'utf8');
const mb = (bytes / 1024 / 1024).toFixed(2);
const dataImgCount = (html.match(/data:image\//g) || []).length;
console.log(`[build] dist/endless-online.html 生成完成：${mb} MB，内联原画 ${Object.keys(distArt.images).length}/${REQUIRED_IMG_IDS.length}（img + char），头像 ${Object.keys(distArt.avatars).length}/${AVATAR_KEYS.length}，gallery ${distArt.gallery.length} 项，manifest v${manifest.version || 1}`);
if (bytes > 13 * 1024 * 1024) console.log(`[build] 警告：dist 超过 13MB 目标（${mb} MB）`);
if (warnings.length) {
  console.log('[build] 提示：');
  warnings.forEach((w) => console.log('  - ' + w));
}
