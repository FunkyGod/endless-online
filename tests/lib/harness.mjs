// Playwright E2E harness for 《ENDLESS // 永不下线》
// All selectors come from docs/GAME_SPEC.md §7.2 (data-testid or matching id).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT = path.resolve(__dirname, '..', '..');

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = [
    path.join(ROOT, 'tests', 'node_modules', 'playwright-core'),
    path.join(ROOT, 'tests', 'node_modules', 'playwright'),
    'playwright-core',
  ];
  for (const c of candidates) {
    try {
      const p = require(c);
      if (p && p.chromium) return p;
    } catch (_) { /* try next */ }
  }
  throw new Error('无法加载 playwright-core：请先在 tests/ 目录执行 npm install');
}
const { chromium } = loadPlaywright();

export function tid(id) {
  return `[data-testid="${id}"], #${id}`;
}

export function resolveTargets(mode = 'auto') {
  const distPath = path.join(ROOT, 'dist', 'endless-online.html');
  const indexPath = path.join(ROOT, 'index.html');
  const hasDist = fs.existsSync(distPath);
  const hasIndex = fs.existsSync(indexPath);
  return { hasDist, hasIndex, distPath, indexPath, mode };
}

function findChrome() {
  const envPath = process.env.CHROME_PATH || process.env.PLAYWRIGHT_CHROME_EXECUTABLE;
  const candidates = [
    envPath,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  // fallback: playwright chromium cache on this machine
  const cacheRoot = path.join(process.env.LOCALAPPDATA || path.join(require('node:os').homedir(), 'AppData', 'Local'), 'ms-playwright');
  try {
    if (fs.existsSync(cacheRoot)) {
      const dirs = fs.readdirSync(cacheRoot).filter((d) => d.startsWith('chromium-')).sort().reverse();
      for (const d of dirs) {
        for (const rel of ['chrome-win/chrome.exe', 'chrome-win64/chrome.exe', 'chrome-win/chrome-headless-shell.exe']) {
          const p = path.join(cacheRoot, d, rel);
          if (fs.existsSync(p)) return p;
        }
      }
    }
  } catch (_) { /* ignore */ }
  return null;
}

export async function launchBrowser({ headless = true } = {}) {
  const executablePath = findChrome();
  const opts = {
    headless,
    args: ['--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-background-networking'],
  };
  if (executablePath) opts.executablePath = executablePath;
  const browser = await chromium.launch(opts);
  browser.__endlessExecutable = executablePath || '(playwright bundled)';
  return browser;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

export async function startStaticServer(rootDir = ROOT) {
  const server = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url, 'http://127.0.0.1');
      if (reqUrl.pathname === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      let rel = decodeURIComponent(reqUrl.pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const abs = path.resolve(rootDir, '.' + rel);
      if (!abs.startsWith(path.resolve(rootDir))) {
        res.writeHead(403);
        res.end('forbidden');
        return;
      }
      if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('404 ' + rel);
        return;
      }
      const ext = path.extname(abs).toLowerCase();
      res.writeHead(200, {
        'content-type': MIME[ext] || 'application/octet-stream',
        'cache-control': 'no-store',
      });
      fs.createReadStream(abs).pipe(res);
    } catch (e) {
      res.writeHead(500);
      res.end(String(e));
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  return {
    baseUrl: `http://127.0.0.1:${port}/index.html`,
    base: `http://127.0.0.1:${port}/`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export function targetUrl(target) {
  return target.kind === 'dist' ? pathToFileURL(target.path).href : target.baseUrl;
}

// ---------------------------------------------------------------------------
// In-page state readers. Helpers are injected into every page via addInitScript
// so waitForFunction callbacks can call window.__e2e.*
// ---------------------------------------------------------------------------
function installPageHelpers() {
  const readState = () => {
    const out = {};
    try { out.save = JSON.parse(localStorage.getItem('endless.save.v1') || 'null'); } catch (e) { out.saveErr = String(e); }
    try { out.meta = JSON.parse(localStorage.getItem('endless.meta.v1') || 'null'); } catch (e) { out.metaErr = String(e); }
    try {
      if (window.__ENDLESS_TEST__ && typeof window.__ENDLESS_TEST__.getState === 'function') {
        out.test = window.__ENDLESS_TEST__.getState();
      }
    } catch (e) { out.testErr = String(e); }
    return out;
  };
  const collectStates = (raw) => {
    const arr = [];
    const push = (v) => { if (typeof v === 'string' && v) arr.push(v.toUpperCase()); };
    if (raw && raw.save && typeof raw.save === 'object') push(raw.save.state);
    if (raw && raw.test && typeof raw.test === 'object') {
      push(raw.test.state);
      push(raw.test.currentState);
      if (raw.test.state && typeof raw.test.state === 'object') push(raw.test.state.state);
      if (raw.test.save && typeof raw.test.save === 'object') push(raw.test.save.state);
    }
    return [...new Set(arr)];
  };
  const getFlag = (key) => {
    const raw = readState();
    const sources = [];
    if (raw.save && typeof raw.save === 'object') sources.push(raw.save);
    if (raw.test && typeof raw.test === 'object') {
      sources.push(raw.test);
      if (raw.test.state && typeof raw.test.state === 'object') sources.push(raw.test.state);
      if (raw.test.save && typeof raw.test.save === 'object') sources.push(raw.test.save);
    }
    for (const src of sources) {
      if (src && Object.prototype.hasOwnProperty.call(src, key) && src[key] !== undefined) return src[key];
    }
    return undefined;
  };
  const hasArchived = (letter) => {
    const raw = readState();
    const lists = [];
    if (raw.meta && Array.isArray(raw.meta.endings)) lists.push(raw.meta.endings);
    if (raw.save && Array.isArray(raw.save.archiveEndings)) lists.push(raw.save.archiveEndings);
    if (raw.test && Array.isArray(raw.test.archiveEndings)) lists.push(raw.test.archiveEndings);
    if (raw.test && raw.test.state && Array.isArray(raw.test.state.archiveEndings)) lists.push(raw.test.state.archiveEndings);
    return lists.some((l) => l.map((x) => String(x).toUpperCase()).includes(String(letter).toUpperCase()));
  };
  window.__e2e = { readState, collectStates, getFlag, hasArchived };
}

// ---------------------------------------------------------------------------
// Game session wrapper
// ---------------------------------------------------------------------------
export async function openGame(browser, target, options = {}) {
  const {
    fast = true,
    clear = true,
    viewport = { width: 390, height: 844 },
    reducedMotion,
    isMobile = true,
    hasTouch = true,
    deviceScaleFactor = 2,
    initScript,
    baseQuery = '',
  } = options;

  const context = await browser.newContext({
    viewport,
    isMobile,
    hasTouch,
    locale: 'zh-CN',
    deviceScaleFactor,
    ...(reducedMotion ? { reducedMotion } : {}),
  });
  await context.addInitScript(installPageHelpers);
  if (initScript) await context.addInitScript(initScript);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);

  const errors = { console: [], pageerror: [], requestfailed: [], http: [] };
  let tracking = false;
  page.on('console', (msg) => {
    if (!tracking) return;
    if (msg.type() === 'error') {
      const loc = msg.location ? msg.location() : {};
      errors.console.push(`${msg.text()}${loc.url ? ` @ ${loc.url}:${loc.lineNumber ?? ''}` : ''}`);
    }
  });
  page.on('pageerror', (err) => {
    if (!tracking) return;
    errors.pageerror.push(err && err.stack ? err.stack : String(err));
  });
  page.on('requestfailed', (req) => {
    if (!tracking) return;
    const u = req.url();
    if (!u || u.startsWith('data:') || u.includes('favicon')) return;
    const rt = req.resourceType();
    if (['image', 'script', 'stylesheet', 'font', 'xhr', 'fetch', 'document'].includes(rt)) {
      errors.requestfailed.push(`${req.method()} ${rt} ${u} ${req.failure() ? req.failure().errorText : ''}`);
    }
  });
  page.on('response', (res) => {
    if (!tracking) return;
    const u = res.url();
    if (res.status() >= 400 && !u.includes('favicon')) errors.http.push(`${res.status()} ${res.request().resourceType()} ${u}`);
  });

  const base = targetUrl(target);
  const q = `fast=${fast ? 1 : 0}${baseQuery ? `&${baseQuery}` : ''}`;
  const url = base + (base.includes('?') ? '&' : '?') + q;

  page.__endlessErrors = errors;

  await page.goto(url, { waitUntil: 'load', timeout: 15000 });
  if (clear) {
    await page.evaluate(() => { try { localStorage.clear(); } catch (_) {} });
  }
  tracking = true;
  if (clear) {
    await page.goto(url, { waitUntil: 'load', timeout: 15000 });
  }
  // wait for app root
  await page.waitForFunction((sel) => !!document.querySelector(sel), tid('app'), { timeout: 10000, polling: 50 }).catch(() => {
    throw new Error(`游戏未渲染根节点 [data-testid="app"]（页面可能加载失败）：${url}`);
  });
  await page.waitForTimeout(40);
  return new Game(browser, context, page, target, { viewport, fast });
}

export class Game {
  constructor(browser, context, page, target, meta = {}) {
    this.browser = browser;
    this.context = context;
    this.page = page;
    this.target = target;
    this.meta = meta;
    this._closed = false;
  }

  loc(id) { return this.page.locator(tid(id)); }
  first(id) { return this.loc(id).first(); }

  async resetErrors() {
    const e = this.page.__endlessErrors;
    for (const k of Object.keys(e)) e[k].length = 0;
  }

  errorSummary() {
    const e = this.page.__endlessErrors || {};
    const lines = [];
    if (e.console && e.console.length) lines.push(`console.error: ${e.console.join(' | ')}`);
    if (e.pageerror && e.pageerror.length) lines.push(`pageerror: ${e.pageerror.join(' | ')}`);
    if (e.requestfailed && e.requestfailed.length) lines.push(`requestfailed: ${e.requestfailed.join(' | ')}`);
    if (e.http && e.http.length) lines.push(`http>=400: ${e.http.join(' | ')}`);
    return lines.join('\n');
  }

  assertNoErrors() {
    const s = this.errorSummary();
    if (s) throw new Error(`页面质量检查失败（无 404 / console error / pageerror）：\n${s}`);
  }

  async close() {
    if (this._closed) return;
    this._closed = true;
    try { await this.context.close(); } catch (_) {}
  }
}

export async function withGame(browser, target, options, fn) {
  const g = await openGame(browser, target, options);
  try {
    await fn(g);
    g.assertNoErrors();
  } catch (e) {
    const summary = g.errorSummary();
    if (summary && !String(e.message || e).includes('页面质量检查失败')) {
      e.message = `${e.message}\n（同时检测到页面错误：\n${summary}）`;
    }
    throw e;
  } finally {
    await g.close();
  }
}

// ---------------------------------------------------------------------------
// Basic actions / waits
// ---------------------------------------------------------------------------
export async function waitForFn(page, fn, arg, { timeout = 8000, polling = 50, label = '条件' } = {}) {
  try {
    return await page.waitForFunction(fn, arg, { timeout, polling });
  } catch (e) {
    throw new Error(`等待超时（${timeout}ms）：${label}`);
  }
}

export async function waitVisible(g, id, timeout = 8000) {
  const loc = g.first(id);
  try {
    await loc.waitFor({ state: 'visible', timeout });
  } catch (e) {
    throw new Error(`等待元素可见超时：${id}`);
  }
  return loc;
}

export async function waitHidden(g, id, timeout = 8000) {
  try {
    await g.first(id).waitFor({ state: 'hidden', timeout });
  } catch (e) {
    throw new Error(`等待元素隐藏超时：${id}`);
  }
}

export async function isVisible(g, id) {
  try { return await g.first(id).isVisible(); } catch (_) { return false; }
}

export async function clickTid(g, id, { timeout = 9000, force = false, index = 0 } = {}) {
  const loc = g.loc(id).nth(index);
  try {
    await loc.waitFor({ state: 'visible', timeout: Math.min(timeout, 6000) });
    await loc.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
    await loc.click({ timeout, force });
  } catch (e) {
    throw new Error(`点击 ${id} 失败：${String(e.message || e).split('\n')[0]}`);
  }
}

export async function fillTid(g, id, value, { timeout = 6000 } = {}) {
  const loc = g.first(id);
  try {
    await loc.waitFor({ state: 'visible', timeout });
    await loc.click({ timeout });
    await loc.fill(value, { timeout });
  } catch (e) {
    throw new Error(`填写 ${id} 失败：${String(e.message || e).split('\n')[0]}`);
  }
}

export async function textOf(g, id) {
  try {
    const loc = g.first(id);
    await loc.waitFor({ state: 'attached', timeout: 2500 });
    return await loc.evaluate((el) => (el.innerText || el.textContent || '').trim());
  } catch (_) { return ''; }
}

export async function hasText(g, id) {
  return textOf(g, id);
}

export async function getState(g) {
  const { raw, states } = await g.page.evaluate(() => {
    const raw = window.__e2e.readState();
    return { raw, states: window.__e2e.collectStates(raw) };
  });
  return { raw, save: raw.save, meta: raw.meta, test: raw.test, states };
}

export async function getStates(g) {
  const s = await getState(g);
  return s.states;
}

export async function getFlag(g, key) {
  return g.page.evaluate((key) => window.__e2e.getFlag(key), key);
}

export async function waitState(g, expected, { timeout = 8000 } = {}) {
  const list = (Array.isArray(expected) ? expected : [expected]).map((s) => String(s).toUpperCase());
  try {
    await g.page.waitForFunction(({ expected }) => {
      const arr = window.__e2e.collectStates(window.__e2e.readState());
      return arr.some((s) => expected.includes(s));
    }, { expected: list }, { timeout, polling: 50 });
  } catch (e) {
    const s = await getState(g).catch(() => ({ states: [] }));
    throw new Error(`等待游戏状态 ${list.join('/')} 超时（当前：${s.states.join('/') || '无'}）`);
  }
}

export async function waitFlagEquals(g, key, value, { timeout = 8000 } = {}) {
  try {
    await g.page.waitForFunction(({ key, value }) => {
      const v = window.__e2e.getFlag(key);
      if (value === true) return v === true;
      if (typeof value === 'number') return Number(v) === value;
      return v === value;
    }, { key, value }, { timeout, polling: 50 });
  } catch (e) {
    const v = await getFlag(g, key).catch(() => undefined);
    throw new Error(`等待状态标记 ${key}=${JSON.stringify(value)} 超时（当前：${JSON.stringify(v)}）`);
  }
}

export async function waitFlagTrue(g, key, { timeout = 8000 } = {}) {
  try {
    await g.page.waitForFunction((key) => !!window.__e2e.getFlag(key), key, { timeout, polling: 50 });
  } catch (e) {
    const v = await getFlag(g, key).catch(() => undefined);
    throw new Error(`等待状态标记 ${key} 为真超时（当前：${JSON.stringify(v)}）`);
  }
}

export async function waitFlagFalsy(g, key, { timeout = 3000 } = {}) {
  try {
    await g.page.waitForFunction((key) => !window.__e2e.getFlag(key), key, { timeout, polling: 50 });
  } catch (e) {
    const v = await getFlag(g, key).catch(() => undefined);
    throw new Error(`等待状态标记 ${key} 为假超时（当前：${JSON.stringify(v)}）`);
  }
}

// ---------------------------------------------------------------------------
// Terminal helpers
// ---------------------------------------------------------------------------
export async function terminalText(g) {
  return g.page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return '';
    return (el.innerText || el.textContent || '').trim();
  }, tid('terminal-screen'));
}

export async function terminalWait(g, pattern, timeout = 6000) {
  const re = pattern instanceof RegExp ? pattern : new RegExp(pattern);
  try {
    await g.page.waitForFunction(({ sel, src, flags }) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const t = el.innerText || el.textContent || '';
      return new RegExp(src, flags).test(t);
    }, { sel: tid('terminal-screen'), src: re.source, flags: re.flags }, { timeout, polling: 50 });
  } catch (e) {
    const t = await terminalText(g).catch(() => '');
    throw new Error(`终端未出现文本 ${re}（时间 ${timeout}ms）。当前终端尾部：${t.slice(-260)}`);
  }
}

export async function waitTerminalChange(g, prevText, timeout = 5000) {
  const prev = prevText || '';
  try {
    await g.page.waitForFunction(({ sel, prev }) => {
      const el = document.querySelector(sel);
      const t = el ? (el.innerText || el.textContent || '') : '';
      return t !== prev;
    }, { sel: tid('terminal-screen'), prev }, { timeout, polling: 50 });
  } catch (e) {
    throw new Error('终端内容未发生变化');
  }
  return terminalText(g);
}

export async function sendTerminal(g, cmd, { waitFor, timeout = 6000 } = {}) {
  await clickTid(g, 'tab-terminal');
  await fillTid(g, 'terminal-input', cmd);
  await clickTid(g, 'terminal-send');
  if (waitFor) await terminalWait(g, waitFor, timeout);
}

// ---------------------------------------------------------------------------
// Chat helpers
// ---------------------------------------------------------------------------
export async function openChannel(g, channel = 'squad') {
  await clickTid(g, 'tab-comms');
  if (channel === 'squad' || channel === 'mika' || channel === '0x04') {
    await clickTid(g, `channel-tab-${channel}`);
  }
  await waitVisible(g, 'chat-list');
  await g.page.waitForTimeout(40);
}

export async function chatListText(g) {
  return g.page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return el ? (el.innerText || el.textContent || '').trim() : '';
  }, tid('chat-list'));
}

export async function chatWait(g, pattern, timeout = 6000) {
  const re = pattern instanceof RegExp ? pattern : new RegExp(pattern);
  try {
    await g.page.waitForFunction(({ sel, src, flags }) => {
      const el = document.querySelector(sel);
      const t = el ? (el.innerText || el.textContent || '') : '';
      return new RegExp(src, flags).test(t);
    }, { sel: tid('chat-list'), src: re.source, flags: re.flags }, { timeout, polling: 50 });
  } catch (e) {
    const t = await chatListText(g).catch(() => '');
    throw new Error(`频道未出现文本 ${re}（时间 ${timeout}ms）。当前频道内容尾部：${t.slice(-260)}`);
  }
}

export async function sendChat(g, text, channel = 'squad', { waitFor, timeout = 6000 } = {}) {
  await openChannel(g, channel);
  await fillTid(g, 'chat-input', text);
  await clickTid(g, 'chat-send');
  if (waitFor) await chatWait(g, waitFor, timeout);
}

export function chatMsgLocator(g, { from, recalled, text } = {}) {
  let s = tid('chat-msg');
  // Note: tid() emits two selectors separated by comma; attr filters only apply to the last one.
  s = `[data-testid="chat-msg"]${from ? `[data-from="${from}"]` : ''}${recalled !== undefined ? `[data-recalled="${recalled}"]` : ''}`;
  const loc = g.page.locator(s);
  if (text) return loc.filter({ hasText: text });
  return loc;
}

// ---------------------------------------------------------------------------
// Cache / document helpers
// ---------------------------------------------------------------------------
export async function openCacheDoc(g, docId) {
  await clickTid(g, 'tab-cache');
  const loc = g.first(`cache-doc-${docId}`);
  try {
    await loc.waitFor({ state: 'visible', timeout: 5000 });
    await loc.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
    await loc.click({ timeout: 6000 });
  } catch (e) {
    throw new Error(`打开缓存文档 cache-doc-${docId} 失败：${String(e.message || e).split('\n')[0]}`);
  }
  await waitVisible(g, 'doc-viewer');
  await g.page.waitForTimeout(50);
}

export async function closeDoc(g) {
  if (await isVisible(g, 'doc-viewer')) {
    await clickTid(g, 'doc-close');
    await waitHidden(g, 'doc-viewer', 4000);
  }
}

export async function docText(g) {
  return g.page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return el ? (el.innerText || el.textContent || '').trim() : '';
  }, tid('doc-viewer'));
}

// ---------------------------------------------------------------------------
// Page probes (transient phase capture under fast mode)
// ---------------------------------------------------------------------------
export async function installProbe(g) {
  await g.page.evaluate(() => {
    if (window.__probe && window.__probe._timer) clearInterval(window.__probe._timer);
    const probe = { snapshots: [], flags: {}, _last: null, _timer: null };
    window.__probe = probe;
    const tick = () => {
      try {
        const body = document.body ? (document.body.innerText || '') : '';
        const full = document.body ? (document.body.textContent || '') : '';
        if (body && body !== probe._last) {
          probe._last = body;
          probe.snapshots.push(body);
          if (probe.snapshots.length > 180) probe.snapshots.shift();
        }
        const both = body + '\n' + full;
        if (/救命|机房[^\n]{0,12}烟|烟好大|被反锁/.test(both)) probe.flags.mikaDistress = true;
        if (/倒计时协议已过期/.test(both)) probe.flags.syncExpired = true;
        if (/会话已分离/.test(both)) probe.flags.sessionSeparated = true;
        if (/Room-009/.test(both)) probe.flags.room009 = true;
        if (/今天不打了/.test(both)) probe.flags.farewellAsh = true;
        if (/睡一会儿/.test(both)) probe.flags.farewellMika = true;
        if (/NODE-00/.test(both)) probe.flags.node00 = true;
        if (/再见。/.test(both)) probe.flags.zero04Goodbye = true;
        // include in-memory test state text (captures messages before throttled autosave)
        if (window.__ENDLESS_TEST__ && typeof window.__ENDLESS_TEST__.getState === 'function') {
          const json = JSON.stringify(window.__ENDLESS_TEST__.getState());
          if (/救命/.test(json)) probe.flags.mikaDistress = true;
        }
        let saveRaw = null;
        try { saveRaw = localStorage.getItem('endless.save.v1'); } catch (_) {}
        if (saveRaw) {
          if (/救命/.test(saveRaw)) probe.flags.mikaDistress = true;
          if (/会话已分离/.test(saveRaw)) probe.flags.sessionSeparated = true;
        }
      } catch (_) { /* ignore */ }
    };
    probe._timer = setInterval(tick, 20);
    tick();
  });
}

export async function getProbe(g) {
  return g.page.evaluate(() => {
    const p = window.__probe || { snapshots: [], flags: {} };
    return { flags: p.flags || {}, snapshots: p.snapshots || [] };
  });
}

export async function probeSeen(g, needle) {
  return g.page.evaluate((needle) => {
    const p = window.__probe;
    if (!p || !Array.isArray(p.snapshots)) return false;
    return p.snapshots.some((s) => s.includes(needle));
  }, needle);
}

// ---------------------------------------------------------------------------
// Timer / status helpers
// ---------------------------------------------------------------------------
export async function statusText(g, id) {
  return g.page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return el ? (el.innerText || el.textContent || '').trim() : '';
  }, tid(id));
}

export async function waitTimerStalled(g, { timeout = 9000 } = {}) {
  const started = Date.now();
  let last = null;
  let stable = 0;
  while (Date.now() - started < timeout) {
    const t = await statusText(g, 'status-timer');
    const looksStalled = /00:00:01/.test(t) && !/\+/.test(t);
    if (looksStalled) {
      if (t === last) stable += 1; else { last = t; stable = 0; }
      if (stable >= 3) return t;
    } else {
      last = null; stable = 0;
    }
    await g.page.waitForTimeout(90);
  }
  throw new Error(`倒计时未在 00:00:01 卡死（当前 status-timer：${await statusText(g, 'status-timer')}）`);
}

// ---------------------------------------------------------------------------
// Game flow helpers
// ---------------------------------------------------------------------------
export async function startGame(g) {
  await waitVisible(g, 'start-screen');
  await clickTid(g, 'start-btn');
  await waitState(g, 'PROLOGUE', { timeout: 6000 });
  await clickTid(g, 'tab-terminal');
  await terminalWait(g, /\[SYS\]\s*正在连接至 ENDLESS 移动端网关/, 7000);
}

export async function waitFirstMsgSaved(g, msg) {
  try {
    await g.page.waitForFunction((msg) => {
      const raw = window.__e2e.readState();
      const s = raw.save;
      return !!s && s.userFirstMsg === msg;
    }, msg, { timeout: 5000, polling: 50 });
  } catch (e) {
    const s = await getState(g).catch(() => null);
    throw new Error(`userFirstMsg 未保存为期望值 ${JSON.stringify(msg)}（当前 save.userFirstMsg=${JSON.stringify(s && s.save ? s.save.userFirstMsg : undefined)}）`);
  }
}

export async function sendFirstMessageAndSync(g, msg) {
  await openChannel(g, 'squad');
  await fillTid(g, 'chat-input', msg);
  await clickTid(g, 'chat-send');
  await chatWait(g, msg, 4000);
  await waitFirstMsgSaved(g, msg);
  await chatWait(g, /行，进本/, 5000);
  await waitTimerStalled(g, { timeout: 9000 });
  await clickTid(g, 'tab-terminal');
  await sendTerminal(g, '/SyNc');
  await terminalWait(g, /倒计时协议已过期/, 5000);
  await terminalWait(g, /会话保持模式（Keep-Alive）|Keep-Alive/, 4000);
  await terminalWait(g, /\+00:00:01/, 4000);
  await waitState(g, 'CH1', { timeout: 7000 });
  await waitVisible(g, 'action-north', 6000);
}

export async function enterCH1(g, msg) {
  await startGame(g);
  await sendFirstMessageAndSync(g, msg);
  await clickTid(g, 'tab-terminal').catch(() => {});
  await waitVisible(g, 'action-north', 5000);
}

export async function northTimes(g, n, { timeout = 6000 } = {}) {
  for (let i = 1; i <= n; i++) {
    const before = await terminalText(g);
    await clickTid(g, 'action-north');
    await waitFlagEquals(g, 'ch1North', i, { timeout });
    await waitTerminalChange(g, before, 3000).catch(() => {});
  }
}

export async function pressKeypad(g, digits) {
  for (const d of String(digits)) {
    await clickTid(g, `keypad-key-${d}`);
  }
}

export async function openKeypad(g) {
  await clickTid(g, 'tab-terminal').catch(() => {});
  if (await isVisible(g, 'action-door')) {
    await clickTid(g, 'action-door');
  } else if (await isVisible(g, 'hotspot-door')) {
    await clickTid(g, 'hotspot-door');
  } else {
    throw new Error('既没有可见的 action-door 也没有 hotspot-door，无法打开密码盘');
  }
  await waitVisible(g, 'keypad', 5000);
}

export async function enterCH2Save(g, msg) {
  await enterCH1(g, msg);
  await northTimes(g, 3);
  await openKeypad(g);
  await pressKeypad(g, '319');
  await clickTid(g, 'keypad-ok');
  // transition may be delayed; accept CH2 state or savepoint buttons
  await waitVisible(g, 'action-save-exit', 9000);
  await waitState(g, ['CH2_SAVEPOINT', 'CH2'], { timeout: 5000 }).catch(() => {});
  await clickTid(g, 'tab-terminal').catch(() => {});
}

export async function loopToPopup(g, { button = 'save-exit', waitMikaLines = false } = {}) {
  if (button === 'save-exit') await clickTid(g, 'action-save-exit');
  else await clickTid(g, 'action-leave-terminal');
  await terminalWait(g, /快照写入成功/, 6000);
  await waitState(g, ['CH2_LOOP', 'CH2'], { timeout: 6000 });
  await waitVisible(g, 'action-back', 6000);
  return;
}

export async function doThreeBacks(g) {
  for (let i = 1; i <= 3; i++) {
    await clickTid(g, 'action-back');
    await waitFlagEquals(g, 'ch2Backs', i, { timeout: 5000 });
    await g.page.waitForTimeout(60);
  }
  await waitVisible(g, 'fake-popup', 5000);
}

export async function enterCH3(g, msg, { button = 'save-exit', popup = 'allow' } = {}) {
  await enterCH2Save(g, msg);
  await loopToPopup(g, { button });
  await doThreeBacks(g);
  // wait a touch so hesitation >= 0.1s
  await g.page.waitForTimeout(140);
  await clickTid(g, popup === 'allow' ? 'popup-allow' : 'popup-deny');
  await waitHidden(g, 'fake-popup', 4000);
  await terminalWait(g, /\[GM_READONLY\]/, 6000);
  await waitState(g, 'CH3', { timeout: 6000 });
  await waitVisible(g, 'tab-terminal');
  await clickTid(g, 'tab-terminal').catch(() => {});
  await g.page.waitForTimeout(100);
}

export async function revealFloorPlanByClear(g) {
  await openCacheDoc(g, 'floor-plan');
  await waitVisible(g, 'scratch-canvas');
  await clickTid(g, 'scratch-clear');
  await waitRevealed(g);
  const txt = await docText(g);
  await closeDoc(g);
  return txt;
}

export async function waitRevealed(g, timeout = 4000) {
  try {
    await g.page.waitForFunction((sel) => {
      const el = document.querySelector(sel);
      return !!el && el.getAttribute('data-revealed') === 'true';
    }, tid('scratch-wrap'), { timeout, polling: 50 });
  } catch (e) {
    const attr = await g.first('scratch-wrap').getAttribute('data-revealed').catch(() => null);
    throw new Error(`平面图擦除后 scratch-wrap 未变为 data-revealed="true"（当前：${attr}）`);
  }
}

export async function revealFloorPlanByDrag(g) {
  await openCacheDoc(g, 'floor-plan');
  await waitVisible(g, 'scratch-canvas');
  const canvas = g.first('scratch-canvas');
  await canvas.scrollIntoViewIfNeeded({ timeout: 2500 }).catch(() => {});
  await g.page.waitForTimeout(100);
  const box = await canvas.boundingBox();
  if (!box || box.width < 10 || box.height < 10) throw new Error('scratch-canvas 没有可用的布局尺寸');
  const x0 = box.x + 3;
  const y0 = box.y + 3;
  const x1 = box.x + box.width - 3;
  const y1 = box.y + box.height - 3;
  await g.page.mouse.move(x0, y0);
  await g.page.mouse.down();
  const rowStep = Math.max(5, Math.min(11, box.height / 22));
  const colStep = Math.max(12, Math.min(28, box.width / 9));
  let row = 0;
  for (let y = y0; y <= y1 + rowStep; y += rowStep) {
    const yy = Math.min(y, y1);
    const leftToRight = row % 2 === 0;
    const startX = leftToRight ? x0 : x1;
    const endX = leftToRight ? x1 : x0;
    await g.page.mouse.move(startX, yy);
    for (let x = startX; leftToRight ? x <= endX : x >= endX; x += leftToRight ? colStep : -colStep) {
      await g.page.mouse.move(x, yy);
    }
    await g.page.mouse.move(endX, yy);
    row += 1;
  }
  await g.page.mouse.up();
  await waitRevealed(g, 4000);
  const txt = await docText(g);
  await closeDoc(g);
  return txt;
}

export async function inspectAll(g, msg, { order = ['0x04', 'Ash', 'Mika'] } = {}) {
  for (const who of order) {
    const cmd = who === '0x04' ? '/inspect 0X04' : who === 'Ash' ? '/inspect Ash' : '/inspect mika';
    await sendTerminal(g, cmd);
    await g.page.waitForTimeout(140);
  }
  await openChannel(g, 'squad');
  await chatWait(g, msg, 5000);
  await g.page.waitForFunction(({ sel, msg }) => {
    const nodes = [...document.querySelectorAll('[data-testid="chat-msg"][data-from="0x04"]')];
    return nodes.some((n) => (n.innerText || n.textContent || '').includes(msg));
  }, { sel: tid('chat-list'), msg }, { timeout: 5000, polling: 50 }).catch(() => {
    throw new Error(`0x04 摊牌消息中未出现 userFirstMsg：${msg}`);
  });
  await chatWait(g, /别查了/, 3000);
  await chatWait(g, /替你留在这里/, 3000);
}

export async function enterFinale(g, msg, opts = {}) {
  const {
    button = 'save-exit',
    popup = 'allow',
    unlockKill = false,
    scratch = 'clear',
    enterVia = 'action',
  } = opts;
  await enterCH3(g, msg, { button, popup });
  await inspectAll(g, msg);
  if (unlockKill) {
    if (scratch === 'drag') await revealFloorPlanByDrag(g);
    else await revealFloorPlanByClear(g);
  }
  await clickTid(g, 'tab-terminal');
  await g.page.waitForTimeout(80);
  if (enterVia === 'command') {
    await sendTerminal(g, '/GOTO 0');
  } else {
    if (await isVisible(g, 'action-enter-core')) {
      await clickTid(g, 'action-enter-core');
    } else {
      await clickTid(g, 'cmd-chip-enter');
    }
  }
  await waitState(g, 'FINALE', { timeout: 7000 });
  await waitVisible(g, 'force-close', 5000);
  await terminalWait(g, /SERVER-00\s*\/\s*核心扇区/, 5000);
  const ping = await statusText(g, 'status-ping');
  if (!/-999ms/.test(ping)) throw new Error(`终章 PING 未显示 -999ms（当前：${JSON.stringify(ping)}）`);
}

export async function endingState(g) {
  return g.page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { exists: false, attr: null, visible: false, text: '' };
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const visible = cs.display !== 'none' && cs.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    return { exists: true, attr: el.getAttribute('data-ending'), visible, text: (el.innerText || el.textContent || '').trim() };
  }, tid('ending-screen'));
}

export async function waitEnding(g, letter, timeout = 9000) {
  try {
    await g.page.waitForFunction(({ sel, letter }) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const visible = cs.display !== 'none' && cs.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
      return visible && (el.getAttribute('data-ending') || '').toUpperCase() === letter.toUpperCase();
    }, { sel: tid('ending-screen'), letter }, { timeout, polling: 50 });
  } catch (e) {
    const st = await endingState(g).catch(() => ({ exists: false, attr: null, text: '' }));
    throw new Error(`等待结局界面 ending-screen[data-ending="${letter}"] 可见超时（当前 exists=${st.exists} attr=${st.attr} text尾部=${String(st.text).slice(-120)}）`);
  }
}

export async function endingText(g) {
  const st = await endingState(g);
  return st.text;
}

export async function waitEndingText(g, pattern, timeout = 7000) {
  const re = pattern instanceof RegExp ? pattern : new RegExp(pattern);
  try {
    await g.page.waitForFunction(({ sel, src, flags }) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      return new RegExp(src, flags).test(el.innerText || el.textContent || '');
    }, { sel: tid('ending-screen'), src: re.source, flags: re.flags }, { timeout, polling: 60 });
  } catch (e) {
    const t = await endingText(g).catch(() => '');
    throw new Error(`结局界面未出现文本 ${re}（时间 ${timeout}ms）。当前：${t.slice(-260)}`);
  }
}

export async function archiveHas(g, letter, { timeout = 4000 } = {}) {
  try {
    await g.page.waitForFunction((letter) => window.__e2e.hasArchived(letter), letter, { timeout, polling: 80 });
    return true;
  } catch (_) {
    const s = await getState(g).catch(() => ({}));
    const metaEndings = s.meta && s.meta.endings;
    throw new Error(`archiveEndings / endless.meta.v1.endings 未包含结局 ${letter}（meta.endings=${JSON.stringify(metaEndings)}，save.archiveEndings=${JSON.stringify(s.save && s.save.archiveEndings)}）`);
  }
}

export async function goHomeFromEnding(g) {
  await waitVisible(g, 'ending-home', 4000);
  await clickTid(g, 'ending-home');
  await waitVisible(g, 'start-screen', 5000);
  await waitState(g, 'TITLE', { timeout: 4000 }).catch(() => {});
  await g.page.waitForTimeout(120);
}

export async function assertSlotUnlocked(g, letter) {
  const slot = g.first(`ending-slot-${letter}`);
  await slot.waitFor({ state: 'visible', timeout: 4000 });
  const attr = (await slot.getAttribute('data-unlocked')) || '';
  if (attr !== 'true') throw new Error(`标题页结局槽 ${letter} 的 data-unlocked 不为 "true"（实际：${JSON.stringify(attr)}）`);
}

export async function assertSlotLocked(g, letter) {
  const slot = g.first(`ending-slot-${letter}`);
  if ((await slot.count()) === 0) return; // absent counts as locked
  const attr = (await slot.first().getAttribute('data-unlocked')) || '';
  if (attr === 'true') throw new Error(`标题页结局槽 ${letter} 不应解锁，但 data-unlocked="true"`);
}

// ---------------------------------------------------------------------------
// Layout / quality helpers
// ---------------------------------------------------------------------------
export async function layoutMetrics(g) {
  return g.page.evaluate(() => {
    const box = (id) => {
      const el = document.querySelector(`[data-testid="${id}"], #${id}`);
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        x: r.x, y: r.y, w: r.width, h: r.height,
        visible: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0,
        fontSize: parseFloat(cs.fontSize || '0'),
      };
    };
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body ? document.body.scrollWidth : 0,
      boxes: {
        app: box('app'), start: box('start-btn'),
        tabTerminal: box('tab-terminal'), tabComms: box('tab-comms'), tabCache: box('tab-cache'),
        terminalInput: box('terminal-input'), terminalSend: box('terminal-send'),
        chatInput: box('chat-input'), chatSend: box('chat-send'),
        north: box('action-north'), noticeboard: box('action-noticeboard'), wait: box('action-wait'),
        img02: box('img-02'),
      },
    };
  });
}

export async function assertNoHorizontalOverflow(g, label, viewport) {
  const m = await layoutMetrics(g);
  if (viewport && Math.abs(m.innerWidth - viewport.width) > 1) {
    throw new Error(`${label}：视口宽度异常，innerWidth=${m.innerWidth}（期望 ${viewport.width}，可能缺少 viewport meta 或受横向溢出影响）`);
  }
  if (m.docScrollWidth > m.innerWidth + 1) {
    throw new Error(`${label}：出现横向溢出，document.scrollWidth=${m.docScrollWidth} > innerWidth=${m.innerWidth}`);
  }
  if (m.bodyScrollWidth > m.innerWidth + 1) {
    throw new Error(`${label}：出现横向溢出，body.scrollWidth=${m.bodyScrollWidth} > innerWidth=${m.innerWidth}`);
  }
}

export async function assertTouchTarget(g, id, { minW = 40, minH = 40, label = '' } = {}) {
  const m = await g.page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { w: r.width, h: r.height, visible: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0 };
  }, tid(id));
  if (!m || !m.visible) throw new Error(`${label || id} 不可见，无法检查触控尺寸`);
  if (m.w < minW || m.h < minH) {
    throw new Error(`${label || id} 触控尺寸不达标：${m.w.toFixed(1)}×${m.h.toFixed(1)}（要求至少 ${minW}×${minH}）`);
  }
  return m;
}

export async function assertInputFontSize(g, id, min = 16) {
  const fs = await g.page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return 0;
    return parseFloat(getComputedStyle(el).fontSize || '0');
  }, tid(id));
  if (!(fs >= min)) throw new Error(`${id} 字号 ${fs}px，小于 ${min}px（防 iOS 聚焦缩放要求）`);
}

export async function assertImageHookLoaded(g, id) {
  const info = await g.page.evaluate((id) => {
    const sel = `[data-testid="${id}"], #${id}`;
    const el = document.querySelector(sel);
    if (!el) return { exists: false };
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const visible = cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    const imgs = [];
    if (el.tagName === 'IMG') imgs.push(el);
    el.querySelectorAll('img').forEach((i) => imgs.push(i));
    const stats = imgs.map((i) => ({
      complete: i.complete,
      nw: i.naturalWidth,
      src: (i.currentSrc || i.getAttribute('src') || '').slice(0, 120),
    }));
    const bgs = [cs.backgroundImage];
    el.querySelectorAll('*').forEach((c) => {
      const b = getComputedStyle(c).backgroundImage;
      if (b && b !== 'none') bgs.push(b);
    });
    const hasBg = bgs.some((b) => b && b !== 'none');
    return { exists: true, visible, w: r.width, h: r.height, stats, hasBg };
  }, id);
  if (!info.exists) throw new Error(`图片钩子不存在：${id}`);
  if (!info.visible) throw new Error(`图片钩子不可见：${id}`);
  if (info.stats.length) {
    const bad = info.stats.filter((s) => !s.complete || s.nw <= 0);
    if (bad.length) throw new Error(`图片 ${id} 未成功加载：${JSON.stringify(bad)}`);
  } else if (!info.hasBg) {
    throw new Error(`图片 ${id} 既无 <img> 也无背景图，无法确认图片已加载`);
  }
  return info;
}

export const GALLERY_IDS = [
  'img-21', 'img-01', 'img-02', 'img-03', 'img-09', 'img-04', 'img-11', 'img-10', 'img-06', 'img-05',
  'img-12', 'img-13', 'img-14', 'img-15', 'img-16', 'img-17', 'img-07', 'img-08',
  'img-18', 'img-19', 'img-20',
  'char-ash', 'char-mika', 'char-0x04', 'char-you', 'char-k',
];

export async function waitImageHookLoaded(g, id, { timeout = 6000, requireVisible = true } = {}) {
  try {
    await g.page.waitForFunction(({ sel, requireVisible }) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const visible = cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      if (requireVisible && !visible) return false;
      const imgs = [];
      if (el.tagName === 'IMG') imgs.push(el);
      el.querySelectorAll('img').forEach((i) => imgs.push(i));
      if (imgs.length) return imgs.every((i) => i.complete && i.naturalWidth > 0);
      const bgs = [cs.backgroundImage];
      el.querySelectorAll('*').forEach((c) => { const b = getComputedStyle(c).backgroundImage; if (b && b !== 'none') bgs.push(b); });
      return bgs.some((b) => b && b !== 'none');
    }, { sel: tid(id), requireVisible }, { timeout, polling: 60 });
  } catch (e) {
    const info = await g.page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return { exists: false };
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const imgs = [];
      if (el.tagName === 'IMG') imgs.push(el);
      el.querySelectorAll('img').forEach((i) => imgs.push(i));
      return {
        exists: true,
        visible: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0,
        imgs: imgs.map((i) => ({ src: (i.currentSrc || i.src || '').slice(0, 80), complete: i.complete, nw: i.naturalWidth })),
      };
    }, tid(id)).catch(() => ({ exists: false }));
    throw new Error(`图片钩子 ${id} 未加载/不可见（${timeout}ms）：${JSON.stringify(info)}`);
  }
  return assertImageHookLoaded(g, id);
}

export function assert(cond, message) {
  if (!cond) throw new Error(message);
}

export function assertIncludes(haystack, needle, label = '') {
  if (!String(haystack).includes(needle)) {
    throw new Error(`${label || '文本'} 未包含期望内容 ${JSON.stringify(needle)}；实际尾部：${String(haystack).slice(-260)}`);
  }
}

export function assertMatches(haystack, regex, label = '') {
  if (!regex.test(String(haystack))) {
    throw new Error(`${label || '文本'} 未匹配 ${regex}；实际尾部：${String(haystack).slice(-260)}`);
  }
}

export function countOccurrences(text, needle) {
  if (!needle) return 0;
  let count = 0;
  let idx = 0;
  while ((idx = text.indexOf(needle, idx)) !== -1) { count += 1; idx += needle.length; }
  return count;
}

export async function bodyText(g) {
  return g.page.evaluate(() => (document.body ? (document.body.innerText || document.body.textContent || '') : ''));
}

export async function allStorageText(g) {
  return g.page.evaluate(() => {
    const parts = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      parts.push(k + '=' + (localStorage.getItem(k) || ''));
    }
    return parts.join('\n');
  });
}
