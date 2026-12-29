#!/usr/bin/env node
// 构建《ENDLESS // 永不下线》多平台适配产物（不修改主版本 dist/endless-online.html、src/）
// 前置：python tools/optimize-art.py（生成 publish/common/assets/art/*.webp）
// 用法：node tools/build-adapters.mjs
// 产物：publish/taptap-platform/endless-h5.zip、publish/taptap-play/、publish/xiaohongshu/ 与 endless-online-xhs-1.0.0.zip
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'publish');
const MAT = path.join(PUB, 'materials');
const COMMON_ART = path.join(PUB, 'common', 'assets', 'art');
const SRC = path.join(ROOT, 'src');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'art', 'manifest.json'), 'utf8'));

function write(p, data) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); }
function copyFile(a, b) { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); }
function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    const f = path.join(from, name), t = path.join(to, name);
    if (fs.statSync(f).isDirectory()) copyDir(f, t); else fs.copyFileSync(f, t);
  }
}
function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }

// ---------- 极简 ZIP ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
  return t;
})();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function makeZip(entries) {
  const chunks = [], central = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const content = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    const compressed = zlib.deflateRawSync(content, { level: 9 });
    const crc = crc32(content);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8); local.writeUInt16LE(0, 10); local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(content.length, 22);
    local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
    chunks.push(local, nameBuf, compressed);
    central.push({ nameBuf, crc, csize: compressed.length, usize: content.length, offset });
    offset += 30 + nameBuf.length + compressed.length;
  }
  const cc = []; let cs = 0;
  for (const e of central) {
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x031e, 4); c.writeUInt16LE(20, 6);
    c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10); c.writeUInt16LE(0, 12); c.writeUInt16LE(0, 14);
    c.writeUInt32LE(e.crc, 16); c.writeUInt32LE(e.csize, 20); c.writeUInt32LE(e.usize, 24);
    c.writeUInt16LE(e.nameBuf.length, 28); c.writeUInt16LE(0, 30); c.writeUInt16LE(0, 32);
    c.writeUInt16LE(0, 34); c.writeUInt16LE(0, 36); c.writeUInt32LE(0, 38); c.writeUInt32LE(e.offset, 42);
    cc.push(c, e.nameBuf); cs += 46 + e.nameBuf.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(0, 4); end.writeUInt16LE(0, 6);
  end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10);
  end.writeUInt32LE(cs, 12); end.writeUInt32LE(offset, 16); end.writeUInt16LE(0, 20);
  return Buffer.concat([...chunks, ...cc, end]);
}
function zipDir(dir, prefix = '') {
  const entries = [];
  const walk = (d, rel) => {
    for (const name of fs.readdirSync(d).sort()) {
      const f = path.join(d, name); const r = rel ? `${rel}/${name}` : name;
      if (fs.statSync(f).isDirectory()) walk(f, r); else entries.push({ name: `${prefix}${r}`, data: fs.readFileSync(f) });
    }
  };
  walk(dir, '');
  return makeZip(entries);
}

// ---------- 拆分版美术数据 ----------
function buildArtData() {
  const images = {};
  for (const [id, info] of Object.entries(manifest.images || {})) {
    images[id] = { src: `./assets/art/${id}.webp`, w: info.w, h: info.h, alt: info.alt };
  }
  for (const k of Object.keys(manifest.chars || {})) {
    const id = `char-${k}`;
    if (!images[id]) images[id] = { src: `./assets/art/${id}.webp`, w: 900, h: 1200, alt: id };
  }
  const chars = {};
  for (const k of Object.keys(manifest.chars || {})) chars[k] = `./assets/art/char-${k}.webp`;
  const avatars = {};
  for (const k of Object.keys(manifest.avatars || {})) avatars[k] = `./assets/art/avatar-${k}.svg`;
  return { version: manifest.version || 2, images, hotspots: manifest.hotspots || {}, notes: manifest.notes || {}, gallery: manifest.gallery || [], chars, avatars };
}
const ART_DATA = buildArtData();
const ART_JS = '/* 拆分包美术映射（相对路径，图片按需加载） */\nwindow.__ENDLESS_ART__ = ' + JSON.stringify(ART_DATA) + ';\n';
const SCRIPT_ORDER = ['art-data.js', 'content.js', 'core.js', 'ui.js', 'overlays.js', 'flow.js', 'app.js'];

function copyCommon(out) {
  copyDir(COMMON_ART, path.join(out, 'assets', 'art'));
  for (const f of ['content.js', 'core.js', 'ui.js', 'overlays.js', 'flow.js', 'app.js']) {
    copyFile(path.join(SRC, f), path.join(out, 'src', f));
  }
  write(path.join(out, 'src', 'art-data.js'), ART_JS);
}
function baseHtml(extraBodyTop = '', extraScripts = [], extraHead = '') {
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (extraHead) html = html.replace('</head>', extraHead + '\n</head>');
  if (extraBodyTop) html = html.replace('<body>', '<body>\n' + extraBodyTop);
  if (extraScripts.length) {
    html = html.replace('</body>', extraScripts.map((s) => `<script src="${s}"></script>`).join('\n') + '\n</body>');
  }
  return html;
}
const PLAIN_CSS = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8');

// ============================================================
// 1) TapTap 开发者平台 H5 包（多文件拆分，首包小）
// ============================================================
{
  const dir = path.join(PUB, 'taptap-platform', 'endless-online');
  rmrf(dir);
  copyCommon(dir);
  write(path.join(dir, 'src', 'styles.css'), PLAIN_CSS);
  // TapTap 开发者平台 H5 专属：官方生成的激励视频管理模板 + 玩家主动点击的可选提示入口
  const tapSrc = path.join(ROOT, 'tools', 'taptap-platform-src');
  copyFile(path.join(tapSrc, 'AdManager.js'), path.join(dir, 'src', 'AdManager.js'));
  copyFile(path.join(tapSrc, 'tap-reward.js'), path.join(dir, 'src', 'tap-reward.js'));
  copyFile(path.join(tapSrc, 'tap-reward.css'), path.join(dir, 'src', 'tap-reward.css'));
  write(path.join(dir, 'index.html'), baseHtml(
    '',
    ['./src/AdManager.js', './src/tap-reward.js'],
    '<link rel="stylesheet" href="src/tap-reward.css">'
  ));
  const zip = zipDir(path.join(PUB, 'taptap-platform', 'endless-online'), 'endless-online/');
  const out = path.join(PUB, 'taptap-platform', 'endless-h5.zip');
  write(out, zip);
  const sz = fs.readdirSync(dir, { recursive: true }).reduce((n, f) => { const p = path.join(dir, f); return n + (fs.statSync(p).isFile() ? fs.statSync(p).size : 0); }, 0);
  console.log('[taptap-platform] dir', sz, 'B, zip', zip.length, 'B ->', out);
}

// ============================================================
// 2) TapTap Play 社区版
// ============================================================
const TAP_BRIDGE = `/*
 * TapTap Play host bridge for 《ENDLESS // 永不下线》
 * classic script; postMessage only (__h host -> __g game); feedStore localStorage shim;
 * safe area CSS vars --tap-t/b/r/l; ready + state heartbeat.
 */
(function () {
  'use strict';
  var IN_FEED = window.parent !== window;
  var host = { inFeed: IN_FEED, mode: 'human', running: !IN_FEED, muted: false, safe: { top: 0, bottom: 0, right: 0, left: 0 }, ready: false };
  window.__TAP_PLAY__ = host;
  function send(type, payload) {
    if (!IN_FEED) return;
    try {
      var msg = { __g: 1, type: type };
      if (payload) for (var k in payload) if (Object.prototype.hasOwnProperty.call(payload, k)) msg[k] = payload[k];
      parent.postMessage(msg, '*');
    } catch (e) { /* ignore */ }
  }
  var feedStore = {};
  if (IN_FEED) {
    try { feedStore = (JSON.parse(window.name || '{}').feedStore) || {}; } catch (e) { feedStore = {}; }
    var shim = {
      getItem: function (key) { return Object.prototype.hasOwnProperty.call(feedStore, key) ? feedStore[key] : null; },
      setItem: function (key, val) { feedStore[key] = String(val); send('store', { data: feedStore }); },
      removeItem: function (key) { delete feedStore[key]; send('store', { data: feedStore }); },
      clear: function () { feedStore = {}; send('store', { data: feedStore }); },
      key: function (i) { var keys = Object.keys(feedStore); return i >= 0 && i < keys.length ? keys[i] : null; }
    };
    try { Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return shim; } }); }
    catch (e) { try { window.localStorage = shim; } catch (e2) { /* ignore */ } }
  }
  function applySafe(s) {
    s = s || {};
    host.safe = { top: Number(s.top) || 0, bottom: Number(s.bottom) || 0, right: Number(s.right) || 0, left: Number(s.left) || 0 };
    var st = document.documentElement.style;
    st.setProperty('--tap-t', host.safe.top + 'px');
    st.setProperty('--tap-b', host.safe.bottom + 'px');
    st.setProperty('--tap-r', host.safe.right + 'px');
    st.setProperty('--tap-l', host.safe.left + 'px');
  }
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.__h !== 1 || (IN_FEED && e.source !== window.parent)) return;
    if (m.type === 'init') { if (m.safe) applySafe(m.safe); host.mode = m.mode || 'human'; host.muted = !!m.muted; }
    else if (m.type === 'run') host.running = !!m.on;
    else if (m.type === 'mode') host.mode = m.mode || 'human';
    else if (m.type === 'safe') applySafe(m.safe || {});
    else if (m.type === 'mute') host.muted = !!m.muted;
  });
  function markReady() {
    if (host.ready) return;
    host.ready = true;
    send('ready', { state: 'title' });
  }
  function scheduleReady() {
    var tries = 0;
    (function tick() {
      var ok = false;
      try { ok = !!(window.__ENDLESS_TEST__ && document.querySelector('[data-testid="start-screen"]')); } catch (e) {}
      if (ok || tries++ > 150) { setTimeout(markReady, 0); return; }
      setTimeout(tick, 60);
    })();
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') scheduleReady();
  else window.addEventListener('DOMContentLoaded', scheduleReady);
  setInterval(function () {
    if (!IN_FEED || !host.ready || !host.running) return;
    try { send('state', { state: (window.__ENDLESS_TEST__ && window.__ENDLESS_TEST__.getState().state) || 'playing' }); } catch (e) { send('state', { state: 'playing' }); }
  }, 1000);
})();
`;

const META_ZH = {
  title: 'ENDLESS // 永不下线',
  desc: '免费无广告无内购的离线伪界面图文解谜，约 20–35 分钟，26 张原画，3 个结局。',
  howto: ['点「接入服务器」进入 2019 年停运的旧网游移植版', '在终端 / 频道 / 缓存之间交叉比对线索、输入指令', '输入密码 319 打开铁门，连续后退 3 次走出循环', '做出选择，解锁 3 个可归档结局与隐藏彩蛋'],
  hint: '纯图文推理解谜 · 离线单机 · 3 个结局',
  tags: ['解谜', '悬疑', '文字', '剧情']
};
const LOCALE_META = {
  'zh-CN': META_ZH,
  'zh-TW': { title: 'ENDLESS // 永不下線', desc: '完全免費、無廣告、無內購的單機離線純圖文偽界面解謎。約 20–35 分鐘，26 張原創原畫，3 個結局。', howto: ['點「接入伺服器」進入 2019 年停運的舊網遊移植版', '在終端 / 頻道 / 快取之間交叉比對線索、輸入指令', '輸入密碼 319 打開鐵門，連續後退 3 次走出循環', '做出選擇，解鎖 3 個可歸檔結局與隱藏彩蛋'], hint: '純圖文推理解謎 · 離線單機 · 3 個結局', tags: ['解謎', '懸疑', '文字', '劇情', '獨立'] },
  en: { title: 'ENDLESS // Never Offline', desc: 'A completely free, ad-free, offline story-driven horror puzzle game. 20–35 minutes, 26 original artworks, 3 endings.', howto: ['Tap "Connect to Server" to enter a shut-down 2019 online game port', 'Cross-check clues across Terminal, Channels and Cache; type commands', 'Enter code 319 to open the iron door; step back 3 times to break the loop', 'Make your choice and unlock 3 archive endings plus hidden secrets'], hint: 'Text puzzle · Offline · 3 endings', tags: ['Puzzle', 'Mystery', 'Text', 'Story', 'Indie'] },
  'zh-TW-in': null,
  ja: { title: 'ENDLESS // 永不下线', desc: '完全無料・広告なし・課金なしのオフライン文字主体ホラー謎解き。約 20〜35 分、オリジナル原画 26 枚、3 つのエンディング。', howto: ['「サーバーに接続」をタップして 2019 年に終了した旧オンラインゲームの移植版へ', 'ターミナル／チャンネル／キャッシュを照らし合わせ、コマンドを入力', 'パスワード 319 で鉄扉を開き、3 回後退してループを抜ける', '選択を重ねて 3 つのエンディングと隠し要素を解放'], hint: '文字主体の謎解き・オフライン・3 エンディング', tags: ['謎解き', 'ミステリー', 'テキスト', 'ストーリー', 'インディー'] },
  ko: { title: 'ENDLESS // 영원히 오프라인', desc: '완전 무료, 광고·결제 없는 오프라인 텍스트 공포 퍼즐. 약 20–35분, 오리지널 원화 26장, 3가지 엔딩.', howto: ['"서버 접속"을 눌러 2019년 종료된 온라인 게임 이식판에 진입', '터미널 / 채널 / 캐시를 교차 확인하고 명령어 입력', '비밀번호 319로 철문을 열고 3번 뒤로 물러나 루프 탈출', '선택을 통해 3가지 엔딩과 숨겨진 요소 해금'], hint: '텍스트 퍼즐 · 오프라인 · 3 엔딩', tags: ['퍼즐', '미스터리', '텍스트', '스토리', '인디'] },
  es: { title: 'ENDLESS // Nunca sin conexión', desc: 'Puzle de terror narrativo sin conexión, gratis, sin anuncios ni compras. 20–35 minutos, 26 ilustraciones originales y 3 finales.', howto: ['Toca "Conectar al servidor" para entrar en un juego en línea cerrado en 2019', 'Cruza pistas entre Terminal, Canales y Caché; escribe comandos', 'Introduce el código 319 para abrir la puerta; retrocede 3 veces para romper el bucle', 'Toma tu decisión y desbloquea 3 finales y secretos ocultos'], hint: 'Puzle de texto · Sin conexión · 3 finales', tags: ['Puzle', 'Misterio', 'Texto', 'Historia', 'Indie'] },
  fr: { title: 'ENDLESS // Jamais hors ligne', desc: 'Puzzle d’horreur narratif hors ligne, gratuit, sans pub ni achats. 20–35 minutes, 26 illustrations originales, 3 fins.', howto: ['Touchez « Se connecter au serveur » pour entrer dans un jeu en ligne fermé en 2019', 'Croisez les indices entre Terminal, Canaux et Cache ; tapez des commandes', 'Entrez le code 319 pour ouvrir la porte ; reculez 3 fois pour briser la boucle', 'Faites vos choix et débloquez 3 fins et des secrets'], hint: 'Puzzle textuel · Hors ligne · 3 fins', tags: ['Puzzle', 'Mystère', 'Texte', 'Histoire', 'Indé'] },
  de: { title: 'ENDLESS // Nie wieder offline', desc: 'Kostenloses Offline-Text-Horror-Rätsel ohne Werbung oder Käufe. 20–35 Minuten, 26 Original-Artworks, 3 Enden.', howto: ['Tippe auf „Mit Server verbinden“, um ein 2019 abgeschaltetes Online-Spiel zu betreten', 'Vergleiche Hinweise in Terminal, Kanälen und Cache; gib Befehle ein', 'Gib Code 319 ein, um die Tür zu öffnen; gehe 3-mal zurück, um die Schleife zu durchbrechen', 'Triff deine Wahl und schalte 3 Enden sowie Geheimnisse frei'], hint: 'Texträtsel · Offline · 3 Enden', tags: ['Rätsel', 'Mystery', 'Text', 'Story', 'Indie'] },
  'pt-BR': { title: 'ENDLESS // Nunca Offline', desc: 'Puzzle de terror narrativo offline, grátis, sem anúncios ou compras. 20–35 minutos, 26 artes originais e 3 finais.', howto: ['Toque em "Conectar ao servidor" para entrar em um jogo online encerrado em 2019', 'Cruze pistas entre Terminal, Canais e Cache; digite comandos', 'Digite o código 319 para abrir a porta; recue 3 vezes para quebrar o loop', 'Faça sua escolha e desbloqueie 3 finais e segredos'], hint: 'Puzzle de texto · Offline · 3 finais', tags: ['Puzzle', 'Mistério', 'Texto', 'História', 'Indie'] },
  ru: { title: 'ENDLESS // Никогда не офлайн', desc: 'Бесплатная офлайн-головоломка-хоррор без рекламы и покупок. 20–35 минут, 26 авторских иллюстраций, 3 концовки.', howto: ['Нажмите «Подключиться к серверу», чтобы войти в порт закрытой в 2019 году игры', 'Сопоставляйте улики в Терминале, Каналах и Кэше; вводите команды', 'Введите код 319, чтобы открыть дверь; отступите 3 раза, чтобы разорвать цикл', 'Сделайте выбор и откройте 3 концовки и секреты'], hint: 'Текстовая головоломка · Офлайн · 3 концовки', tags: ['Головоломка', 'Мистика', 'Текст', 'Сюжет', 'Инди'] },
  id: { title: 'ENDLESS // Tak Pernah Offline', desc: 'Teka-teki horor naratif offline gratis tanpa iklan atau pembelian. 20–35 menit, 26 karya seni orisinal, 3 akhir.', howto: ['Ketuk "Hubungkan ke Server" untuk masuk ke port game online yang ditutup tahun 2019', 'Cocokkan petunjuk di Terminal, Kanal, dan Cache; ketik perintah', 'Masukkan kode 319 untuk membuka pintu; mundur 3 kali untuk memutus loop', 'Buat pilihan dan buka 3 akhir serta rahasia tersembunyi'], hint: 'Teka-teki teks · Offline · 3 akhir', tags: ['Teka-teki', 'Misteri', 'Teks', 'Cerita', 'Indie'] },
  th: { title: 'ENDLESS // ไม่มีวันออฟไลน์', desc: 'เกมปริศนาสยองขวัญแนวข้อความออฟไลน์ ฟรี ไม่มีโฆษณาและไม่มีการซื้อในเกม ประมาณ 20–35 นาที ภาพวาดต้นฉบับ 26 ภาพ 3 ตอนจบ', howto: ['แตะ "เชื่อมต่อเซิร์ฟเวอร์" เพื่อเข้าเกมออนไลน์เก่าที่ปิดในปี 2019', 'เทียบเบาะแสระหว่างเทอร์มินัล แชแนล และแคช แล้วพิมพ์คำสั่ง', 'ใส่รหัส 319 เพื่อเปิดประตูเหล็ก ถอยหลัง 3 ครั้งเพื่อออกจากลูป', 'เลือกเส้นทางของคุณเพื่อปลดล็อก 3 ตอนจบและความลับ'], hint: 'ปริศนาข้อความ · ออฟไลน์ · 3 ตอนจบ', tags: ['ปริศนา', 'ลึกลับ', 'ข้อความ', 'เนื้อเรื่อง', 'อินดี้'] },
  vi: { title: 'ENDLESS // Không Bao Giờ Offline', desc: 'Game giải đố kinh dị kể chữ ngoại tuyến, miễn phí, không quảng cáo hay mua trong ứng dụng. 20–35 phút, 26 tranh gốc, 3 kết thúc.', howto: ['Chạm "Kết nối máy chủ" để vào bản chuyển thể game online đã đóng năm 2019', 'Đối chiếu manh mối giữa Terminal, Kênh và Bộ đệm; nhập lệnh', 'Nhập mã 319 để mở cửa sắt; lùi lại 3 lần để phá vỡ vòng lặp', 'Đưa ra lựa chọn và mở khóa 3 kết thúc cùng bí mật'], hint: 'Giải đố chữ · Ngoại tuyến · 3 kết thúc', tags: ['Giải đố', 'Bí ẩn', 'Chữ', 'Cốt truyện', 'Indie'] },
  ar: { title: 'ENDLESS // لن تكون دون اتصال أبداً', desc: 'لغز رعب نصي للعب دون اتصال، مجاني، بلا إعلانات أو مشتريات. 20–35 دقيقة، 26 رسماً أصلياً، 3 نهايات.', howto: ['اضغط «الاتصال بالخادم» لدخول نسخة منقولة من لعبة أونلاين أُغلقت عام 2019', 'قارن الأدلة بين الطرفية والقنوات والذاكرة المؤقتة؛ اكتب الأوامر', 'أدخل الرمز 319 لفتح الباب الحديدي؛ ارجع 3 مرات لكسر الحلقة', 'اتخذ قرارك وافتح 3 نهايات وأسراراً مخفية'], hint: 'لغز نصي · دون اتصال · 3 نهايات', tags: ['ألغاز', 'غموض', 'نص', 'قصة', 'مستقل'] },
};
delete LOCALE_META['zh-TW-in'];

{
  const out = path.join(PUB, 'taptap-play');
  rmrf(out);
  copyCommon(out);
  write(path.join(out, 'src', 'styles.css'), PLAIN_CSS + `
/* TapTap Play 宿主安全区 */
:root { --tap-t: 0px; --tap-b: 0px; --tap-r: 0px; --tap-l: 0px; }
.status-bar { padding-top: calc(4px + env(safe-area-inset-top, 0px) + var(--tap-t)); padding-left: calc(10px + var(--tap-l)); padding-right: calc(10px + var(--tap-r)); }
.tabbar { padding-bottom: calc(6px + env(safe-area-inset-bottom, 0px) + var(--tap-b)); }
.title-bg img { padding-top: var(--tap-t); }
.title-actions, .start-inner { padding-left: var(--tap-l); padding-right: var(--tap-r); }
`);
  write(path.join(out, 'index.html'), baseHtml('<script src="./tap-host-bridge.js"></script>'));
  write(path.join(out, 'tap-host-bridge.js'), TAP_BRIDGE);
  const game = {
    title: 'ENDLESS // 永不下线',
    slug: 'endless-online',
    desc: META_ZH.desc,
    category: 'puzzle',
    tags: META_ZH.tags,
    howto: META_ZH.howto,
    hint: META_ZH.hint,
    inputs: ['tap', 'mouse', 'keyboard'],
    platforms: ['mobile', 'desktop'],
    orientation: 'portrait',
    cover: 'cover.webp',
    poster: '#0B0D10',
    mark: '▣',
    ai: false,
    devModel: 'undisclosed',
  };
  write(path.join(out, 'game.json'), JSON.stringify(game, null, 2) + '\n');
  for (const [lang, m] of Object.entries(LOCALE_META)) {
    write(path.join(out, 'locales', `${lang}.json`), JSON.stringify({ _meta: { title: m.title, desc: m.desc, howto: m.howto, hint: m.hint, tags: m.tags }, ui: {} }, null, 2) + '\n');
  }
  copyFile(path.join(MAT, 'tap-cover-600x800.webp'), path.join(out, 'cover.webp'));
  copyFile(path.join(MAT, 'tap-cover-600x800.jpg'), path.join(out, 'cover.jpg'));
  const sz = fs.readdirSync(out, { recursive: true }).reduce((n, f) => { const p = path.join(out, f); return n + (fs.statSync(p).isFile() ? fs.statSync(p).size : 0); }, 0);
  console.log('[taptap-play]', sz, 'B ->', out);
}

// ============================================================
// 3) 小红书小工具（经典脚本、外置资源、Chrome 61 回退、静态首屏）
// ============================================================
function legacyCss(css) {
  let s = css;
  // env() 在 Chrome 61 不支持：安全区由容器统一控制，置 0
  s = s.replace(/env\(safe-area-inset-(top|bottom|left|right),\s*0px\)/g, '0px');
  // inset → 四边
  s = s.replace(/^(\s*)inset:\s*0;/gm, '$1top: 0; right: 0; bottom: 0; left: 0;');
  // dvh → vh
  s = s.replace(/100dvh/g, '100vh');
  // clamp() 回退为中间值
  s = s.replace(/^(\s*)([a-z-]+):\s*clamp\(([^,]+),\s*([^,]+),\s*([^)]+)\);/gm, '$1$2: $4;');
  // min(x, 100%) → x + max-width
  s = s.replace(/^(\s*)(width|height):\s*min\(([^,]+),\s*100%\);/gm, '$1$2: $3;\n$1max-$2: 100%;');
  // aspect-ratio：平面图容器用 padding-top 回退；图鉴缩略图回到自然高度
  s = s.replace(/\.scratch-wrap \{([\s\S]*?)aspect-ratio: 4 \/ 3;/, '.scratch-wrap {$1height: 0; padding-top: 75%;');
  s = s.replace(/(\.gallery-item img \{[\s\S]*?)aspect-ratio: 4 \/ 3;/, '$1');
  // flex gap 与 grid gap 回退（按块解析，保留 @media 结构）
  s = s.replace(/([^{}]+)\{([^{}]*)\}/g, (whole, sel, body) => {
    const selTrim = sel.trim();
    if (!/\.|#|\[/.test(selTrim) || selTrim.includes('@')) return whole;
    const gapM = body.match(/^([ \t]*)gap:\s*([0-9.]+)px;/m);
    if (!gapM) return whole;
    const px = gapM[2];
    if (/display:\s*grid/.test(body)) {
      return `${sel}{${body.replace(/^([ \t]*)gap:/m, '$1grid-gap: ' + px + 'px;\n$1gap:')}}`;
    }
    if (/display:\s*(inline-)?flex/.test(body)) {
      const col = /flex-direction:\s*column/.test(body);
      const rule = `${selTrim} > * + * { margin-${col ? 'top' : 'left'}: ${px}px !important; }`;
      return `${sel}{${body}}\n@supports not (inset: 0px) { ${rule} }`;
    }
    return whole;
  });
  return s;
}
{
  const out = path.join(PUB, 'xiaohongshu');
  rmrf(out);
  copyCommon(out);
  // 去掉被禁用的 navigator.getBattery 调用
  let flow = fs.readFileSync(path.join(SRC, 'flow.js'), 'utf8');
  const lowStart = flow.indexOf('  function checkLowBattery() {');
  const lowEnd = flow.indexOf('  function enterFinale() {', lowStart);
  if (lowStart >= 0 && lowEnd > lowStart) {
    flow = flow.slice(0, lowStart) + `  function checkLowBattery() {
    // 小工具容器禁用电池信息接口：低电量彩蛋在平台副本中安全跳过
    if (S.lowBatteryChecked) return;
    S.lowBatteryChecked = true;
  }
` + flow.slice(lowEnd);
  }
  write(path.join(out, 'src', 'flow.js'), flow);
  const bootCss = `
#bootSplash {
  position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 9999;
  display: flex; align-items: center; justify-content: center;
  background: #0B0D10; color: #D6DCE5; text-align: center;
  transition: opacity .25s ease;
}
#bootSplash.bs-hide { opacity: 0; pointer-events: none; }
#bootSplash .bs-card { max-width: 320px; padding: 0 24px; font-family: ui-monospace, Consolas, monospace; }
#bootSplash .bs-title { font-size: 30px; font-weight: 800; letter-spacing: 2px; margin: 0 0 12px; color: #3EE0A8; text-shadow: 0 0 18px rgba(62,224,168,.45); }
#bootSplash .bs-sub { font-size: 13px; line-height: 1.8; margin: 0; color: #9FB3C8; }
#bootSplash .bs-loading { margin-top: 16px; font-size: 11px; letter-spacing: 1px; color: #6B7785; }
`;
  write(path.join(out, 'src', 'styles.css'), legacyCss(PLAIN_CSS) + bootCss);
  write(path.join(out, 'src', 'boot.js'), `(function () {
  'use strict';
  var t0 = Date.now();
  function hide() {
    var el = document.getElementById('bootSplash');
    if (!el) return;
    el.className = 'bs-hide';
    setTimeout(function () { if (el && el.parentNode) el.parentNode.removeChild(el); }, 320);
  }
  function check() {
    if (window.__ENDLESS_TEST__ && document.querySelector('[data-testid="start-btn"]')) { hide(); return; }
    if (Date.now() - t0 > 15000) { hide(); return; }
    setTimeout(check, 60);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check);
  else check();
})();
`);
  const splash = `<div id="bootSplash" role="status" aria-label="ENDLESS // 永不下线">
  <div class="bs-card">
    <div class="bs-title">ENDLESS // 永不下线</div>
    <p class="bs-sub">完全免费、无广告、无内购的单机离线纯图文解谜<br>约 20–35 分钟 · 26 张原创原画 · 3 个结局</p>
    <div class="bs-loading">正在载入会话…</div>
  </div>
</div>`;
  const html = baseHtml(splash, ['./src/boot.js'])
    .replace('<meta name="description"', '<meta name="description"');
  write(path.join(out, 'index.html'), html);
  const zip = zipDir(out);
  const zp = path.join(PUB, 'endless-online-xhs-1.0.0.zip');
  write(zp, zip);
  const files = fs.readdirSync(out, { recursive: true }).filter((f) => fs.statSync(path.join(out, f)).isFile()).length;
  console.log('[xiaohongshu]', files, 'files, zip', zip.length, 'B ->', zp);
}

console.log('adapters done.');
