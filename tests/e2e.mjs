#!/usr/bin/env node
// 《ENDLESS // 永不下线》Playwright E2E 测试入口
// 用法：
//   node tests/e2e.mjs                 # 自动选择 dist（优先，file://）或 index（本地静态服务器）
//   node tests/e2e.mjs --target=dist   # 强制测试 dist/endless-online.html
//   node tests/e2e.mjs --target=index  # 强制测试 index.html（本地静态服务器）
//   node tests/e2e.mjs --only=结局     # 只运行名称包含关键字的用例
//   node tests/e2e.mjs --headed        # 显示浏览器窗口
import path from 'node:path';
import process from 'node:process';
import fs from 'node:fs';
import {
  ROOT,
  GALLERY_IDS,
  waitImageHookLoaded,
  resolveTargets,
  startStaticServer,
  launchBrowser,
  withGame,
  waitVisible,
  waitHidden,
  isVisible,
  clickTid,
  fillTid,
  textOf,
  getState,
  getStates,
  getFlag,
  waitState,
  waitFlagEquals,
  waitFlagTrue,
  waitFlagFalsy,
  terminalText,
  terminalWait,
  waitTerminalChange,
  sendTerminal,
  openChannel,
  chatListText,
  chatWait,
  sendChat,
  chatMsgLocator,
  openCacheDoc,
  closeDoc,
  docText,
  installProbe,
  getProbe,
  probeSeen,
  statusText,
  waitTimerStalled,
  startGame,
  waitFirstMsgSaved,
  sendFirstMessageAndSync,
  enterCH1,
  enterCH2Save,
  northTimes,
  pressKeypad,
  openKeypad,
  loopToPopup,
  doThreeBacks,
  enterCH3,
  enterFinale,
  revealFloorPlanByClear,
  revealFloorPlanByDrag,
  waitRevealed,
  endingState,
  waitEnding,
  endingText,
  waitEndingText,
  archiveHas,
  goHomeFromEnding,
  assertSlotUnlocked,
  assertSlotLocked,
  assertNoHorizontalOverflow,
  assertTouchTarget,
  assertInputFontSize,
  assertImageHookLoaded,
  assert,
  assertIncludes,
  assertMatches,
  countOccurrences,
  bodyText,
  allStorageText,
  waitForFn,
  tid,
} from './lib/harness.mjs';

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const out = { target: 'auto', headed: false, only: '', bail: false, timeout: 75000 };
  for (const a of argv.slice(2)) {
    if (a === '--headed') out.headed = true;
    else if (a === '--bail') out.bail = true;
    else if (a.startsWith('--target=')) out.target = a.slice(9).trim();
    else if (a.startsWith('--only=')) out.only = a.slice(7).trim();
    else if (a.startsWith('--timeout=')) out.timeout = Number(a.slice(10)) || out.timeout;
  }
  return out;
}
const args = parseArgs(process.argv);
const results = [];
let browser = null;
let server = null;
let mainTarget = null;
let otherTarget = null;
let abortAll = false;

async function browserNow(g) {
  return g.page.evaluate(() => {
    const d = new Date();
    return {
      h: d.getHours(),
      m: d.getMinutes(),
      hm: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'),
    };
  });
}

function minutesDiff(a, b) {
  const [ah, am] = a.split(':').map(Number);
  const [bh, bm] = b.split(':').map(Number);
  const d = Math.abs(ah * 60 + am - (bh * 60 + bm));
  return Math.min(d, 1440 - d);
}

async function storyText(g) {
  return (await terminalText(g)) + '\n' + (await bodyText(g)) + '\n' + (await allStorageText(g));
}

async function testPollTextInPage(g, predicateSource, label, timeout = 4000) {
  try {
    await g.page.waitForFunction(predicateSource, undefined, { timeout, polling: 60 });
  } catch (_) {
    throw new Error(`等待超时（${timeout}ms）：${label}`);
  }
}

// ---------------------------------------------------------------------------
// Case runner
// ---------------------------------------------------------------------------
async function runCase(group, name, fn) {
  if (abortAll) return;
  if (args.only && !name.includes(args.only) && !group.includes(args.only)) return;
  const started = Date.now();
  let timer = null;
  try {
    await Promise.race([
      fn(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`用例整体超时（${args.timeout}ms）`)), args.timeout);
      }),
    ]);
    const rec = { group, name, status: 'passed', durationMs: Date.now() - started };
    results.push(rec);
    console.log(`[PASS] ${group} / ${name} (${(rec.durationMs / 1000).toFixed(2)}s)`);
  } catch (e) {
    const rec = {
      group,
      name,
      status: 'failed',
      durationMs: Date.now() - started,
      error: String((e && e.stack) || e),
    };
    results.push(rec);
    console.log(`[FAIL] ${group} / ${name} (${(rec.durationMs / 1000).toFixed(2)}s)`);
    console.log('       ' + rec.error.split('\n').join('\n       '));
    if (args.bail) abortAll = true;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function skipCase(group, name, reason) {
  if (args.only && !name.includes(args.only) && !group.includes(args.only)) return;
  results.push({ group, name, status: 'skipped', reason, durationMs: 0 });
  console.log(`[SKIP] ${group} / ${name} — ${reason}`);
}

// ---------------------------------------------------------------------------
// v1.1 art helpers
// ---------------------------------------------------------------------------
function readManifest() {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'art', 'manifest.json'), 'utf8'));
  } catch (_) { return null; }
}

async function requireImage(g, id, timeout = 6000) {
  try {
    await waitVisible(g, id, Math.min(timeout, 2500));
  } catch (_) {
    throw new Error(`缺少可见图片钩子：${id}`);
  }
  return waitImageHookLoaded(g, id, { timeout });
}

async function requireVisible(g, id, timeout = 3000, label = '') {
  try {
    await waitVisible(g, id, timeout);
  } catch (_) {
    throw new Error(`${label || '缺少钩子'}：${id} 未可见`);
  }
}

async function waitGalleryImg(g, itemId, timeout = 6000) {
  const sel = tid(`gallery-item-${itemId}`);
  try {
    await g.page.waitForFunction((sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const imgs = [];
      if (el.tagName === 'IMG') imgs.push(el);
      el.querySelectorAll('img').forEach((i) => imgs.push(i));
      return imgs.length > 0 && imgs.every((i) => i.complete && i.naturalWidth > 0);
    }, sel, { timeout, polling: 60 });
  } catch (_) {
    const info = await g.page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return { exists: false };
      const imgs = [];
      if (el.tagName === 'IMG') imgs.push(el);
      el.querySelectorAll('img').forEach((i) => imgs.push(i));
      return { exists: true, imgs: imgs.map((i) => ({ complete: i.complete, nw: i.naturalWidth, src: (i.currentSrc || i.src || '').slice(0, 60) })) };
    }, sel).catch(() => ({ exists: false }));
    throw new Error(`图鉴项 gallery-item-${itemId} 缩略图未真实加载：${JSON.stringify(info)}`);
  }
}

// ---------------------------------------------------------------------------
// Test cases
// ---------------------------------------------------------------------------
const V = { width: 390, height: 844 };

async function defineTests() {
  // 1. 标题页 -----------------------------------------------------------------
  await runCase('1 标题页', '无存档标题页、开始进入序章、状态栏 ONLINE 0004 / PING 18ms', async () => {
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await waitVisible(g, 'start-screen');
      assert(await isVisible(g, 'start-btn'), '标题页缺少开始按钮 start-btn');
      assert(!(await isVisible(g, 'continue-btn')), '无存档时不应显示继续按钮 continue-btn');
      await assertSlotLocked(g, 'A');
      await assertSlotLocked(g, 'B');
      await assertSlotLocked(g, 'C');
      await assertNoHorizontalOverflow(g, '标题页 390×844', V);

      await clickTid(g, 'start-btn');
      await waitState(g, 'PROLOGUE', { timeout: 6000 });
      await clickTid(g, 'tab-terminal');
      await terminalWait(g, /\[SYS\]\s*正在连接至 ENDLESS 移动端网关\.\.\.|\[SYS\]\s*正在连接至 ENDLESS 移动端网关/, 6000);
      const online = await statusText(g, 'status-online');
      assert(/0004/.test(online), `状态栏 ONLINE 应为 0004，实际：${JSON.stringify(online)}`);
      const ping = await statusText(g, 'status-ping');
      assert(/18ms/.test(ping), `状态栏 PING 应为 18ms，实际：${JSON.stringify(ping)}`);
      // 开始后标题页隐藏
      assert(!(await isVisible(g, 'start-screen')), '点击开始后标题页应隐藏');
    });
  });

  // 2. 序章 -------------------------------------------------------------------
  await runCase('2 序章', '未卡死前 /sync 报错（非 fast 计时窗口）', async () => {
    await withGame(browser, mainTarget, { fast: false, viewport: V }, async (g) => {
      await waitVisible(g, 'start-screen');
      await clickTid(g, 'start-btn');
      await waitState(g, 'PROLOGUE', { timeout: 5000 });
      await clickTid(g, 'tab-terminal');
      // 立即输入 /sync，抢在倒计时卡死之前
      await fillTid(g, 'terminal-input', '/sync', { timeout: 2500 });
      await clickTid(g, 'terminal-send');
      await terminalWait(g, /\[ERR\]\s*倒计时尚未停滞/, 2800);
      const st = await getStates(g);
      assert(st.some((s) => s === 'PROLOGUE'), `提前 /sync 后仍应停留在 PROLOGUE（当前：${st.join('/')}）`);
    });
  });

  await runCase('2 序章', '发送首句（中文+emoji）、patch-104、倒计时卡死、混合大小写 /SyNc 进入 CH1 且计时器递增', async () => {
    const msg = '你好呀 Mika 😀 这是第一句话';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await startGame(g);
      await assertImageHookLoaded(g, 'img-01');

      await openChannel(g, 'squad');
      const intro = await chatListText(g);
      assert(/欢迎新人|人齐了|报个到/.test(intro), `序章 #小队频道 缺少欢迎消息；当前：${intro.slice(0, 160)}`);
      assert(/0x04/.test(intro), '序章 #小队频道 缺少 0x04 的欢迎消息');

      await fillTid(g, 'chat-input', msg);
      await clickTid(g, 'chat-send');
      await chatWait(g, msg, 4000);
      await waitFirstMsgSaved(g, msg);
      const afterFirst = await getState(g);
      assert(afterFirst.save && afterFirst.save.lastUserMsg === msg, `lastUserMsg 应记录为 ${JSON.stringify(msg)}，实际 ${JSON.stringify(afterFirst.save && afterFirst.save.lastUserMsg)}`);
      await chatWait(g, /行，进本/, 5000);

      // 缓存文档《v1.04 补丁说明》已解锁并含 /sync 提示
      await openCacheDoc(g, 'patch-104');
      const patchDoc = await docText(g);
      assert(/v1\.04|PATCH/i.test(patchDoc), 'patch-104 文档缺少版本号/补丁标题');
      assertIncludes(patchDoc, '/sync', 'patch-104 文档');
      await closeDoc(g);

      await clickTid(g, 'tab-terminal');
      await waitTimerStalled(g, { timeout: 6000 });

      await sendTerminal(g, '/SyNc');
      await terminalWait(g, /倒计时协议已过期/, 4000);
      await terminalWait(g, /Keep-Alive/, 4000);
      await terminalWait(g, /\+00:00:01/, 4000);
      const timer1 = await statusText(g, 'status-timer');
      assert(/\+00:00:0\d/.test(timer1), `/sync 后计时器应为正计时 +00:00:0x，实际：${JSON.stringify(timer1)}`);
      await waitState(g, 'CH1', { timeout: 6000 });
      await waitVisible(g, 'action-north', 5000);

      // 计时器每秒递增
      await waitForFn(
        g.page,
        () => {
          const el = document.querySelector('[data-testid="status-timer"], #status-timer');
          const t = el ? (el.innerText || el.textContent || '') : '';
          return /\+00:00:0[2-9]/.test(t);
        },
        undefined,
        { timeout: 4500, label: '计时器从 +00:00:01 递增' }
      );
    });
  });

  // 3. 第一章 -----------------------------------------------------------------
  await runCase('3 第一章', '热区观察、向北走 3 次到铁门、0x04 坐标、Mika 撤回、错误日志、密码盘错/对 319、ONLINE 0005→0004、IMG-04 鞋 5 热区、进入第二章', async () => {
    const msg = '第一章测试首句✨';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await installProbe(g);
      await enterCH1(g, msg);

      const initialTerm = await terminalText(g);
      assert(/旧走廊|位置：副本/.test(initialTerm), `第一章初始日志缺少位置描述；当前：${initialTerm.slice(0, 160)}`);
      await assertImageHookLoaded(g, 'img-02');
      await waitVisible(g, 'action-north');
      await waitVisible(g, 'action-noticeboard');
      await waitVisible(g, 'action-wait');

      // 热区：灯管
      await clickTid(g, 'hotspot-light');
      await terminalWait(g, /\[观察\][^\n]*(日光灯|电流声|灯管)/, 3000);
      // 热区：公告板
      let before = await terminalText(g);
      await clickTid(g, 'hotspot-noticeboard');
      await waitTerminalChange(g, before, 2500);
      // 热区：门（走满 3 步前仅提示）
      await clickTid(g, 'hotspot-door');
      await terminalWait(g, /\[观察\][^\n]*(带密码锁的铁门|走廊尽头)/, 3000);
      // 动作按钮：查看公告板 / 原地等待
      before = await terminalText(g);
      await clickTid(g, 'action-noticeboard');
      await waitTerminalChange(g, before, 2500);
      before = await terminalText(g);
      await clickTid(g, 'action-wait');
      await waitTerminalChange(g, before, 2500);

      // 向北走 3 次
      let prev = await terminalText(g);
      for (let i = 1; i <= 3; i++) {
        await clickTid(g, 'action-north');
        await waitFlagEquals(g, 'ch1North', i, { timeout: 5000 });
        await waitTerminalChange(g, prev, 3000);
        const next = await terminalText(g);
        assert(next.length > prev.length, `第 ${i} 次向北走后终端未追加新描述`);
        prev = next;
      }
      await waitVisible(g, 'img-03', 3000);
      await waitVisible(g, 'action-door', 3000);
      assertIncludes(prev, '3__', '第三次向北走后的终端描述');

      // 再点向北走不增加计数
      before = await terminalText(g);
      await clickTid(g, 'action-north');
      await waitTerminalChange(g, before, 3000);
      const northAfter = Number(await getFlag(g, 'ch1North'));
      assert(northAfter === 3, `走满 3 次后再向北走不应增加 ch1North（实际：${northAfter}）`);
      const term4 = await terminalText(g);
      assert(/铁门挡在面前|铁门.*3__/.test(term4), '走满 3 次后再向北走应输出铁门挡住提示');

      // 0x04 坐标消息 B1-N1..N3
      await openChannel(g, 'squad');
      await chatWait(g, /B1-N1/, 4000);
      await chatWait(g, /B1-N2/, 3000);
      await chatWait(g, /B1-N3/, 3000);
      const coordMsgCount = await chatMsgLocator(g, { from: '0x04', text: 'B1-N3' }).count();
      assert(coordMsgCount > 0, '0x04 的 B1-N3 坐标消息未带 data-from="0x04" 或未渲染');

      // Mika 私信撤回
      await clickTid(g, 'channel-tab-mika');
      try {
        await g.page.waitForSelector('[data-testid="chat-msg"][data-recalled="true"]', { state: 'visible', timeout: 7000 });
      } catch (_) {
        throw new Error('Mika 私信未出现 data-recalled="true" 的消息节点');
      }
      const recalledTexts = await g.page.evaluate(() => {
        return [...document.querySelectorAll('[data-testid="chat-msg"][data-recalled="true"]')].map((e) => (e.innerText || e.textContent || '').trim());
      });
      const recalledJoined = recalledTexts.join('\n');
      assert(/键盘进水|发错/.test(recalledJoined), `撤回后节点文本应为伪装替换文本，实际：${recalledJoined.slice(0, 200)}`);
      assert(!/救命/.test(recalledJoined), `撤回后节点文本仍含求救原文：${recalledJoined.slice(0, 200)}`);
      const probe = await getProbe(g);
      assert(probe.flags.mikaDistress === true, '未捕捉到 Mika 求救原文阶段（撤回应先显示求救原文再替换）');
      await waitFlagTrue(g, 'mikaRecalled', { timeout: 4000 });
      // 撤回后 #小队频道 追加回应
      await clickTid(g, 'channel-tab-squad');
      await chatWait(g, /5\s*双鞋|门后有/, 4000);

      // 缓存《B1层错误日志（未清洗）》
      await openCacheDoc(g, 'error-log-b1');
      const errDoc = await docText(g);
      assertMatches(errDoc, /LOG_ERR_101/, '错误日志文档');
      assertMatches(errDoc, /LOG_ERR_102/, '错误日志文档');
      assertMatches(errDoc, /LOG_ERR_103/, '错误日志文档');
      assertMatches(errDoc, /\[3\]/, '错误日志文档（应为被拦截的方括号数字 3）');
      assertMatches(errDoc, /\[1\]/, '错误日志文档（应为被拦截的方括号数字 1）');
      assertMatches(errDoc, /\[9\]/, '错误日志文档（应为被拦截的方括号数字 9）');
      await closeDoc(g);

      // 密码盘
      await clickTid(g, 'tab-terminal');
      await openKeypad(g);
      const keypadTxt = await textOf(g, 'keypad');
      assert(/铁门/.test(keypadTxt) && /3__/.test(keypadTxt), `密码盘标题应包含「铁门 · 3__」，实际：${keypadTxt.slice(0, 80)}`);
      await waitVisible(g, 'keypad-display');
      // 关闭再打开
      await clickTid(g, 'keypad-close');
      await waitHidden(g, 'keypad', 3000);
      await openKeypad(g);

      // 错误密码 111
      await pressKeypad(g, '111');
      await clickTid(g, 'keypad-ok');
      await g.page.waitForFunction(() => {
        const get = (id) => {
          const el = document.querySelector(`[data-testid="${id}"], #${id}`);
          return el ? (el.innerText || el.textContent || '') : '';
        };
        return /密码错误/.test(get('keypad') + '\n' + get('terminal-screen'));
      }, undefined, { timeout: 2500, polling: 50 }).catch(() => {
        throw new Error('输入错误密码 111 后未出现 [ERR] 密码错误。');
      });

      // 清空并输入 319；同时用页面内轮询记录 ONLINE 变化（fast 下 0005 窗口较短）
      await clickTid(g, 'keypad-clear');
      await pressKeypad(g, '319');
      await g.page.evaluate(() => {
        window.__onlineSeq = [];
        const read = () => {
          const el = document.querySelector('[data-testid="status-online"], #status-online');
          if (!el) return;
          const t = (el.innerText || el.textContent || '').trim();
          if (t && window.__onlineSeq[window.__onlineSeq.length - 1] !== t) window.__onlineSeq.push(t);
        };
        read();
        if (window.__onlineTimer) clearInterval(window.__onlineTimer);
        window.__onlineTimer = setInterval(read, 15);
      });
      await clickTid(g, 'keypad-ok');

      // 310 成功后立即检查 IMG-04 与热区
      await waitVisible(g, 'img-04', 4000);
      await assertImageHookLoaded(g, 'img-04');
      await clickTid(g, 'hotspot-shoe-5');
      await terminalWait(g, /\[观察\][^\n]*第\s*5\s*双鞋[^\n]*鞋带是系紧的[^\n]*里面似乎还有温度/, 3500);
      for (const n of ['1', '2', '3', '4']) {
        if (await isVisible(g, `hotspot-shoe-${n}`)) {
          const tBefore = await terminalText(g);
          await clickTid(g, `hotspot-shoe-${n}`);
          await waitTerminalChange(g, tBefore, 1800).catch(() => {});
        }
      }
      // 放大镜（可选交互，验证可点且不报错；再点退出）
      if (await isVisible(g, 'img-zoom')) {
        await clickTid(g, 'img-zoom');
        await g.page.waitForTimeout(120);
        if (await isVisible(g, 'img-zoom')) await clickTid(g, 'img-zoom').catch(() => {});
        else if (await isVisible(g, 'zoom-close-btn')) await clickTid(g, 'zoom-close-btn').catch(() => {});
      }

      // 密码成功日志
      const termAfterOpen = await terminalText(g);
      assertMatches(termAfterOpen, /密码校验通过/, '开门后终端');
      assertMatches(termAfterOpen, /4\s*张行军床/, '开门后终端');
      assertMatches(termAfterOpen, /5\s*双鞋/, '开门后终端');

      // ONLINE 0005 后回 0004
      await g.page.waitForTimeout(1100);
      const seq = await g.page.evaluate(() => window.__onlineSeq || []);
      const i5 = seq.findIndex((t) => t.includes('0005'));
      assert(i5 >= 0, `ONLINE 应短暂变为 0005（观察序列：${seq.join(' -> ') || '空'}）`);
      const back0004 = seq.slice(i5 + 1).some((t) => t.includes('0004'));
      assert(back0004, `ONLINE 应从 0005 闪回 0004（观察序列：${seq.join(' -> ')}）`);

      await waitVisible(g, 'action-save-exit', 8000);
      const st = await getStates(g);
      assert(st.some((s) => s.startsWith('CH2')), `密码 319 成功后应进入第二章（当前状态：${st.join('/')}）`);
    });
  });

  // 4. 第二章 -----------------------------------------------------------------
  await runCase('4 第二章', '存档点（保存退出按钮）、0x04 私信、快照差异、纸条=userFirstMsg、向北/向东重置加轮、三次后退 Mika 台词、允许弹窗→同步日志→CH3', async () => {
    const msg = '回廊纸条测试 A';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterCH2Save(g, msg);

      await assertImageHookLoaded(g, 'img-06');
      assert(await isVisible(g, 'action-save-exit'), '存档点缺少 action-save-exit');
      assert(await isVisible(g, 'action-leave-terminal'), '存档点缺少 action-leave-terminal');

      // 存档点频道消息
      await openChannel(g, 'squad');
      await chatWait(g, /存档点/, 4000);
      await chatWait(g, /保存|睡觉/, 3000);
      await clickTid(g, 'channel-tab-0x04');
      await chatWait(g, /别点保存/, 4000);
      await chatWait(g, /覆盖掉一部分/, 3000);

      // 快照差异文档
      await openCacheDoc(g, 'snapshot-diff');
      const diffDoc = await docText(g);
      assert(/\[DIFF\s*-\s*第\s*1\s*轮\s*vs\s*第\s*2\s*轮\]/.test(diffDoc), `snapshot-diff 缺少差异标题；当前：${diffDoc.slice(0, 100)}`);
      assert(/往后退/.test(diffDoc), 'snapshot-diff 缺少 0x04「往后退」线索');
      assert(/新增逻辑/.test(diffDoc), 'snapshot-diff 缺少 Ash 新增逻辑行');
      await closeDoc(g);

      // 点击 [保存进度并退出]
      await clickTid(g, 'tab-terminal');
      await clickTid(g, 'action-save-exit');
      await terminalWait(g, /正在写入存档快照|写入存档快照/, 4000);
      await terminalWait(g, /快照写入成功/, 4000);
      await terminalWait(g, /重载/, 3000);
      await waitState(g, ['CH2_LOOP', 'CH2'], { timeout: 6000 });
      await waitVisible(g, 'action-back', 5000);
      await waitVisible(g, 'action-north', 3000);
      await waitVisible(g, 'action-east', 3000);
      await clickTid(g, 'tab-terminal');

      // 第 2 轮场景：IMG-05、note-text=userFirstMsg
      await assertImageHookLoaded(g, 'img-05');
      await waitVisible(g, 'note-text', 3000);
      const note = await textOf(g, 'note-text');
      assert(note === msg, `note-text 应等于 userFirstMsg（期望 ${JSON.stringify(msg)}，实际 ${JSON.stringify(note)}）`);
      const loopTerm = await terminalText(g);
      assert(/第\s*2\s*轮/.test(loopTerm), `循环起点应显示第 2 轮；当前终端尾部：${loopTerm.slice(-120)}`);

      // 后退一次 → Mika「好想...睡觉...」
      await clickTid(g, 'action-back');
      await waitFlagEquals(g, 'ch2Backs', 1, { timeout: 4000 });
      await g.page.waitForTimeout(120);
      const story1 = await storyText(g);
      assert(/好想/.test(story1) && /睡觉/.test(story1), '第 1 次向后退未出现 Mika 台词「好想...睡觉...」');

      // 向北走：重置 ch2Backs 且轮次 +1
      const r0 = Number((await getFlag(g, 'loopRound')) || 2);
      await clickTid(g, 'action-north');
      await waitFlagEquals(g, 'loopRound', r0 + 1, { timeout: 4000 });
      await waitFlagEquals(g, 'ch2Backs', 0, { timeout: 4000 });
      await terminalWait(g, new RegExp(`第\\s*${r0 + 1}\\s*轮`), 3000);

      // 向东走：轮次再 +1 且 ch2Backs 保持 0
      const r1 = Number((await getFlag(g, 'loopRound')) || r0 + 1);
      await clickTid(g, 'action-east');
      await waitFlagEquals(g, 'loopRound', r1 + 1, { timeout: 4000 });
      await waitFlagEquals(g, 'ch2Backs', 0, { timeout: 4000 });
      await terminalWait(g, new RegExp(`第\\s*${r1 + 1}\\s*轮`), 3000);
      assert(!(await isVisible(g, 'ending-screen')), '向北/向东走不应触发任何结局');

      // 连续 3 次向后退
      await clickTid(g, 'action-back');
      await waitFlagEquals(g, 'ch2Backs', 1, { timeout: 4000 });
      await g.page.waitForTimeout(80);
      assert(/好想/.test(await storyText(g)), '第 1 次向后退缺少「好想...睡觉...」');
      await clickTid(g, 'action-back');
      await waitFlagEquals(g, 'ch2Backs', 2, { timeout: 4000 });
      await g.page.waitForTimeout(80);
      assertMatches(await storyText(g), /好.{0,4}热/, '第 2 次向后退缺少 Mika 台词「好...热...」');
      await clickTid(g, 'action-back');
      await waitFlagEquals(g, 'ch2Backs', 3, { timeout: 4000 });
      await waitVisible(g, 'fake-popup', 5000);
      assert(/别保存/.test(await storyText(g)), '第 3 次向后退缺少 Mika 台词「别保存...」');

      // 伪弹窗内容与合规角标
      const popupTxt = await textOf(g, 'fake-popup');
      assert(/\[ENDLESS 客户端请求\]/.test(popupTxt), `伪弹窗缺少标题 [ENDLESS 客户端请求]；当前：${popupTxt.slice(0, 120)}`);
      assert(/本地操作记忆/.test(popupTxt), '伪弹窗缺少正文「本地操作记忆」');
      assert(/游戏内模拟界面/.test(popupTxt), '伪弹窗缺少合规角标「游戏内模拟界面」');
      assert(await isVisible(g, 'popup-allow'), '伪弹窗缺少允许按钮');
      assert(await isVisible(g, 'popup-deny'), '伪弹窗缺少拒绝按钮');
      await waitVisible(g, 'popup-allow');
      await g.page.waitForTimeout(140);

      // 点击允许 → 同步日志
      await clickTid(g, 'popup-allow');
      await waitHidden(g, 'fake-popup', 3000);
      await terminalWait(g, /\[SYS\]\s*同步完成/, 4000);
      await terminalWait(g, /已记录参数：本地时间\s*\d{2}:\d{2}/, 4000);
      await terminalWait(g, /已记录参数：刚才你的犹豫时长\s*\d+\.\d\s*秒/, 4000);
      await terminalWait(g, /\[GM_READONLY\]/, 4000);
      const logTxt = await terminalText(g);
      const timeM = logTxt.match(/已记录参数：本地时间\s*(\d{2}):(\d{2})/);
      assert(timeM, '同步日志缺少本地时间 HH:MM');
      const now = await browserNow(g);
      assert(minutesDiff(`${timeM[1]}:${timeM[2]}`, now.hm) <= 1, `同步日志本地时间 ${timeM[1]}:${timeM[2]} 与当前本地时间 ${now.hm} 不符`);
      const hesM = logTxt.match(/已记录参数：刚才你的犹豫时长\s*(\d+\.\d)\s*秒/);
      assert(hesM, '同步日志缺少犹豫时长 X.X 秒（一位小数）');
      const hesVal = parseFloat(hesM[1]);
      assert(hesVal >= 0.1 && hesVal < 60, `犹豫时长应在 0.1~60 秒之间，实际 ${hesVal}`);
      const stateHes = await getFlag(g, 'hesitation');
      if (typeof stateHes === 'number') {
        assert(Math.abs(stateHes - hesVal) <= 0.2, `日志犹豫时长 ${hesVal} 与 state.hesitation ${stateHes} 不一致`);
      }
      if (now.h >= 0 && now.h <= 4) {
        assert(/凌晨了还不睡/.test(logTxt), '本地时间 0–4 点时应追加凌晨彩蛋日志');
      }
      await waitState(g, 'CH3', { timeout: 6000 });
      await waitVisible(g, 'tab-cache', 3000);
    });
  });

  await runCase('4 第二章', '点击 [离开终端] 也进循环；拒绝弹窗同样输出同步日志并进入 CH3', async () => {
    const msg = '回廊纸条测试 B';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterCH2Save(g, msg);
      await clickTid(g, 'tab-terminal');
      await clickTid(g, 'action-leave-terminal');
      await terminalWait(g, /正在写入存档快照|写入存档快照/, 4000);
      await terminalWait(g, /快照写入成功/, 4000);
      await terminalWait(g, /重载/, 3000);
      await waitState(g, ['CH2_LOOP', 'CH2'], { timeout: 6000 });
      await waitVisible(g, 'action-back', 5000);
      await clickTid(g, 'tab-terminal');
      const note = await textOf(g, 'note-text');
      assert(note === msg, `离开终端进入循环后 note-text 应等于 userFirstMsg（实际 ${JSON.stringify(note)}）`);

      await doThreeBacks(g);
      await g.page.waitForTimeout(140);
      await clickTid(g, 'popup-deny');
      await waitHidden(g, 'fake-popup', 3000);
      await terminalWait(g, /\[SYS\]\s*同步完成/, 4000);
      await terminalWait(g, /已记录参数：本地时间\s*\d{2}:\d{2}/, 4000);
      await terminalWait(g, /已记录参数：刚才你的犹豫时长\s*\d+\.\d\s*秒/, 4000);
      await terminalWait(g, /\[GM_READONLY\]/, 4000);
      assert(!(await isVisible(g, 'fake-popup')), '点击拒绝后伪弹窗应关闭');
      await waitState(g, 'CH3', { timeout: 6000 });
      assert(!(await isVisible(g, 'ending-screen')), '拒绝弹窗后不应触发结局');
    });
  });

  // 5. 第三章 -----------------------------------------------------------------
  await runCase('5 第三章', 'GM_ONLY 三工单、未擦除 /kill 报未解锁、scratch 拖动揭示 /kill -9 --all、/inspect 三人 STATE、0x04 摊牌含 userFirstMsg、进入终章 PING -999ms', async () => {
    const msg = '第三章测试首句🔒';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterCH3(g, msg);

      // GM_ONLY 文件夹与三份工单
      await clickTid(g, 'tab-cache');
      const cacheTxt = await textOf(g, 'cache-view');
      assert(/GM_ONLY/.test(cacheTxt), '缓存中缺少 [GM_ONLY] 标记');
      for (const id of ['work-order-001', 'work-order-002', 'work-order-000']) {
        await waitVisible(g, `cache-doc-${id}`, 4000);
      }
      const orderExpect = {
        'work-order-001': [/副本卡死|退不出去/, /Ash/],
        'work-order-002': [/救命|机房.*火|着火了/, /电源室|锁/],
        'work-order-000': [/Keep-Alive|会话保持/i, /0x04/, /\/kill -9 --all/, /物理断电/],
      };
      for (const [id, regs] of Object.entries(orderExpect)) {
        await openCacheDoc(g, id);
        const txt = await docText(g);
        for (const re of regs) assertMatches(txt, re, `工单 ${id}`);
        await closeDoc(g);
      }

      // 平面图：擦除前 checks
      await openCacheDoc(g, 'floor-plan');
      await assertImageHookLoaded(g, 'img-07');
      await waitVisible(g, 'scratch-canvas', 4000);
      await waitVisible(g, 'scratch-clear', 3000);
      assert((await g.first('scratch-wrap').getAttribute('data-revealed')) === 'false', '平面图初始 scratch-wrap 应为 data-revealed="false"');
      await closeDoc(g);

      // 未擦除时 /kill 报未解锁
      await clickTid(g, 'tab-terminal');
      await sendTerminal(g, '/kill -9 --all');
      await terminalWait(g, /\[ERR\]\s*指令尚未解锁/, 4000);
      assert(!(await isVisible(g, 'ending-screen')), '未解锁 /kill 不应触发结局');
      assert((await getStates(g)).includes('CH3'), '未解锁 /kill 不应离开 CH3');

      // 真实拖动擦除 ≥55% 自动揭示
      const revealedDocTxt = await revealFloorPlanByDrag(g);
      assertMatches(revealedDocTxt, /\/kill -9 --all/, '拖动揭示后的平面图红字备注');
      assertMatches(revealedDocTxt, /物理断电/, '拖动揭示后的平面图红字备注');
      await waitFlagTrue(g, 'killUnlocked', { timeout: 4000 });

      // /inspect：先 0x04 再 Ash，验证未凑齐三人不提前摊牌
      await clickTid(g, 'tab-terminal');
      await sendTerminal(g, '/inspect 0X04');
      await terminalWait(g, /\[INSPECT\]\s*0x04/i, 4000);
      await terminalWait(g, /STATE:\s*SYNCING_WITH_USER/, 3000);
      await terminalWait(g, /正在与你同步/, 3000);
      await sendTerminal(g, '/inspect Ash');
      await terminalWait(g, /\[INSPECT\]\s*Ash/i, 4000);
      await terminalWait(g, /STATE:\s*LOOPING \(2,591 days\)/, 3000);
      await openChannel(g, 'squad');
      await g.page.waitForTimeout(300);
      const earlyClimax = await chatMsgLocator(g, { from: '0x04', text: '替你留在这里' }).count();
      assert(earlyClimax === 0, '仅检查 0x04 与 Ash 时不应提前出现 0x04 摊牌');

      await clickTid(g, 'tab-terminal');
      await sendTerminal(g, '/inspect mika');
      await terminalWait(g, /\[INSPECT\]\s*Mika/i, 4000);
      const term = await terminalText(g);
      const loopingCount = countOccurrences(term, 'STATE: LOOPING (2,591 days)');
      assert(loopingCount >= 2, `Ash 与 Mika 的 STATE: LOOPING (2,591 days) 应各出现一次（实际出现 ${loopingCount} 次）`);
      assertMatches(term, /\[INSPECT\]\s*Mika/i, 'inspect Mika 输出');

      // 0x04 摊牌
      await openChannel(g, 'squad');
      await chatWait(g, /别查了/, 5000);
      await chatWait(g, /你知道他们已经等了多久吗/, 4000);
      await chatWait(g, /我已经准备好替你留在这里了。去第 0 扇区吧|我已经准备好替你留在这里/, 4000);
      const climaxUserMsg = await g.page.evaluate((msg) => {
        return [...document.querySelectorAll('[data-testid="chat-msg"][data-from="0x04"]')].some((n) => ((n.innerText || n.textContent || '').includes(msg)));
      }, msg);
      assert(climaxUserMsg, `0x04 摊牌消息应原样复读 userFirstMsg（${msg}）`);
      const syncedInfo = await g.page.evaluate(() => {
        const nodes = [...document.querySelectorAll('[data-testid="chat-msg"][data-from="0x04"]')];
        const target = nodes.find((n) => /替你留在这里|我已经准备好/.test(n.innerText || n.textContent || ''));
        if (!target) return null;
        return {
          cls: String(target.className || ''),
          syncedAttr: target.getAttribute('data-synced'),
          ancestorSynced: !!target.closest('.is-synced'),
        };
      });
      assert(syncedInfo, '未找到 0x04 摊牌消息节点');
      assert(
        syncedInfo.cls.includes('is-synced') || syncedInfo.syncedAttr === 'true' || syncedInfo.ancestorSynced,
        `0x04 摊牌消息缺少 is-synced / data-synced 样式：${JSON.stringify(syncedInfo)}`
      );

      // 进入终章
      await clickTid(g, 'tab-terminal');
      await waitVisible(g, 'action-enter-core', 4000);
      assert((await g.loc('cmd-chip-enter').count()) > 0, '缺少快捷胶囊 cmd-chip-enter');
      await clickTid(g, 'action-enter-core');
      await waitState(g, 'FINALE', { timeout: 6000 });
      await waitVisible(g, 'force-close', 5000);
      const ping = await statusText(g, 'status-ping');
      assert(/-999ms/.test(ping), `终章 PING 应为 -999ms，实际：${JSON.stringify(ping)}`);
      await terminalWait(g, /SERVER-00\s*\/\s*核心扇区/, 4000);
      await terminalWait(g, /Ash\s*\/\s*Mika\s*\/\s*0x04\s*\/\s*\[你\]/, 4000);
      await terminalWait(g, /若要关闭当前会话/, 4000);
      await assertImageHookLoaded(g, 'img-08');
    });
  });

  // 6. 终章三结局 -------------------------------------------------------------
  await runCase('6 终章三结局', '结局 A：/Logout --swap 0x04（大小写+多空格）→ ending A、会话已分离、Room-009 复读首句、归档、标题槽位解锁与彩蛋', async () => {
    const msg = '替身线测试首句 A1';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterFinale(g, msg);
      assert(!(await isVisible(g, 'ending-screen')), '接终章时不应提前出现结局界面');
      await installProbe(g);
      await sendTerminal(g, '/Logout   --swap   0x04');
      await waitEnding(g, 'A', 9000);

      // 结局 A 先「离线/会话已分离」，可点 reopen-app 回到 Room-009 阶段
      let clickedReopen = false;
      const deadline = Date.now() + 6000;
      while (Date.now() < deadline) {
        const et = await endingText(g);
        if (/Room-009/.test(et)) break;
        if (await isVisible(g, 'reopen-app')) {
          await clickTid(g, 'reopen-app').catch(() => {});
          clickedReopen = true;
          break;
        }
        await g.page.waitForTimeout(80);
      }
      try {
        await waitEndingText(g, /Room-009/, 4500);
      } catch (e) {
        if (await isVisible(g, 'reopen-app')) {
          await clickTid(g, 'reopen-app').catch(() => {});
          clickedReopen = true;
          await waitEndingText(g, /Room-009/, 4500);
        } else {
          throw e;
        }
      }
      const et = await endingText(g);
      assertIncludes(et, '0x04', '结局 A Room-009 阶段');
      assertIncludes(et, msg, '结局 A Room-009 阶段复读 lastUserMsg');
      const probe = await getProbe(g);
      assert(probe.flags.sessionSeparated === true || /会话已分离/.test(et), '结局 A 未演出 [SYS] 会话已分离。');
      assert(probe.flags.room009 === true || /Room-009/.test(et), '结局 A 未演出回到 [Room-009]');
      await archiveHas(g, 'A');

      await goHomeFromEnding(g);
      await assertSlotUnlocked(g, 'A');
      await assertSlotLocked(g, 'B');
      await assertSlotLocked(g, 'C');
      await waitVisible(g, 'title-echo', 3000);
      const echo = await textOf(g, 'title-echo');
      assert(/0x04/.test(echo) && /Room-009/.test(echo), `结局 A 解锁后标题页残留会话彩蛋不符：${JSON.stringify(echo)}`);
      // 存档记录归档结局
      const s = await getState(g);
      assert(s.meta && Array.isArray(s.meta.endings) && s.meta.endings.map((x) => String(x).toUpperCase()).includes('A'), `endless.meta.v1.endings 应包含 A，实际：${JSON.stringify(s.meta && s.meta.endings)}`);
    });
  });

  await runCase('6 终章三结局', '结局 B：/save → ending B、常驻 NPC、Mika 最后一句、ONLINE 0004；ending-restart 保留档案并清空进度', async () => {
    const msg = '存档线测试首句 B1';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterFinale(g, msg);
      assert(/0004/.test(await statusText(g, 'status-online')), '终章初始 ONLINE 应为 0004');
      await sendTerminal(g, '/save');
      await waitEnding(g, 'B', 9000);
      await waitEndingText(g, /感谢游玩，你已成为新的常驻 NPC。/, 5000);
      await waitForFn(
        g.page,
        () => {
          const bodyText = document.body ? (document.body.innerText || '') : '';
          const bodyAll = document.body ? (document.body.textContent || '') : '';
          let ls = '';
          try { ls = localStorage.getItem('endless.save.v1') || ''; } catch (_) {}
          const all = bodyText + '\n' + bodyAll + '\n' + ls;
          return /欢迎新人呀/.test(all) && /这把打完/.test(all);
        },
        undefined,
        { timeout: 4000, label: '结局 B 出现 Mika 最后一句「欢迎新人呀~ 这把打完我们应该就能下线了吧！」' }
      );
      await waitForFn(
        g.page,
        () => {
          const el = document.querySelector('[data-testid="status-online"], #status-online');
          return !!el && /0004/.test(el.innerText || el.textContent || '');
        },
        undefined,
        { timeout: 2500, label: '结局 B ONLINE 锁定 0004' }
      );
      await archiveHas(g, 'B');

      // ending-restart：同一存档档案新开一局，保留 archiveEndings，清空 userFirstMsg 等进度
      await waitVisible(g, 'ending-restart', 3000);
      await clickTid(g, 'ending-restart');
      await waitState(g, ['PROLOGUE', 'TITLE'], { timeout: 6000 });
      if (await isVisible(g, 'start-screen')) {
        await clickTid(g, 'start-btn');
      }
      await waitState(g, 'PROLOGUE', { timeout: 6000 });
      await g.page.waitForTimeout(250);
      const s = await getState(g);
      assert(!(s.save && s.save.userFirstMsg), `ending-restart 后 userFirstMsg 应被清空，实际：${JSON.stringify(s.save && s.save.userFirstMsg)}`);
      assert(!(await isVisible(g, 'ending-screen')), 'ending-restart 后结局界面应隐藏');
      await archiveHas(g, 'B');
      await clickTid(g, 'tab-terminal');
      await terminalWait(g, /正在连接至 ENDLESS 移动端网关/, 5000);
    });
  });

  await runCase('6 终章三结局', '结局 B 另一入口：force-close 第一次仅警告不结束，第二次触发 ending B；回标题槽位 B 解锁', async () => {
    const msg = '强退线测试首句 B2';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterFinale(g, msg);
      await waitVisible(g, 'force-close', 4000);
      await clickTid(g, 'force-close');
      await terminalWait(g, /检测到强退请求/, 4000);
      await terminalWait(g, /请再确认一次/, 3000);
      await g.page.waitForTimeout(450);
      assert(!(await isVisible(g, 'ending-screen')), '第一次点击 force-close 不应触发结局');
      const st1 = await getStates(g);
      assert(st1.includes('FINALE'), `第一次点击 force-close 后应仍在 FINALE（当前：${st1.join('/')}）`);
      await clickTid(g, 'force-close');
      await waitEnding(g, 'B', 9000);
      await waitEndingText(g, /感谢游玩，你已成为新的常驻 NPC。/, 5000);
      await archiveHas(g, 'B');
      await goHomeFromEnding(g);
      await assertSlotUnlocked(g, 'B');
      await assertSlotLocked(g, 'A');
      await assertSlotLocked(g, 'C');
    });
  });

  await runCase('6 终章三结局', '结局 C：未告别 /kill 报错不结束；仅告别 Mika 仍报错；farewell-ash 补全后 /kill -9 --all → ending C（NODE-00、ONLINE 0000、归档、标题槽位）', async () => {
    const msg = '断电线测试首句 C1';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterFinale(g, msg, { unlockKill: true, scratch: 'clear' });
      await clickTid(g, 'tab-terminal');
      await waitVisible(g, 'cmd-chip-kill', 3000);

      // 1) 未告别直接 /kill
      await sendTerminal(g, '/kill -9 --all');
      await terminalWait(g, /物理断电已中止/, 4000);
      await terminalWait(g, /尚有成员未收到告别/, 3000);
      const t0 = await terminalText(g);
      assert(/已(?:记录)?告别[：:]\s*Ash\s*[—\-–]+[^\n]*Mika\s*[—\-–]+/.test(t0), `未告别时错误日志应显示 Ash/Mika 均未完成；当前尾部：${t0.slice(-200)}`);
      assert(!(await isVisible(g, 'ending-screen')), '未完成告别时 /kill 不应触发结局');
      assert((await getStates(g)).includes('FINALE'), '未完成告别时 /kill 后应仍在 FINALE');

      // 2) 手输仅点名 Mika 的告别 → 只记 Mika
      await sendChat(g, 'Mika 晚安');
      await waitFlagEquals(g, 'farewellMika', true, { timeout: 4000 });
      assert(!(await getFlag(g, 'farewellAsh')), '仅点名 Mika 的告别不应同时记录 farewellAsh');

      // 3) 大写+多空格 /KILL -9 --ALL 仍因 Ash 未告别而中止
      await sendTerminal(g, '/KILL   -9   --ALL');
      await terminalWait(g, /物理断电已中止/, 4000);
      await g.page.waitForTimeout(180);
      assert(!(await isVisible(g, 'ending-screen')), '仅告别 Mika 时 /KILL 不应触发结局');
      assert((await getStates(g)).includes('FINALE'), '仅告别 Mika 时 /KILL 后应仍在 FINALE');

      // 4) 使用快捷告别按钮 farewell-ash
      await openChannel(g, 'squad');
      await waitVisible(g, 'farewell-ash', 3000);
      await clickTid(g, 'farewell-ash');
      await waitFlagEquals(g, 'farewellAsh', true, { timeout: 4000 });
      await chatWait(g, /Ash[，,]\s*辛苦了/, 3000);
      await waitFlagTrue(g, 'farewellMika', { timeout: 3000 });

      // 5) 正式 /kill -9 --all → 结局 C
      await installProbe(g);
      await clickTid(g, 'tab-terminal');
      await sendTerminal(g, '/kill -9 --all');
      await waitEnding(g, 'C', 10000);
      await waitEndingText(g, /NODE-00\s*·\s*已归档/, 9000);
      await waitEndingText(g, /感谢你，让他们真正下了线/, 5000);
      const et = await endingText(g);
      assert(/ENDLESS\s*\/\/\s*永不下线/.test(et), '结局 C 应浮现标题《ENDLESS // 永不下线》');
      assert(/NODE-00\s*·\s*已归档/.test(et), '结局 C 缺少「NODE-00 · 已归档」');
      assert(/感谢你，让他们真正下了线/.test(et), '结局 C 缺少致谢文案');

      await waitForFn(
        g.page,
        () => {
          const el = document.querySelector('[data-testid="status-online"], #status-online');
          return !!el && /0000/.test(el.innerText || el.textContent || '');
        },
        undefined,
        { timeout: 6000, label: '结局 C ONLINE 归零 0000' }
      );
      const pingInfo = await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="status-ping"], #status-ping');
        if (!el) return { exists: false };
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          exists: true,
          visible: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0,
          text: (el.innerText || el.textContent || '').trim(),
        };
      });
      assert(!pingInfo.exists || !pingInfo.visible || /--ms|^$/.test(pingInfo.text), `结局 C PING 应消失或显示 --ms，实际：${JSON.stringify(pingInfo)}`);
      const probe = await getProbe(g);
      assert(probe.flags.farewellAsh && probe.flags.farewellMika, `结局 C 频道未依次出现 Ash「……行，今天不打了。」与 Mika「终于可以睡一会儿了」道别（observed flags=${JSON.stringify(probe.flags)}）`);
      const sawGoodbye = await probeSeen(g, '再见。');
      assert(probe.flags.zero04Goodbye || sawGoodbye || /再见。/.test(await bodyText(g)) || /再见。/.test(await allStorageText(g)), '结局 C 未出现 0x04「再见。」');
      await archiveHas(g, 'C');

      await goHomeFromEnding(g);
      await assertSlotUnlocked(g, 'C');
      const s = await getState(g);
      assert(s.meta && Array.isArray(s.meta.endings) && s.meta.endings.map((x) => String(x).toUpperCase()).includes('C'), 'endless.meta.v1.endings 应包含 C');
    });
  });

  await runCase('6 终章三结局', '结局 C 另一路径：/GOTO 0 进入终章，手输未点名告别「辛苦了，可以睡了」同时记 Ash+Mika → ending C', async () => {
    const msg = '手输告别测试首句 C2';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterFinale(g, msg, { unlockKill: true, scratch: 'clear', enterVia: 'command' });
      await sendChat(g, '辛苦了，可以睡了');
      await waitFlagEquals(g, 'farewellAsh', true, { timeout: 4000 });
      await waitFlagEquals(g, 'farewellMika', true, { timeout: 4000 });
      await clickTid(g, 'tab-terminal');
      await sendTerminal(g, '/kill -9 --all');
      await waitEnding(g, 'C', 10000);
      await waitEndingText(g, /NODE-00\s*·\s*已归档/, 9000);
      await archiveHas(g, 'C');
    });
  });

  // 7. 存档 / 继续 ------------------------------------------------------------
  await runCase('7 存档继续', '刷新后标题出现 continue，继续会话恢复 CH1 进度与 userFirstMsg 并可继续通关至第二章', async () => {
    const msg = '存档继续测试首句';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterCH1(g, msg);
      await clickTid(g, 'action-north');
      await waitFlagEquals(g, 'ch1North', 1, { timeout: 4000 });
      await g.page.waitForTimeout(450);
      const before = await getState(g);
      assert(before.save, '进入 CH1 并前进一步后应有 endless.save.v1 存档');
      assert(before.save.userFirstMsg === msg, '存档应保留 userFirstMsg');
      assert(Number(before.save.ch1North) === 1, `存档应记录 ch1North=1，实际 ${before.save.ch1North}`);

      // 刷新页面（保留 localStorage）
      await g.page.reload({ waitUntil: 'load', timeout: 12000 });
      await waitVisible(g, 'start-screen', 7000);
      await waitVisible(g, 'continue-btn', 5000);
      assert(await isVisible(g, 'continue-btn'), '刷新有存档后标题页应显示 continue-btn');
      await clickTid(g, 'continue-btn');
      await waitVisible(g, 'action-north', 7000);
      await waitState(g, ['CH1'], { timeout: 5000 }).catch(() => {});
      const after = await getState(g);
      assert(after.save && after.save.userFirstMsg === msg, `继续会话应恢复 userFirstMsg=${JSON.stringify(msg)}，实际 ${JSON.stringify(after.save && after.save.userFirstMsg)}`);
      const northRestored = Number(await getFlag(g, 'ch1North'));
      assert(northRestored === 1, `继续会话应保留 ch1North=1（实际 ${northRestored}）`);

      // 继续推进：向北走至 3 次 → 密码 319 → CH2
      await clickTid(g, 'tab-terminal');
      for (const i of [2, 3]) {
        const prev = await terminalText(g);
        await clickTid(g, 'action-north');
        await waitFlagEquals(g, 'ch1North', i, { timeout: 4000 });
        await waitTerminalChange(g, prev, 2500).catch(() => {});
      }
      await openKeypad(g);
      await pressKeypad(g, '319');
      await clickTid(g, 'keypad-ok');
      await waitVisible(g, 'action-save-exit', 9000);
      const st = await getStates(g);
      assert(st.some((s) => s.startsWith('CH2')), `继续会话后应能推进至第二章（当前：${st.join('/')}）`);
      await waitFirstMsgSaved(g, msg);
    });
  });

  // 8. 响应式与质量 -----------------------------------------------------------
  async function responsiveCase(viewport, label) {
    await runCase('8 响应式与质量', `${label} 无横向滚动、Tab/按钮触控达标、输入字号≥16px、图片加载`, async () => {
      await withGame(browser, mainTarget, { fast: true, viewport }, async (g) => {
        await waitVisible(g, 'start-screen');
        await assertNoHorizontalOverflow(g, `${label} 标题页`, viewport);
        await assertTouchTarget(g, 'start-btn', { minW: 44, minH: 44, label: '开始按钮' });

        await clickTid(g, 'start-btn');
        await waitState(g, 'PROLOGUE', { timeout: 6000 });
        await clickTid(g, 'tab-terminal');
        await terminalWait(g, /正在连接至 ENDLESS 移动端网关/, 6000);
        await waitVisible(g, 'terminal-input');
        await waitVisible(g, 'terminal-send');
        await assertNoHorizontalOverflow(g, `${label} 序章终端`, viewport);
        for (const tab of ['tab-terminal', 'tab-comms', 'tab-cache']) {
          await assertTouchTarget(g, tab, { minW: 44, minH: 44, label: `${label} ${tab}` });
        }
        await assertInputFontSize(g, 'terminal-input', 16);
        await assertTouchTarget(g, 'terminal-send', { minW: 40, minH: 40, label: '终端发送按钮' });
        await assertImageHookLoaded(g, 'img-01');

        // 频道：输入框字号、发送按钮、欢迎消息
        await openChannel(g, 'squad');
        await chatWait(g, /欢迎新人|人齐了|报个到/, 4000);
        await assertNoHorizontalOverflow(g, `${label} 序章频道`, viewport);
        await assertInputFontSize(g, 'chat-input', 16);
        await assertTouchTarget(g, 'chat-send', { minW: 40, minH: 40, label: '频道发送按钮' });

        const msg = `响应式测试 ${viewport.width}`;
        await fillTid(g, 'chat-input', msg);
        await clickTid(g, 'chat-send');
        await chatWait(g, msg, 4000);
        await waitFirstMsgSaved(g, msg);

        // 缓存
        await clickTid(g, 'tab-cache');
        await waitVisible(g, 'cache-doc-patch-104', 4000);
        await assertNoHorizontalOverflow(g, `${label} 序章缓存`, viewport);
        await openCacheDoc(g, 'patch-104');
        await assertNoHorizontalOverflow(g, `${label} 文档阅读器`, viewport);
        await closeDoc(g);

        // 进入第一章检查动作按钮与图
        await clickTid(g, 'tab-terminal');
        await waitTimerStalled(g, { timeout: 6000 });
        await sendTerminal(g, '/sync');
        await waitState(g, 'CH1', { timeout: 6000 });
        await waitVisible(g, 'action-north', 5000);
        await waitVisible(g, 'action-noticeboard');
        await waitVisible(g, 'action-wait');
        await assertNoHorizontalOverflow(g, `${label} 第一章终端`, viewport);
        for (const id of ['action-north', 'action-noticeboard', 'action-wait']) {
          await assertTouchTarget(g, id, { minW: 40, minH: 40, label: `${label} ${id}` });
        }
        await assertImageHookLoaded(g, 'img-02');
        // 点击热区观察后仍无横向溢出
        await clickTid(g, 'hotspot-light');
        await terminalWait(g, /\[观察\]/, 3000);
        await assertNoHorizontalOverflow(g, `${label} 第一章观察后`, viewport);
      });
    });
  }
  await responsiveCase({ width: 390, height: 844 }, '390×844');
  await responsiveCase({ width: 320, height: 568 }, '320×568');

  await runCase('8 响应式与质量', 'prefers-reduced-motion 下主线流程可用且无报错', async () => {
    await withGame(browser, mainTarget, { fast: true, viewport: V, reducedMotion: 'reduce' }, async (g) => {
      await startGame(g);
      await sendFirstMessageAndSync(g, '减少动画测试');
      await waitVisible(g, 'action-north', 4000);
      await assertNoHorizontalOverflow(g, 'reduced-motion 第一章', V);
      await clickTid(g, 'hotspot-light');
      await terminalWait(g, /\[观察\]/, 3000);
      const st = await getStates(g);
      assert(st.includes('CH1'), `reduced-motion 下应保持 CH1（当前：${st.join('/')}）`);
    });
  });

  // 9. 边界 -------------------------------------------------------------------
  await runCase('9 边界', '未知指令精确报错且不改状态；错误章节指令 /inspect、/logout、/save、/kill 均报错不推进', async () => {
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await startGame(g);
      const before = await getStates(g);
      assert(before.includes('PROLOGUE'), '开局应处于 PROLOGUE');
      await sendTerminal(g, '/foobar');
      await terminalWait(g, /\[ERR\]\s*未知指令：\/foobar。.*线索通常在「缓存」里/, 4000);
      const stUnknown = await getStates(g);
      assert(stUnknown.includes('PROLOGUE'), `未知指令不应改变状态（当前：${stUnknown.join('/')}）`);

      await sendFirstMessageAndSync(g, '边界测试首句');
      await clickTid(g, 'tab-terminal');

      await sendTerminal(g, '/inspect Ash');
      await terminalWait(g, /\[ERR\]\s*指令尚未解锁或当前扇区不可用/, 4000);
      await sendTerminal(g, '/logout --swap 0x04');
      await terminalWait(g, /\[ERR\]\s*替换登出仅在 Server-00 核心扇区可用/, 4000);

      // /save 在非终章应报错（不要求固定措辞，但必须出现新 [ERR] 且不切换结局）
      const tBefore = await terminalText(g);
      await sendTerminal(g, '/save');
      await g.page.waitForTimeout(250);
      const tAfter = await terminalText(g);
      const added = tAfter.length >= tBefore.length ? tAfter.slice(tBefore.length) : tAfter;
      assert(/\[ERR\]/.test(added), `/save 在第一章未返回 [ERR] 新错误；新增：${JSON.stringify(added.slice(-160))}`);

      // /kill 在第一章不应触发结局
      await sendTerminal(g, '/kill -9 --all');
      await g.page.waitForTimeout(200);
      assert(!(await isVisible(g, 'ending-screen')), '/kill 在非终章不应触发结局');
      const stFinal = await getStates(g);
      assert(stFinal.includes('CH1'), `错误章节指令后应仍停留在 CH1（当前：${stFinal.join('/')}）`);
    });
  });

  await runCase('9 边界', '连续点击发送不重复写入首句、不重复触发剧情回复', async () => {
    const msg = '双击测试消息';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await startGame(g);
      await openChannel(g, 'squad');
      await g.page.evaluate((msg) => {
        const inp = document.querySelector('[data-testid="chat-input"], #chat-input');
        const btn = document.querySelector('[data-testid="chat-send"], #chat-send');
        const proto = inp.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(inp, msg);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        btn.click();
        btn.click();
      }, msg);
      await chatWait(g, msg, 4000);
      // 等待保存写入 userFirstMsg 与 Ash 回复
      await g.page.waitForFunction((msg) => {
        try {
          const raw = localStorage.getItem('endless.save.v1');
          return !!raw && raw.includes(msg) && raw.includes('行，进本');
        } catch (_) { return false; }
      }, msg, { timeout: 5000, polling: 60 }).catch(() => {});
      await g.page.waitForTimeout(500);
      const squadInfo = await g.page.evaluate((msg) => {
        let squad = [];
        try {
          const s = JSON.parse(localStorage.getItem('endless.save.v1') || 'null');
          squad = (s && s.chats && Array.isArray(s.chats.squad)) ? s.chats.squad : [];
        } catch (_) {}
        const json = JSON.stringify(squad);
        const count = (needle) => json.split(needle).length - 1;
        return { msgCount: count(msg), ashCount: count('行，进本'), squad };
      }, msg);
      assert(squadInfo.msgCount === 1, `连续点击发送后首句在 chats.squad 中出现 ${squadInfo.msgCount} 次（期望 1 次）：${JSON.stringify(squadInfo.squad).slice(0, 500)}`);
      assert(squadInfo.ashCount === 1, `连续点击发送后 Ash 回复「行，进本」出现 ${squadInfo.ashCount} 次（期望 1 次）`);
      const domCount = await g.page.evaluate((msg) => {
        return [...document.querySelectorAll('[data-testid="chat-msg"]')].filter((e) => (e.innerText || e.textContent || '').includes(msg)).length;
      }, msg);
      assert(domCount === 1, `连续点击发送后聊天列表出现 ${domCount} 条玩家首句气泡（期望 1 条）`);
    });
  });

  await runCase('9 边界', 'localStorage 损坏（save/meta 非 JSON、未知 state）回退标题不崩溃，仍可开始新游戏', async () => {
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await g.page.evaluate(() => {
        localStorage.setItem('endless.save.v1', '{broken json');
        localStorage.setItem('endless.meta.v1', 'not-json');
      });
      await g.page.reload({ waitUntil: 'load', timeout: 12000 });
      await waitVisible(g, 'start-screen', 6000);
      assert(await isVisible(g, 'start-btn'), '损坏存档后标题页仍应显示开始按钮');
      assert(!(await isVisible(g, 'continue-btn')), '损坏存档后不应显示继续按钮');
      await waitVisible(g, 'start-screen');

      await g.page.evaluate(() => {
        localStorage.setItem('endless.save.v1', JSON.stringify({ version: 1, state: 'BOGUS_STATE', chats: null }));
        localStorage.setItem('endless.meta.v1', JSON.stringify({ endings: 'oops' }));
      });
      await g.page.reload({ waitUntil: 'load', timeout: 12000 });
      await waitVisible(g, 'start-screen', 6000);
      assert(await isVisible(g, 'start-btn'), '未知 state 的存档应回退标题且可开始');
      await clickTid(g, 'start-btn');
      await waitState(g, 'PROLOGUE', { timeout: 6000 });
      await terminalWait(g, /正在连接至 ENDLESS 移动端网关/, 5000);
    });
  });


  // =========================================================================
  // v1.1 美术升级（26 图 + 图鉴 + 五份档案）新增用例
  // =========================================================================
  await runCase('10 美术 v1.1', '图鉴：标题页 gallery-btn 打开、含剧透提示、26 项全部存在且缩略图加载、点击预览题名/说明、关闭、不改变 localStorage（开始前）', async () => {
    const manifest = readManifest();
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await waitVisible(g, 'start-screen');
      if (!(await isVisible(g, 'gallery-btn'))) throw new Error('标题页缺少 gallery-btn');
      const before = await allStorageText(g);
      await clickTid(g, 'gallery-btn');
      await requireVisible(g, 'gallery-overlay', 3000, '图鉴缺少 gallery-overlay');
      const gt = await textOf(g, 'gallery-overlay');
      assert(/含剧透/.test(gt), `图鉴缺少「含剧透」提示；实际前 120 字：${gt.slice(0, 120)}`);
      for (const grp of ['场景原画', '结局原画', '角色原画']) {
        assertIncludes(gt, grp, '图鉴分组');
      }
      await assertNoHorizontalOverflow(g, '图鉴 390×844', V);
      for (const id of GALLERY_IDS) {
        if ((await g.loc(`gallery-item-${id}`).count()) === 0) {
          throw new Error(`图鉴缺少 gallery-item-${id}`);
        }
      }
      // 逐项滚动到可见并等待缩略图真实加载（兼容懒加载）
      for (const id of GALLERY_IDS) {
        const item = g.first(`gallery-item-${id}`);
        await item.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {});
        await waitGalleryImg(g, id, 6000);
        const artAttr = await item.evaluate((el) => el.getAttribute('data-art-id') || (el.querySelector('[data-art-id]') ? el.querySelector('[data-art-id]').getAttribute('data-art-id') : null));
        assert(artAttr === id, `gallery-item-${id} 缺少/错误 data-art-id（实际 ${JSON.stringify(artAttr)}）`);
      }
      // 点击任意项打开预览（题名/说明来自 manifest v2 gallery 条目）
      const needManifest = !manifest || !Array.isArray(manifest.gallery) || manifest.gallery.length < 26;
      if (needManifest) throw new Error('manifest.json 未升级 v2 或 gallery 条目不足 26（预览题名/说明无法按契约核对）');
      for (const id of ['img-04', 'img-16', 'char-mika']) {
        const entry = manifest.gallery.find((x) => x.id === id);
        assert(entry && entry.title && entry.caption, `manifest.gallery 缺少 ${id} 的 title/caption`);
        const item = g.first(`gallery-item-${id}`);
        await item.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {});
        await item.click();
        await requireVisible(g, 'gallery-preview', 3000, `点击 gallery-item-${id} 未打开 gallery-preview`);
        await waitImageHookLoaded(g, 'gallery-preview-img', { timeout: 5000 });
        const pt = await textOf(g, 'gallery-preview');
        assertIncludes(pt, entry.title, `预览 ${id} 题名`);
        assertIncludes(pt, entry.caption, `预览 ${id} 说明`);
        await requireVisible(g, 'gallery-preview-close', 2000);
        await clickTid(g, 'gallery-preview-close');
        await waitHidden(g, 'gallery-preview', 3000);
      }
      await requireVisible(g, 'gallery-close', 2000);
      await clickTid(g, 'gallery-close');
      await waitHidden(g, 'gallery-overlay', 3000);
      const after = await allStorageText(g);
      assert(after === before, `打开/关闭图鉴改变了 localStorage（开始前）：before=${before.slice(0, 160)} after=${after.slice(0, 160)}`);
      await requireVisible(g, 'start-btn', 2000);
    });
  });

  await runCase('10 美术 v1.1', '图鉴：320×568 打开无横向溢出、可滚动、gallery-close 可关闭', async () => {
    const viewport = { width: 320, height: 568 };
    await withGame(browser, mainTarget, { fast: true, viewport }, async (g) => {
      await waitVisible(g, 'start-screen');
      if (!(await isVisible(g, 'gallery-btn'))) throw new Error('标题页缺少 gallery-btn');
      await clickTid(g, 'gallery-btn');
      await requireVisible(g, 'gallery-overlay', 3000, '图鉴缺少 gallery-overlay');
      await assertNoHorizontalOverflow(g, '图鉴 320×568（顶部）', viewport);
      // 滚动到底部检查仍无横向溢出
      await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="gallery-overlay"], #gallery-overlay');
        if (!el) return;
        el.scrollTop = el.scrollHeight;
      });
      await g.page.waitForTimeout(150);
      await assertNoHorizontalOverflow(g, '图鉴 320×568（底部）', viewport);
      await requireVisible(g, 'gallery-close', 2000);
      await clickTid(g, 'gallery-close');
      await waitHidden(g, 'gallery-overlay', 3000);
      await requireVisible(g, 'start-btn', 2000);
    });
  });

  await runCase('10 美术 v1.1', '图鉴不改变存档/进度：开始后 CH1 存档刷新到标题，打开关闭图鉴后 localStorage 完全一致且可继续', async () => {
    const msg = '图鉴存档不变测试';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterCH1(g, msg);
      await g.page.waitForTimeout(450);
      await g.page.reload({ waitUntil: 'load', timeout: 12000 });
      await waitVisible(g, 'start-screen', 7000);
      await requireVisible(g, 'continue-btn', 4000);
      if (!(await isVisible(g, 'gallery-btn'))) throw new Error('标题页缺少 gallery-btn');
      const before = await allStorageText(g);
      const statesBefore = await getStates(g);
      await clickTid(g, 'gallery-btn');
      await requireVisible(g, 'gallery-overlay', 3000, '图鉴缺少 gallery-overlay');
      await clickTid(g, 'gallery-close');
      await waitHidden(g, 'gallery-overlay', 3000);
      const after = await allStorageText(g);
      const statesAfter = await getStates(g);
      assert(after === before, '打开/关闭图鉴改变了 localStorage（开始后）：' + before.slice(0, 160) + ' -> ' + after.slice(0, 160));
      assert(statesBefore.join('/') === statesAfter.join('/'), `图鉴改变了状态：${statesBefore.join('/')} -> ${statesAfter.join('/')}`);
      await requireVisible(g, 'continue-btn', 2000);
      await clickTid(g, 'continue-btn');
      await waitVisible(g, 'action-north', 7000);
      assert((await getStates(g)).includes('CH1'), '关闭图鉴后继续会话应恢复 CH1');
    });
  });

  await runCase('10 美术 v1.1', '标题页 title-art（img-21）真实加载且不阻挡 start-btn', async () => {
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await waitVisible(g, 'start-screen');
      await requireImage(g, 'title-art', 5000);
      const alt = await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="title-art"], #title-art');
        if (!el) return null;
        const img = el.tagName === 'IMG' ? el : el.querySelector('img');
        return img ? img.getAttribute('alt') : null;
      });
      assert(alt === null || alt.length > 0, 'title-art 图片 alt 不应为空字符串');
      // 背景图不遮挡开始按钮：元素命中检测应为 start-btn 自身/子节点
      const hit = await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="start-btn"], #start-btn');
        if (!el) return { exists: false };
        const r = el.getBoundingClientRect();
        const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { exists: true, hitStart: !!t && (t === el || el.contains(t) || t.closest('[data-testid="start-btn"], #start-btn') === el) };
      });
      assert(hit.exists && hit.hitStart, `title-art 遮挡了开始按钮：${JSON.stringify(hit)}`);
      await clickTid(g, 'start-btn');
      await waitState(g, 'PROLOGUE', { timeout: 6000 });
    });
  });

  await runCase('10 美术 v1.1', '第一章美术融合：公告板追加 img-09 且保留 img-02、鞋 5 追加 img-11 且保留 img-04；0x04/Mika/319 流程无回归', async () => {
    const msg = '第一章美术融合测试';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterCH1(g, msg);
      await requireImage(g, 'img-02', 5000);
      // 公告板 → img-09 持久显示
      await clickTid(g, 'action-noticeboard');
      await g.page.waitForTimeout(120);
      await requireImage(g, 'img-09', 5000);
      assert(await isVisible(g, 'img-02'), '公告板后 img-02 不应被 img-09 替换/隐藏');
      await clickTid(g, 'action-wait');
      await g.page.waitForTimeout(150);
      assert(await isVisible(g, 'img-09'), 'img-09 应在后续动作后仍持久显示');
      assert(await isVisible(g, 'img-02'), 'img-09 持久显示时 img-02 应仍可见');

      // 0x04 坐标与 Mika 撤回回归
      await northTimes(g, 3);
      await openChannel(g, 'squad');
      await chatWait(g, /B1-N3/, 4000);
      await clickTid(g, 'channel-tab-mika');
      await g.page.waitForSelector('[data-testid="chat-msg"][data-recalled="true"]', { state: 'visible', timeout: 6000 }).catch(() => {
        throw new Error('Mika 私信撤回节点 data-recalled=true 未出现（回归）');
      });
      // 密码 319 开门
      await clickTid(g, 'tab-terminal');
      await openKeypad(g);
      await pressKeypad(g, '319');
      await clickTid(g, 'keypad-ok');
      await waitVisible(g, 'img-04', 5000);
      await requireImage(g, 'img-04', 5000);
      const term = await terminalText(g);
      assertMatches(term, /密码校验通过/, '319 开门后终端');
      // 点击鞋 5 → img-11 附加且 img-04 保留
      await clickTid(g, 'hotspot-shoe-5');
      await g.page.waitForTimeout(120);
      await requireImage(g, 'img-11', 5000);
      assert(await isVisible(g, 'img-04'), '点击鞋 5 后 img-04 不应被 img-11 替换/隐藏');
      assertMatches(await terminalText(g), /\[观察\][^\n]*第\s*5\s*双鞋/, '鞋 5 观察文本（回归）');
      await waitVisible(g, 'action-save-exit', 9000);
    });
  });

  await runCase('10 美术 v1.1', '第二章美术融合：img-06 仅在存档点、CH2_LOOP 主图 img-12 + img-05 + note-text=userFirstMsg', async () => {
    const msg = '第二章美术融合测试';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterCH2Save(g, msg);
      await clickTid(g, 'tab-terminal');
      await requireImage(g, 'img-06', 5000);
      assert(await isVisible(g, 'img-04'), 'CH2_SAVEPOINT 应同时保留 img-04');
      await clickTid(g, 'action-save-exit');
      await terminalWait(g, /快照写入成功/, 5000);
      await waitState(g, ['CH2_LOOP', 'CH2'], { timeout: 6000 });
      await waitVisible(g, 'action-back', 5000);
      await clickTid(g, 'tab-terminal');
      assert(!(await isVisible(g, 'img-06')), 'img-06 不应在 CH2_LOOP 继续显示（仅 CH2_SAVEPOINT）');
      await requireImage(g, 'img-12', 5000);
      await requireImage(g, 'img-05', 5000);
      assert(await isVisible(g, 'img-12') && await isVisible(g, 'img-05'), 'CH2_LOOP 应同时显示 img-12 与 img-05');
      const note = await textOf(g, 'note-text');
      assert(note === msg, `note-text 应等于 userFirstMsg（期望 ${JSON.stringify(msg)}，实际 ${JSON.stringify(note)}）`);
    });
  });

  await runCase('10 美术 v1.1', '第三章美术融合：CH1 解锁 dossier-ash/mika；GM_ONLY 头图 img-15；五份档案正文与 char-* / img-16；doc-img 头图 img-10/13/14；摊牌后终端 img-16', async () => {
    const msg = '第三章美术融合测试';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterCH1(g, msg);
      await clickTid(g, 'tab-cache');
      await requireVisible(g, 'cache-doc-dossier-ash', 3000, 'CH1 缓存缺少档案卡片');
      await requireVisible(g, 'cache-doc-dossier-mika', 3000, 'CH1 缓存缺少档案卡片');
      assert(!(await isVisible(g, 'cache-doc-dossier-0x04')), 'dossier-0x04 不应在 CH1 提前可见（应 CH3 解锁）');
      assert(!(await isVisible(g, 'cache-doc-dossier-you')), 'dossier-you 不应在 CH1 提前可见（应 CH3 解锁）');
      assert(!(await isVisible(g, 'cache-doc-dossier-k')), 'dossier-k 不应在 CH1 提前可见（应 CH3 解锁）');

      // 推进到 CH3（沿用主线最短路径）
      await clickTid(g, 'tab-terminal');
      await northTimes(g, 3);
      await openKeypad(g);
      await pressKeypad(g, '319');
      await clickTid(g, 'keypad-ok');
      await waitVisible(g, 'action-save-exit', 9000);
      await waitState(g, ['CH2_SAVEPOINT', 'CH2'], { timeout: 5000 }).catch(() => {});
      await clickTid(g, 'tab-terminal');
      await loopToPopup(g, { button: 'save-exit' });
      await doThreeBacks(g);
      await g.page.waitForTimeout(140);
      await clickTid(g, 'popup-allow');
      await waitHidden(g, 'fake-popup', 3000);
      await terminalWait(g, /\[GM_READONLY\]/, 5000);
      await waitState(g, 'CH3', { timeout: 6000 });
      await clickTid(g, 'tab-terminal');
      await g.page.waitForTimeout(150);

      // GM_ONLY 头图 img-15
      await clickTid(g, 'tab-cache');
      await requireVisible(g, 'gm-only-art', 4000, 'CH3 缓存缺少 gm-only-art');
      await waitImageHookLoaded(g, 'gm-only-art', { timeout: 5000 });
      await requireImage(g, 'img-15', 5000);

      // 五份档案逐一打开
      const dossiers = [
        { id: 'dossier-ash', char: 'char-ash', who: /Ash|艾什/ },
        { id: 'dossier-mika', char: 'char-mika', who: /Mika|米卡/ },
        { id: 'dossier-0x04', char: 'char-0x04', who: /0x04/i, extra: 'img-16' },
        { id: 'dossier-you', char: 'char-you', who: /\[你\]|玩家|你的/ },
        { id: 'dossier-k', char: 'char-k', who: /\bK\b|GM_K|运维/ },
      ];
      for (const d of dossiers) {
        await requireVisible(g, `cache-doc-${d.id}`, 3000, 'CH3 缓存缺少档案卡片');
        await openCacheDoc(g, d.id);
        const txt = await docText(g);
        assert(txt.length >= 40, `档案 ${d.id} 正文过短/为空（长度 ${txt.length}）`);
        assertMatches(txt, d.who, `档案 ${d.id} 正文应标明对应成员`);
        await requireVisible(g, `doc-img-${d.id}`, 2500, `档案 ${d.id} 缺少图片容器 doc-img-${d.id}`);
        await requireImage(g, d.char, 5000);
        if (d.extra) await requireImage(g, d.extra, 5000);
        await closeDoc(g);
      }

      // 文档头图 img-10 / img-13 / img-14
      const heads = [
        ['error-log-b1', 'doc-img-error-log-b1', 'img-10'],
        ['snapshot-diff', 'doc-img-snapshot-diff', 'img-13'],
        ['work-order-002', 'doc-img-work-order-002', 'img-14'],
      ];
      for (const [docId, wrapId, imgId] of heads) {
        await openCacheDoc(g, docId);
        await requireVisible(g, wrapId, 2500, `文档 ${docId} 缺少头图容器 ${wrapId}`);
        await requireImage(g, imgId, 5000);
        await closeDoc(g);
      }

      // 0x04 摊牌后终端媒体区 img-16
      await clickTid(g, 'tab-terminal');
      await sendTerminal(g, '/inspect Ash');
      await terminalWait(g, /\[INSPECT\]\s*Ash/i, 4000);
      await sendTerminal(g, '/inspect Mika');
      await terminalWait(g, /\[INSPECT\]\s*Mika/i, 4000);
      await sendTerminal(g, '/inspect 0x04');
      await terminalWait(g, /STATE:\s*SYNCING_WITH_USER/, 4000);
      await waitVisible(g, 'action-enter-core', 5000);
      await requireImage(g, 'img-16', 5000);
      assert(await isVisible(g, 'action-enter-core'), '摊牌后应仍可看到 action-enter-core');
      await clickTid(g, 'action-enter-core');
      await waitState(g, 'FINALE', { timeout: 6000 });
      assert(/-999ms/.test(await statusText(g, 'status-ping')), '进入终章后 PING 应为 -999ms（回归）');
    });
  });

  await runCase('10 美术 v1.1', '终章与结局 A 原画：img-08 与 img-17 均加载可见，ending A 加载 img-18', async () => {
    const msg = '结局A原画测试';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterFinale(g, msg);
      await requireImage(g, 'img-08', 5000);
      await requireImage(g, 'img-17', 5000);
      assert(await isVisible(g, 'img-08') && await isVisible(g, 'img-17'), '终章应同时可见 img-08 与 img-17');
      await sendTerminal(g, '/logout --swap 0x04');
      await waitEnding(g, 'A', 9000);
      await requireImage(g, 'img-18', 6000);
      assert(/0x04/.test(await endingText(g)) || /离线/.test(await endingText(g)), '结局 A 舞台仍应有原有结局文案（回归）');
    });
  });

  await runCase('10 美术 v1.1', '结局 B 原画：终章 img-08+img-17，ending B 加载 img-19', async () => {
    const msg = '结局B原画测试';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterFinale(g, msg);
      await requireImage(g, 'img-08', 5000);
      await requireImage(g, 'img-17', 5000);
      await sendTerminal(g, '/save');
      await waitEnding(g, 'B', 9000);
      await requireImage(g, 'img-19', 6000);
      await waitEndingText(g, /感谢游玩，你已成为新的常驻 NPC。/, 4000);
    });
  });

  await runCase('10 美术 v1.1', '结局 C 原画：终章 img-08+img-17，ending C 加载 img-20 且 NODE-00/ONLINE 0000 仍成立', async () => {
    const msg = '结局C原画测试';
    await withGame(browser, mainTarget, { fast: true, viewport: V }, async (g) => {
      await enterFinale(g, msg, { unlockKill: true, scratch: 'clear' });
      await requireImage(g, 'img-08', 5000);
      await requireImage(g, 'img-17', 5000);
      await openChannel(g, 'squad');
      await requireVisible(g, 'farewell-ash', 3000);
      await clickTid(g, 'farewell-ash');
      await waitFlagEquals(g, 'farewellAsh', true, { timeout: 4000 });
      await requireVisible(g, 'farewell-mika', 3000);
      await clickTid(g, 'farewell-mika');
      await waitFlagEquals(g, 'farewellMika', true, { timeout: 4000 });
      await clickTid(g, 'tab-terminal');
      await sendTerminal(g, '/kill -9 --all');
      await waitEnding(g, 'C', 10000);
      await requireImage(g, 'img-20', 9000);
      await waitEndingText(g, /NODE-00\s*·\s*已归档/, 8000);
      await waitForFn(
        g.page,
        () => {
          const el = document.querySelector('[data-testid="status-online"], #status-online');
          return !!el && /0000/.test(el.innerText || el.textContent || '');
        },
        undefined,
        { timeout: 5000, label: '结局 C ONLINE 0000（回归）' }
      );
    });
  });

  // 冒烟：另一个入口 ----------------------------------------------------------
  if (otherTarget) {
    await runCase('冒烟', `${otherTarget.kind === 'dist' ? 'dist 单文件（file://）' : 'index 静态服务'} 冒烟：开始→序章→发首句→/sync→CH1，无 console/page/资源错误`, async () => {
      await withGame(browser, otherTarget, { fast: true, viewport: V }, async (g) => {
        await startGame(g);
        await assertImageHookLoaded(g, 'img-01');
        const online = await statusText(g, 'status-online');
        assert(/0004/.test(online), `冒烟状态栏 ONLINE 应为 0004，实际 ${online}`);
        const ping = await statusText(g, 'status-ping');
        assert(/18ms/.test(ping), `冒烟状态栏 PING 应为 18ms，实际 ${ping}`);
        await sendFirstMessageAndSync(g, '冒烟测试首句');
        await waitVisible(g, 'action-north', 4000);
        await assertImageHookLoaded(g, 'img-02');
      });
    });
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log('============================================================');
  console.log('《ENDLESS // 永不下线》Playwright E2E');
  console.log(`Node ${process.version} · ${process.platform}`);
  const t = resolveTargets(args.target);
  const distTarget = t.hasDist ? { kind: 'dist', path: t.distPath, name: 'dist/endless-online.html' } : null;
  const indexTarget = t.hasIndex ? { kind: 'index', path: t.indexPath, name: 'index.html', baseUrl: '' } : null;

  if (!t.hasDist && !t.hasIndex) {
    console.error('READY: 尚未找到 dist/endless-online.html 或 index.html。测试代码已就绪，待 build 后执行。');
    const outDir = path.join(ROOT, 'tests', 'results');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'last-run.json'), JSON.stringify({
      status: 'not-ready',
      date: new Date().toISOString(),
      reason: 'dist/endless-online.html 与 index.html 均不存在',
      results: [],
    }, null, 2));
    process.exitCode = 2;
    return;
  }

  if (args.target === 'dist' && !t.hasDist) {
    console.error('READY: 指定的 dist/endless-online.html 尚不存在，待 build 后执行。');
    process.exitCode = 2;
    return;
  }
  if (args.target === 'index' && !t.hasIndex) {
    console.error('READY: 指定的 index.html 尚不存在。');
    process.exitCode = 2;
    return;
  }

  server = await startStaticServer(ROOT);
  if (indexTarget) indexTarget.baseUrl = server.baseUrl;

  if (args.target === 'dist') mainTarget = distTarget;
  else if (args.target === 'index') mainTarget = indexTarget;
  else mainTarget = distTarget || indexTarget;

  otherTarget = mainTarget.kind === 'dist' ? indexTarget : (mainTarget.kind === 'index' ? distTarget : null);
  if (mainTarget.kind === 'dist' && !t.hasIndex) {
    skipCase('冒烟', 'index 静态服务冒烟', 'index.html 不存在');
  }
  if (mainTarget.kind === 'index' && !t.hasDist) {
    skipCase('冒烟', 'dist 单文件（file://）冒烟', 'dist/endless-online.html 不存在（尚未 build）');
  }

  browser = await launchBrowser({ headless: !args.headed });
  console.log(`浏览器：${browser.version ? browser.version() : ''} · ${browser.__endlessExecutable}`);
  console.log(`主测试目标：${mainTarget.name}（${mainTarget.kind === 'dist' ? 'file://' : 'http 静态服务器'}）`);
  console.log(`其他冒烟目标：${otherTarget ? otherTarget.name : '无'}`);
  console.log('快速模式：?fast=1 · 每个用例清理 localStorage 后开始 · 视口 390×844（另测 320×568）');
  console.log('============================================================');

  const startAll = Date.now();
  try {
    await defineTests();
  } finally {
    try { await browser.close(); } catch (_) {}
    try { await server.close(); } catch (_) {}
  }

  const passed = results.filter((r) => r.status === 'passed').length;
  const failed = results.filter((r) => r.status === 'failed').length;
  const skipped = results.filter((r) => r.status === 'skipped').length;
  const totalMs = Date.now() - startAll;
  console.log('============================================================');
  console.log(`合计：${passed + failed} 个用例执行 · 通过 ${passed} · 失败 ${failed} · 跳过 ${skipped} · 用时 ${(totalMs / 1000).toFixed(1)}s`);
  if (failed) {
    console.log('失败用例：');
    for (const r of results.filter((x) => x.status === 'failed')) {
      console.log(`  - [${r.group}] ${r.name}`);
    }
  }
  console.log('============================================================');

  const outDir = path.join(ROOT, 'tests', 'results');
  fs.mkdirSync(outDir, { recursive: true });
  const report = {
    status: failed ? 'failed' : 'passed',
    date: new Date().toISOString(),
    durationMs: totalMs,
    node: process.version,
    platform: process.platform,
    browser: browser && browser.version ? browser.version() : '',
    executable: browser ? browser.__endlessExecutable : '',
    mainTarget: mainTarget ? mainTarget.name : null,
    otherTarget: otherTarget ? otherTarget.name : null,
    summary: { passed, failed, skipped, executed: passed + failed },
    results,
  };
  fs.writeFileSync(path.join(outDir, 'last-run.json'), JSON.stringify(report, null, 2));
  console.log('结果已写入 tests/results/last-run.json');
  process.exitCode = failed ? 1 : 0;
}

main().catch((e) => {
  console.error('运行器异常：', e && e.stack ? e.stack : e);
  process.exitCode = 1;
});
