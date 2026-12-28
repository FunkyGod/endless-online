// 《ENDLESS // 永不下线》抖音小站 Canvas 2D 界面层
// 复用原版 content.js / core.js / flow.js 的完整剧情与状态机；本文件只负责画布绘制、命中区、滚动与输入。
export function installUI(ctx) {
  const C = window.ENDLESS_CORE;
  const SB = window.ENDLESS_STORY;
  const S = C.S;
  const canvasUI = ctx.ui;
  const c = canvasUI.ctx;
  const imgCache = {};
  const regions = [];
  const scroll = { terminal: 0, chat: 0, cache: 0, doc: 0, gallery: 0 };
  let scrollArea = null; // { key, top, bottom, max }
  let drag = null;
  let dirty = true;
  let now = 0;
  const uiState = {
    keypadOpen: false, keypadEntry: '', keypadErr: '',
    popupOpen: false, popupShownAt: 0,
    docId: null, docScroll: 0,
    galleryOpen: false, galleryPreview: null, galleryScroll: 0,
    endingLetter: null, endingT: 0,
    toast: { text: '', until: 0 },
    flash: 0, blackoutUntil: 0,
    invert: false, logsLive: false,
    autoBottom: { terminal: true, chat: true },
    chatScroll: 0,
  };

  /* ---------------- 图片 ---------------- */
  function getImg(id) {
    if (imgCache[id]) return imgCache[id];
    const info = C.imgInfo(id);
    const im = new Image();
    im.onload = () => { dirty = true; };
    try { im.src = info.src; } catch (e) {}
    imgCache[id] = im;
    return im;
  }
  function drawArt(id, x, y, w, h, mode) {
    const im = getImg(id);
    if (im && im.complete && im.naturalWidth > 0) {
      const iw = im.naturalWidth, ih = im.naturalHeight;
      if (mode === 'cover') {
        const s = Math.max(w / iw, h / ih);
        c.drawImage(im, (iw - w / s) / 2, (ih - h / s) / 2, w / s, h / s, x, y, w, h);
      } else {
        const s = Math.min(w / iw, h / ih);
        const dw = iw * s, dh = ih * s;
        c.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      }
    } else {
      c.fillStyle = '#11161d'; c.fillRect(x, y, w, h);
      c.strokeStyle = '#232a34'; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      fitText('[' + String(id).toUpperCase() + ']', x + w / 2, y + h / 2, Math.min(14, h * 0.16), w - 12, 600, '#4b5765');
    }
  }

  /* ---------------- 文本工具 ---------------- */
  const FONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif';
  function font(size, weight) { return `${weight || 500} ${size}px ${FONT}`; }
  function measure(text, size, weight) {
    c.save(); c.font = font(size, weight); const w = c.measureText(String(text)).width; c.restore(); return w;
  }
  function fitText(text, cx, cy, size, maxW, weight, color, align) {
    c.save();
    let s = size;
    c.font = font(s, weight);
    while (s > 9 && c.measureText(String(text)).width > maxW) { s -= 0.5; c.font = font(s, weight); }
    c.fillStyle = color || '#D6DCE5'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillText(String(text), cx, cy);
    c.restore();
  }
  function wrapLines(text, maxW, size, weight) {
    c.save(); c.font = font(size, weight);
    const out = [];
    String(text == null ? '' : text).split('\n').forEach((para) => {
      if (para === '') { out.push(''); return; }
      let line = '';
      const arr = Array.from(para);
      for (const ch of arr) {
        if (c.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; }
        else line += ch;
      }
      out.push(line);
    });
    c.restore();
    return out;
  }
  function rr(x, y, w, h, r) { canvasUI.rr(x, y, w, h, r); }
  function addRegion(x, y, w, h, fn) { regions.push({ x, y, w, h, fn }); }
  function button(id, label, x, y, w, h, fn, opts) {
    opts = opts || {};
    const primary = opts.primary, small = opts.small;
    rr(x, y, w, h, small ? 6 : 9);
    c.fillStyle = primary ? '#12372c' : (opts.danger ? '#2a1416' : '#141a22'); c.fill();
    c.strokeStyle = primary ? '#3EE0A8' : (opts.danger ? '#E5484D' : '#2c3643'); c.lineWidth = primary ? 1.6 : 1; c.stroke();
    fitText(label, x + w / 2, y + h / 2 + 0.5, opts.size || (small ? 12 : 14), w - 10, primary ? 700 : 600, opts.color || (primary ? '#3EE0A8' : '#D6DCE5'));
    addRegion(x, y, w, h, fn);
  }
  function keyColor(kind) {
    return ({ sys: '#3EE0A8', ok: '#3EE0A8', warn: '#D8A657', err: '#E5484D', input: '#D6DCE5', obs: '#9FB3C8', log: '#9FB3C8', text: '#C7D0DC' })[kind] || '#C7D0DC';
  }

  /* ---------------- C.UI 基础接口 ---------------- */
  const dummyDom = {
    terminalScreen: { innerHTML: '' }, terminalMedia: { innerHTML: '' }, actionBar: { innerHTML: '' }, chipBar: { innerHTML: '' },
    terminalScroll: { scrollTop: 0, scrollHeight: 0 }, terminalInput: { value: '' }, chatInput: { value: '' }, chatList: { innerHTML: '' },
    chatForm: {}, keypadEl: {}, keypadDisplay: {}, keypadError: {}, fakePopup: {}, docViewer: {}, docBody: { innerHTML: '', scrollTop: 0 },
    docHeadCat: {}, zoomOverlay: {}, zoomImg: {}, zoomCloseBtn: {}, endingScreen: {}, screenFlash: {}
  };
  const UI = {
    addLog(kind, text) {
      const item = { kind: kind || 'text', text: String(text == null ? '' : text) };
      S.terminalLog.push(item); uiState.autoBottom.terminal = true; dirty = true; return item;
    },
    addLogs(items) {
      const out = []; (items || []).forEach((it) => {
        if (typeof it === 'string') out.push(UI.addLog('text', it));
        else out.push(UI.addLog(it.kind || 'text', it.text));
      }); return out;
    },
    clearLogsNow(items) { S.terminalLog = []; if (items && items.length) UI.addLogs(items); uiState.autoBottom.terminal = true; dirty = true; },
    renderLogsAll() { uiState.autoBottom.terminal = true; dirty = true; },
    flushTyper() {}, cancelTyper() {},
    updateStatus() { dirty = true; }, applyScreenVisibility() { dirty = true; }, renderTabsState() { dirty = true; }, updateBadges() { dirty = true; },
    renderTitle() { dirty = true; }, renderTerminalMedia() { dirty = true; }, renderActions() { dirty = true; }, renderChips() { dirty = true; },
    renderTerminalMeta() { dirty = true; }, renderChatArea() { dirty = true; }, renderChatList() { dirty = true; }, renderFarewellBar() { dirty = true; },
    renderCache() { dirty = true; }, renderTerminalMeta() { dirty = true; }, updateChatPlaceholder() {}, adjustNoteFont() {},
    renderAll() { dirty = true; },
    pushChat(channel, msg, opts) {
      opts = opts || {};
      const key = channel;
      if (!S.chats[key]) S.chats[key] = [];
      if (msg.tag && C.findMsgByTag(key, msg.tag)) return null;
      if (S.state === 'TITLE' || S.state === 'ENDING') return null;
      const m = { id: ++S.chatSeq, from: msg.from || 'ash', text: msg.text == null ? '' : String(msg.text), ts: msg.ts || C.localHHMM(), recalled: !!msg.recalled, synced: msg.synced === true };
      if (msg.tag) m.tag = msg.tag;
      if (msg.originalText) m.originalText = msg.originalText;
      if (msg.glitching) m.glitching = true;
      S.chats[key].push(m);
      const viewing = (S.tab === 'comms' && S.channel === channel);
      if (!opts.silent && !opts.noUnread && !viewing && m.from !== 'you' && C.GAME_STATES.indexOf(S.state) >= 0) S.unread[channel] = (S.unread[channel] || 0) + 1;
      uiState.autoBottom.chat = true; dirty = true;
      return m;
    },
    renderEnding(letter) { uiState.endingLetter = letter; uiState.endingT = now; C.endingActive = true; dirty = true; },
    renderEndingA() {}, renderEndingB() {}, renderEndingC() {},
    hideEnding() { uiState.endingLetter = null; uiState.endingT = 0; },
    revealEndingRoom() {},
    openZoom() {}, closeZoom() {},
    flashScreen() { uiState.flash = 0.32; },
    blackoutOn() { uiState.blackoutUntil = now + 1.2; },
    blackoutOff() { uiState.blackoutUntil = 0; },
    showToast(text, ms) { uiState.toast = { text: String(text), until: now + (ms || 1600) / 1000 }; },
    getDom() { return dummyDom; },
    setLogsLive(v) { uiState.logsLive = !!v; },
    getInvert() { return uiState.invert; },
    toggleInvert() { uiState.invert = !uiState.invert; dirty = true; return uiState.invert; },
    galleryEntries() {
      const fallback = SB.galleryFallback || [];
      const byId = {}; fallback.forEach((f) => { byId[f.id] = f; });
      const raw = (C.ART && Array.isArray(C.ART.gallery)) ? C.ART.gallery : [];
      const list = []; const seen = {};
      raw.forEach((g) => { const id = g.id || g; const f = byId[id] || {}; if (!seen[id]) { seen[id] = 1; list.push({ id, title: g.title || f.title || id, caption: g.caption || f.caption || '', group: g.group || f.group || '' }); } });
      fallback.forEach((f) => { if (!seen[f.id]) { seen[f.id] = 1; list.push({ id: f.id, title: f.title || f.id, caption: f.caption || '', group: f.group || '' }); } });
      return list;
    },
    openGallery() { uiState.galleryOpen = true; uiState.galleryPreview = null; dirty = true; },
    closeGallery() { uiState.galleryOpen = false; uiState.galleryPreview = null; dirty = true; },
    openGalleryPreview(id) { uiState.galleryPreview = id; dirty = true; },
    closeGalleryPreview() { uiState.galleryPreview = null; dirty = true; },
    isGalleryOpen() { return uiState.galleryOpen; }, isGalleryPreviewOpen() { return !!uiState.galleryPreview; },
    addExtraMedia(id) { if (!Array.isArray(S.extraMedia)) S.extraMedia = []; if (S.extraMedia.indexOf(id) >= 0) return false; S.extraMedia.push(id); dirty = true; return true; },
    renderGallery() { dirty = true; },
  };
  C.UI = UI;

  /* ---------------- 弹层 API（替代原 overlays.js） ---------------- */
  C.openKeypad = function () {
    if (!(S.state === 'CH1' && S.ch1North >= 3 && !S.doorOpen)) return;
    uiState.keypadOpen = true; uiState.keypadEntry = ''; uiState.keypadErr = ''; dirty = true;
  };
  C.closeKeypad = function () { uiState.keypadOpen = false; dirty = true; };
  C.keypadKey = function (d) { if (uiState.keypadEntry.length >= 3) return; uiState.keypadEntry += String(d); uiState.keypadErr = ''; dirty = true; };
  C.keypadClear = function () { uiState.keypadEntry = ''; uiState.keypadErr = ''; dirty = true; };
  C.keypadOk = function () {
    if (uiState.keypadEntry === '319') { C.closeKeypad(); if (C.openDoor) C.openDoor(); return; }
    uiState.keypadErr = SB.ch1.keypad.wrong; uiState.keypadEntry = '';
    UI.addLog('err', '[ERR] 密码错误。'); C.persist(); dirty = true;
  };
  C.showFakePopup = function () {
    if (S.state !== 'CH2_LOOP' || S.popupDone) return;
    uiState.popupOpen = true; S.popupShown = true; S.backBusy = false;
    uiState.popupShownAt = now; C.persist(); dirty = true;
  };
  C.resolvePopup = function (choice) {
    if (S.state !== 'CH2_LOOP' || S.popupDone) return;
    const elapsed = Math.max(0.1, now - (uiState.popupShownAt || now));
    S.hesitation = Math.round(elapsed * 10) / 10; if (S.hesitation < 0.1) S.hesitation = 0.1;
    S.popupDone = true; S.popupShown = true; S.popupChoice = choice; S.ch2Backs = 0; S.backBusy = false;
    uiState.popupOpen = false;
    const hhmm = C.localHHMM();
    const logs = SB.ch2.syncDone.map((l) => ({ kind: l.kind, text: l.text.replace('{HH:MM}', () => hhmm).replace('{X.X}', () => S.hesitation.toFixed(1)) }));
    if (C.isLateNight()) logs.push(SB.ch2.lateNight);
    logs.push(SB.ch2.cacheUnlock);
    UI.addLogs(logs); C.persist();
    C.later(function () { if (S.state === 'CH2_LOOP' && S.popupDone && C.enterCh3) C.enterCh3(); }, C.fastDelay(1200));
    dirty = true;
  };
  C.openDoc = function (id) {
    if (S.cacheDocs.indexOf(id) < 0) return;
    C.currentDocId = id; uiState.docId = id; uiState.docScroll = 0;
    if (S.cacheRead.indexOf(id) < 0) S.cacheRead.push(id);
    UI.renderCache(); dirty = true;
  };
  C.closeDoc = function () { C.currentDocId = null; uiState.docId = null; uiState.docScroll = 0; dirty = true; };
  C.renderDocViewer = function (id) { uiState.docId = id || uiState.docId; dirty = true; };
  C.revealScratch = function () {
    const was = S.killUnlocked;
    S.killUnlocked = true;
    if (!was) {
      UI.addLogs(SB.ch3.floorRevealLogs || []);
      UI.renderTerminalMeta(); UI.renderCache(); C.persist();
    }
    dirty = true;
  };
  C.hideOverlays = function () { uiState.keypadOpen = false; uiState.popupOpen = false; C.currentDocId = null; uiState.docId = null; uiState.galleryOpen = false; uiState.galleryPreview = null; dirty = true; };

  /* ---------------- 指令 / 聊天逻辑（沿用原 app.js 语义） ---------------- */
  let finaleReplySeq = 0;
  function submitCommand(raw) {
    if (S.state === 'TITLE' || S.state === 'ENDING' || C.endingActive) return;
    const norm = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!norm) return;
    UI.addLog('input', '> ' + norm);
    const lower = norm.toLowerCase(); const tokens = lower.split(' ');
    if (lower === '/sync') {
      if (S.state === 'PROLOGUE') {
        if (S.syncDone) UI.addLog('err', SB.common.locked);
        else if (S.timerMode === 'stuck') C.F.doSync();
        else UI.addLog('err', SB.prologue.syncEarlyErr);
      } else if (S.state === 'FINALE') UI.addLog('err', SB.finale.oldCmdErr);
      else UI.addLog('err', SB.common.locked);
    } else if (tokens[0] === '/inspect') {
      C.F.handleInspect(norm);
    } else if (tokens[0] === '/goto' && tokens.length === 2 && tokens[1] === '0') {
      C.F.handleGoto();
    } else if (tokens[0] === '/logout') {
      if (S.state !== 'FINALE') UI.addLog('err', SB.finale.logoutOutsideErr);
      else { UI.addLogs(SB.finale.logoutLogs); C.F.triggerEnding('A'); }
    } else if (tokens[0] === '/save') {
      if (S.state !== 'FINALE') UI.addLog('err', SB.finale.saveOutsideErr);
      else { UI.addLogs(SB.finale.saveLogs); C.F.triggerEnding('B'); }
    } else if (tokens[0] === '/kill') {
      if (!S.killUnlocked) UI.addLog('err', (S.state === 'CH3' || S.state === 'FINALE') ? SB.finale.killLocked : SB.common.locked);
      else if (S.state !== 'FINALE') UI.addLog('err', SB.common.locked);
      else if (!(S.farewellAsh && S.farewellMika)) {
        UI.addLog('err', SB.finale.killAbort[0]); UI.addLog('err', SB.finale.killAbort[1]);
        const k = S.farewellAsh && S.farewellMika ? 'both' : S.farewellAsh ? 'ash' : S.farewellMika ? 'mika' : 'none';
        UI.addLog('log', SB.finale.killLogPrefix + SB.finale.farewellAnyLogs[k]);
      } else { UI.addLogs(SB.finale.killAccepted); C.F.triggerEnding('C'); }
    } else UI.addLog('err', SB.common.unknown.replace('{raw}', () => norm));
    if (S.state !== 'ENDING' && S.state !== 'TITLE') C.persist();
    dirty = true;
  }
  function evaluateFarewell(text) {
    if (S.state !== 'FINALE') return false;
    const low = String(text).toLowerCase();
    if (!SB.finale.farewellKeywords.some((k) => low.indexOf(String(k).toLowerCase()) >= 0)) return false;
    const namedAsh = low.indexOf('ash') >= 0 || low.indexOf('艾什') >= 0 || low.indexOf('队长') >= 0;
    const namedMika = low.indexOf('mika') >= 0 || low.indexOf('米卡') >= 0;
    let addAsh, addMika;
    if (!namedAsh && !namedMika) { addAsh = true; addMika = true; } else { addAsh = namedAsh; addMika = namedMika; }
    const beforeA = S.farewellAsh, beforeM = S.farewellMika;
    if (addAsh) S.farewellAsh = true; if (addMika) S.farewellMika = true;
    if (S.farewellAsh !== beforeA || S.farewellMika !== beforeM) {
      const key = S.farewellAsh && S.farewellMika ? 'both' : S.farewellAsh ? 'ash' : 'mika';
      UI.addLog('log', SB.finale.farewellLogs[key]);
      if (S.farewellAsh && S.farewellMika && !S.farewellBothNotified) {
        S.farewellBothNotified = true;
        UI.pushChat('squad', { from: 'system', text: SB.finale.farewellBothSys, ts: C.localHHMM(), tag: 'farewell-sys' }, { silent: true, noUnread: true });
      }
    }
    return true;
  }
  function scheduleFinaleReply() {
    finaleReplySeq += 1; const seq = finaleReplySeq;
    C.later(function () {
      if (S.state !== 'FINALE' || C.endingActive) return;
      if (seq % 3 === 0) {
        let z = SB.finale.zeroReplies[(Math.floor(seq / 3) - 1) % SB.finale.zeroReplies.length];
        z = C.replaceVars(z, { userFirstMsg: S.userFirstMsg || '……' });
        UI.pushChat('squad', { from: '0x04', text: z, ts: C.localHHMM(), synced: true, tag: 'fin-reply-zero-' + seq });
      } else if (seq % 2 === 1) {
        UI.pushChat('squad', { from: 'ash', text: SB.finale.ashRepeats[Math.floor(seq / 2) % SB.finale.ashRepeats.length], ts: C.localHHMM(), tag: 'fin-reply-ash-' + seq });
      } else {
        UI.pushChat('squad', { from: 'mika', text: SB.finale.mikaRepeats[(Math.floor(seq / 2) - 1) % SB.finale.mikaRepeats.length], ts: C.localHHMM(), tag: 'fin-reply-mika-' + seq });
      }
    }, C.fastDelay(700));
  }
  function submitChatText(raw) {
    const text = String(raw == null ? '' : raw).replace(/\r/g, '').trim();
    if (!text) return false;
    if (S.state === 'TITLE' || S.state === 'ENDING' || C.endingActive) return false;
    if (S.state === 'PROLOGUE' && !S.firstMsgSent) {
      S.firstMsgSent = true; S.userFirstMsg = text; S.lastUserMsg = text;
      UI.pushChat(S.channel, { from: 'you', text, ts: '23:56', tag: 'user-first' });
      const af = SB.prologue.afterFirstChat;
      UI.pushChat('squad', { from: af.from, text: af.text, ts: af.ts, tag: af.tag });
      const afl = SB.prologue.afterFirst;
      UI.addLog(afl.kind || 'log', C.replaceVars(afl.text, { userFirstMsg: text }));
      if (S.timerMode === 'stuck' && C.F.ensureStuckLines) C.F.ensureStuckLines();
      UI.renderTerminalMeta(); UI.renderChatArea(); C.persist(); dirty = true; return true;
    }
    S.lastUserMsg = text;
    UI.pushChat(S.channel, { from: 'you', text, ts: C.localHHMM() });
    if (S.state === 'FINALE') {
      if (S.channel === 'squad') { evaluateFarewell(text); scheduleFinaleReply(); }
      else UI.addLog('log', SB.finale.farewellPrivateHint);
    }
    UI.renderChatArea(); C.persist(); dirty = true; return true;
  }
  function sendFarewell(text) {
    if (S.state !== 'FINALE' || C.endingActive) return;
    if (S.channel !== 'squad') { S.channel = 'squad'; S.unread.squad = 0; }
    submitChatText(text);
  }
  function switchTab(tab) {
    if (C.GAME_STATES.indexOf(S.state) < 0) return;
    S.tab = tab; if (tab === 'comms') S.unread[S.channel] = 0;
    UI.applyScreenVisibility(); C.persist(); dirty = true;
  }
  function switchChannel(ch) { if (C.GAME_STATES.indexOf(S.state) < 0) return; S.channel = ch; S.unread[ch] = 0; dirty = true; C.persist(); }

  /* ---------------- 绘制：标题页 ---------------- */
  function primaryStatus() {
    return {
      online: 'ONLINE: ' + ((C.GAME_STATES.indexOf(S.state) >= 0 || S.state === 'ENDING') ? S.online : '0004'),
      ping: 'PING: ' + ((C.GAME_STATES.indexOf(S.state) >= 0 || S.state === 'ENDING') ? S.ping : '18ms'),
      timer: (S.state === 'TITLE' || S.state === 'ENDING') ? '--:--:--' : (S.timerMode === 'countup' ? fmtClock(S.timerSecs || 1, true) : S.timerMode === 'stuck' ? '00:00:01' : S.timerMode === 'counting' ? fmtClock(S.timerSecs, false) : '00:00:00'),
    };
  }
  function fmtClock(sec, plus) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const p = (n) => (n < 10 ? '0' : '') + n;
    return (plus ? '+' : '') + p(h) + ':' + p(m) + ':' + p(s);
  }
  function drawTitle() {
    const W = canvasUI.W, H = canvasUI.H, sT = canvasUI.safe.top, sB = canvasUI.safe.bottom, sL = canvasUI.safe.left, sR = canvasUI.safe.right;
    c.fillStyle = '#0B0D10'; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = 0.62; drawArt('img-21', 0, 0, W, H, 'cover'); c.restore();
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(5,7,10,0.86)'); g.addColorStop(0.45, 'rgba(5,7,10,0.32)'); g.addColorStop(0.8, 'rgba(5,7,10,0.78)'); g.addColorStop(1, 'rgba(5,7,10,0.97)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const cx = (sL + sR) / 2, cw = sR - sL;
    const top = sT + 20;
    const T = SB.title;
    c.save();
    c.shadowColor = 'rgba(62,224,168,0.55)'; c.shadowBlur = 10;
    fitText('ENDLESS', cx, top + 26, Math.min(38, cw * 0.12), cw - 20, 900, '#D6DCE5');
    c.restore();
    fitText('// 永不下线', cx, top + 66, Math.min(28, cw * 0.09), cw - 20, 900, '#3EE0A8');
    fitText(T.subtitle || '', cx, top + 98, 12, cw - 16, 600, '#9fb3c8');
    fitText(T.waiting || '', cx, top + 118, 11, cw - 16, 500, '#6B7785');
    const bw = Math.min(260, cw - 36), bx = cx - bw / 2;
    let by = sB - 210;
    button('start-btn', '[ ' + T.start + ' ]', bx, by, bw, 46, () => { if (C.F) C.F.startNewGame(); }, { primary: true, size: 15 }); by += 56;
    let save = null; try { save = C.readSaveRaw(); } catch (e) {}
    if (save && save.state !== 'ENDING' && save.state !== 'TITLE') {
      button('continue-btn', '[ ' + T.cont + ' ]', bx, by, bw, 42, () => { if (C.F) C.F.continueGame(); }, { size: 14 }); by += 50;
    }
    button('gallery-btn', '[ ' + (SB.galleryButton || '原画设定集') + ' ]', bx, by, bw, 40, () => UI.openGallery(), { size: 13 }); by += 50;
    // 结局槽位
    const endings = C.meta.endings || [];
    fitText('已归档结局 ' + endings.length + '/3' + (endings.length ? ' · ' + endings.join('/') : ''), cx, sB - 26, 11, cw - 20, 600, '#6B7785');
    fitText('> 本地档案 · 全部界面均为游戏内模拟', cx, sB - 8, 10, cw - 20, 500, '#46515e');
  }

  /* ---------------- 绘制：状态栏 / Tab ---------------- */
  function drawStatusBar() {
    const sL = canvasUI.safe.left, sR = canvasUI.safe.right, sT = canvasUI.safe.top;
    const st = primaryStatus();
    c.fillStyle = '#0E1217'; c.fillRect(0, sT - 2, canvasUI.W, 54);
    c.fillStyle = '#232a34'; c.fillRect(0, sT + 52, canvasUI.W, 1);
    const y1 = sT + 14, y2 = sT + 38;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillStyle = '#3EE0A8'; c.font = font(11, 600); c.fillText('● SERVER-00', sL + 10, y1);
    c.fillStyle = S.online === '0005' ? '#E5484D' : S.online === '0000' ? '#6B7785' : '#3EE0A8';
    c.textAlign = 'center'; c.fillText(st.online, (sL + sR) / 2, y1);
    c.fillStyle = String(S.ping).indexOf('-') === 0 ? '#E5484D' : '#6B7785'; c.textAlign = 'right'; c.fillText(st.ping, sR - 10, y1);
    c.textAlign = 'left'; c.font = font(14, 700);
    c.fillStyle = S.timerMode === 'stuck' ? '#E5484D' : S.timerMode === 'countup' ? '#3EE0A8' : '#D6DCE5';
    c.fillText(st.timer, sL + 10, y2);
    const sndW = 86, sndX = sR - 10 - sndW;
    button('sound-toggle', C.meta.sound ? '[ 音效：开 ]' : '[ 音效：关 ]', sndX, y2 - 11, sndW, 22, () => { if (C.F) C.F.toggleSound(); }, { small: true, size: 10.5 });
    if (S.state === 'FINALE') {
      const clW = 64;
      button('force-close', SB.finale.forceCloseLabel || '[× 关闭]', sndX - clW - 6, y2 - 11, clW, 22, () => { if (C.F) C.F.handleForceClose(); }, { small: true, size: 10.5, danger: true });
    }
  }
  function drawTabBar(contentBottom) {
    const sL = canvasUI.safe.left, sR = canvasUI.safe.right, sB = canvasUI.safe.bottom;
    const y = sB - 46, h = 44;
    c.fillStyle = '#0E1217'; c.fillRect(0, y, canvasUI.W, 48);
    c.fillStyle = '#232a34'; c.fillRect(0, y, canvasUI.W, 1);
    const W = (sR - sL) / 3;
    const tabs = [['terminal', '>_ 终端'], ['comms', '● 频道'], ['cache', '▤ 缓存']];
    tabs.forEach((t, i) => {
      const x = sL + i * W; const active = S.tab === t[0];
      c.fillStyle = active ? '#12241d' : 'transparent'; c.fillRect(x + 2, y + 2, W - 4, h - 2);
      if (active) { c.fillStyle = '#3EE0A8'; c.fillRect(x + 8, y, W - 16, 2); }
      fitText(t[1], x + W / 2, y + h / 2, 12, W - 8, active ? 800 : 600, active ? '#3EE0A8' : '#8a97a8');
      addRegion(x, y, W, h, () => switchTab(t[0]));
      if (t[0] === 'comms') {
        const total = (S.unread.squad || 0) + (S.unread.mika || 0) + (S.unread['0x04'] || 0);
        if (total > 0) {
          c.fillStyle = '#E5484D'; c.beginPath(); c.arc(x + W - 18, y + 14, 7, 0, Math.PI * 2); c.fill();
          fitText(String(Math.min(total, 99)), x + W - 18, y + 14.5, 9, 14, 700, '#fff');
        }
      }
    });
  }

  /* ---------------- 绘制：终端 / 频道 / 缓存 ---------------- */
  function terminalImages() {
    if (S.state === 'PROLOGUE') return ['img-01'];
    if (S.state === 'CH1') {
      const list = [S.doorOpen ? 'img-04' : 'img-02'];
      if (!S.doorOpen && S.ch1North >= 3) list.push('img-03');
      if (S.doorOpen) list.push('img-04');
      if (Array.isArray(S.extraMedia)) { if (S.extraMedia.indexOf('img-09') >= 0) list.push('img-09'); if (S.extraMedia.indexOf('img-11') >= 0) list.push('img-11'); }
      return Array.from(new Set(list));
    }
    if (S.state === 'CH2_SAVEPOINT') return ['img-06'];
    if (S.state === 'CH2_LOOP') { const l = ['img-12']; if (Array.isArray(S.extraMedia) && S.extraMedia.indexOf('img-16') >= 0) l.push('img-16'); return l; }
    if (S.state === 'CH3') { const l = []; if (Array.isArray(S.extraMedia) && S.extraMedia.indexOf('img-16') >= 0) l.push('img-16'); l.push('img-17'); return l; }
    if (S.state === 'FINALE') return ['img-17'];
    return [];
  }
  function drawTerminal(top, bottom) {
    const sL = canvasUI.safe.left, sR = canvasUI.safe.right, cw = sR - sL;
    let y = top + 4;
    if (S.state === 'PROLOGUE' && !S.syncDone) {
      c.fillStyle = '#2a1416'; c.fillRect(sL, y, cw, 24);
      c.strokeStyle = '#E5484D'; c.strokeRect(sL + 0.5, y + 0.5, cw - 1, 23);
      fitText(SB.prologue.broadcast, sL + cw / 2, y + 12.5, 11, cw - 8, 600, '#E5484D');
      y += 28;
    }
    const imgs = terminalImages().slice(0, 2);
    if (imgs.length) {
      const imgH = Math.min(132, (bottom - y) * 0.27);
      const gap = 6; const w = (cw - gap * (imgs.length - 1)) / imgs.length;
      imgs.forEach((id, i) => {
        const x = sL + i * (w + gap);
        drawArt(id, x, y, w, imgH, 'cover');
        const info = C.imgInfo(id);
        if (info && info.alt) {
          c.fillStyle = 'rgba(11,13,16,0.72)'; c.fillRect(x, y + imgH - 14, w, 14);
          fitText(info.alt.slice(0, 18), x + 4, y + imgH - 7, 9, w - 8, 500, '#9fb3c8', 'left');
        }
      });
      y += imgH + 6;
    }
    // 底部按钮区高度估算
    const actions = [];
    if (S.state === 'CH1' && !S.doorOpen) { actions.push(['向北走', () => C.F.ch1North()]); actions.push(['查看公告板', () => C.F.doNoticeboard()]); actions.push(['原地等待', () => C.F.doWait()]); if (S.ch1North >= 3) actions.push(['铁门', () => C.openKeypad()]); }
    else if (S.state === 'CH2_SAVEPOINT') { actions.push(['保存进度并退出', () => C.F.handleSavepoint('save')]); actions.push(['离开终端', () => C.F.handleSavepoint('leave')]); }
    else if (S.state === 'CH2_LOOP') { actions.push(['向北走', () => C.F.handleLoopAction('north')]); actions.push(['向东走', () => C.F.handleLoopAction('east')]); actions.push(['向后退', () => C.F.handleBack()]); }
    else if (S.state === 'CH3' && S.zero04Climax) { actions.push(['前往第 0 扇区', () => C.F.handleGoto()]); }
    const chips = [];
    if (S.state === 'PROLOGUE' && !S.syncDone) chips.push(['/sync', () => submitCommand('/sync')]);
    else if (S.state === 'CH3') {
      chips.push(['/inspect Ash', () => submitCommand('/inspect Ash')]);
      chips.push(['/inspect Mika', () => submitCommand('/inspect Mika')]);
      chips.push(['/inspect 0x04', () => submitCommand('/inspect 0x04')]);
      if (S.zero04Climax) chips.push(['/goto 0', () => submitCommand('/goto 0')]);
      if (S.killUnlocked) chips.push(['/kill -9 --all', () => submitCommand('/kill -9 --all')]);
    } else if (S.state === 'FINALE') {
      chips.push(['/logout --swap 0x04', () => submitCommand('/logout --swap 0x04')]);
      chips.push(['/save', () => submitCommand('/save')]);
      chips.push(['/kill -9 --all', () => submitCommand('/kill -9 --all')]);
    }
    const actH = actions.length ? 40 : 0;
    const chipRows = Math.ceil(chips.length / 2);
    const chipH = chips.length ? (chipRows * 30 + 4) : 0;
    const controlsH = actH + chipH + 4;
    // 日志滚动区
    const logTop = y, logBottom = bottom - controlsH;
    const logMaxW = cw - 16;
    c.save();
    c.beginPath(); c.rect(sL, logTop, cw, Math.max(20, logBottom - logTop)); c.clip();
    c.font = font(12, 500);
    const lines = [];
    S.terminalLog.forEach((it) => {
      const color = keyColor(it.kind);
      wrapLines(it.text, logMaxW, 12, 500).forEach((ln, idx) => lines.push({ text: ln, color }));
    });
    const lh = 18;
    const totalH = lines.length * lh + 8;
    const vh = Math.max(20, logBottom - logTop);
    if (uiState.autoBottom.terminal) scroll.terminal = Math.max(0, totalH - vh);
    scroll.terminal = Math.max(0, Math.min(scroll.terminal, Math.max(0, totalH - vh)));
    scrollArea = { key: 'terminal', top: logTop, bottom: logBottom, max: Math.max(0, totalH - vh) };
    const startIdx = Math.max(0, Math.floor(scroll.terminal / lh));
    for (let i = startIdx; i < lines.length; i++) {
      const ly = logTop + 4 + i * lh - scroll.terminal;
      if (ly > logBottom + lh) break;
      if (ly < logTop - lh) continue;
      c.fillStyle = lines[i].color; c.textAlign = 'left'; c.textBaseline = 'top';
      c.font = font(12, 500); c.fillText(lines[i].text, sL + 6, ly);
    }
    c.restore();
    // 动作按钮
    let by = logBottom + 4;
    if (actions.length) {
      const gap = 6; const bw = (cw - gap * (actions.length - 1)) / actions.length;
      actions.forEach((a, i) => {
        const primary = a[0] === '铁门' || a[0] === '保存进度并退出' || a[0] === '前往第 0 扇区';
        button('act-' + i, '[' + a[0] + ']', sL + i * (bw + gap), by, bw, 34, a[1], { size: 12, primary });
      });
      by += 38;
    }
    if (chips.length) {
      const gap = 6; const bw = (cw - gap) / 2;
      chips.forEach((ch, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        button('chip-' + i, '[' + ch[0] + ']', sL + col * (bw + gap), by + row * 30, bw, 26, ch[1], { small: true, size: 11 });
      });
    }
  }
  function drawComms(top, bottom) {
    const sL = canvasUI.safe.left, sR = canvasUI.safe.right, cw = sR - sL;
    const chans = [['squad', '# 小队频道'], ['mika', '@ Mika'], ['0x04', '@ 0x04']];
    const tw = cw / 3; const ty = top + 2;
    chans.forEach((ch, i) => {
      const x = sL + i * tw; const active = S.channel === ch[0];
      c.fillStyle = active ? '#12241d' : '#11161d'; c.fillRect(x + 2, ty, tw - 4, 30);
      c.strokeStyle = active ? '#3EE0A8' : '#232a34'; c.strokeRect(x + 2.5, ty + 0.5, tw - 5, 29);
      fitText(ch[1], x + tw / 2, ty + 15, 12, tw - 8, active ? 800 : 600, active ? '#3EE0A8' : '#9fb3c8');
      addRegion(x, ty, tw, 30, () => switchChannel(ch[0]));
    });
    const quick = [];
    if (S.state === 'PROLOGUE' && !S.firstMsgSent && S.channel === 'squad') quick.push(["我是新来的，这是哪？", () => submitChatText('我是新来的，这是哪？')], ['有人在吗？', () => submitChatText('有人在吗？')], ['永不下线', () => submitChatText('永不下线')]);
    if (S.state === 'FINALE') {
      quick.push([SB.finale.farewellChips[0].text, () => sendFarewell(SB.finale.farewellChips[0].text)]);
      quick.push([SB.finale.farewellChips[1].text, () => sendFarewell(SB.finale.farewellChips[1].text)]);
      quick.push(['辛苦了，可以睡了。', () => sendFarewell('辛苦了，可以睡了。')]);
    }
    const quickH = quick.length ? (quick.length * 32 + 6) : 0;
    const listTop = top + 38, listBottom = bottom - quickH;
    const msgs = S.chats[S.channel] || [];
    c.save(); c.beginPath(); c.rect(sL, listTop, cw, Math.max(20, listBottom - listTop)); c.clip();
    let totalH = 8; const rendered = [];
    const maxBubble = cw - 62;
    msgs.forEach((m) => {
      const from = m.from || 'ash';
      if (from === 'system') {
        const lines = wrapLines(m.text, cw - 16, 11, 500);
        const h = lines.length * 16 + 12;
        rendered.push({ m, type: 'sys', lines, y: totalH, h }); totalH += h + 6;
      } else {
        const lines = wrapLines(m.text, maxBubble, 12, 500);
        const h = 18 + lines.length * 17 + (m.recalled ? 16 : 0) + 8;
        rendered.push({ m, type: 'msg', lines, y: totalH, h }); totalH += h + 6;
      }
    });
    totalH += 4;
    const vh = Math.max(20, listBottom - listTop);
    if (uiState.autoBottom.chat) scroll.chat = Math.max(0, totalH - vh);
    scroll.chat = Math.max(0, Math.min(scroll.chat, Math.max(0, totalH - vh)));
    scrollArea = { key: 'chat', top: listTop, bottom: listBottom, max: Math.max(0, totalH - vh) };
    rendered.forEach((r) => {
      const y = listTop + r.y - scroll.chat;
      if (y > listBottom || y + r.h < listTop - 20) return;
      const m = r.m;
      if (r.type === 'sys') {
        c.fillStyle = 'rgba(62,224,168,0.08)'; c.fillRect(sL + 6, y, cw - 12, r.h - 4);
        c.fillStyle = '#3EE0A8'; c.font = font(11, 500); c.textAlign = 'center'; c.textBaseline = 'top';
        r.lines.forEach((ln, i) => c.fillText(ln, sL + cw / 2, y + 5 + i * 16));
        return;
      }
      const names = { ash: 'Ash', mika: 'Mika', '0x04': '0x04', you: '你' };
      const cols = { ash: '#7ea6d8', mika: '#d88aa0', '0x04': '#3EE0A8', you: '#3EE0A8' };
      const col = cols[m.from] || '#9fb3c8';
      c.fillStyle = col; c.beginPath(); c.arc(sL + 16, y + 12, 11, 0, Math.PI * 2); c.fill();
      fitText((names[m.from] || m.from).slice(0, 1), sL + 16, y + 12.5, 11, 20, 800, '#0B0D10');
      c.textAlign = 'left'; c.textBaseline = 'top'; c.font = font(11, 700); c.fillStyle = col;
      c.fillText((names[m.from] || m.from) + ' [' + (m.ts || '') + ']', sL + 34, y + 1);
      const bx = sL + 34, by = y + 17;
      rr(bx, by, maxBubble + 10, r.lines.length * 17 + 10, 6);
      c.fillStyle = m.recalled ? '#1f1517' : 'rgba(20,24,30,0.9)'; c.fill();
      c.strokeStyle = 'rgba(44,54,67,0.8)'; c.lineWidth = 1; c.stroke();
      c.font = font(12, 500); c.fillStyle = m.recalled ? '#8a6d70' : '#D6DCE5';
      r.lines.forEach((ln, i) => c.fillText(ln, bx + 6, by + 5 + i * 17));
      if (m.recalled) { c.fillStyle = '#E5484D'; c.font = font(10, 500); c.fillText(SB.ch1.mikaDM.recallNote || '消息已撤回', bx + 4, by + 6 + r.lines.length * 17); }
    });
    c.restore();
    if (quick.length) {
      let qy = listBottom + 4; const gap = 5;
      const bw = (cw - gap * (quick.length - 1)) / quick.length;
      quick.forEach((q, i) => button('quick-' + i, q[0], sL + i * (bw + gap), qy, bw, 30, q[1], { small: true, size: 10.5 }));
    }
  }
  function drawCache(top, bottom) {
    const sL = canvasUI.safe.left, sR = canvasUI.safe.right, cw = sR - sL;
    const docs = S.cacheDocs.slice().sort((a, b) => (SB.docs[a].order || 99) - (SB.docs[b].order || 99));
    const rowH = 46;
    const totalH = Math.max(1, docs.length) * (rowH + 6) + 8;
    const vh = bottom - top;
    scroll.cache = Math.max(0, Math.min(scroll.cache, Math.max(0, totalH - vh)));
    scrollArea = { key: 'cache', top, bottom, max: Math.max(0, totalH - vh) };
    c.save(); c.beginPath(); c.rect(sL, top, cw, vh); c.clip();
    if (!docs.length) fitText(SB.common.emptyCache || '缓存为空', sL + cw / 2, top + 40, 12, cw - 20, 500, '#6B7785');
    let lastGm = false;
    docs.forEach((id, i) => {
      const d = SB.docs[id]; if (!d) return;
      const y = top + 4 + i * (rowH + 6) - scroll.cache;
      if (y > bottom || y + rowH < top - 10) return;
      const gm = d.group === 'gm';
      rr(sL, y, cw, rowH, 8); c.fillStyle = gm ? '#1d1414' : '#141a22'; c.fill();
      c.strokeStyle = gm ? '#5a2a2d' : '#2c3643'; c.lineWidth = 1; c.stroke();
      const isNew = S.cacheRead.indexOf(id) < 0;
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillStyle = gm && isNew ? '#E5484D' : '#D6DCE5'; c.font = font(13, 700);
      c.fillText((gm ? '[GM] ' : '') + d.title, sL + 10, y + 16);
      c.fillStyle = '#6B7785'; c.font = font(10, 500);
      c.fillText(d.cat + ' · ' + id, sL + 10, y + 33);
      c.fillStyle = isNew ? '#3EE0A8' : '#47525f'; c.font = font(10, 700); c.textAlign = 'right';
      c.fillText(isNew ? 'NEW' : 'CACHE', sR - 10, y + 16);
      addRegion(sL, y, cw, rowH, () => C.openDoc(id));
    });
    c.restore();
  }

  /* ---------------- 绘制：文档 ---------------- */
  function drawDoc() {
    const id = uiState.docId; if (!id) return;
    const d = SB.docs[id]; if (!d) { C.closeDoc(); return; }
    const sL = canvasUI.safe.left, sR = canvasUI.safe.right, sT = canvasUI.safe.top, sB = canvasUI.safe.bottom;
    const W = canvasUI.W, H = canvasUI.H;
    c.fillStyle = '#080a0d'; c.fillRect(0, 0, W, H);
    // 头部
    const headH = 44 + sT;
    c.fillStyle = '#10141a'; c.fillRect(0, 0, W, headH);
    c.fillStyle = '#232a34'; c.fillRect(0, headH - 1, W, 1);
    fitText('[CACHE / ' + d.cat + ']', sL + 8, headH - 18, 11, W - 110, 600, '#3EE0A8', 'left');
    const closeW = 66;
    button('doc-close', '[ 关闭 ]', sR - closeW, headH - 32, closeW, 26, () => C.closeDoc(), { small: true, size: 11 });
    // 内容
    const top = headH + 8, bottom = sB - 6;
    const cw = sR - sL;
    const vars = { userFirstMsg: S.userFirstMsg || '……' };
    // 预排版为行，支持滚动
    const blocks = [];
    blocks.push({ t: 'h', text: d.title, size: 17, color: '#D6DCEE' });
    let metaText = 'DOCUMENT // ' + String(id).toUpperCase() + ' · ' + d.cat;
    if (d.dossier) metaText = 'DOCUMENT // ' + d.dossier.code + ' · ' + d.dossier.date;
    blocks.push({ t: 'meta', text: metaText });
    if (d.headImg) blocks.push({ t: 'img', id: d.headImg.id });
    if (d.dossier) {
      blocks.push({ t: 'img', id: d.dossier.charId });
    }
    if (d.lead) blocks.push({ t: 'lead', text: C.replaceVars(d.lead, vars) });
    if (d.special === 'floor-plan') {
      blocks.push({ t: 'img', id: 'img-07' });
      blocks.push({ t: 'floor' });
    } else if (d.dynamic === 'inspect-report') {
      ['ash', 'mika', '0x04'].forEach((k) => { if (S.inspected && S.inspected[k]) (SB.ch3.inspect[k] || []).forEach((ln) => blocks.push({ t: 'pre', text: ln })); });
      const missing = ['ash', 'mika', '0x04'].filter((k) => !(S.inspected && S.inspected[k]));
      if (missing.length) blocks.push({ t: 'muted', text: '尚未检查：' + missing.join(' / ') });
    } else {
      if (d.entries) d.entries.forEach((e) => blocks.push({ t: 'pre', text: '[' + e.id + '] 用户 [Mika] 原始发包被拦截：\n  -> 原文："' + e.original + '"\n  -> 替换："' + e.replaced + '"' }));
      (d.blocks || []).forEach((b) => { blocks.push({ t: b.t === 'pre' ? 'pre' : b.t === 'muted' ? 'muted' : 'p', text: C.replaceVars(b.text, vars) }); });
      if (d.extraImg) {
        blocks.push({ t: 'img', id: d.extraImg.id });
        if (d.extraImg.lead2) blocks.push({ t: 'lead', text: d.extraImg.lead2 });
      }
    }
    // 高度估算（简化：与绘制一致）
    let totalH = 8;
    const laid = [];
    blocks.forEach((b) => {
      if (b.t === 'h') { const lines = wrapLines(b.text, cw, 17, 800); b.lines = lines; b.h = lines.length * 24 + 6; }
      else if (b.t === 'meta') { b.h = 22; }
      else if (b.t === 'img') { b.h = 128 + 12; }
      else if (b.t === 'lead') { b.lines = wrapLines(b.text, cw - 8, 12, 600); b.h = b.lines.length * 18 + 12; }
      else if (b.t === 'floor') { b.h = 74; }
      else if (b.t === 'pre') { b.lines = wrapLines(b.text, cw - 12, 11, 500); b.h = b.lines.length * 16 + 16; }
      else { b.lines = wrapLines(b.text, cw - 4, 12, 500); b.h = b.lines.length * 18 + 8; }
      b.y = totalH; totalH += b.h; laid.push(b);
    });
    totalH += 12;
    const vh = bottom - top;
    uiState.docScroll = Math.max(0, Math.min(uiState.docScroll, Math.max(0, totalH - vh)));
    scrollArea = { key: 'doc', top, bottom, max: Math.max(0, totalH - vh), set: (v) => { uiState.docScroll = v; }, get: () => uiState.docScroll };
    c.save(); c.beginPath(); c.rect(sL, top, cw, vh); c.clip();
    laid.forEach((b) => {
      const y = top + b.y - uiState.docScroll;
      if (y > bottom + 20 || y + b.h < top - 20) return;
      if (b.t === 'h') { c.fillStyle = '#D6DCE5'; c.font = font(17, 800); c.textAlign = 'left'; c.textBaseline = 'top'; b.lines.forEach((ln, i) => c.fillText(ln, sL + 2, y + i * 24)); }
      else if (b.t === 'meta') { c.fillStyle = '#5d6a79'; c.font = font(10, 500); c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(b.text, sL + 2, y + 2); }
      else if (b.t === 'img') { drawArt(b.id, sL + 2, y + 2, cw - 4, 118, 'cover'); }
      else if (b.t === 'lead') { c.fillStyle = '#b7c2cf'; c.font = font(12, 600); c.textAlign = 'left'; c.textBaseline = 'top'; b.lines.forEach((ln, i) => c.fillText(ln, sL + 4, y + 2 + i * 18)); }
      else if (b.t === 'floor') {
        const unlocked = !!S.killUnlocked;
        c.fillStyle = unlocked ? '#12241d' : '#141a22'; c.fillRect(sL + 2, y + 2, cw - 4, 38);
        fitText(unlocked ? '/kill -9 --all 已解锁' : '擦除烧焦平面图遮罩以解锁断电口令', sL + cw / 2, y + 12, 11, cw - 16, 600, unlocked ? '#3EE0A8' : '#D8A657');
        button('scratch-clear', unlocked ? '[ 已全部擦除 ]' : '[ 一键擦除 ]', sL + cw / 2 - 70, y + 42, 140, 28, () => { C.revealScratch(); }, { small: true, primary: !unlocked, size: 11 });
      } else if (b.t === 'pre') {
        c.fillStyle = d.group === 'gm' ? '#2a1416' : '#11161d'; c.fillRect(sL + 2, y + 2, cw - 4, b.h - 6);
        c.fillStyle = d.group === 'gm' ? '#f0b4b6' : '#c7d0dc'; c.font = font(11, 500); c.textAlign = 'left'; c.textBaseline = 'top';
        b.lines.forEach((ln, i) => c.fillText(ln, sL + 7, y + 7 + i * 16));
      } else if (b.t === 'muted') { c.fillStyle = '#6B7785'; c.font = font(11, 500); c.textAlign = 'left'; c.textBaseline = 'top'; b.lines.forEach((ln, i) => c.fillText(ln, sL + 2, y + 2 + i * 16)); }
      else { c.fillStyle = '#b7c2cf'; c.font = font(12, 500); c.textAlign = 'left'; c.textBaseline = 'top'; b.lines.forEach((ln, i) => c.fillText(ln, sL + 2, y + 2 + i * 18)); }
    });
    c.restore();
  }

  /* ---------------- 绘制：弹层 ---------------- */
  function drawKeypad() {
    const W = canvasUI.W, H = canvasUI.H;
    c.fillStyle = 'rgba(2,3,5,0.82)'; c.fillRect(0, 0, W, H);
    const cw = Math.min(300, W - 44), ch = 380;
    const x = (W - cw) / 2, y = (H - ch) / 2;
    rr(x, y, cw, ch, 12); c.fillStyle = '#11151b'; c.fill(); c.strokeStyle = 'rgba(62,224,168,0.4)'; c.lineWidth = 1; c.stroke();
    fitText('铁门 · 3__', x + cw / 2, y + 24, 14, cw - 60, 700, '#D6DCE5');
    button('keypad-close', '✕', x + cw - 40, y + 10, 28, 26, () => C.closeKeypad(), { small: true, size: 13 });
    fitText(uiState.keypadEntry || SB.ch1.keypad.empty || '—', x + cw / 2, y + 66, 26, cw - 40, 700, '#3EE0A8');
    fitText(uiState.keypadErr || '', x + cw / 2, y + 94, 11, cw - 30, 600, '#E5484D');
    const padX = x + 20, padY = y + 112, gap = 8;
    const bw = (cw - 40 - gap * 2) / 3, bh = 52;
    const keys = ['1','2','3','4','5','6','7','8','9','清空','0','确认'];
    keys.forEach((k, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const bx = padX + col * (bw + gap), by = padY + row * (bh + gap);
      const isOk = k === '确认', isClr = k === '清空';
      button('key-' + k, k, bx, by, bw, bh, () => isOk ? C.keypadOk() : isClr ? C.keypadClear() : C.keypadKey(k), { primary: isOk, danger: isClr, size: 17 });
    });
  }
  function drawPopup() {
    const W = canvasUI.W, H = canvasUI.H;
    c.fillStyle = 'rgba(2,3,5,0.88)'; c.fillRect(0, 0, W, H);
    const cw = Math.min(320, W - 36), ch = 240; const x = (W - cw) / 2, y = (H - ch) / 2;
    rr(x, y, cw, ch, 6); c.fillStyle = '#10141a'; c.fill(); c.strokeStyle = '#3a4552'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#141a22'; c.fillRect(x + 2, y + 2, cw - 4, 22);
    fitText('ENDLESS 客户端 · 游戏内模拟界面', x + cw / 2, y + 13, 10, cw - 12, 600, '#D8A657');
    fitText('[ENDLESS 客户端请求]', x + cw / 2, y + 48, 15, cw - 24, 700, '#D6DCE5');
    fitText('程序正在尝试读取你的"本地操作记忆"', x + cw / 2, y + 82, 12, cw - 28, 500, '#b7c2cf');
    fitText('（游戏内模拟界面，不会访问真实系统权限）', x + cw / 2, y + 108, 10.5, cw - 28, 500, '#6B7785');
    const bw = (cw - 36) / 2;
    button('popup-deny', '[拒绝]', x + 12, y + ch - 58, bw, 42, () => C.resolvePopup('deny'), { size: 13, danger: true });
    button('popup-allow', '[允许]', x + 24 + bw, y + ch - 58, bw, 42, () => C.resolvePopup('allow'), { size: 13, primary: true });
  }
  function drawGallery() {
    const W = canvasUI.W, H = canvasUI.H, sL = canvasUI.safe.left, sR = canvasUI.safe.right, sT = canvasUI.safe.top, sB = canvasUI.safe.bottom;
    c.fillStyle = '#0B0D10'; c.fillRect(0, 0, W, H);
    const headH = 50 + sT;
    c.fillStyle = '#10141a'; c.fillRect(0, 0, W, headH); c.fillStyle = '#232a34'; c.fillRect(0, headH - 1, W, 1);
    fitText('原画设定集 · 26 张原画', sL + 8, headH - 20, 14, W - 100, 700, '#3EE0A8', 'left');
    button('gallery-close', '[ 关闭 ]', sR - 68, headH - 34, 64, 26, () => UI.closeGallery(), { small: true, size: 11 });
    if (uiState.galleryPreview) {
      const e = UI.galleryEntries().find((x) => x.id === uiState.galleryPreview);
      if (e) {
        c.fillStyle = 'rgba(2,3,5,0.96)'; c.fillRect(0, 0, W, H);
        drawArt(e.id, sL + 8, sT + 56, sR - sL - 16, Math.min(H * 0.5, 360), 'contain');
        fitText(e.title, (sL + sR) / 2, sT + 440, 16, sR - sL - 20, 700, '#D6DCE5');
        const caps = wrapLines(e.caption || '', sR - sL - 28, 12, 500);
        caps.slice(0, 6).forEach((ln, i) => fitText(ln, (sL + sR) / 2, sT + 468 + i * 18, 12, sR - sL - 20, 500, '#9fb3c8'));
        button('gallery-preview-close', '[ 关闭预览 ]', (sL + sR) / 2 - 60, sB - 54, 120, 38, () => UI.closeGalleryPreview(), { size: 12 });
        return;
      }
    }
    const entries = UI.galleryEntries();
    const cols = 2, gap = 8, cw = (sR - sL - gap) / 2;
    const itemH = 128;
    const totalH = Math.ceil(entries.length / cols) * (itemH + gap) + 10;
    const top = headH + 6, bottom = sB - 4, vh = bottom - top;
    uiState.galleryScroll = Math.max(0, Math.min(uiState.galleryScroll, Math.max(0, totalH - vh)));
    scrollArea = { key: 'gallery', top, bottom, max: Math.max(0, totalH - vh), set: (v) => { uiState.galleryScroll = v; }, get: () => uiState.galleryScroll };
    c.save(); c.beginPath(); c.rect(sL, top, sR - sL, vh); c.clip();
    entries.forEach((e, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = sL + col * (cw + gap), y = top + row * (itemH + gap) - uiState.galleryScroll;
      if (y > bottom || y + itemH < top - 10) return;
      rr(x, y, cw, itemH, 8); c.fillStyle = '#141a22'; c.fill(); c.strokeStyle = '#232a34'; c.stroke();
      drawArt(e.id, x + 4, y + 4, cw - 8, 86, 'cover');
      fitText(e.title, x + cw / 2, y + 104, 11, cw - 10, 600, '#D6DCE5');
      addRegion(x, y, cw, itemH, () => UI.openGalleryPreview(e.id));
    });
    c.restore();
  }
  function drawEnding() {
    const W = canvasUI.W, H = canvasUI.H, sL = canvasUI.safe.left, sR = canvasUI.safe.right, sT = canvasUI.safe.top, sB = canvasUI.safe.bottom;
    const letter = S.ending || uiState.endingLetter || 'A';
    const E = SB.endings[letter] || SB.endings.A;
    c.fillStyle = '#07090c'; c.fillRect(0, 0, W, H);
    const artId = E.art && E.art.id;
    if (artId) { c.save(); c.globalAlpha = 0.82; drawArt(artId, 0, sT + 10, W, H * 0.44, 'cover'); c.restore(); }
    const g = c.createLinearGradient(0, sT, 0, H * 0.55);
    g.addColorStop(0, 'rgba(7,9,12,0.45)'); g.addColorStop(1, 'rgba(7,9,12,1)');
    c.fillStyle = g; c.fillRect(0, sT, W, H * 0.46);
    const cx = (sL + sR) / 2, cw = sR - sL;
    let y = sT + 20;
    fitText('ENDLESS // 永不下线', cx, y + 10, 13, cw - 20, 700, '#6B7785'); y += 44;
    if (letter === 'A') {
      fitText('离线', cx, y + 16, 34, cw - 20, 900, '#D6DCE5'); y += 48;
      (E.lines || []).forEach((ln) => { fitText(ln, cx, y + 10, 13, cw - 20, 600, '#3EE0A8'); y += 24; });
      fitText('替身登出', cx, y + 18, 20, cw - 20, 800, '#D6DCE5'); y += 44;
      fitText('你推开那扇门，留下另一个自己。', cx, y + 8, 12, cw - 20, 500, '#9fb3c8'); y += 26;
      (E.quote || '').split('\n').forEach((ln) => { const t = ln.replace('{lastMsg}', S.userFirstMsg || S.lastUserMsg || '……'); fitText(t, cx, y + 8, 12, cw - 20, 500, '#b7c2cf'); y += 22; });
      fitText(E.foot || '', cx, y + 10, 11, cw - 20, 500, '#6B7785');
    } else if (letter === 'B') {
      fitText(E.title || '永久维护', cx, y + 16, 30, cw - 20, 900, '#D8A657'); y += 46;
      fitText(E.main || '', cx, y + 12, 13, cw - 20, 600, '#D6DCE5'); y += 34;
      (E.sub || []).forEach((ln) => { fitText(ln, cx, y + 8, 11, cw - 20, 500, '#9fb3c8'); y += 20; });
      y += 10;
      fitText((E.mikaName || 'Mika') + '：', cx, y + 8, 11, cw - 20, 700, '#d88aa0'); y += 22;
      wrapLines(E.mikaLine || '', cw - 30, 12, 500).forEach((ln) => { fitText(ln, cx, y + 8, 12, cw - 20, 500, '#D6DCE5'); y += 18; });
    } else {
      const lines = (E.termLines || []);
      lines.slice(0, 6).forEach((ln) => { fitText(ln, cx, y + 8, 11, cw - 20, 500, '#6B7785'); y += 18; });
      (E.chat || []).forEach((m) => {
        const nm = { ash: 'Ash', mika: 'Mika', '0x04': '0x04' }[m.from] || m.from;
        fitText(nm + '：' + m.text, cx, y + 10, 12, cw - 20, 500, '#b7c2cf'); y += 22;
      });
      y += 8;
      (E.final || []).forEach((ln, i) => { fitText(ln, cx, y + 12, i === 0 ? 20 : 13, cw - 20, i === 0 ? 900 : 600, i === 0 ? '#D6DCE5' : '#3EE0A8'); y += i === 0 ? 32 : 22; });
    }
    const bw = Math.min(250, cw - 30), bx = cx - bw / 2;
    button('ending-restart', '[ ' + (E.restart || '重新开始') + ' ]', bx, sB - 108, bw, 44, () => { if (C.F) C.F.restartSameArchive(); }, { primary: true, size: 14 });
    button('ending-home', '[ ' + (E.home || '返回标题') + ' ]', bx, sB - 58, bw, 42, () => { if (C.F) C.F.goTitle(); }, { size: 13 });
  }

  /* ---------------- 主绘制 ---------------- */
  function draw(dt) {
    regions.length = 0; scrollArea = null;
    const W = canvasUI.W, H = canvasUI.H;
    c.setTransform(canvasUI.dpr, 0, 0, canvasUI.dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    if (!C || !SB || !S) return;
    now += dt;
    // 标题页
    if (S.state === 'TITLE' && !uiState.galleryOpen) {
      drawTitle();
      drawToast(); return;
    }
    if (S.state === 'ENDING' && !uiState.galleryOpen) {
      drawEnding(); drawToast(); return;
    }
    if (C.GAME_STATES.indexOf(S.state) >= 0) {
      drawStatusBar();
      const contentTop = canvasUI.safe.top + 58;
      const contentBottom = canvasUI.safe.bottom - 52;
      if (S.tab === 'terminal') drawTerminal(contentTop, contentBottom);
      else if (S.tab === 'comms') drawComms(contentTop, contentBottom);
      else drawCache(contentTop, contentBottom);
      drawTabBar(contentBottom);
      if (uiState.docId) drawDoc();
      if (uiState.keypadOpen) drawKeypad();
      if (uiState.popupOpen) drawPopup();
    }
    if (uiState.galleryOpen) drawGallery();
    if (uiState.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + (uiState.flash * 0.5) + ')'; c.fillRect(0, 0, W, H); uiState.flash = Math.max(0, uiState.flash - dt); }
    if (uiState.blackoutUntil > now) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, (uiState.blackoutUntil - now) * 1.4) + ')'; c.fillRect(0, 0, W, H); }
    drawToast();
  }
  function drawToast() {
    if (!uiState.toast.text || uiState.toast.until < now) return;
    const W = canvasUI.W, sB = canvasUI.safe.bottom;
    const tw = Math.min(W - 40, measure(uiState.toast.text, 12, 600) + 32);
    rr((W - tw) / 2, sB - 140, tw, 34, 8); c.fillStyle = 'rgba(14,18,23,0.94)'; c.fill(); c.strokeStyle = '#2c3643'; c.stroke();
    fitText(uiState.toast.text, W / 2, sB - 123, 12, tw - 16, 600, '#D6DCE5');
  }

  /* ---------------- 输入 ---------------- */
  function pointerDown(x, y) {
    drag = { x0: x, y0: y, scroll0: null, key: null, moved: false };
    if (scrollArea && x >= canvasUI.safe.left - 6 && x <= canvasUI.safe.right + 6 && y >= scrollArea.top && y <= scrollArea.bottom) {
      drag.key = scrollArea.key;
      drag.scroll0 = scrollArea.get ? scrollArea.get() : (scroll[scrollArea.key] || 0);
    }
  }
  function pointerMove(x, y) {
    if (!drag) return;
    const dx = x - drag.x0, dy = y - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) > 8) drag.moved = true;
    if (drag.moved && drag.key) {
      const v = Math.max(0, Math.min(scrollArea ? scrollArea.max : 99999, drag.scroll0 - dy));
      if (scrollArea && scrollArea.set) scrollArea.set(v); else scroll[drag.key] = v;
      if (drag.key === 'terminal') uiState.autoBottom.terminal = false;
      if (drag.key === 'chat') uiState.autoBottom.chat = false;
      dirty = true;
    }
  }
  function pointerUp(x, y) {
    const d = drag; drag = null;
    if (!d || d.moved) return;
    // 从后往前命中（弹层后加入 regions，优先）
    for (let i = regions.length - 1; i >= 0; i--) {
      const r = regions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { try { r.fn(); } catch (e) { console.warn('[endless tap]', e); } return; }
    }
  }
  function pointerCancel() { drag = null; }

  return { UI, draw, pointerDown, pointerMove, pointerUp, pointerCancel, state: uiState, getImage: getImg, redraw: () => { dirty = true; } };
}
