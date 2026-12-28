#!/usr/bin/env node
// 独立验收审计脚本（不属于 npm test 主套件，可重复运行）
// 覆盖：§7.2 data-testid 动态存在与可交互、dist 单文件外部请求/图片内联、
//       关键文案与三结局、桌面/窄屏布局与遮挡、STORY_BIBLE 一致性抽查。
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  ROOT, GALLERY_IDS, resolveTargets, startStaticServer, launchBrowser, withGame, isVisible, clickTid, fillTid,
  waitVisible, waitHidden, sendTerminal, terminalText, terminalWait, openChannel, chatWait,
  sendChat, waitTimerStalled, startGame, waitState, waitFlagTrue, waitFlagEquals, getStates,
  enterCH1, enterCH2Save, enterCH3, enterFinale, openCacheDoc, closeDoc, docText,
  statusText, waitFirstMsgSaved, sendFirstMessageAndSync,
  tid,
} from './lib/harness.mjs';

const results = { date: new Date().toISOString(), hooks: {}, dist: {}, story: {}, layout: {}, issues: [] };
const V = { width: 390, height: 844 };

const EXPECTED_HOOKS = [
  // 全局
  'app', 'status-bar', 'status-server', 'status-online', 'status-ping', 'status-timer',
  'tab-terminal', 'tab-comms', 'tab-cache', 'comms-badge', 'sound-toggle',
  // 标题
  'start-screen', 'start-btn', 'continue-btn', 'reset-btn',
  'ending-slot-A', 'ending-slot-B', 'ending-slot-C', 'title-echo',
  'title-art', 'gallery-btn',
  'gallery-overlay', 'gallery-close', 'gallery-preview', 'gallery-preview-img', 'gallery-preview-close',
  ...GALLERY_IDS.map((id) => `gallery-item-${id}`),
  // 终端
  'terminal-screen', 'terminal-input', 'terminal-send',
  'cmd-chip-sync', 'cmd-chip-inspect-ash', 'cmd-chip-inspect-mika', 'cmd-chip-inspect-0x04',
  'cmd-chip-enter', 'cmd-chip-logout', 'cmd-chip-save', 'cmd-chip-kill',
  'action-north', 'action-noticeboard', 'action-wait', 'action-door',
  'action-save-exit', 'action-leave-terminal', 'action-east', 'action-back', 'action-enter-core',
  'force-close',
  // 弹层
  'keypad', 'keypad-display', 'keypad-key-0', 'keypad-key-1', 'keypad-key-2', 'keypad-key-3',
  'keypad-key-4', 'keypad-key-5', 'keypad-key-6', 'keypad-key-7', 'keypad-key-8', 'keypad-key-9',
  'keypad-clear', 'keypad-ok', 'keypad-close', 'fake-popup', 'popup-allow', 'popup-deny',
  'ending-screen', 'ending-home', 'ending-restart', 'reopen-app',
  // 图像（26 图 + 角色 + 文档头图 + 图鉴）
  'img-01', 'img-02', 'img-03', 'img-04', 'img-05', 'img-06', 'img-07', 'img-08',
  'img-09', 'img-10', 'img-11', 'img-12', 'img-13', 'img-14', 'img-15', 'img-16', 'img-17', 'img-18', 'img-19', 'img-20',
  'char-ash', 'char-mika', 'char-0x04', 'char-you', 'char-k',
  'doc-img-error-log-b1', 'doc-img-snapshot-diff', 'doc-img-work-order-002',
  'doc-img-dossier-ash', 'doc-img-dossier-mika', 'doc-img-dossier-0x04', 'doc-img-dossier-you', 'doc-img-dossier-k',
  'gm-only-art',
  'hotspot-door', 'hotspot-noticeboard', 'hotspot-light',
  'hotspot-shoe-1', 'hotspot-shoe-2', 'hotspot-shoe-3', 'hotspot-shoe-4', 'hotspot-shoe-5',
  'hotspot-beds', 'hotspot-savepoint', 'img-zoom', 'note-text',
  // 频道
  'channel-tab-squad', 'channel-tab-mika', 'channel-tab-0x04',
  'chat-list', 'chat-input', 'chat-send', 'chat-msg', 'farewell-ash', 'farewell-mika',
  // 缓存
  'cache-view', 'cache-doc-patch-104', 'cache-doc-error-log-b1', 'cache-doc-snapshot-diff',
  'cache-doc-work-order-001', 'cache-doc-work-order-002', 'cache-doc-work-order-000',
  'cache-doc-floor-plan', 'cache-doc-recall-record', 'cache-doc-inspect-report',
  'cache-doc-dossier-ash', 'cache-doc-dossier-mika', 'cache-doc-dossier-0x04', 'cache-doc-dossier-you', 'cache-doc-dossier-k',
  'doc-viewer', 'doc-close', 'scratch-canvas', 'scratch-clear', 'scratch-wrap',
];

async function collectHooks(g, seen) {
  const ids = await g.page.evaluate(() => [...document.querySelectorAll('[data-testid]')].map((e) => e.getAttribute('data-testid')));
  ids.forEach((id) => { if (id) seen.add(id); });
  return ids;
}

async function checkImgOnPage(g, stage, id, failures, timeout = 2500) {
  try {
    await g.page.waitForFunction((id) => {
      const el = document.querySelector(`[data-testid="${id}"], #${id}`);
      if (!el) return false;
      const imgs = [];
      if (el.tagName === 'IMG') imgs.push(el);
      el.querySelectorAll('img').forEach((i) => imgs.push(i));
      return imgs.length > 0 && imgs.every((i) => i.complete && i.naturalWidth > 0);
    }, id, { timeout, polling: 60 });
    return true;
  } catch (_) {
    const present = await g.page.evaluate((id) => !!document.querySelector(`[data-testid="${id}"], #${id}`), id);
    failures.push(`${stage} 阶段${present ? '图片未加载' : '缺少图片钩子'} ${id}`);
    return false;
  }
}

function hitCheck(g, id) {
  return g.page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { exists: false };
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const visible = cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    const left = Math.max(r.left, 0), right = Math.min(r.right, window.innerWidth);
    const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, window.innerHeight);
    const inViewport = right > left && bottom > top && r.left >= -1 && r.right <= window.innerWidth + 1 && r.top >= -1 && r.bottom <= window.innerHeight + 1;
    let clippedByScroll = false;
    let a = el.parentElement;
    while (a) {
      const acs = getComputedStyle(a);
      if (/(auto|scroll)/.test(acs.overflowX) && a.scrollWidth > a.clientWidth + 1) { clippedByScroll = true; break; }
      a = a.parentElement;
    }
    let hit = false, topTag = '';
    if (visible && right > left && bottom > top) {
      const cx = (left + right) / 2, cy = (top + bottom) / 2;
      const t = document.elementFromPoint(cx, cy);
      topTag = t ? (t.tagName + (t.getAttribute('data-testid') ? '#' + t.getAttribute('data-testid') : '')) : '';
      hit = !!t && (t === el || el.contains(t) || (t.closest && t.closest(sel) === el));
    }
    return { exists: true, visible, inViewport, clippedByScroll, hit, topTag, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, vw: window.innerWidth, vh: window.innerHeight };
  }, tid(id));
}

async function auditHooksOnTarget(browser, target, label) {
  const seen = new Set();
  const stageNotes = [];
  const failures = [];
  const note = (stage, msg) => stageNotes.push(`${stage}: ${msg}`);
  try {
    await withGame(browser, target, { fast: true, viewport: V }, async (g) => {
      const imgInfo = [];
      const snap = async (stage) => {
        await collectHooks(g, seen);
        const imgs = await g.page.evaluate(() => [...document.querySelectorAll('img')].map((i) => ({ testid: i.getAttribute('data-testid') || '', src: (i.currentSrc || i.src || ''), complete: i.complete, nw: i.naturalWidth })).filter((i) => !!i.src));
        imgs.forEach((i) => imgInfo.push({ stage, ...i }));
        await g.page.evaluate(() => {
          const d = document.querySelector('[data-testid="doc-viewer"]');
          if (d) d.querySelectorAll('[data-testid]').forEach((e) => e.setAttribute('data-audit-seen', '1'));
        }).catch(() => {});
      };
      const imgLoaded = async (stage, id) => {
        try {
          await g.page.waitForFunction((id) => {
            const el = document.querySelector(`img[data-testid="${id}"], [data-testid="${id}"] img, img#${id}`);
            return !!el && el.complete && el.naturalWidth > 0;
          }, id, { timeout: 4000, polling: 50 });
        } catch (_) { /* 断言在下方统一记录 */ }
        const found = await g.page.evaluate((id) => {
          const el = document.querySelector(`img[data-testid="${id}"], [data-testid="${id}"] img, img#${id}`);
          if (!el) return null;
          return { stage: '', testid: id, src: (el.currentSrc || el.src || '').slice(0, 80), complete: el.complete, nw: el.naturalWidth };
        }, id);
        if (!found) failures.push(`${stage} 阶段未找到图片 ${id}`);
        else if (!found.complete || found.nw <= 0) failures.push(`${stage} 阶段图片 ${id} 未加载（complete=${found.complete}, naturalWidth=${found.nw}, src=${found.src}）`);
        return found;
      };
      const checkLoadedNow = async (stage, id, timeout = 1500) => {
        const present = await g.page.evaluate((id) => {
          const el = document.querySelector(`[data-testid="${id}"], #${id}`);
          return !!el;
        }, id);
        if (!present) { failures.push(`${stage} 阶段缺少图片钩子 ${id}`); return false; }
        try {
          await g.page.waitForFunction((id) => {
            const sel = `[data-testid="${id}"], #${id}`;
            const el = document.querySelector(sel);
            if (!el) return false;
            const imgs = [];
            if (el.tagName === 'IMG') imgs.push(el);
            el.querySelectorAll('img').forEach((i) => imgs.push(i));
            if (!imgs.length) {
              const img = document.querySelector(`img[data-testid="${id}"]`);
              if (img) imgs.push(img);
            }
            return imgs.length > 0 && imgs.every((i) => i.complete && i.naturalWidth > 0);
          }, id, { timeout, polling: 60 });
        } catch (_) {
          const info = await g.page.evaluate((id) => {
            const sel = `[data-testid="${id}"], #${id}`;
            const el = document.querySelector(sel);
            if (!el) return null;
            const imgs = [];
            if (el.tagName === 'IMG') imgs.push(el);
            el.querySelectorAll('img').forEach((i) => imgs.push(i));
            return { tag: el.tagName, imgs: imgs.map((i) => ({ complete: i.complete, nw: i.naturalWidth })) };
          }, id).catch(() => null);
          failures.push(`${stage} 阶段图片 ${id} 未加载：${JSON.stringify(info)}`);
          return false;
        }
        return true;
      };
      // 标题
      await waitVisible(g, 'start-screen');
      await snap('TITLE');
      await checkLoadedNow('TITLE', 'title-art');
      // 图鉴交互（gallery）
      if (await isVisible(g, 'gallery-btn')) {
        try {
          await clickTid(g, 'gallery-btn');
          await waitVisible(g, 'gallery-overlay', 3000);
          await collectHooks(g, seen);
          await snap('GALLERY');
          if (await isVisible(g, 'gallery-item-img-04')) {
            await clickTid(g, 'gallery-item-img-04');
            await waitVisible(g, 'gallery-preview', 3000);
            await collectHooks(g, seen);
            await snap('GALLERY_PREVIEW');
            if (await isVisible(g, 'gallery-preview-close')) {
              await clickTid(g, 'gallery-preview-close');
              await waitHidden(g, 'gallery-preview', 3000).catch(() => {});
            }
          } else {
            failures.push('图鉴缺少 gallery-item-img-04');
          }
          if (await isVisible(g, 'gallery-close')) {
            await clickTid(g, 'gallery-close');
            await waitHidden(g, 'gallery-overlay', 3000).catch(() => {});
          } else failures.push('图鉴缺少 gallery-close');
        } catch (e) {
          failures.push(`图鉴审计异常：${String(e.message || e).split('\n')[0]}`);
        }
      } else failures.push('标题页缺少 gallery-btn');
      // reset 二次确认交互
      await clickTid(g, 'reset-btn');
      await collectHooks(g, seen);
      const resetConfirmVisible = await isVisible(g, 'reset-confirm');
      await clickTid(g, 'reset-cancel');
      if (!resetConfirmVisible) failures.push('标题页 reset-btn 未弹出 reset-confirm 二次确认');
      // 音效切换无报错
      await clickTid(g, 'sound-toggle');
      // 开始 → 序章
      await clickTid(g, 'start-btn');
      await waitState(g, 'PROLOGUE');
      await clickTid(g, 'tab-terminal');
      await terminalWait(g, /正在连接至 ENDLESS 移动端网关/, 6000);
      await snap('PROLOGUE');
      await imgLoaded('PROLOGUE', 'img-01');
      // 点击 img-01 反色
      await clickTid(g, 'img-01');
      const inverted = await g.page.evaluate(() => {
        const card = document.querySelector('.media-card');
        return !!card && card.classList.contains('inverted');
      });
      if (!inverted) failures.push('点击 img-01 未切换反色视图（缺少 .inverted）');
      // 首句 + 倒计时卡死 → 点击 cmd-chip-sync 胶囊进入 CH1（验证胶囊可交互）
      await openChannel(g, 'squad');
      await fillTid(g, 'chat-input', '审计首句 319');
      await clickTid(g, 'chat-send');
      await chatWait(g, /行，进本/, 5000);
      await waitFirstMsgSaved(g, '审计首句 319');
      await waitTimerStalled(g, { timeout: 6000 });
      await clickTid(g, 'tab-terminal');
      await waitVisible(g, 'cmd-chip-sync');
      await clickTid(g, 'cmd-chip-sync');
      await waitState(g, 'CH1', { timeout: 6000 });
      await waitVisible(g, 'action-north', 5000);
      await snap('CH1_INIT');
      // 聊天属性
      await openChannel(g, 'squad');
      const msgAttrs = await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="chat-msg"]');
        return el ? { from: el.getAttribute('data-from'), channel: el.getAttribute('data-channel') } : null;
      });
      if (!msgAttrs || !msgAttrs.from || !msgAttrs.channel) failures.push(`chat-msg 缺少 data-from/data-channel 属性：${JSON.stringify(msgAttrs)}`);
      // CH1 热区交互
      await clickTid(g, 'tab-terminal');
      await clickTid(g, 'hotspot-light');
      await terminalWait(g, /\[观察\][^\n]*日光灯/, 3000);
      await clickTid(g, 'hotspot-noticeboard');
      await g.page.waitForTimeout(120);
      await collectHooks(g, seen);
      await checkLoadedNow('CH1_NOTICEBOARD', 'img-09');
      await clickTid(g, 'hotspot-door');
      await terminalWait(g, /\[观察\][^\n]*(带密码锁的铁门|走廊尽头)/, 3000);
      // 向北 3 次
      for (let i = 1; i <= 3; i++) {
        await clickTid(g, 'action-north');
        await waitFlagEquals(g, 'ch1North', i, { timeout: 5000 });
      }
      await waitVisible(g, 'action-door', 3000);
      await waitVisible(g, 'img-03', 3000);
      await snap('CH1_NORTH3');
      await imgLoaded('CH1_NORTH3', 'img-03');
      // 密码盘交互 + 关闭/重开
      await clickTid(g, 'action-door');
      await waitVisible(g, 'keypad', 3000);
      await collectHooks(g, seen);
      await clickTid(g, 'keypad-key-3');
      await clickTid(g, 'keypad-key-1');
      await clickTid(g, 'keypad-key-9');
      await clickTid(g, 'keypad-clear');
      await clickTid(g, 'keypad-close');
      await waitHidden(g, 'keypad', 3000);
      // Mika 撤回属性 + recall-record 文档
      await openChannel(g, 'squad');
      await clickTid(g, 'channel-tab-mika');
      await g.page.waitForSelector('[data-testid="chat-msg"][data-recalled="true"]', { state: 'visible', timeout: 7000 }).catch(() => {
        failures.push('Mika 撤回节点未出现 data-recalled="true"');
      });
      const recalledAttrs = await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="chat-msg"][data-recalled="true"]');
        return el ? { recalled: el.getAttribute('data-recalled'), channel: el.getAttribute('data-channel'), text: (el.innerText || '').slice(0, 40) } : null;
      });
      if (!recalledAttrs || !recalledAttrs.channel) failures.push('撤回消息缺少 data-channel 或 data-recalled 属性');
      await waitFlagTrue(g, 'mikaRecalled', { timeout: 4000 }).catch(() => {});
      await clickTid(g, 'tab-cache');
      await waitVisible(g, 'cache-doc-recall-record', 4000).catch(() => failures.push('撤回后缓存未出现 cache-doc-recall-record'));
      await openCacheDoc(g, 'recall-record');
      await collectHooks(g, seen);
      await closeDoc(g);
      await clickTid(g, 'tab-terminal');
      // 319 开门
      await clickTid(g, 'action-door');
      await waitVisible(g, 'keypad', 3000);
      await clickTid(g, 'keypad-key-3');
      await clickTid(g, 'keypad-key-1');
      await clickTid(g, 'keypad-key-9');
      await clickTid(g, 'keypad-ok');
      await waitVisible(g, 'img-04', 4000);
      await snap('CH1_IMG04');
      await imgLoaded('CH1_IMG04', 'img-04');
      // 床热区
      await clickTid(g, 'hotspot-beds');
      await terminalWait(g, /\[观察\][^\n]*行军床/, 3000);
      // 鞋 5 热区 → img-11
      if (await isVisible(g, 'hotspot-shoe-5')) {
        await clickTid(g, 'hotspot-shoe-5');
        await g.page.waitForTimeout(120);
        await collectHooks(g, seen);
        await checkLoadedNow('CH1_SHOE5', 'img-11');
      } else failures.push('IMG-04 阶段缺少 hotspot-shoe-5');
      // 放大交互
      if (await isVisible(g, 'img-zoom')) {
        await clickTid(g, 'img-zoom');
        await g.page.waitForTimeout(120);
        const zoomOpen = await g.page.evaluate(() => {
          const ov = document.querySelector('#zoom-overlay');
          return !!ov && !ov.hidden;
        });
        if (!zoomOpen) failures.push('点击 img-zoom 未打开 zoom-overlay');
        if (await isVisible(g, 'img-zoom')) await clickTid(g, 'img-zoom');
        await g.page.waitForTimeout(100);
      } else {
        failures.push('IMG-04 阶段缺少可见 img-zoom');
      }
      // CH2 存档点
      await waitVisible(g, 'action-save-exit', 9000);
      await waitState(g, ['CH2_SAVEPOINT', 'CH2'], { timeout: 5000 }).catch(() => {});
      await clickTid(g, 'tab-terminal');
      await collectHooks(g, seen);
      await snap('CH2_SAVEPOINT');
      await checkLoadedNow('CH2_SAVEPOINT', 'img-06');
      await waitVisible(g, 'hotspot-savepoint', 3000).catch(() => failures.push('CH2_SAVEPOINT 缺少 hotspot-savepoint'));
      // 用图片热区保存触发进入 CH2_LOOP（验证热区可交互）
      await clickTid(g, 'hotspot-savepoint');
      await waitState(g, ['CH2_LOOP', 'CH2'], { timeout: 6000 });
      await waitVisible(g, 'action-back', 5000);
      await clickTid(g, 'tab-terminal');
      await collectHooks(g, seen);
      await snap('CH2_LOOP');
      await checkLoadedNow('CH2_LOOP', 'img-12');
      await checkLoadedNow('CH2_LOOP', 'img-05');
      const noteText = await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="note-text"]');
        return el ? (el.innerText || el.textContent || '').trim() : null;
      });
      if (noteText !== '审计首句 319') failures.push(`note-text 不等于 userFirstMsg（实际 ${JSON.stringify(noteText)}）`);
      // 3 次向后退 → 弹窗
      for (let i = 1; i <= 3; i++) {
        await clickTid(g, 'action-back');
        await waitFlagEquals(g, 'ch2Backs', i, { timeout: 5000 });
      }
      await waitVisible(g, 'fake-popup', 5000);
      await collectHooks(g, seen);
      await g.page.waitForTimeout(150);
      await clickTid(g, 'popup-allow');
      await terminalWait(g, /\[GM_READONLY\]/, 6000);
      await waitState(g, 'CH3', { timeout: 6000 });
      await clickTid(g, 'tab-terminal');
      await g.page.waitForTimeout(120);
      await snap('CH3_INIT');
      // 快捷胶囊 inspect 交互（验证胶囊可点）
      for (const id of ['cmd-chip-inspect-ash', 'cmd-chip-inspect-mika', 'cmd-chip-inspect-0x04']) {
        await waitVisible(g, id, 3000);
        await clickTid(g, id);
        await g.page.waitForTimeout(160);
      }
      await terminalWait(g, /STATE:\s*SYNCING_WITH_USER/, 4000);
      await openChannel(g, 'squad');
      await chatWait(g, /替你留在这里/, 5000);
      const synced = await g.page.evaluate(() => {
        const el = [...document.querySelectorAll('[data-testid="chat-msg"][data-from="0x04"]')].find((n) => /替你留在这里/.test(n.innerText || ''));
        return el ? { synced: el.getAttribute('data-synced'), cls: el.className, from: el.getAttribute('data-from'), channel: el.getAttribute('data-channel') } : null;
      });
      if (!synced || synced.synced !== 'true' || !String(synced.cls).includes('is-synced')) failures.push(`0x04 摊牌消息缺少 data-synced="true"/is-synced：${JSON.stringify(synced)}`);
      await clickTid(g, 'tab-terminal');
      await g.page.waitForTimeout(120);
      await collectHooks(g, seen);
      await checkLoadedNow('CH3_CLIMAX_TERMINAL', 'img-16');
      // 缓存工单与平面图
      await clickTid(g, 'tab-cache');
      await collectHooks(g, seen);
      await snap('CH3_CACHE');
      for (const doc of ['work-order-001', 'work-order-002', 'work-order-000']) {
        await waitVisible(g, `cache-doc-${doc}`, 3000).catch(() => failures.push(`缺少缓存卡片 cache-doc-${doc}`));
      }
      await waitVisible(g, 'cache-doc-inspect-report', 3000).catch(() => failures.push('缺少缓存卡片 cache-doc-inspect-report'));
      // GM_ONLY 头图 img-15
      await checkLoadedNow('CH3_CACHE', 'gm-only-art');
      await checkLoadedNow('CH3_CACHE', 'img-15');
      // 五份档案
      const dossierMap = [
        ['dossier-ash', 'char-ash', null],
        ['dossier-mika', 'char-mika', null],
        ['dossier-0x04', 'char-0x04', 'img-16'],
        ['dossier-you', 'char-you', null],
        ['dossier-k', 'char-k', null],
      ];
      for (const [docId, charId, extra] of dossierMap) {
        const exists = await isVisible(g, `cache-doc-${docId}`);
        if (!exists) { failures.push(`CH3 缓存缺少卡片 cache-doc-${docId}`); continue; }
        try {
          await openCacheDoc(g, docId);
          await collectHooks(g, seen);
          await snap(`DOC_${docId}`);
          await checkLoadedNow(`DOC_${docId}`, `doc-img-${docId}`, 1200);
          await checkLoadedNow(`DOC_${docId}`, charId);
          if (extra) await checkLoadedNow(`DOC_${docId}`, extra);
          await closeDoc(g);
        } catch (e) {
          failures.push(`打开档案 ${docId} 异常：${String(e.message || e).split('\n')[0]}`);
          await closeDoc(g).catch(() => {});
        }
      }
      // 文档头图
      for (const [docId, wrapId, imgId] of [
        ['error-log-b1', 'doc-img-error-log-b1', 'img-10'],
        ['snapshot-diff', 'doc-img-snapshot-diff', 'img-13'],
        ['work-order-002', 'doc-img-work-order-002', 'img-14'],
      ]) {
        try {
          await openCacheDoc(g, docId);
          await collectHooks(g, seen);
          await snap(`DOC_${docId}`);
          await checkLoadedNow(`DOC_${docId}`, wrapId, 1200);
          await checkLoadedNow(`DOC_${docId}`, imgId);
          await closeDoc(g);
        } catch (e) {
          failures.push(`打开文档 ${docId} 异常：${String(e.message || e).split('\n')[0]}`);
          await closeDoc(g).catch(() => {});
        }
      }
      await openCacheDoc(g, 'floor-plan');
      await collectHooks(g, seen);
      await snap('FLOOR_PLAN');
      const img07 = await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="img-07"]');
        return el ? { tag: el.tagName, complete: el.complete, nw: el.naturalWidth, dataUri: /^data:image\//.test(el.currentSrc || el.src || '') } : null;
      });
      if (!img07 || !img07.complete || img07.nw <= 0) failures.push(`img-07 未加载：${JSON.stringify(img07)}`);
      await clickTid(g, 'scratch-clear');
      await g.page.waitForFunction(() => document.querySelector('[data-testid="scratch-wrap"]')?.getAttribute('data-revealed') === 'true', undefined, { timeout: 4000 }).catch(() => failures.push('scratch-clear 后 scratch-wrap 未 revealed'));
      await closeDoc(g);
      await clickTid(g, 'tab-terminal');
      // 进入终章：点击 cmd-chip-enter 胶囊
      await waitVisible(g, 'cmd-chip-enter', 3000).catch(() => failures.push('CH3 摊牌后缺少 cmd-chip-enter'));
      await clickTid(g, 'cmd-chip-enter');
      await waitState(g, 'FINALE', { timeout: 6000 });
      await waitVisible(g, 'force-close', 5000);
      await snap('FINALE');
      await imgLoaded('FINALE', 'img-08');
      await checkLoadedNow('FINALE', 'img-17');
      for (const id of ['cmd-chip-logout', 'cmd-chip-save', 'cmd-chip-kill']) {
        if (!(await isVisible(g, id))) failures.push(`终章缺少可见胶囊 ${id}`);
      }
      const img08 = await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="img-08"]');
        return el ? { complete: el.complete, nw: el.naturalWidth } : null;
      });
      if (!img08 || !img08.complete || img08.nw <= 0) failures.push('img-08 未加载');
      // 结局 A 走一遍，收集 ending 钩子
      await sendTerminal(g, '/logout --swap 0x04');
      await g.page.waitForFunction(() => {
        const el = document.querySelector('[data-testid="ending-screen"]');
        return el && el.getAttribute('data-ending') === 'A' && !el.hidden;
      }, undefined, { timeout: 8000, polling: 50 }).catch(() => failures.push('审计流程未进入 ending A'));
      await collectHooks(g, seen);
      await snap('ENDING_A_START');
      await checkLoadedNow('ENDING_A_START', 'img-18', 2000);
      // 等待 reopen-app 并点击
      let reopened = false;
      for (let i = 0; i < 60; i++) {
        if (await isVisible(g, 'reopen-app')) { await clickTid(g, 'reopen-app'); reopened = true; break; }
        const e = await g.page.evaluate(() => {
          const el = document.querySelector('[data-testid="ending-screen"]');
          return el ? (el.innerText || el.textContent || '') : '';
        });
        if (/Room-009/.test(e)) break;
        await g.page.waitForTimeout(100);
      }
      await g.page.waitForTimeout(250);
      await collectHooks(g, seen);
      await snap('ENDING_A');
      if (!reopened) note('ENDING_A', 'reopen-app 未出现或自动进入回环（已按画面文本继续）');
      await clickTid(g, 'ending-home');
      await waitVisible(g, 'start-screen', 5000);
      await collectHooks(g, seen);
      await snap('TITLE_AFTER_A');
      const echoVisible = await isVisible(g, 'title-echo');
      if (!echoVisible) failures.push('结局 A 归档后标题页缺少可见 title-echo');
      // dist 单文件：所有实际渲染的 <img> 必须是 data URI
      if (target.kind === 'dist') {
        const nonData = imgInfo.filter((i) => i.src && !/^data:/i.test(i.src));
        if (nonData.length) failures.push(`dist 页面出现非内联 <img>：${JSON.stringify(nonData.slice(0, 3))}`);
        const unloaded = imgInfo.filter((i) => !i.complete || i.nw <= 0);
        if (unloaded.length) failures.push(`dist 页面存在未加载图片：${JSON.stringify(unloaded.slice(0, 3))}`);
      }
    });
    // 结局 B 原画钩子（img-19）
    try {
      await withGame(browser, target, { fast: true, viewport: V }, async (g) => {
        await enterFinale(g, '审计结局B首句');
        await collectHooks(g, seen);
        await checkImgOnPage(g, 'FINALE_B_FLOW', 'img-17', failures);
        await sendTerminal(g, '/save');
        await g.page.waitForFunction(() => {
          const el = document.querySelector('[data-testid="ending-screen"]');
          return el && el.getAttribute('data-ending') === 'B' && !el.hidden;
        }, undefined, { timeout: 9000, polling: 60 });
        await collectHooks(g, seen);
        await checkImgOnPage(g, 'ENDING_B_START', 'img-19', failures);
      });
    } catch (e) { failures.push(`审计结局 B 流程异常：${String(e.message || e).split('\n')[0]}`); }
    // 结局 C 原画钩子（img-20）
    try {
      await withGame(browser, target, { fast: true, viewport: V }, async (g) => {
        await enterFinale(g, '审计结局C首句', { unlockKill: true, scratch: 'clear' });
        await collectHooks(g, seen);
        await checkImgOnPage(g, 'FINALE_C_FLOW', 'img-17', failures);
        await openChannel(g, 'squad');
        await waitVisible(g, 'farewell-ash', 3000);
        await clickTid(g, 'farewell-ash');
        await waitFlagEquals(g, 'farewellAsh', true, { timeout: 4000 });
        await waitVisible(g, 'farewell-mika', 3000);
        await clickTid(g, 'farewell-mika');
        await waitFlagEquals(g, 'farewellMika', true, { timeout: 4000 });
        await clickTid(g, 'tab-terminal');
        await sendTerminal(g, '/kill -9 --all');
        await g.page.waitForFunction(() => {
          const el = document.querySelector('[data-testid="ending-screen"]');
          return el && el.getAttribute('data-ending') === 'C' && !el.hidden;
        }, undefined, { timeout: 10000, polling: 60 });
        await collectHooks(g, seen);
        await checkImgOnPage(g, 'ENDING_C_START', 'img-20', failures, 4000);
      });
    } catch (e) { failures.push(`审计结局 C 流程异常：${String(e.message || e).split('\n')[0]}`); }
    // 继续按钮（需要存档后的标题页；独立短流程验证其存在与可交互）
    await withGame(browser, target, { fast: true, viewport: V }, async (g) => {
      await enterCH1(g, '继续按钮审计首句');
      await clickTid(g, 'action-north');
      await waitFlagEquals(g, 'ch1North', 1, { timeout: 5000 });
      await g.page.waitForTimeout(450);
      await g.page.reload({ waitUntil: 'load', timeout: 12000 });
      await waitVisible(g, 'start-screen', 7000);
      await waitVisible(g, 'continue-btn', 5000);
      await collectHooks(g, seen);
      await clickTid(g, 'continue-btn');
      await waitVisible(g, 'action-north', 7000);
    });
  } catch (e) {
    failures.push(`审计流程异常中断：${String(e.message || e).split('\n').slice(0, 4).join(' | ')}`);
  }
  // 缺失列表
  const expectedExtra = ['reset-confirm', 'reset-cancel']; // 二次确认弹层钩子（非 §7.2 必需，但实现存在）
  const missingRequired = EXPECTED_HOOKS.filter((id) => !seen.has(id));
  const present = [...seen].sort();
  results.hooks[label] = {
    target: target.kind,
    seenCount: seen.size,
    present,
    missingRequired,
    optionalSeen: expectedExtra.filter((id) => seen.has(id)),
    stages: stageNotes,
    failures,
  };
  return { seen, missingRequired, failures };
}

// manifest v2 / 资产文件 / STORY_BIBLE §9 新文案审计
function auditManifestAndAssets() {
  const manifestPath = path.join(ROOT, 'assets', 'art', 'manifest.json');
  let manifest = null;
  try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch (e) { manifest = null; }
  const out = {
    manifestExists: !!manifest,
    version: manifest ? manifest.version : null,
    versionOk: !!manifest && manifest.version === 2,
    imageCount: manifest && manifest.images ? Object.keys(manifest.images).length : 0,
    missingImages: [],
    missingAssetFiles: [],
    oversizedImages: [],
    smallDimensions: [],
    galleryCount: manifest && Array.isArray(manifest.gallery) ? manifest.gallery.length : 0,
    galleryOrderOk: false,
    galleryMissingText: [],
    charsMissing: [],
    notesMissing: [],
    hotspotsMissing: [],
    totalArtBytes: 0,
    totalArtLimitBytes: 9 * 1024 * 1024,
    totalArtOk: false,
    perImageSizes: {},
  };
  if (manifest) {
    const images = manifest.images || {};
    for (const id of GALLERY_IDS) {
      if (!images[id]) { out.missingImages.push(id); continue; }
      const src = images[id].src || '';
      const abs = path.join(ROOT, src);
      if (!src || !fs.existsSync(abs)) { out.missingAssetFiles.push(`${id}:${src}`); continue; }
      const size = fs.statSync(abs).size;
      out.perImageSizes[id] = size;
      if (size > 500 * 1024) out.oversizedImages.push(`${id}:${size}`);
      const w = Number(images[id].w || 0);
      const minW = /^char-/.test(id) ? 720 : 900;
      if (w < minW) out.smallDimensions.push(`${id}:w=${w}<${minW}`);
    }
    const gallery = Array.isArray(manifest.gallery) ? manifest.gallery : [];
    const galleryIds = gallery.map((g) => g && g.id);
    out.galleryOrderOk = JSON.stringify(galleryIds) === JSON.stringify(GALLERY_IDS);
    for (const id of GALLERY_IDS) {
      const e = gallery.find((g) => g && g.id === id);
      if (!e || !e.title || !e.caption || !e.group) out.galleryMissingText.push(id);
    }
    const chars = manifest.chars || {};
    for (const k of ['ash', 'mika', '0x04', 'you', 'k']) {
      if (!chars[k]) out.charsMissing.push(k);
    }
    for (const k of ['ash', 'mika', '0x04', 'you', 'k']) {
      const src = chars[k];
      if (src && !fs.existsSync(path.join(ROOT, src))) out.missingAssetFiles.push(`char-${k}:${src}`);
    }
    out.missingAssetFiles = [...new Set(out.missingAssetFiles)];
    const notes = manifest.notes || {};
    if (!notes['img-05'] || !notes['img-05'].textBox) out.notesMissing.push('img-05.textBox');
    if (!notes['img-07'] || !notes['img-07'].labels) out.notesMissing.push('img-07.labels');
    const hotspots = manifest.hotspots || {};
    for (const k of ['img-02', 'img-04', 'img-06']) {
      if (!Array.isArray(hotspots[k]) || !hotspots[k].length) out.hotspotsMissing.push(k);
    }
    // 运行资源体积（全部 26 图 + 头像 + 图标，若存在）
    const files = new Set();
    Object.values(images).forEach((v) => { if (v && v.src) files.add(v.src); });
    Object.values(chars || {}).forEach((src) => { if (src) files.add(src); });
    Object.values(manifest.avatars || {}).forEach((src) => { if (src) files.add(src); });
    if (manifest.icon) files.add(manifest.icon);
    let total = 0;
    for (const rel of files) {
      const abs = path.join(ROOT, rel);
      if (fs.existsSync(abs)) total += fs.statSync(abs).size;
    }
    out.totalArtBytes = total;
    out.totalArtOk = total > 0 && total <= out.totalArtLimitBytes;
  }
  return out;
}

// STORY_BIBLE 关键文案与 content.js / 运行时抽查
// dist 单文件外部请求 & 图片内联审计
async function auditDistOffline(browser) {
  const distPath = path.join(ROOT, 'dist', 'endless-online.html');
  const context = await browser.newContext({ viewport: V, isMobile: true, hasTouch: true, locale: 'zh-CN' });
  const page = await context.newPage();
  const requests = [];
  const errors = [];
  const badResponses = [];
  const external = [];
  page.on('request', (req) => {
    const u = req.url();
    requests.push(u);
    if (/^https?:\/\//i.test(u) || (/^file:/i.test(u) && !u.startsWith(pathToFileURL(distPath).href.split('?')[0]))) external.push(u);
  });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message || e)));
  page.on('response', (r) => { if (r.status() >= 400) badResponses.push(r.status() + ' ' + r.url()); });
  const url = pathToFileURL(distPath).href + '?fast=1';
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!document.querySelector('[data-testid="app"]'), undefined, { timeout: 8000 });
  // 走一遍加载全部图片的状态（借助主套件已验证的流程辅助不适用；这里直接检查静态内联 + 走按钮）
  const html = fs.readFileSync(distPath, 'utf8');
  const scriptSrcTags = [...html.matchAll(/<script[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
  const linkHrefTags = [...html.matchAll(/<link[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
  const cssUrls = [...html.matchAll(/url\(\s*["']?(?!data:)([^"')]+)["']?\s*\)/gi)].map((m) => m[1]).filter((x) => !x.startsWith('#'));
  const httpRefs = [...html.matchAll(/https?:\/\/[^\s"'<>)]+/gi)].map((m) => m[0]).filter((u) => !/w3\.org/.test(u));
  const inlineDataImages = (html.match(/data:image\//g) || []).length;
  // 图片内联加载检查：访问初始 <img> 并用内置快速跳到 CH1 无法复用辅助，直接跑简化流程检查全部 8 张
  // 通过主套件已覆盖全部 img-01..08 加载；这里检查 dist 内是否含 8 张图的 data URI 引用（img-src 内联）
  const missingImgData = [];
  for (const id of GALLERY_IDS) {
    if (!new RegExp(id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(html)) missingImgData.push(id);
  }
  results.dist = {
    file: 'dist/endless-online.html',
    bytes: fs.statSync(distPath).size,
    sizeLimitBytes: 13 * 1024 * 1024,
    sizeOk: fs.statSync(distPath).size <= 13 * 1024 * 1024,
    inlineImageRequiredMin: 31,
    inlineImageSufficient: inlineDataImages >= 31,
    externalRequests: external,
    allRequestsCount: requests.length,
    requestsSample: requests.slice(0, 5),
    consoleErrors: errors,
    httpErrors: badResponses,
    scriptSrcTags,
    linkHrefTags,
    cssUrls: cssUrls.slice(0, 5),
    httpRefs: httpRefs.slice(0, 5),
    inlineDataImageOccurrences: inlineDataImages,
    missingImgData,
  };
  // 用 dist 页面检查实际加载的图片是否均为 data URI：简单执行开始到第一章需要交互；直接检查首页 img 无
  await context.close();
}

// STORY_BIBLE 关键文案与 content.js / 运行时抽查
async function auditStory(browser, target) {
  const content = fs.readFileSync(path.join(ROOT, 'src', 'content.js'), 'utf8');
  const bible = fs.readFileSync(path.join(ROOT, 'docs', 'STORY_BIBLE.md'), 'utf8');
  // 关键原文片段（在 STORY_BIBLE 与 content.js 中都应出现；考虑模板变量')
  const critical = [
    '[SYS] 正在连接至 ENDLESS 移动端网关...',
    '欢迎新人呀~ 这把打完我们应该就能正常下线了吧！',
    '行，进本。',
    '倒计时协议已过期。',
    '会话保持模式（Keep-Alive）',
    '[SYS] 倒计时已重置为：+00:00:01',
    '铁门挡在面前，门牌上写着 3__。',
    '哈哈我键盘进水啦，刚才发错字了~',
    '现在已经是第 [3] 号机柜起火了！',
    '烟越来越大了，我就在 [1] 号应急出口后面！',
    'K！快开锁！现在都凌晨 [9] 点了！不对，表停了...',
    'STATE: LOOPING (2,591 days)',
    'STATE: SYNCING_WITH_USER（正在与你同步）',
    '别查了。',
    '你知道他们已经等了多久吗？',
    '我已经准备好替你留在这里了。去第 0 扇区吧。',
    '感谢游玩，你已成为新的常驻 NPC。',
    'NODE-00 · 已归档',
    '感谢你，让他们真正下了线。',
    '《ENDLESS // 永不下线》',
    '/logout --swap 0x04',
    '/kill -9 --all',
    '[ERR] 物理断电已中止：尚有成员未收到告别。',
    '凌晨了还不睡，陪他们再待一会儿吧。',
    '……你回来了。',
    '[SYS] 检测到残留会话：0x04 仍在 Room-009 等待。',
  ];
  const missingInBible = critical.filter((s) => !bible.includes(s));
  const missingInContent = critical.filter((s) => !content.includes(s));
  const newCopy = ['含剧透', '原画设定集', 'dossier-ash', 'dossier-mika', 'dossier-0x04', 'dossier-you', 'dossier-k'];
  const missingNewInBible = newCopy.filter((s) => !bible.includes(s));
  const missingNewInContent = newCopy.filter((s) => !content.includes(s));
  const section9Present = /^##\s*9[\.\s]/m.test(bible);
  let galleryBibleMissing = [];
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'art', 'manifest.json'), 'utf8'));
    if (Array.isArray(manifest.gallery)) {
      for (const e of manifest.gallery) {
        if (e.title && !bible.includes(e.title)) galleryBibleMissing.push(`title:${e.id}:${e.title}`);
        if (e.caption && !bible.includes(e.caption)) galleryBibleMissing.push(`caption:${e.id}:${e.caption}`);
      }
    }
  } catch (_) { /* manifest 缺失由 assets 审计记录 */ }
  results.story = {
    criticalCount: critical.length,
    missingInBible,
    missingInContent,
    section9Present,
    missingNewInBible,
    missingNewInContent,
    galleryBibleMissing,
  };
}

// 布局与遮挡审计：两视口，多状态
async function auditLayoutOnViewport(browser, target, viewport, tag) {
  const out = { viewport, checks: [], failures: [], screenshots: [] };
  const shotDir = path.join(ROOT, 'tests', 'results', 'screenshots');
  fs.mkdirSync(shotDir, { recursive: true });
  const check = async (g, state, ids) => {
    for (const id of ids) {
      const info = await hitCheck(g, id);
      const ok = info.exists && info.visible && info.hit && (info.inViewport || info.clippedByScroll);
      out.checks.push({ state, id, ok, info });
      if (!ok) out.failures.push(`${state} / ${tag} / ${id}: ${JSON.stringify(info)}`);
    }
  };
  const shot = async (g, name) => {
    const file = path.join(shotDir, `${tag}-${name}.png`);
    await g.page.screenshot({ path: file, fullPage: false });
    out.screenshots.push(path.relative(ROOT, file).replace(/\\/g, '/'));
  };
  try {
    await withGame(browser, target, { fast: true, viewport }, async (g) => {
      await waitVisible(g, 'start-screen');
      await check(g, 'TITLE', ['start-btn', 'sound-toggle']);
      await shot(g, '01-title');
      if (await isVisible(g, 'gallery-btn')) {
        await check(g, 'TITLE', ['gallery-btn']);
        await clickTid(g, 'gallery-btn');
        await waitVisible(g, 'gallery-overlay', 3000);
        await shot(g, '01b-gallery');
        await check(g, 'GALLERY', ['gallery-close']);
        const ov = await g.page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, ow: (() => { const el = document.querySelector('[data-testid="gallery-overlay"], #gallery-overlay'); return el ? el.scrollWidth : 0; })(), cw: (() => { const el = document.querySelector('[data-testid="gallery-overlay"], #gallery-overlay'); return el ? el.clientWidth : 0; })() }));
        if (ov.sw > ov.iw + 1) out.failures.push(`GALLERY / ${tag} / 横向溢出：scrollWidth=${ov.sw} > innerWidth=${ov.iw}`);
        if (ov.ow > ov.cw + 1) out.failures.push(`GALLERY / ${tag} / 图鉴内部横向溢出：scrollWidth=${ov.ow} > clientWidth=${ov.cw}`);
        if (await isVisible(g, 'gallery-item-img-04')) {
          await clickTid(g, 'gallery-item-img-04');
          await waitVisible(g, 'gallery-preview', 3000).catch(() => out.failures.push(`${tag} 图鉴预览未打开`));
          if (await isVisible(g, 'gallery-preview-close')) {
            await check(g, 'GALLERY_PREVIEW', ['gallery-preview-close']);
            await clickTid(g, 'gallery-preview-close');
            await waitHidden(g, 'gallery-preview', 3000).catch(() => {});
          } else out.failures.push(`${tag} 图鉴预览缺少可见 gallery-preview-close`);
        }
        await check(g, 'GALLERY', ['gallery-close']);
        if (await isVisible(g, 'gallery-close')) {
          await clickTid(g, 'gallery-close');
          await waitHidden(g, 'gallery-overlay', 3000).catch(() => {});
        }
        await waitVisible(g, 'start-screen', 3000);
        await check(g, 'TITLE_AFTER_GALLERY', ['start-btn']);
      } else {
        out.failures.push(`${tag} 标题页缺少 gallery-btn`);
      }
      await clickTid(g, 'start-btn');
      await waitState(g, 'PROLOGUE');
      await clickTid(g, 'tab-terminal');
      await terminalWait(g, /正在连接至 ENDLESS 移动端网关/, 6000);
      await check(g, 'PROLOGUE', ['terminal-input', 'terminal-send', 'tab-terminal', 'tab-comms', 'tab-cache', 'sound-toggle']);
      await shot(g, '02-prologue');
      await openChannel(g, 'squad');
      await chatWait(g, /欢迎新人|人齐了|报个到/, 4000);
      await check(g, 'PROLOGUE_COMMS', ['chat-input', 'chat-send', 'channel-tab-squad', 'channel-tab-mika', 'channel-tab-0x04', 'tab-terminal', 'tab-comms', 'tab-cache']);
      await shot(g, '03-comms');
      await fillTid(g, 'chat-input', '布局审计');
      await clickTid(g, 'chat-send');
      await chatWait(g, '布局审计', 4000);
      await waitTimerStalled(g, { timeout: 6000 });
      await clickTid(g, 'tab-terminal');
      await sendTerminal(g, '/sync');
      await waitState(g, 'CH1', { timeout: 6000 });
      await waitVisible(g, 'action-north', 5000);
      await check(g, 'CH1', ['terminal-input', 'terminal-send', 'action-north', 'action-noticeboard', 'action-wait', 'hotspot-light', 'img-zoom', 'tab-terminal', 'tab-comms', 'tab-cache']);
      await shot(g, '04-ch1');
      // 缓存视图
      await clickTid(g, 'tab-cache');
      await waitVisible(g, 'cache-doc-patch-104', 3000);
      await shot(g, '05-cache');
    });
    // 第二流程：终章与结局 B（检查终章胶囊与结局按钮不被遮挡）
    await withGame(browser, target, { fast: true, viewport }, async (g) => {
      await enterFinale(g, '布局终章首句');
      await check(g, 'FINALE', ['force-close', 'terminal-input', 'terminal-send', 'cmd-chip-logout', 'cmd-chip-save', 'cmd-chip-kill', 'tab-terminal', 'tab-comms', 'tab-cache']);
      await shot(g, '06-finale');
      await openChannel(g, 'squad');
      await check(g, 'FINALE_COMMS', ['chat-input', 'chat-send', 'farewell-ash', 'farewell-mika']);
      await shot(g, '07-finale-comms');
      await clickTid(g, 'tab-terminal');
      await clickTid(g, 'cmd-chip-save');
      await g.page.waitForFunction(() => {
        const el = document.querySelector('[data-testid="ending-screen"]');
        return el && el.getAttribute('data-ending') === 'B' && !el.hidden;
      }, undefined, { timeout: 9000, polling: 60 }).catch(() => { out.failures.push(`${tag} 终章 /save 未进入 ending B`); });
      await g.page.waitForTimeout(500);
      await g.page.evaluate(() => {
        const el = document.querySelector('[data-testid="ending-home"], #ending-home');
        if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' });
      });
      await g.page.waitForTimeout(120);
      await check(g, 'ENDING_B', ['ending-home', 'ending-restart']);
      await shot(g, '08-ending-b');
    });
  } catch (e) {
    out.failures.push(`布局审计流程异常（${tag}）：${String(e.message || e).split('\n').slice(0, 4).join(' | ')}`);
  }
  results.layout[tag] = out;
  return out;
}

async function main() {
  const t = resolveTargets();
  const distPath = path.join(ROOT, 'dist', 'endless-online.html');
  const indexPath = path.join(ROOT, 'index.html');
  if (!fs.existsSync(distPath) || !fs.existsSync(indexPath)) {
    console.error('审计要求 dist/endless-online.html 与 index.html 同时存在');
    process.exit(2);
  }
  const server = await startStaticServer(ROOT);
  const browser = await launchBrowser({ headless: true });
  const targets = {
    dist: { kind: 'dist', path: distPath, name: 'dist/endless-online.html' },
    index: { kind: 'index', path: indexPath, name: 'index.html', baseUrl: server.baseUrl },
  };
  try {
    console.log('AUDIT hooks (dist) ...');
    const distHooks = await auditHooksOnTarget(browser, targets.dist, 'dist');
    console.log('AUDIT hooks (index) ...');
    const indexHooks = await auditHooksOnTarget(browser, targets.index, 'index');
    console.log('AUDIT manifest/assets ...');
    results.assets = auditManifestAndAssets();
    console.log('AUDIT dist offline ...');
    await auditDistOffline(browser);
    console.log('AUDIT story ...');
    await auditStory(browser, targets.dist);
    console.log('AUDIT layout 390 ...');
    await auditLayoutOnViewport(browser, targets.dist, { width: 390, height: 844 }, '390x844');
    console.log('AUDIT layout 320 ...');
    await auditLayoutOnViewport(browser, targets.dist, { width: 320, height: 568 }, '320x568');

    // 汇总 issues
    for (const [label, data] of Object.entries(results.hooks)) {
      if (data.missingRequired.length) results.issues.push(`[P1] §7.2 必需钩子在 ${label} 流程中未出现：${data.missingRequired.join(', ')}`);
      for (const f of data.failures) results.issues.push(`[P1] 钩子/交互审计（${label}）：${f}`);
    }
    if (results.dist.externalRequests.length) results.issues.push(`[P0] dist 存在外部/额外文件请求：${results.dist.externalRequests.join(' , ')}`);
    if (results.dist.consoleErrors.length) results.issues.push(`[P1] dist 冒烟 console/pageerror：${results.dist.consoleErrors.join(' | ')}`);
    if (results.dist.httpErrors.length) results.issues.push(`[P1] dist 资源错误：${results.dist.httpErrors.join(' | ')}`);
    if (results.dist.scriptSrcTags.length || results.dist.linkHrefTags.length || results.dist.cssUrls.length || results.dist.httpRefs.length) {
      results.issues.push(`[P1] dist 存在外部引用标签/URL：scripts=${results.dist.scriptSrcTags.join(',')} links=${results.dist.linkHrefTags.join(',')} css=${results.dist.cssUrls.join(',')} http=${results.dist.httpRefs.join(',')}`);
    }
    if (results.story.missingInContent.length) results.issues.push(`[P1] content.js 缺失 STORY_BIBLE 关键文案：${results.story.missingInContent.join(' ; ')}`);
    if (results.story.missingInBible.length) results.issues.push(`[P1] STORY_BIBLE 缺失关键文案：${results.story.missingInBible.join(' ; ')}`);
    if (!results.story.section9Present) results.issues.push('[P1] STORY_BIBLE 缺少 §9 美术扩展文案（v1.1）');
    if (results.story.missingNewInBible.length) results.issues.push(`[P1] STORY_BIBLE §9 缺失新文案标识：${results.story.missingNewInBible.join(', ')}`);
    if (results.story.missingNewInContent.length) results.issues.push(`[P1] content.js 缺失新文案/档案标识：${results.story.missingNewInContent.join(', ')}`);
    if (results.story.galleryBibleMissing.length) results.issues.push(`[P1] manifest 图鉴题名/说明未在 STORY_BIBLE 中出现：${results.story.galleryBibleMissing.slice(0, 8).join(' ; ')}${results.story.galleryBibleMissing.length > 8 ? ' ...' : ''}`);
    // manifest / assets 问题
    const A = results.assets || {};
    if (!A.manifestExists) results.issues.push('[P1] 缺少 assets/art/manifest.json');
    else {
      if (!A.versionOk) results.issues.push(`[P1] manifest.json version 应为 2（实际 ${A.version}）`);
      if (A.missingImages.length) results.issues.push(`[P1] manifest.images 缺少：${A.missingImages.join(', ')}`);
      if (A.missingAssetFiles.length) results.issues.push(`[P1] 图片文件缺失：${A.missingAssetFiles.join(', ')}`);
      if (A.oversizedImages.length) results.issues.push(`[P2] 单图超过 500KB：${A.oversizedImages.join(', ')}`);
      if (A.smallDimensions.length) results.issues.push(`[P2] 图片尺寸小于契约下限：${A.smallDimensions.join(', ')}`);
      if (!A.galleryOrderOk || A.galleryCount !== 26) results.issues.push(`[P1] manifest.gallery 应含 26 项且顺序与契约一致（实际 ${A.galleryCount}，orderOk=${A.galleryOrderOk}）`);
      if (A.galleryMissingText.length) results.issues.push(`[P1] manifest.gallery 缺少 title/caption/group：${A.galleryMissingText.join(', ')}`);
      if (A.charsMissing.length) results.issues.push(`[P1] manifest.chars 缺少：${A.charsMissing.join(', ')}`);
      if (A.notesMissing.length) results.issues.push(`[P1] manifest.notes 缺少：${A.notesMissing.join(', ')}`);
      if (A.hotspotsMissing.length) results.issues.push(`[P1] manifest.hotspots 缺少：${A.hotspotsMissing.join(', ')}`);
      if (!A.totalArtOk) results.issues.push(`[P1] 艺术资源总量 ${A.totalArtBytes} 字节，不在 (0, ${A.totalArtLimitBytes}] 范围`);
    }
    if (!results.dist.inlineImageSufficient) results.issues.push(`[P1] dist 内联 data:image 数量 ${results.dist.inlineDataImageOccurrences} 少于 31（26 图 + 5 头像）`);
    if (!results.dist.sizeOk) results.issues.push(`[P1] dist 体积 ${results.dist.bytes} 超过 13MB`);
    if (results.dist.missingImgData && results.dist.missingImgData.length) results.issues.push(`[P1] dist 中未找到图片 id：${results.dist.missingImgData.join(', ')}`);
    for (const [tag, data] of Object.entries(results.layout)) {
      for (const f of data.failures) results.issues.push(`[P1] 布局/遮挡审计 ${tag}：${f}`);
    }
    console.log(JSON.stringify({ hooks: Object.fromEntries(Object.entries(results.hooks).map(([k, v]) => [k, { seenCount: v.seenCount, missingRequired: v.missingRequired, failures: v.failures }])), dist: { bytes: results.dist.bytes, sizeOk: results.dist.sizeOk, externalRequests: results.dist.externalRequests, consoleErrors: results.dist.consoleErrors, httpErrors: results.dist.httpErrors, scriptSrcTags: results.dist.scriptSrcTags, linkHrefTags: results.dist.linkHrefTags, cssUrls: results.dist.cssUrls, httpRefs: results.dist.httpRefs, inlineDataImageOccurrences: results.dist.inlineDataImageOccurrences, inlineImageSufficient: results.dist.inlineImageSufficient, missingImgData: results.dist.missingImgData }, assets: results.assets, story: results.story, layout: Object.fromEntries(Object.entries(results.layout).map(([k, v]) => [k, { checks: v.checks.length, failures: v.failures, screenshots: v.screenshots }])), issues: results.issues }, null, 2));
  } finally {
    await browser.close();
    await server.close();
  }
  const outDir = path.join(ROOT, 'tests', 'results');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'audit.json'), JSON.stringify(results, null, 2));
  const p1plus = results.issues.filter((s) => /^\[P[01]\]/.test(s));
  process.exitCode = p1plus.length ? 1 : 0;
}

main().catch((e) => { console.error(e && e.stack ? e.stack : e); process.exit(1); });
