#!/usr/bin/env node
// 验证平台适配包（390x844 与 320x568）：首屏、图鉴 26 项、序章 → /sync → 第一章、无横向溢出、无 console/404/外链。
import { startStaticServer, launchBrowser, withGame, waitVisible, clickTid, fillTid, sendTerminal, openChannel, chatWait, waitState, waitFlagEquals, waitTimerStalled, waitFirstMsgSaved, waitVisible as wv } from '../tests/lib/harness.mjs';

const TARGETS = [
  { name: 'taptap-play', dir: 'publish/taptap-play' },
  { name: 'xiaohongshu', dir: 'publish/xiaohongshu' },
  { name: 'taptap-platform', dir: 'publish/taptap-platform/endless-online' },
];
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 320, height: 568 }];
const browser = await launchBrowser({ headless: true });
let failures = 0;

for (const t of TARGETS) {
  const server = await startStaticServer(t.dir + '/index.html'.replace('/index.html', ''));
  const baseUrl = server.baseUrl;
  for (const vp of VIEWPORTS) {
    const label = `${t.name} ${vp.width}x${vp.height}`;
    try {
      await withGame(browser, { kind: 'index', path: t.dir + '/index.html', baseUrl }, { viewport: vp, fast: true, clear: true }, async (g) => {
        await waitVisible(g, 'start-screen');
        await g.page.waitForTimeout(350);
        // 标题图 + 无横向溢出
        const info = await g.page.evaluate(async () => {
          const img = document.querySelector('[data-testid="title-art"]');
          if (img && !img.complete) await new Promise((r) => { img.onload = r; img.onerror = r; setTimeout(r, 3000); });
          return {
            sw: document.documentElement.scrollWidth, iw: innerWidth,
            titleLoaded: !!(img && img.complete && img.naturalWidth > 0),
            titleSrc: img ? img.getAttribute('src') : '',
            boot: !!document.getElementById('bootSplash'),
            ext: performance.getEntriesByType('resource').map((r) => r.name).filter((u) => !u.startsWith(location.origin) && !u.startsWith('data:') && !u.startsWith('blob:')),
          };
        });
        if (info.sw > info.iw + 1) throw new Error(`横向溢出 ${info.sw}>${info.iw}`);
        if (!info.titleLoaded) throw new Error('标题主视觉未加载: ' + info.titleSrc);
        if (info.ext.length) throw new Error('存在外部请求: ' + info.ext.join(','));
        if (t.name === 'xiaohongshu' && info.boot) throw new Error('bootSplash 未隐藏');

        // 图鉴 26 项
        await clickTid(g, 'gallery-btn');
        await waitVisible(g, 'gallery-overlay');
        const gallery = await g.page.evaluate(async () => {
          const items = [...document.querySelectorAll('[data-testid^="gallery-item-"]')];
          await Promise.all(items.map((b) => {
            const im = b.querySelector('img');
            if (!im || im.complete) return Promise.resolve();
            return new Promise((r) => { im.onload = r; im.onerror = r; setTimeout(r, 4000); });
          }));
          const imgs = [...document.querySelectorAll('#gallery-list img')];
          return { count: items.length, loaded: imgs.filter((i) => i.complete && i.naturalWidth > 0).length };
        });
        if (gallery.count !== 26 || gallery.loaded !== 26) throw new Error(`图鉴异常 count=${gallery.count} loaded=${gallery.loaded}`);
        await clickTid(g, 'gallery-close');
        await g.page.waitForTimeout(120);

        // 开始 → 序章 → 频道首句 → /sync → 第一章
        await clickTid(g, 'start-btn');
        await waitState(g, 'PROLOGUE', { timeout: 6000 });
        await clickTid(g, 'tab-terminal');
        await openChannel(g, 'squad');
        const msg = '永不下线';
        await fillTid(g, 'chat-input', msg);
        await clickTid(g, 'chat-send');
        await chatWait(g, msg, 4000);
        await waitFirstMsgSaved(g, msg);
        await waitTimerStalled(g, { timeout: 9000 });
        await clickTid(g, 'tab-terminal');
        await sendTerminal(g, '/sync');
        await waitState(g, 'CH1', { timeout: 8000 });
        await waitVisible(g, 'action-north');
        await clickTid(g, 'tab-cache');
        await waitVisible(g, 'cache-view');
        const ov = await g.page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
        if (ov.sw > ov.iw + 1) throw new Error(`第一章横向溢出 ${ov.sw}>${ov.iw}`);
      });
      console.log('[PASS]', label);
    } catch (e) {
      failures++;
      console.log('[FAIL]', label, '-', String(e.message || e).split('\n')[0]);
    }
  }
  await server.close();
}
await browser.close();
console.log(failures ? `FAILED ${failures}` : 'ALL PASS');
process.exit(failures ? 1 : 0);
