/* 《ENDLESS // 永不下线》交互控制：指令、消息、点击路由、初始化 */
(function () {
  'use strict';
  var C = window.ENDLESS_CORE;
  var SB = C.SB;
  var S = C.S;
  var UI = C.UI;
  var F = C.F;

  var resetArmed = false;
  var offlineMatchShown = false;
  var finaleReplySeq = 0;

  /* ---------------- 终端输入 ---------------- */
  function sendTerminal() {
    if (S.state === 'TITLE' || S.state === 'ENDING' || C.endingActive) return;
    var el = UI.getDom().terminalInput;
    var v = el.value;
    el.value = '';
    var raw = String(v == null ? '' : v).trim();
    if (!raw) return;
    submitCommand(raw);
  }
  function submitCommand(raw) {
    if (S.state === 'TITLE' || S.state === 'ENDING' || C.endingActive) return;
    if (S.state === 'CH3' && S.gotoBusy) return;
    var norm = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    if (!norm) return;
    var lower = norm.toLowerCase();
    UI.addLog('input', '> ' + norm);
    routeCommand(norm, lower);
    if (S.state !== 'ENDING' && S.state !== 'TITLE') C.persist();
  }
  function unknownErr(norm) {
    UI.addLog('err', SB.common.unknown.replace('{raw}', function () { return norm; }));
    C.AudioSys.error();
  }
  function handleDigits(norm) {
    if (S.state === 'FINALE') { UI.addLog('err', SB.finale.oldCmdErr); return; }
    if (S.state === 'CH1') {
      if (S.ch1North >= 3 && !S.doorOpen) {
        if (norm === '319') { F.openDoor(); return; }
        UI.addLog('err', '[ERR] 密码错误。');
        C.AudioSys.error();
        return;
      }
      unknownErr(norm);
      return;
    }
    unknownErr(norm);
  }
  function handleSyncCommand() {
    if (S.state === 'PROLOGUE') {
      if (S.syncDone) { UI.addLog('err', SB.common.locked); return; }
      if (S.timerMode === 'stuck') { F.doSync(); return; }
      UI.addLog('err', SB.prologue.syncEarlyErr);
      return;
    }
    if (S.state === 'FINALE') { UI.addLog('err', SB.finale.oldCmdErr); return; }
    UI.addLog('err', SB.common.locked);
  }
  function handleLogoutCommand(tokens) {
    var valid = tokens.length === 3 && tokens[1] === '--swap' && tokens[2] === '0x04';
    if (!valid) { UI.addLog('err', '[ERR] 用法：/logout --swap 0x04。'); return; }
    if (S.state !== 'FINALE') { UI.addLog('err', SB.finale.logoutOutsideErr); return; }
    UI.addLogs(SB.finale.logoutLogs);
    F.triggerEnding('A');
  }
  function handleSaveCommand(tokens, norm) {
    if (tokens.length !== 1) { unknownErr(norm); return; }
    if (S.state !== 'FINALE') { UI.addLog('err', SB.finale.saveOutsideErr); return; }
    UI.addLogs(SB.finale.saveLogs);
    F.triggerEnding('B');
  }
  function handleKillCommand(tokens, norm) {
    var valid = tokens.length === 3 && tokens[1] === '-9' && tokens[2] === '--all';
    if (!S.killUnlocked) {
      if (S.state === 'CH3' || S.state === 'FINALE') UI.addLog('err', SB.finale.killLocked);
      else UI.addLog('err', SB.common.locked);
      return;
    }
    if (!valid) {
      if (S.state === 'FINALE' || S.state === 'CH3') UI.addLog('err', SB.common.locked);
      else unknownErr(norm);
      return;
    }
    if (S.state !== 'FINALE') { UI.addLog('err', SB.common.locked); return; }
    if (!(S.farewellAsh && S.farewellMika)) {
      UI.addLog('err', SB.finale.killAbort[0]);
      UI.addLog('err', SB.finale.killAbort[1]);
      var k = S.farewellAsh && S.farewellMika ? 'both' : S.farewellAsh ? 'ash' : S.farewellMika ? 'mika' : 'none';
      UI.addLog('log', SB.finale.killLogPrefix + SB.finale.farewellAnyLogs[k]);
      return;
    }
    UI.addLogs(SB.finale.killAccepted);
    F.triggerEnding('C');
  }
  function routeCommand(norm, lower) {
    var tokens = lower.split(' ');
    if (/^\d+$/.test(norm)) { handleDigits(norm); return; }
    if (lower === '/sync') { handleSyncCommand(); return; }
    if (tokens[0] === '/inspect') { F.handleInspect(norm); return; }
    if (tokens[0] === '/goto') {
      if (tokens.length === 2 && tokens[1] === '0') { F.handleGoto(); return; }
      unknownErr(norm);
      return;
    }
    if (tokens[0] === '/enter' && tokens.length === 1) { F.handleGoto(); return; }
    if (tokens[0] === '/logout') { handleLogoutCommand(tokens); return; }
    if (tokens[0] === '/save') { handleSaveCommand(tokens, norm); return; }
    if (tokens[0] === '/kill') { handleKillCommand(tokens, norm); return; }
    unknownErr(norm);
  }

  /* ---------------- 频道输入 ---------------- */
  function sendChatInput() {
    var el = UI.getDom().chatInput;
    var v = el.value;
    el.value = '';
    if (!String(v || '').trim()) return;
    submitChatText(v);
  }
  function submitChatText(raw) {
    var text = String(raw == null ? '' : raw).replace(/\r/g, '').trim();
    if (!text) return false;
    if (S.state === 'TITLE' || S.state === 'ENDING' || C.endingActive) return false;
    var chars = Array.from(text);
    if (chars.length > 80) text = chars.slice(0, 80).join('');
    var channel = S.channel;
    if (S.state === 'PROLOGUE' && !S.firstMsgSent) {
      S.firstMsgSent = true;
      S.userFirstMsg = text;
      S.lastUserMsg = text;
      UI.pushChat(channel, { from: 'you', text: text, ts: '23:56', tag: 'user-first' });
      var af = SB.prologue.afterFirstChat;
      UI.pushChat('squad', { from: af.from, text: af.text, ts: af.ts, tag: af.tag });
      var afl = SB.prologue.afterFirst;
      UI.addLog(afl.kind || 'log', C.replaceVars(afl.text, { userFirstMsg: text }));
      if (S.timerMode === 'stuck') F.ensureStuckLines();
      UI.renderTerminalMeta();
      UI.renderChatArea();
      C.AudioSys.ding();
      C.persist();
      return true;
    }
    S.lastUserMsg = text;
    UI.pushChat(channel, { from: 'you', text: text, ts: C.localHHMM() });
    if (S.state === 'FINALE') {
      if (channel === 'squad') {
        evaluateFarewell(text);
        scheduleFinaleReply(text);
      } else {
        UI.addLog('log', SB.finale.farewellPrivateHint);
      }
    }
    UI.renderChatArea();
    C.AudioSys.tick();
    C.persist();
    return true;
  }
  function evaluateFarewell(text) {
    if (S.state !== 'FINALE') return false;
    var low = String(text).toLowerCase();
    var hasKw = SB.finale.farewellKeywords.some(function (k) { return low.indexOf(String(k).toLowerCase()) >= 0; });
    if (!hasKw) return false;
    var namedAsh = low.indexOf('ash') >= 0 || low.indexOf('艾什') >= 0 || low.indexOf('队长') >= 0;
    var namedMika = low.indexOf('mika') >= 0 || low.indexOf('米卡') >= 0;
    var addAsh = false, addMika = false;
    if (!namedAsh && !namedMika) { addAsh = true; addMika = true; }
    else { addAsh = namedAsh; addMika = namedMika; }
    var beforeA = S.farewellAsh, beforeM = S.farewellMika;
    if (addAsh) S.farewellAsh = true;
    if (addMika) S.farewellMika = true;
    var changed = (S.farewellAsh !== beforeA) || (S.farewellMika !== beforeM);
    if (changed) {
      var key = S.farewellAsh && S.farewellMika ? 'both' : S.farewellAsh ? 'ash' : 'mika';
      UI.addLog('log', SB.finale.farewellLogs[key]);
      if (S.farewellAsh && S.farewellMika && !S.farewellBothNotified) {
        S.farewellBothNotified = true;
        UI.pushChat('squad', { from: 'system', text: SB.finale.farewellBothSys, ts: C.localHHMM(), tag: 'farewell-sys' }, { silent: true, noUnread: true });
      }
    }
    return changed;
  }
  function scheduleFinaleReply(text) {
    finaleReplySeq += 1;
    var seq = finaleReplySeq;
    C.later(function () {
      if (S.state !== 'FINALE' || C.endingActive) return;
      if (seq % 3 === 0) {
        var z = SB.finale.zeroReplies[(Math.floor(seq / 3) - 1) % SB.finale.zeroReplies.length];
        z = C.replaceVars(z, { userFirstMsg: S.userFirstMsg || '……' });
        UI.pushChat('squad', { from: '0x04', text: z, ts: C.localHHMM(), synced: true, tag: 'fin-reply-zero-' + seq });
      } else if (seq % 2 === 1) {
        var a = SB.finale.ashRepeats[Math.floor(seq / 2) % SB.finale.ashRepeats.length];
        UI.pushChat('squad', { from: 'ash', text: a, ts: C.localHHMM(), tag: 'fin-reply-ash-' + seq });
      } else {
        var m = SB.finale.mikaRepeats[(Math.floor(seq / 2) - 1) % SB.finale.mikaRepeats.length];
        UI.pushChat('squad', { from: 'mika', text: m, ts: C.localHHMM(), tag: 'fin-reply-mika-' + seq });
      }
    }, C.fastDelay(700));
  }
  function sendFarewell(text) {
    if (S.state !== 'FINALE' || C.endingActive) return;
    if (S.channel !== 'squad') {
      S.channel = 'squad';
      S.unread.squad = 0;
      UI.renderChatArea();
    }
    submitChatText(text);
  }

  /* ---------------- Tab / 频道切换 ---------------- */
  function switchTab(tab) {
    if (C.GAME_STATES.indexOf(S.state) < 0) return;
    if (['terminal', 'comms', 'cache'].indexOf(tab) < 0) return;
    S.tab = tab;
    if (tab === 'comms') S.unread[S.channel] = 0;
    UI.applyScreenVisibility();
    UI.renderTabsState();
    if (tab === 'comms') UI.renderChatArea();
    if (tab === 'cache') UI.renderCache();
    C.persist();
  }
  function switchChannel(ch) {
    if (C.GAME_STATES.indexOf(S.state) < 0) return;
    if (['squad', 'mika', '0x04'].indexOf(ch) < 0) return;
    S.channel = ch;
    S.unread[ch] = 0;
    UI.renderChatArea();
    C.persist();
  }

  /* ---------------- 动作按钮 / 热区 ---------------- */
  function handleAction(id) {
    if (id === 'action-north') {
      if (S.state === 'CH1') F.ch1North();
      else if (S.state === 'CH2_LOOP') F.handleLoopAction('north');
    } else if (id === 'action-noticeboard') {
      if (S.state === 'CH1') F.doNoticeboard();
    } else if (id === 'action-wait') {
      if (S.state === 'CH1') F.doWait();
    } else if (id === 'action-door') {
      if (S.state === 'CH1' && !S.doorOpen) {
        if (S.ch1North >= 3) C.openKeypad();
        else { UI.addLog('obs', SB.ch1.doorLocked); UI.addLog('obs', SB.ch1.doorV11); C.persist(); }
      }
    } else if (id === 'action-save-exit') {
      F.handleSavepoint('save');
    } else if (id === 'action-leave-terminal') {
      F.handleSavepoint('leave');
    } else if (id === 'action-east') {
      if (S.state === 'CH2_LOOP') F.handleLoopAction('east');
    } else if (id === 'action-back') {
      if (S.state === 'CH2_LOOP') F.handleBack();
    } else if (id === 'action-enter-core') {
      F.handleGoto();
    }
  }
  function handleHotspot(id) {
    if (id === 'hotspot-door') {
      if (S.state === 'CH1' && !S.doorOpen) {
        if (S.ch1North >= 3) { UI.addLog('obs', SB.ch1.doorReadyObs); UI.addLog('obs', SB.ch1.doorV11); C.openKeypad(); C.persist(); }
        else { UI.addLog('obs', SB.ch1.doorLocked); UI.addLog('obs', SB.ch1.doorV11); C.persist(); }
      }
      return;
    }
    if (id === 'hotspot-noticeboard') {
      if (S.state === 'CH1' && !S.doorOpen) F.doNoticeboard();
      return;
    }
    if (id === 'hotspot-light') {
      if (S.state === 'CH1' && !S.doorOpen) { UI.addLog('obs', SB.ch1.hotspots.light); UI.addLog('obs', SB.ch1.lightV11); C.persist(); }
      return;
    }
    if (id.indexOf('hotspot-shoe-') === 0) {
      var key = id.slice('hotspot-'.length);
      if (SB.ch1.hotspots[key]) {
        UI.addLog('obs', SB.ch1.hotspots[key]);
        if (key === 'shoe-5') {
          var added = UI.addExtraMedia('img-11');
          if (added) UI.addLog('obs', SB.ch1.img11Obs);
        }
        C.persist();
      }
      return;
    }
    if (id === 'hotspot-beds') {
      if (SB.ch1.hotspots.beds) { UI.addLog('obs', SB.ch1.hotspots.beds); C.persist(); }
      return;
    }
    if (id === 'hotspot-savepoint') {
      if (S.state === 'CH2_SAVEPOINT' && !S.spBusy) {
        UI.addLog('obs', SB.ch2.savepointHotspot);
        F.handleSavepoint('save');
      }
      return;
    }
  }

  /* ---------------- 点击路由 ---------------- */
  function routeClick(id, target, ev) {
    if (!id) return;
    if (id === 'terminal-send') { sendTerminal(); return; }
    if (id === 'chat-send') { sendChatInput(); return; }
    if (id === 'sound-toggle') { F.toggleSound(); return; }
    if (id === 'hum-toggle') { F.toggleHum(); return; }
    if (id === 'gallery-btn') { UI.openGallery(); return; }
    if (id === 'gallery-close') { UI.closeGallery(); return; }
    if (id === 'gallery-preview-close') { UI.closeGalleryPreview(); return; }
    if (id.indexOf('gallery-item-') === 0) {
      UI.openGalleryPreview(id.slice('gallery-item-'.length));
      return;
    }

    if (S.state === 'TITLE') {
      if (id === 'start-btn') { F.startNewGame(); }
      else if (id === 'continue-btn') { F.continueGame(); }
      else if (id === 'reset-btn') {
        if (!resetArmed) { resetArmed = true; C.resetArmed = true; UI.renderTitle(); }
        else { resetArmed = false; C.resetArmed = false; F.doReset(); }
      } else if (id === 'reset-confirm') { resetArmed = false; C.resetArmed = false; F.doReset(); }
      else if (id === 'reset-cancel') { resetArmed = false; C.resetArmed = false; UI.renderTitle(); }
      return;
    }
    if (S.state === 'ENDING') {
      if (id === 'ending-home') { F.goTitle(); return; }
      if (id === 'ending-restart') { F.restartSameArchive(); return; }
      if (id === 'reopen-app') { UI.revealEndingRoom(); return; }
      return;
    }

    if (id === 'tab-terminal' || id === 'tab-comms' || id === 'tab-cache') {
      switchTab(target.dataset.tab);
      return;
    }
    if (id === 'channel-tab-squad' || id === 'channel-tab-mika' || id === 'channel-tab-0x04') {
      switchChannel(target.dataset.channel);
      return;
    }
    if (id === 'force-close') { F.handleForceClose(); return; }
    if (id === 'keypad-close') { C.closeKeypad(); return; }
    if (id === 'keypad-clear') { C.keypadClear(); return; }
    if (id === 'keypad-ok') { C.keypadOk(); return; }
    if (id.indexOf('keypad-key-') === 0) { C.keypadKey(id.slice('keypad-key-'.length)); return; }
    if (id === 'popup-allow') { C.resolvePopup('allow'); return; }
    if (id === 'popup-deny') { C.resolvePopup('deny'); return; }
    if (id === 'doc-close') { C.closeDoc(); return; }
    if (id === 'scratch-clear') { if (!S.killUnlocked) C.revealScratch(); return; }
    if (id === 'img-zoom') {
      if (!UI.getDom().zoomOverlay.hidden) UI.closeZoom();
      else UI.openZoom();
      return;
    }
    if (id.indexOf('cache-doc-') === 0) { C.openDoc(id.slice('cache-doc-'.length)); return; }
    if (id.indexOf('hotspot-') === 0) { handleHotspot(id); return; }
    if (id === 'img-01') { UI.toggleInvert(); return; }
    if (id.indexOf('action-') === 0) { handleAction(id); return; }
    if (id === 'farewell-ash' || id === 'farewell-mika') {
      var text = target.dataset.text || (id === 'farewell-ash' ? 'Ash，辛苦了，晚安。' : 'Mika，晚安，可以睡了。');
      sendFarewell(text);
      return;
    }
    if (id.indexOf('cmd-chip-') === 0) {
      var cmd = target.dataset.cmd || '';
      if (cmd) submitCommand(cmd);
      return;
    }
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('[data-testid]') : null;
      if (!t) return;
      routeClick(t.getAttribute('data-testid'), t, ev);
    });
    var d = UI.getDom();
    var termForm = C.$('#terminal-form');
    var chatForm = C.$('#chat-form');
    if (termForm) termForm.addEventListener('submit', function (ev) { ev.preventDefault(); sendTerminal(); });
    if (chatForm) chatForm.addEventListener('submit', function (ev) { ev.preventDefault(); sendChatInput(); });
    if (d.terminalScroll) d.terminalScroll.addEventListener('click', function () { UI.flushTyper(); });
    if (d.keypadEl) d.keypadEl.addEventListener('click', function (ev) { if (ev.target === d.keypadEl) C.closeKeypad(); });
    if (d.docViewer) d.docViewer.addEventListener('click', function (ev) { if (ev.target === d.docViewer) C.closeDoc(); });
    if (d.zoomOverlay) d.zoomOverlay.addEventListener('click', function (ev) {
      if (ev.target === d.zoomOverlay || ev.target === d.zoomImg) UI.closeZoom();
    });
    var galleryOverlayEl = C.$('#gallery-overlay');
    var galleryPreviewEl = C.$('#gallery-preview');
    if (galleryOverlayEl) galleryOverlayEl.addEventListener('click', function (ev) {
      if (ev.target === galleryOverlayEl) UI.closeGallery();
    });
    if (galleryPreviewEl) galleryPreviewEl.addEventListener('click', function (ev) {
      if (ev.target === galleryPreviewEl) UI.closeGalleryPreview();
    });
    document.addEventListener('pointerdown', function () {
      C.AudioSys.ensure();
      try { if (C.meta.hum && C.meta.sound) C.AudioSys.startHum(); } catch (e) {}
    }, { passive: true });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        var dd = UI.getDom();
        if (UI.isGalleryPreviewOpen && UI.isGalleryPreviewOpen()) { UI.closeGalleryPreview(); return; }
        if (UI.isGalleryOpen && UI.isGalleryOpen()) { UI.closeGallery(); return; }
        if (!dd.zoomOverlay.hidden) { UI.closeZoom(); return; }
        if (!dd.docViewer.hidden) { C.closeDoc(); return; }
        if (!dd.keypadEl.hidden) { C.closeKeypad(); return; }
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible' || offlineMatchShown) return;
      if (['CH1', 'CH2_SAVEPOINT', 'CH2_LOOP', 'CH3', 'FINALE'].indexOf(S.state) < 0) return;
      if (C.endingActive) return;
      offlineMatchShown = true;
      UI.addLog('sys', SB.finale.offlineMatch);
      C.persist();
    });

    C.endingActive = false;
    C.resetArmed = false;
    UI.setLogsLive(false);
    UI.renderAll();
    UI.updateStatus();
    window.__ENDLESS_TEST__ = {
      version: '1.0.0',
      getState: function () {
        try {
          var out = {};
          Object.keys(C.S).forEach(function (k) { out[k] = C.S[k]; });
          out.archiveEndings = C.meta.endings.slice();
          return JSON.parse(JSON.stringify(out));
        } catch (e) { return { state: S.state }; }
      },
      isFast: function () { return C.isFast(); }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
