#!/usr/bin/env node
// 录制《ENDLESS // 永不下线》真实实机玩法视频（TapTap 开发者平台实机录屏，780x1688，≥20s）
// 用法：node tools/record-gameplay.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchBrowser } from '../tests/lib/harness.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'publish', 'materials', 'gameplay-demo.mp4');
const TMP = path.join(ROOT, '.tmp', 'rec-' + Date.now());
const FFMPEG = process.env.FFMPEG_PATH || 'C:/Program Files/Jellyfin/Server/ffmpeg.exe';
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const browser = await launchBrowser({ headless: true });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'zh-CN',
  recordVideo: { dir: TMP, size: { width: 780, height: 1688 } },
});
const page = await context.newPage();
const url = pathToFileURL(path.join(ROOT, 'dist', 'endless-online.html')).href + '?fast=1&fresh=1';
await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('[data-testid="start-screen"] [data-testid="start-btn"]', { timeout: 10000 });
const sleep = (ms) => page.waitForTimeout(ms);
const click = async (tid) => { await page.locator(`[data-testid="${tid}"]`).first().click({ timeout: 4000 }); };
const fill = async (tid, v) => { const l = page.locator(`[data-testid="${tid}"]`).first(); await l.click(); await l.fill(v); };

await sleep(1600);
await click('start-btn');
await sleep(2200);
await click('tab-comms');
await sleep(350);
await fill('chat-input', '永不下线');
await sleep(350);
await click('chat-send');
await sleep(1500);
await click('tab-terminal');
await sleep(350);
await fill('terminal-input', '/sync');
await sleep(350);
await click('terminal-send');
await sleep(2800);
await click('action-north');
await sleep(850);
await click('action-north');
await sleep(850);
await click('action-north');
await sleep(900);
await click('hotspot-noticeboard').catch(() => {});
await sleep(1400);
await click('hotspot-door');
await sleep(800);
for (const d of ['3', '1', '9']) { await click(`keypad-key-${d}`); await sleep(380); }
await click('keypad-ok');
await sleep(1700);
await click('tab-cache');
await sleep(600);
await page.locator('[data-testid="cache-doc-error-log-b1"]').first().click().catch(() => {});
await sleep(2000);
await page.locator('[data-testid="doc-close"]').first().click().catch(() => {});
await sleep(1200);
await click('tab-terminal');
await sleep(1000);
await page.locator('[data-testid="action-north"]').first().click({ timeout: 1500 }).catch(() => {});
await sleep(900);

const video = page.video();
await context.close();
await browser.close();
const webm = await video.path();
console.log('raw video', webm, fs.statSync(webm).size);
execFileSync(FFMPEG, ['-y', '-i', webm, '-vf', 'scale=780:1688:flags=lanczos,fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-movflags', '+faststart', '-an', OUT], { stdio: 'inherit' });
let info = '';
try { info = execFileSync(FFMPEG, ['-i', OUT], { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { info = (e.stderr || '').toString(); }
const m = info.match(/Duration: ([0-9:.]+)/);
const dim = info.match(/Video:.*?(\d{2,5}x\d{2,5})/);
console.log('video', OUT, fs.statSync(OUT).size, 'B', m ? m[1] : '', dim ? dim[1] : '');
fs.rmSync(TMP, { recursive: true, force: true });
