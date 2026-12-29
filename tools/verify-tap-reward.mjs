#!/usr/bin/env node
// 仅验证 TapTap 开发者平台 H5 包的激励视频入口：
// 1) 无 SDK 降级不阻断；2) 提前关闭不发奖；3) isEnded=true 才发奖；4) 广告错误降级不发奖。
import { startStaticServer, launchBrowser } from '../tests/lib/harness.mjs';

const DIR = 'publish/taptap-platform/endless-online';
const server = await startStaticServer(DIR);
const browser = await launchBrowser({ headless: true });
let failures = 0;

async function newPage(viewport, initScript) {
  const ctx = await browser.newContext({ viewport });
  if (initScript) await ctx.addInitScript(initScript);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(server.baseUrl, { waitUntil: 'load', timeout: 20000 });
  await page.waitForSelector('[data-testid="start-screen"] [data-testid="tap-reward-btn"]', { timeout: 12000 });
  return { ctx, page, errors };
}

const MOCK_OK = `(() => {
  window.tap = {
    createRewardedVideoAd: function (opts) {
      window.__adOpts = opts;
      var handlers = {};
      var api = {
        onClose: function (f) { handlers.close = f; },
        onError: function (f) { handlers.error = f; },
        load: function () { return Promise.resolve(); },
        show: function () { window.__adShown = (window.__adShown || 0) + 1; return Promise.resolve(); }
      };
      window.__adApi = {
        close: function (res) { if (handlers.close) handlers.close(res); },
        error: function (err) { if (handlers.error) handlers.error(err); }
      };
      return api;
    }
  };
})();`;

async function waitClaimed(page, expected) {
  await page.waitForFunction((want) => {
    try { return window.__ENDLESS_TAP_REWARD__.isClaimedToday() === want; } catch (e) { return false; }
  }, expected, { timeout: 5000 });
}

// 1) 无 SDK 降级
try {
  const { ctx, page, errors } = await newPage({ width: 390, height: 844 });
  await page.click('[data-testid="tap-reward-btn"]');
  await page.waitForSelector('[data-testid="tap-reward-watch-btn"]');
  await page.click('[data-testid="tap-reward-watch-btn"]');
  await page.waitForFunction(() => document.querySelector('#tap-reward-body').textContent.indexOf('未检测到 TapTap 激励视频组件') >= 0, null, { timeout: 5000 });
  const claimed = await page.evaluate(() => window.__ENDLESS_TAP_REWARD__.isClaimedToday());
  if (claimed) throw new Error('无 SDK 时不应发奖');
  if (errors.length) throw new Error('pageerror: ' + errors.join(' | '));
  await page.click('[data-testid="tap-reward-close-btn"]');
  await page.click('[data-testid="start-btn"]');
  await page.waitForFunction(() => window.__ENDLESS_TEST__.getState().state === 'PROLOGUE', null, { timeout: 8000 });
  await ctx.close();
  console.log('[PASS] 无 SDK 降级：不播放、不发奖，可正常进入主线');
} catch (e) { failures++; console.log('[FAIL] 无 SDK 降级 -', e.message); }

// 2) 提前关闭不发奖
try {
  const { ctx, page, errors } = await newPage({ width: 390, height: 844 }, MOCK_OK);
  await page.click('[data-testid="tap-reward-btn"]');
  await page.click('[data-testid="tap-reward-watch-btn"]');
  await page.waitForFunction(() => !!window.__adApi && window.__adShown > 0, null, { timeout: 5000 });
  const opts = await page.evaluate(() => window.__adOpts);
  if (!opts || String(opts.adUnitId) !== '1065044') throw new Error('广告位 ID 未按生成模板传入: ' + JSON.stringify(opts));
  await page.evaluate(() => window.__adApi.close({ isEnded: false }));
  await page.waitForFunction(() => document.querySelector('#tap-reward-body').textContent.indexOf('未完整观看') >= 0, null, { timeout: 5000 });
  const claimed = await page.evaluate(() => window.__ENDLESS_TAP_REWARD__.isClaimedToday());
  if (claimed) throw new Error('提前关闭不应发奖');
  if (errors.length) throw new Error('pageerror: ' + errors.join(' | '));
  await ctx.close();
  console.log('[PASS] 提前关闭：不发奖，提示不阻断');
} catch (e) { failures++; console.log('[FAIL] 提前关闭 -', e.message); }

// 3) 完整观看发奖（isEnded=true），并回读今日线索与按钮状态；320 宽无溢出
try {
  const { ctx, page, errors } = await newPage({ width: 320, height: 568 }, MOCK_OK);
  await page.click('[data-testid="tap-reward-btn"]');
  await page.click('[data-testid="tap-reward-watch-btn"]');
  await page.waitForFunction(() => !!window.__adApi && window.__adShown > 0, null, { timeout: 5000 });
  await page.evaluate(() => window.__adApi.close({ isEnded: true }));
  await page.waitForSelector('[data-testid="tap-reward-hint"]', { timeout: 5000 });
  await waitClaimed(page, true);
  const info = await page.evaluate(() => {
    const hint = document.querySelector('[data-testid="tap-reward-hint"]').textContent;
    const sw = document.documentElement.scrollWidth;
    return { hint, sw, iw: innerWidth, stored: localStorage.getItem('endless_tap_reward_v1') };
  });
  if (!info.hint || info.hint.length < 8) throw new Error('奖励线索为空');
  if (info.sw > info.iw + 1) throw new Error(`320 宽横向溢出 ${info.sw}>${info.iw}`);
  if (!info.stored || info.stored.indexOf('claimedDate') < 0) throw new Error('未写入领取记录');
  await page.click('[data-testid="tap-reward-close-btn"]');
  const label = await page.textContent('[data-testid="tap-reward-btn"]');
  if (label.indexOf('已解锁') < 0) throw new Error('标题入口未更新为已解锁: ' + label);
  // 再次点击直接查看，不再请求广告
  await page.click('[data-testid="tap-reward-btn"]');
  await page.waitForSelector('[data-testid="tap-reward-hint"]', { timeout: 5000 });
  const shows = await page.evaluate(() => window.__adShown);
  if (shows !== 1) throw new Error('已领取后不应再次拉起广告 shows=' + shows);
  if (errors.length) throw new Error('pageerror: ' + errors.join(' | '));
  await ctx.close();
  console.log('[PASS] 完整观看：发奖、写入今日领取记录、再次查看不重拉广告、320 宽无溢出');
} catch (e) { failures++; console.log('[FAIL] 完整观看 -', e.message); }

// 4) 广告错误/无填充降级不发奖
try {
  const { ctx, page, errors } = await newPage({ width: 390, height: 844 }, `(() => {
    window.tap = {
      createRewardedVideoAd: function () {
        var handlers = {};
        return {
          onClose: function (f) { handlers.close = f; },
          onError: function (f) { handlers.error = f; },
          load: function () { return Promise.reject({ errno: '2004', errMsg: 'frequency limit' }); },
          show: function () { return Promise.resolve(); }
        };
      }
    };
  })();`);
  await page.click('[data-testid="tap-reward-btn"]');
  await page.click('[data-testid="tap-reward-watch-btn"]');
  await page.waitForFunction(() => document.querySelector('#tap-reward-body').textContent.indexOf('频繁') >= 0, null, { timeout: 5000 });
  const claimed = await page.evaluate(() => window.__ENDLESS_TAP_REWARD__.isClaimedToday());
  if (claimed) throw new Error('广告错误不应发奖');
  if (errors.length) throw new Error('pageerror: ' + errors.join(' | '));
  await ctx.close();
  console.log('[PASS] 广告失败（错误码字符串 2004）：友好降级、不发奖、不阻断');
} catch (e) { failures++; console.log('[FAIL] 广告失败 -', e.message); }

await server.close();
await browser.close();
console.log(failures ? `FAILED ${failures}` : 'ALL PASS');
process.exit(failures ? 1 : 0);
