/* 《ENDLESS // 永不下线》剧情流程：章节推进、事件、计时器、结局 */
(function () {
  'use strict';
  var C = window.ENDLESS_CORE;
  var SB = C.SB;
  var S = C.S;
  var UI = C.UI;

  function setState(o) {
    var cur = C.S;
    Object.keys(cur).forEach(function (k) { delete cur[k]; });
    Object.assign(cur, o);
  }

  /* ---------------- 计时器 ---------------- */
  function startCountdown(fromSecs) {
    C.stopCountdown();
    S.timerMode = 'counting';
    S.timerSecs = (fromSecs == null ? 300 : fromSecs);
    UI.updateStatus();
    var start = S.timerSecs;
    if (start <= 1) { S.timerSecs = 1; onStuck(); return; }
    var fast = C.isFast();
    var steps = fast ? 8 : 24;
    var stepMs = fast ? 20 : 160;
    var i = 0;
    var iv = setInterval(function () {
      if (S.state !== 'PROLOGUE' || S.syncDone) { clearInterval(iv); C.stopCountdown(); return; }
      i++;
      if (i >= steps) { clearInterval(iv); C.stopCountdown(); S.timerSecs = 1; onStuck(); return; }
      S.timerSecs = Math.max(1, Math.round(start - (start - 1) * (i / steps)));
      UI.updateStatus();
    }, stepMs);
    C.setCountdown(iv);
  }
  function startCountup() {
    C.stopCountup();
    S.timerMode = 'countup';
    if (!S.timerSecs || S.timerSecs < 1) S.timerSecs = 1;
    UI.updateStatus();
    var iv = setInterval(function () {
      if (C.endingActive || S.state === 'TITLE' || S.state === 'ENDING' || S.timerMode !== 'countup') { return; }
      S.timerSecs += 1;
      UI.updateStatus();
      if (S.timerSecs % 5 === 0) C.persist();
    }, 1000);
    C.setCountup(iv);
  }
  function ensureCountup() {
    if (S.timerMode !== 'countup') { S.timerMode = 'countup'; if (!S.timerSecs || S.timerSecs < 1) S.timerSecs = 1; }
    startCountup();
  }
  function onStuck() {
    C.stopCountdown();
    S.timerMode = 'stuck';
    S.timerSecs = 1;
    UI.updateStatus();
    if (!S.stuckWarnLogged) {
      S.stuckWarnLogged = true;
      UI.addLog('warn', SB.prologue.stuckWarn.text);
    }
    if (S.firstMsgSent) ensureStuckLines();
    C.AudioSys.ding();
    C.persist();
  }
  function ensureStuckLines() {
    if (S.stuckLinesAdded) return;
    S.stuckLinesAdded = true;
    SB.prologue.stuckChat.forEach(function (m) {
      UI.pushChat('squad', { from: m.from, text: m.text, ts: m.ts, tag: m.tag });
    });
    UI.addLog('sys', SB.prologue.stuckHint.text);
    UI.renderChatArea();
    C.persist();
  }
  function doSync() {
    S.syncDone = true;
    UI.addLogs(SB.prologue.syncLogs);
    S.timerMode = 'countup';
    S.timerSecs = 1;
    startCountup();
    UI.renderChips();
    UI.updateStatus();
    C.vibrate(30);
    UI.flashScreen();
    C.AudioSys.ding();
    C.persist();
    C.later(function () {
      if (S.state === 'PROLOGUE' && S.syncDone) enterCh1();
    }, C.fastDelay(1200));
  }

  /* ---------------- 序章 ---------------- */
  function enterPrologue() {
    C.clearAllAsync();
    C.endingActive = false;
    UI.hideEnding();
    C.hideOverlays();
    var archive = C.meta.endings.slice();
    setState(C.freshState());
    S.archiveEndings = archive;
    S.state = 'PROLOGUE';
    S.chapter = 0;
    S.tab = 'terminal';
    S.channel = 'squad';
    S.timerMode = 'counting';
    S.timerSecs = 300;
    C.addDocToState('patch-104');
    SB.prologue.squadIntro.forEach(function (m, idx) {
      var text = m.text;
      if (idx === 4 && C.meta.endings.length > 0) text = SB.prologue.secondRunZero04;
      UI.pushChat('squad', { from: m.from, text: text, ts: m.ts, tag: m.tag });
    });
    UI.renderAll();
    UI.addLogs(SB.prologue.boot);
    startCountdown(300);
    C.persist();
  }

  /* ---------------- 第一章 ---------------- */
  function enterCh1() {
    if (S.state !== 'PROLOGUE' && S.state !== 'CH1') return;
    if (S.ch1IntroDone) { UI.renderAll(); return; }
    S.state = 'CH1';
    S.chapter = 1;
    S.tab = 'terminal';
    S.ch1IntroDone = true;
    C.addDocToState('error-log-b1');
    C.addDocToState('dossier-ash');
    C.addDocToState('dossier-mika');
    UI.renderAll();
    UI.addLogs(SB.ch1.entryLogs);
    ensureCountup();
    C.persist();
    if (!S.mikaRecallStarted) scheduleRecall(C.fastDelay(400));
    C.AudioSys.ding();
  }

  function scheduleRecall(delay) {
    if (S.mikaRecallStarted) return;
    C.later(function () {
      if (S.state !== 'CH1' && S.state !== 'CH2_SAVEPOINT') return;
      if (!S.mikaRecallStarted) startRecallEvent();
    }, delay == null ? C.fastDelay(500) : delay);
  }
  function startRecallEvent() {
    if (S.mikaRecallStarted) return;
    if (S.state === 'TITLE' || S.state === 'ENDING') return;
    S.mikaRecallStarted = true;
    UI.pushChat('mika', { from: 'mika', text: SB.ch1.mikaDM.distress, ts: '23:59', tag: 'mika-distress' });
    C.persist();
    C.later(function () {
      if (S.state === 'TITLE' || S.state === 'ENDING' || S.mikaRecalled) return;
      startGlitch();
    }, C.fastDelay(1500));
  }
  function startGlitch() {
    if (S.mikaRecalled) return;
    var msg = C.findMsgByTag('mika', 'mika-distress');
    if (!msg) { finishRecall(); return; }
    var original = SB.ch1.mikaDM.distress;
    var gib = '#&@%$!?…/\\*';
    var fast = C.isFast();
    var steps = fast ? 4 : 9;
    var intervalMs = fast ? 25 : 85;
    var i = 0;
    C.stopGlitch();
    msg.glitching = true;
    var iv = setInterval(function () {
      if (S.mikaRecalled || C.endingActive) { clearInterval(iv); C.stopGlitch(); return; }
      i++;
      var chars = Array.from(original);
      var rc = Math.min(chars.length, Math.max(1, Math.round(chars.length * i / steps)));
      var out = '';
      for (var k = 0; k < chars.length; k++) {
        if (k < rc) {
          if (chars[k] === '\n') out += '\n';
          else out += gib[(k + i * 5) % gib.length];
        } else out += chars[k];
      }
      msg.text = out;
      UI.renderChatList();
      if (i >= steps) { clearInterval(iv); C.stopGlitch(); finishRecall(); }
    }, intervalMs);
    C.setGlitch(iv);
    C.AudioSys.tick();
  }
  function finishRecall() {
    if (S.mikaRecalled) return;
    C.stopGlitch();
    S.mikaRecalled = true;
    var msg = C.findMsgByTag('mika', 'mika-distress');
    if (!msg) {
      msg = UI.pushChat('mika', { from: 'mika', text: SB.ch1.mikaDM.recalled, ts: '23:59', tag: 'mika-distress', recalled: true });
    }
    if (!msg) { C.persist(); return; }
    msg.text = SB.ch1.mikaDM.recalled;
    msg.recalled = true;
    msg.originalText = SB.ch1.mikaDM.distress;
    msg.glitching = false;
    msg.ts = '23:59';
    C.vibrate(30);
    UI.addLog('log', SB.ch1.recallLog.text);
    if (C.addDocToState('recall-record')) UI.renderCache();
    UI.renderChatArea();
    if (!S.recallFollowupDone) {
      S.recallFollowupDone = true;
      if (S.state === 'CH1' || S.state === 'CH2_SAVEPOINT') {
        SB.ch1.afterRecall.forEach(function (m) {
          UI.pushChat('squad', { from: m.from, text: m.text, ts: m.ts, tag: m.tag });
        });
      }
    }
    C.AudioSys.ding();
    C.persist();
  }

  function ch1North() {
    if (S.state !== 'CH1' || S.doorOpen) return;
    if (S.ch1North >= 3) {
      UI.addLog('text', SB.ch1.northBlocked.text);
      C.persist();
      return;
    }
    S.ch1North += 1;
    var step = S.ch1North;
    var n = SB.ch1.north[step - 1];
    UI.pushChat('squad', { from: n.zero.from, text: n.zero.text, ts: n.zero.ts, tag: n.zero.tag });
    if (!S.coordHintShown) {
      S.coordHintShown = true;
      UI.addLog('log', SB.ch1.coordHint);
    }
    UI.addLogs(n.logs);
    UI.renderTerminalMeta();
    UI.renderChatArea();
    C.persist();
  }
  function doNoticeboard() {
    if (S.state !== 'CH1') return;
    var idx = S.noticeIdx % SB.ch1.noticeboard.length;
    UI.addLog('obs', SB.ch1.noticeboard[idx]);
    S.noticeIdx = (idx + 1) % SB.ch1.noticeboard.length;
    if (!Array.isArray(S.extraMedia)) S.extraMedia = [];
    if (S.extraMedia.indexOf('img-09') < 0) {
      S.extraMedia.push('img-09');
      UI.renderTerminalMedia();
      UI.addLog('obs', SB.ch1.img09Obs);
    }
    C.persist();
  }
  function doWait() {
    if (S.state !== 'CH1') return;
    var idx = S.waitIdx % SB.ch1.wait.length;
    UI.addLog('text', SB.ch1.wait[idx]);
    S.waitIdx = (idx + 1) % SB.ch1.wait.length;
    C.persist();
  }

  function openDoor() {
    if (S.state !== 'CH1' || S.doorOpen || S.ch1North < 3) return;
    C.closeKeypad();
    S.doorOpen = true;
    S.ch1Rest = true;
    UI.addLogs(SB.ch1.doorSuccess);
    UI.addLogs(SB.ch1.doorWarn);
    S.online = '0005';
    UI.updateStatus();
    UI.renderTerminalMeta();
    C.vibrate(30);
    C.AudioSys.ding();
    C.persist();
    C.later(function () {
      if (S.online === '0005' && S.state !== 'ENDING' && S.state !== 'TITLE') {
        S.online = '0004';
        UI.updateStatus();
        C.persist();
      }
    }, C.fastDelay(3000));
    C.later(function () {
      if (S.state === 'CH1' && S.doorOpen) enterSavepoint();
    }, C.fastDelay(1200));
  }

  /* ---------------- 第二章 ---------------- */
  function enterSavepoint() {
    if (S.state !== 'CH1' && S.state !== 'CH2_SAVEPOINT') return;
    if (S.state === 'CH2_SAVEPOINT' && S.spIntroDone) { UI.renderAll(); return; }
    S.state = 'CH2_SAVEPOINT';
    S.chapter = 2;
    S.tab = 'terminal';
    S.spIntroDone = true;
    S.spBusy = false;
    if (S.online === '0005') S.online = '0004';
    C.addDocToState('snapshot-diff');
    UI.renderAll();
    UI.addLogs(SB.ch2.savepointLogs);
    SB.ch2.savepointSquad.forEach(function (m) {
      UI.pushChat('squad', { from: m.from, text: m.text, ts: m.ts, tag: m.tag });
    });
    UI.pushChat('zero04', { from: '0x04', text: SB.ch2.savepointZeroDM[0].text, ts: SB.ch2.savepointZeroDM[0].ts, tag: SB.ch2.savepointZeroDM[0].tag });
    UI.pushChat('zero04', { from: '0x04', text: SB.ch2.savepointZeroDM[1].text, ts: SB.ch2.savepointZeroDM[1].ts, tag: SB.ch2.savepointZeroDM[1].tag }, { noUnread: true });
    UI.renderTerminalMeta();
    UI.renderChatArea();
    UI.renderCache();
    C.persist();
  }
  function handleSavepoint(which) {
    if (S.state !== 'CH2_SAVEPOINT' || S.spBusy) return;
    S.spBusy = true;
    if (which === 'leave') UI.addLogs(SB.ch2.leaveLogs);
    else UI.addLogs(SB.ch2.saveExitLogs);
    C.persist();
    C.later(function () {
      if (S.state === 'CH2_SAVEPOINT') enterLoop(2);
    }, C.fastDelay(900));
  }

  function enterLoop(round) {
    round = round || 2;
    S.state = 'CH2_LOOP';
    S.chapter = 2;
    S.tab = 'terminal';
    S.loopRound = round;
    S.ch2Backs = 0;
    S.spBusy = false;
    S.popupShown = false;
    S.popupDone = false;
    S.popupChoice = null;
    S.hesitation = null;
    S.backBusy = false;
    S.loopIntroDone = true;
    UI.renderAll();
    var note = S.userFirstMsg || '……';
    var logs = SB.ch2.loopIntro.map(function (l) {
      return { kind: l.kind, text: C.replaceVars(l.text, { round: round, note: note }) };
    });
    UI.addLogs(logs);
    SB.ch2.loopSquad.forEach(function (m) {
      UI.pushChat('squad', { from: m.from, text: m.text, ts: m.ts, tag: m.tag });
    });
    UI.pushChat('squad', { from: '0x04', text: '往后退。', ts: '00:04', tag: 'loop-zero' });
    UI.renderTerminalMeta();
    UI.renderChatArea();
    C.AudioSys.ding();
    C.persist();
  }
  function loopDeepenData(kind, r) {
    if (r === 3) {
      var v = SB.ch2.round3;
      return {
        logs: v[kind === 'north' ? 'north' : 'east'],
        chats: [
          { from: '0x04', text: kind === 'north' ? v.zeroNorth : v.zeroEast, ts: v.ts, tag: 'loop3-zero' },
          { from: 'mika', text: v.mika, ts: v.ts, tag: 'loop3-mika' }
        ]
      };
    }
    if (r === 4) {
      var v4 = SB.ch2.round4;
      return {
        logs: v4[kind === 'north' ? 'north' : 'east'],
        chats: [
          { from: '0x04', text: kind === 'north' ? v4.zeroNorth : v4.zeroEast, ts: v4.ts, tag: 'loop4-zero' },
          { from: '0x04', text: v4.zeroWarn, ts: v4.ts, tag: 'loop4-warn' },
          { from: 'mika', text: v4.mika, ts: v4.ts, tag: 'loop4-mika' }
        ]
      };
    }
    var v5 = SB.ch2.round5;
    var logs5 = (kind === 'north' ? v5.descNorth : v5.descEast).map(function (l) {
      return { kind: l.kind, text: C.replaceVars(l.text, { round: r }) };
    });
    return {
      logs: logs5,
      chats: [
        { from: '0x04', text: kind === 'north' ? v5.zeroNorth : v5.zeroEast, ts: v5.ts, tag: 'loop' + r + '-zero' },
        { from: '0x04', text: v5.zeroWarn, ts: v5.ts, tag: 'loop' + r + '-warn' },
        { from: 'mika', text: v5.mika, ts: v5.ts, tag: 'loop' + r + '-mika' }
      ]
    };
  }
  function handleLoopAction(kind) {
    if (S.state !== 'CH2_LOOP' || S.popupShown || S.backBusy) return;
    if (kind === 'back') { handleBack(); return; }
    S.ch2Backs = 0;
    S.loopRound += 1;
    var r = S.loopRound;
    var data = loopDeepenData(kind, r);
    UI.addLogs(data.logs);
    data.chats.forEach(function (m) {
      UI.pushChat('squad', { from: m.from, text: m.text, ts: m.ts, tag: m.tag });
    });
    UI.renderTerminalMeta();
    UI.renderChatArea();
    C.persist();
  }
  function handleBack() {
    if (S.state !== 'CH2_LOOP' || S.popupShown || S.backBusy) return;
    if (S.ch2Backs >= 3) return;
    S.ch2Backs += 1;
    var lvl = S.ch2Backs;
    var v = SB.ch2.backs[lvl - 1];
    UI.addLogs(v.logs);
    UI.addLog('text', '> Mika：' + v.mika);
    UI.pushChat('squad', { from: 'mika', text: v.mika, ts: v.ts, tag: 'back-mika-' + lvl });
    UI.renderChatArea();
    if (lvl >= 3) {
      S.backBusy = true;
      C.persist();
      UI.blackoutOn();
      C.later(function () {
        if (S.state === 'CH2_LOOP' && !S.popupDone) C.showFakePopup();
      }, C.fastDelay(400));
    } else {
      C.persist();
    }
  }

  /* ---------------- 第三章 ---------------- */
  function enterCh3() {
    if (S.state !== 'CH2_LOOP' && S.state !== 'CH3') return;
    if (S.state === 'CH3' && S.ch3IntroDone) { UI.renderAll(); return; }
    S.state = 'CH3';
    S.chapter = 3;
    S.tab = 'terminal';
    S.ch3IntroDone = true;
    S.backBusy = false;
    ['work-order-001', 'work-order-002', 'work-order-000', 'floor-plan', 'dossier-0x04', 'dossier-you', 'dossier-k'].forEach(function (id) {
      C.addDocToState(id);
    });
    UI.renderAll();
    UI.addLogs(SB.ch2.toCh3.concat(SB.ch3.entryLogs));
    UI.renderTerminalMeta();
    UI.renderCache();
    UI.renderChatArea();
    C.AudioSys.ding();
    C.persist();
  }
  function handleInspect(norm) {
    if (S.state === 'FINALE') { UI.addLog('err', SB.finale.oldCmdErr); return; }
    if (S.state !== 'CH3') { UI.addLog('err', SB.common.locked); return; }
    var rest = norm.length > 8 ? norm.slice(8).trim() : '';
    if (!rest) { UI.addLog('err', SB.ch3.inspectUsageNoArg); return; }
    var low = rest.toLowerCase();
    var key = null;
    if (low === 'ash') key = 'ash';
    else if (low === 'mika') key = 'mika';
    else if (low === '0x04') key = '0x04';
    if (!key) {
      UI.addLog('err', SB.ch3.inspectUsageBad.replace('{arg}', function () { return rest; }));
      return;
    }
    SB.ch3.inspect[key].forEach(function (line, idx) {
      UI.addLog(idx === 0 ? 'sys' : 'text', line);
    });
    if (!S.inspected[key]) S.inspected[key] = true;
    if (!S.inspectReportUnlocked) {
      S.inspectReportUnlocked = true;
      C.addDocToState('inspect-report');
    }
    UI.renderCache();
    C.persist();
    if (S.inspected.ash && S.inspected.mika && S.inspected['0x04'] && !S.zero04Climax) triggerClimax();
  }
  function triggerClimax() {
    if (S.zero04Climax) return;
    S.zero04Climax = true;
    S.channel = 'squad';
    if (!Array.isArray(S.extraMedia)) S.extraMedia = [];
    if (S.extraMedia.indexOf('img-16') < 0) S.extraMedia.push('img-16');
    UI.addLogs(SB.ch3.climaxLogs);
    var first = S.userFirstMsg || '……';
    SB.ch3.climaxMsgs.forEach(function (m) {
      UI.pushChat('squad', { from: '0x04', text: C.replaceVars(m.text, { userFirstMsg: first }), ts: m.ts, synced: true, tag: m.tag });
    });
    UI.addLog('sys', '[SYS] 检测到 #小队频道 新消息：0x04。');
    UI.renderTerminalMeta();
    UI.renderChatArea();
    UI.renderCache();
    C.AudioSys.ding();
    C.persist();
  }
  function handleGoto() {
    if (S.state === 'FINALE') { UI.addLog('err', SB.finale.oldCmdErr); return; }
    if (S.state !== 'CH3') { UI.addLog('err', SB.common.locked); return; }
    if (!S.zero04Climax) { UI.addLog('err', SB.ch3.gotoLocked); return; }
    if (S.gotoBusy) return;
    S.gotoBusy = true;
    UI.addLogs(SB.ch3.gotoLogs);
    UI.flashScreen();
    C.vibrate(20);
    C.persist();
    C.later(function () {
      S.gotoBusy = false;
      if (S.state === 'CH3') enterFinale();
    }, C.fastDelay(1200));
  }

  /* ---------------- 终章 ---------------- */
  function checkLowBattery() {
    if (S.lowBatteryChecked) return;
    S.lowBatteryChecked = true;
    try {
      if (navigator.getBattery) {
        navigator.getBattery().then(function (b) {
          if (S.state === 'FINALE' && b && !b.charging && b.level < 0.2) {
            var n = Math.floor(b.level * 100);
            UI.addLog('sys', C.replaceVars(SB.finale.lowBattery, { n: n }));
            C.persist();
          }
        }).catch(function () {});
      }
    } catch (e) {}
  }
  function enterFinale() {
    if (S.state === 'ENDING' || C.endingActive) return;
    S.state = 'FINALE';
    S.chapter = 4;
    S.tab = 'terminal';
    S.channel = 'squad';
    S.gotoBusy = false;
    S.online = '0004';
    S.ping = '-999ms';
    S.terminalLog = [];
    S.finaleIntroDone = true;
    UI.flashScreen();
    UI.renderAll();
    UI.addLogs(SB.finale.introLogs);
    SB.finale.introChats.forEach(function (m) {
      UI.pushChat('squad', { from: m.from, text: m.text, ts: m.ts, tag: m.tag });
    });
    UI.pushChat('squad', { from: '0x04', text: '我在。', ts: '00:00', synced: true, tag: 'fin-zero-1' });
    UI.renderTerminalMeta();
    UI.renderChatArea();
    ensureCountup();
    C.AudioSys.ding();
    C.persist();
    checkLowBattery();
  }
  function handleForceClose() {
    if (S.state !== 'FINALE' || C.endingActive) return;
    S.forceCloseCount = (S.forceCloseCount || 0) + 1;
    if (S.forceCloseCount === 1) {
      UI.addLog('warn', SB.finale.forceWarn);
      C.persist();
    } else {
      triggerEnding('B');
    }
  }

  /* ---------------- 结局 ---------------- */
  function triggerEnding(letter) {
    if (C.endingActive || S.state === 'ENDING') return;
    C.endingActive = true;
    C.clearAllAsync();
    C.hideOverlays();
    S.state = 'ENDING';
    S.ending = letter;
    if (C.meta.endings.indexOf(letter) < 0) {
      C.meta.endings.push(letter);
      C.meta.endings.sort();
      C.saveMeta();
    }
    S.archiveEndings = C.meta.endings.slice();
    if (letter === 'A') { S.online = '0004'; S.ping = '18ms'; }
    else if (letter === 'B') { S.online = '0004'; S.ping = '-999ms'; }
    else if (letter === 'C') { S.online = '0000'; S.ping = '--ms'; }
    UI.updateStatus();
    UI.applyScreenVisibility();
    C.persist();
    UI.renderEnding(letter);
    if (letter === 'C') C.vibrate(30);
    C.AudioSys.stopHum();
  }
  function goTitle() {
    C.clearAllAsync();
    C.endingActive = false;
    C.hideOverlays();
    C.removeSave();
    C.resetArmed = false;
    UI.hideEnding();
    setState(C.freshState());
    S.archiveEndings = C.meta.endings.slice();
    UI.setLogsLive(false);
    var d = UI.getDom();
    d.terminalScreen.innerHTML = '';
    d.terminalMedia.innerHTML = '';
    d.actionBar.innerHTML = '';
    d.chipBar.innerHTML = '';
    UI.renderAll();
    UI.updateStatus();
    C.AudioSys.stopHum();
  }
  function startNewGame() {
    if (S.state !== 'TITLE' && S.state !== 'ENDING') return;
    C.endingActive = false;
    enterPrologue();
  }
  function restartSameArchive() {
    C.endingActive = false;
    UI.hideEnding();
    enterPrologue();
  }
  function doReset() {
    C.clearAllAsync();
    C.endingActive = false;
    C.removeSave();
    C.meta.endings = [];
    C.saveMeta();
    C.resetArmed = false;
    C.hideOverlays();
    UI.hideEnding();
    setState(C.freshState());
    S.archiveEndings = [];
    UI.setLogsLive(false);
    UI.renderAll();
    C.AudioSys.stopHum();
  }
  function continueGame() {
    if (S.state !== 'TITLE') return;
    var saved = C.readSaveRaw();
    if (!saved || saved.state === 'ENDING' || saved.state === 'TITLE') return;
    C.clearAllAsync();
    C.endingActive = false;
    C.hideOverlays();
    UI.hideEnding();
    C.resetArmed = false;
    setState(C.hydrate(saved));
    S.archiveEndings = C.meta.endings.slice();
    S.spBusy = false; S.backBusy = false; S.gotoBusy = false;
    UI.setLogsLive(false);
    UI.renderAll();
    resumeRuntime();
  }
  function resumeRuntime() {
    if (S.state === 'PROLOGUE') {
      if (S.syncDone) { enterCh1(); return; }
      if (S.timerMode === 'stuck') {
        if (!S.stuckWarnLogged) { S.stuckWarnLogged = true; UI.addLog('warn', SB.prologue.stuckWarn.text); }
        UI.updateStatus();
        if (S.firstMsgSent) {
          if (!S.stuckLinesAdded) {
            S.stuckLinesAdded = true;
            SB.prologue.stuckChat.forEach(function (m) { UI.pushChat('squad', { from: m.from, text: m.text, ts: m.ts, tag: m.tag }); });
            UI.addLog('sys', SB.prologue.stuckHint.text);
            UI.renderChatArea();
          }
        }
        C.persist();
      } else {
        startCountdown(S.timerSecs > 1 ? S.timerSecs : 300);
      }
      return;
    }
    if (S.state === 'CH1') {
      if (S.doorOpen) { enterSavepoint(); return; }
      ensureCountup();
      if (S.mikaRecallStarted && !S.mikaRecalled) finishRecall();
      else if (!S.mikaRecallStarted) scheduleRecall(C.fastDelay(300));
      UI.updateStatus();
      return;
    }
    if (S.state === 'CH2_SAVEPOINT') {
      ensureCountup();
      S.spBusy = false;
      UI.updateStatus();
      return;
    }
    if (S.state === 'CH2_LOOP') {
      if (S.popupDone) { enterCh3(); return; }
      ensureCountup();
      S.backBusy = false;
      if (S.ch2Backs >= 3 || S.popupShown) C.showFakePopup();
      UI.updateStatus();
      return;
    }
    if (S.state === 'CH3') {
      if (!S.ch3IntroDone) { enterCh3(); return; }
      ensureCountup();
      UI.updateStatus();
      return;
    }
    if (S.state === 'FINALE') {
      if (!S.finaleIntroDone) { enterFinale(); return; }
      ensureCountup();
      UI.updateStatus();
      UI.renderTerminalMeta();
      checkLowBattery();
      return;
    }
  }

  function toggleSound() {
    C.meta.sound = !C.meta.sound;
    C.saveMeta();
    if (!C.meta.sound) C.AudioSys.stopHum();
    else if (C.meta.hum) C.AudioSys.startHum();
    UI.updateStatus();
    if (S.state === 'TITLE') UI.renderTitle();
    UI.showToast(C.meta.sound ? '音效已开启' : '音效已关闭', 1000);
  }
  function toggleHum() {
    C.meta.hum = !C.meta.hum;
    C.saveMeta();
    if (C.meta.hum && C.meta.sound) C.AudioSys.startHum();
    else C.AudioSys.stopHum();
    if (S.state === 'TITLE') UI.renderTitle();
    UI.showToast(C.meta.hum ? '电流底噪已开启' : '电流底噪已关闭', 1000);
  }

  C.setState = setState;
  C.openDoor = openDoor;
  C.enterCh3 = enterCh3;
  C.F = {
    startCountdown: startCountdown, startCountup: startCountup, onStuck: onStuck, ensureStuckLines: ensureStuckLines,
    doSync: doSync, enterPrologue: enterPrologue, enterCh1: enterCh1, scheduleRecall: scheduleRecall,
    startRecallEvent: startRecallEvent, finishRecall: finishRecall, ch1North: ch1North, doNoticeboard: doNoticeboard,
    doWait: doWait, openDoor: openDoor, enterSavepoint: enterSavepoint, handleSavepoint: handleSavepoint,
    enterLoop: enterLoop, handleLoopAction: handleLoopAction, handleBack: handleBack, enterCh3: enterCh3,
    handleInspect: handleInspect, triggerClimax: triggerClimax, handleGoto: handleGoto, enterFinale: enterFinale,
    handleForceClose: handleForceClose, triggerEnding: triggerEnding, goTitle: goTitle, startNewGame: startNewGame,
    restartSameArchive: restartSameArchive, doReset: doReset, continueGame: continueGame, resumeRuntime: resumeRuntime,
    toggleSound: toggleSound, toggleHum: toggleHum, checkLowBattery: checkLowBattery
  };
})();
