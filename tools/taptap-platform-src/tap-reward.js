/*
 * TapTap 开发者平台 H5 专属：玩家主动点击的可选激励视频入口。
 * 官方依据：taptap-cli development docs ads（H5 仅支持激励视频，必须玩家主动点击，
 * 仅在 onClose 的 isEnded === true 时发奖，失败/取消不得阻断主线）。
 * 广告管理器来自 taptap-cli development template ad-manager（AdManager.js）。
 * 仅由 tools/build-adapters.mjs 打进 TapTap 开发者平台 H5 包，其它平台包不包含本文件。
 */
(function () {
  'use strict';

  var AD_CONFIG = { appId: '1225126', spaceId: '1065044', orientation: 0 };
  var STORE_KEY = 'endless_tap_reward_v1';
  var adManager = null;
  var busy = false;
  var overlay = null;
  var bodyEl = null;
  var actionsEl = null;
  var lastFocus = null;

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function readReward() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return {};
      var o = JSON.parse(raw);
      return (o && typeof o === 'object') ? o : {};
    } catch (e) { return {}; }
  }
  function writeReward(o) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) {}
  }
  function claimedToday() {
    return readReward().claimedDate === todayStr();
  }
  function markClaimed() {
    writeReward({ version: 1, claimedDate: todayStr(), lastClaimAt: Date.now() });
  }

  function gameState() {
    try {
      if (window.__ENDLESS_TEST__ && window.__ENDLESS_TEST__.getState) {
        return window.__ENDLESS_TEST__.getState();
      }
    } catch (e) {}
    return null;
  }

  function hintForState() {
    var s = gameState();
    var state = s && s.state;
    if (!s || state === 'TITLE' || state === 'ENDING') {
      return '通用线索：序章在「频道」发任意一句话后，到终端输入 /sync；第一章点「向北走」3 次后打开铁门（密码 319）；第二章在终端点「向后退」3 次打破循环。';
    }
    if (state === 'PROLOGUE') {
      if (!s.firstMsgSent) return '先在「频道」的 #小队频道 发任意一句话（随便说什么都行）。';
      if (!s.syncDone) return '到「终端」输入 /sync 同步会话。';
      return '同步完成后稍等片刻，副本会载入第一章。';
    }
    if (state === 'CH1') {
      if (!s.doorOpen && s.ch1North < 3) return '在终端点「向北走」3 次，走到 B1-N3 的铁门前。';
      if (!s.doorOpen) return '点「铁门」打开密码盘；密码藏在错误日志里：319。';
      return '铁门已打开，稍等片刻会进入下一段。';
    }
    if (state === 'CH2_SAVEPOINT') {
      return '在终端选择「保存进度并退出」或「离开终端」，继续往前走。';
    }
    if (state === 'CH2_LOOP') {
      if (!s.popupDone && s.ch2Backs < 3) return '在终端点「向后退」3 次（不要点向北/向东），坚持后退就能打破循环。';
      if (!s.popupDone) return '弹窗出现时选择任意一个选项即可继续（这是游戏内模拟界面）。';
      return '弹窗结束后前往「缓存」查看新解锁的档案，按其中提示输入指令。';
    }
    if (state === 'CH3') {
      if (!s.inspected || !s.inspected.ash || !s.inspected.mika || !s.inspected['0x04']) {
        return '在终端依次输入 /inspect Ash、/inspect Mika、/inspect 0x04，三份审查都完成后会触发新线索。';
      }
      if (!s.zero04Climax) return '三份审查已完成，稍等片刻查看 #小队频道 的新消息。';
      return '在终端点「前往第 0 扇区」，或输入 /goto 0。';
    }
    if (state === 'FINALE') {
      return '在 #小队频道 分别向 Ash 和 Mika 道别（可用快捷按钮），再选择指令：/logout --swap 0x04、/save 或 /kill -9 --all 对应三个不同结局。';
    }
    return '留意「缓存」中的档案与「频道」里被撤回的消息，交叉比对时间戳与编号。';
  }

  function getManager() {
    if (adManager) return adManager;
    var sdk = window.tap;
    if (!sdk || typeof sdk.createRewardedVideoAd !== 'function') return null;
    if (typeof globalThis.createTapAdManager !== 'function') return null;
    try {
      adManager = globalThis.createTapAdManager(function (opts) {
        return sdk.createRewardedVideoAd(opts);
      });
    } catch (e) {
      adManager = null;
    }
    return adManager;
  }

  function errorCode(err) {
    if (!err) return NaN;
    var v = err.errCode !== undefined ? err.errCode : err.errno;
    return Number(v);
  }
  function friendlyError(err) {
    var code = errorCode(err);
    if (code === 1004) return '暂时没有可播放的广告（无合适广告填充），本次不发放线索；稍后再试即可，主线不受影响。';
    if (code === 2004 || code === 2005) return '广告请求过于频繁，请稍后再试；本次不发放线索，主线不受影响。';
    if (code === 1005 || code === 1006 || code === 1007) return '广告组件暂不可用，本次不发放线索；主线不受影响。';
    if (code === 1008 || code === 1009) return '广告位暂未开放，本次不发放线索；主线不受影响。';
    return '广告暂时无法播放，本次不发放线索；可直接继续游玩，主线不受影响。';
  }

  function closeOverlay() {
    if (!overlay) return;
    if (busy) return;
    overlay.hidden = true;
    bodyEl.innerHTML = '';
    actionsEl.innerHTML = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function setBodyText(text) {
    bodyEl.innerHTML = '';
    var p = document.createElement('div');
    p.className = 'tap-reward-text';
    p.textContent = text;
    bodyEl.appendChild(p);
  }
  function addAction(label, testid, cls, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ' + (cls || '');
    b.setAttribute('data-testid', testid);
    b.textContent = label;
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (typeof fn === 'function') fn();
    });
    actionsEl.appendChild(b);
    return b;
  }
  function showMessage(text) {
    busy = false;
    overlay.hidden = false;
    setBodyText(text);
    actionsEl.innerHTML = '';
    addAction('[ 继续游戏 ]', 'tap-reward-close-btn', 'primary', closeOverlay);
  }
  function showHint() {
    busy = false;
    overlay.hidden = false;
    bodyEl.innerHTML = '';
    var head = document.createElement('div');
    head.className = 'tap-reward-hint-label';
    head.textContent = '今日额外线索（已解锁）';
    var box = document.createElement('div');
    box.className = 'tap-reward-hint';
    box.setAttribute('data-testid', 'tap-reward-hint');
    box.textContent = hintForState();
    bodyEl.appendChild(head);
    bodyEl.appendChild(box);
    actionsEl.innerHTML = '';
    addAction('[ 继续游戏 ]', 'tap-reward-close-btn', 'primary', closeOverlay);
  }
  function openOffer() {
    if (busy) return;
    if (claimedToday()) { showHint(); return; }
    overlay.hidden = false;
    setBodyText('观看一段激励视频，即可解锁今天的额外线索提示。');
    actionsEl.innerHTML = '';
    addAction('[ 观看激励视频 ]', 'tap-reward-watch-btn', 'primary', watchAd);
    addAction('[ 暂不观看 ]', 'tap-reward-cancel-btn', 'ghost', closeOverlay);
  }
  function watchAd() {
    if (busy) return;
    var manager = getManager();
    if (!manager) {
      showMessage('当前环境未检测到 TapTap 激励视频组件（可能不在 TapTap 小游戏运行时内）。本次不播放广告，直接正常游玩即可，不影响解谜主线。');
      return;
    }
    busy = true;
    overlay.hidden = false;
    setBodyText('正在请求激励视频…');
    actionsEl.innerHTML = '';
    var token = {};
    busyToken = token;
    var p;
    try {
      p = manager.showRewarded();
    } catch (e) {
      busy = false;
      showMessage(friendlyError(e));
      return;
    }
    Promise.resolve(p).then(function (ended) {
      if (busyToken !== token) return;
      busyToken = null;
      busy = false;
      if (ended) {
        markClaimed();
        refreshButtons();
        showHint();
      } else {
        showMessage('未完整观看，本次不发放线索。主线解谜不受影响，可随时继续游玩。');
      }
    }).catch(function (err) {
      if (busyToken !== token) return;
      busyToken = null;
      busy = false;
      showMessage(friendlyError(err));
    });
  }
  var busyToken = null;

  function makeOverlay() {
    overlay = document.createElement('div');
    overlay.className = 'overlay tap-reward-overlay';
    overlay.id = 'tap-reward-overlay';
    overlay.setAttribute('data-testid', 'tap-reward-overlay');
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="tap-reward-card" role="dialog" aria-modal="true" aria-label="可选激励视频提示">' +
        '<div class="tap-reward-head">' +
          '<div class="tap-reward-title">额外线索 · 可选激励视频</div>' +
          '<button type="button" class="tap-reward-close" data-testid="tap-reward-x" aria-label="关闭">[ 关闭 ]</button>' +
        '</div>' +
        '<div class="tap-reward-body" id="tap-reward-body"></div>' +
        '<div class="tap-reward-note">本游戏始终免费 · 观看完全自愿 · 完整观看才解锁今日线索 · 不看也能正常通关，不阻断主线。</div>' +
        '<div class="tap-reward-actions" id="tap-reward-actions"></div>' +
      '</div>';
    overlay.querySelector('[data-testid="tap-reward-x"]').addEventListener('click', closeOverlay);
    overlay.addEventListener('click', function (ev) { if (ev.target === overlay) closeOverlay(); });
    var frame = document.getElementById('phone-frame') || document.body;
    frame.appendChild(overlay);
    bodyEl = document.getElementById('tap-reward-body');
    actionsEl = document.getElementById('tap-reward-actions');
  }

  function titleButtonLabel() {
    return claimedToday() ? '[ 今日提示已解锁 · 查看 ]' : '[ 每日提示 · 自愿看视频 ]';
  }
  function injectTitleEntry() {
    var actions = document.querySelector('#start-screen .title-actions');
    if (!actions) return;
    var existing = actions.querySelector('[data-testid="tap-reward-btn"]');
    if (existing) {
      var want = titleButtonLabel();
      if (existing.textContent !== want) existing.textContent = want;
      return;
    }
    if (actions.querySelector('.tap-reward-title-note')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn ghost tap-reward-title-btn';
    btn.setAttribute('data-testid', 'tap-reward-btn');
    btn.textContent = titleButtonLabel();
    btn.addEventListener('click', function () {
      lastFocus = btn;
      openOffer();
    });
    actions.appendChild(btn);
    var note = document.createElement('div');
    note.className = 'tap-reward-title-note';
    note.textContent = '可选激励视频：完整观看解锁今日额外线索；不看也能通关，不影响主线。';
    actions.appendChild(note);
  }

  var statusBtn = null;
  function ensureStatusButton() {
    if (statusBtn) return;
    var tools = document.querySelector('.status-tools');
    if (!tools) return;
    statusBtn = document.createElement('button');
    statusBtn.type = 'button';
    statusBtn.className = 'icon-btn tap-hint-btn';
    statusBtn.id = 'tap-hint-btn';
    statusBtn.setAttribute('data-testid', 'tap-hint-btn');
    statusBtn.textContent = '[ 提示 ]';
    statusBtn.hidden = true;
    statusBtn.addEventListener('click', function () {
      lastFocus = statusBtn;
      openOffer();
    });
    tools.appendChild(statusBtn);
  }

  function refreshButtons() {
    injectTitleEntry();
    ensureStatusButton();
    if (!statusBtn) return;
    var s = gameState();
    var inGame = !!(s && s.state && ['PROLOGUE', 'CH1', 'CH2_SAVEPOINT', 'CH2_LOOP', 'CH3', 'FINALE'].indexOf(s.state) >= 0);
    var claimed = claimedToday();
    statusBtn.hidden = !inGame;
    var label = claimed ? '[ 提示✓ ]' : '[ 提示 ]';
    if (statusBtn.textContent !== label) statusBtn.textContent = label;
    statusBtn.title = claimed ? '查看今日额外线索' : '自愿观看激励视频，解锁今日额外线索';
    statusBtn.classList.toggle('is-claimed', claimed);
    var titleBtn = document.querySelector('[data-testid="tap-reward-btn"]');
    if (titleBtn) {
      var want = titleButtonLabel();
      if (titleBtn.textContent !== want) titleBtn.textContent = want;
    }
  }

  function init() {
    makeOverlay();
    ensureStatusButton();
    var startScreen = document.getElementById('start-screen');
    if (startScreen && window.MutationObserver) {
      var scheduled = false;
      var obs = new MutationObserver(function () {
        if (scheduled) return;
        scheduled = true;
        setTimeout(function () { scheduled = false; refreshButtons(); }, 0);
      });
      obs.observe(startScreen, { childList: true, subtree: true });
    }
    refreshButtons();
    setInterval(refreshButtons, 1000);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && overlay && !overlay.hidden) closeOverlay();
    });
  }

  window.__ENDLESS_TAP_REWARD__ = {
    version: '1.0.0',
    getConfig: function () { return AD_CONFIG; },
    isClaimedToday: claimedToday,
    hintForState: hintForState,
    openOffer: openOffer,
    close: closeOverlay,
    _resetForTest: function () { try { localStorage.removeItem(STORE_KEY); } catch (e) {} refreshButtons(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
