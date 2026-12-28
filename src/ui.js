/* 《ENDLESS // 永不下线》UI 渲染层：状态栏、标题、终端、频道、缓存、结局 */
(function () {
  'use strict';
  var C = window.ENDLESS_CORE;
  var SB = C.SB;
  var S = C.S; // 状态对象引用（就地重置，不替换引用）

  var $ = C.$;
  var tid = C.tid;
  var pad2 = C.pad2;

  /* ---------------- DOM 引用 ---------------- */
  var startScreen = tid('start-screen');
  var panelTerminal = $('#panel-terminal');
  var panelComms = $('#panel-comms');
  var panelCache = $('#panel-cache');
  var tabbar = $('#tabbar');
  var terminalMedia = $('#terminal-media');
  var terminalScreen = tid('terminal-screen');
  var terminalScroll = $('#terminal-scroll');
  var actionBar = $('#action-bar');
  var chipBar = $('#chip-bar');
  var broadcastEl = $('#broadcast');
  var terminalInput = tid('terminal-input');
  var chatInput = tid('chat-input');
  var chatList = tid('chat-list');
  var chatForm = $('#chat-form');
  var cacheView = tid('cache-view');
  var statusOnline = tid('status-online');
  var statusPing = tid('status-ping');
  var statusTimer = tid('status-timer');
  var soundBtn = tid('sound-toggle');
  var forceCloseBtn = tid('force-close');
  var commsBadge = tid('comms-badge');
  var unreadMika = $('#unread-mika');
  var unreadZero = $('#unread-0x04');
  var farewellBar = $('#farewell-bar');
  var docViewer = tid('doc-viewer');
  var docBody = $('#doc-body');
  var docHeadCat = $('#doc-head-cat');
  var keypadEl = tid('keypad');
  var keypadDisplay = tid('keypad-display');
  var keypadError = $('#keypad-error');
  var fakePopup = tid('fake-popup');
  var zoomOverlay = $('#zoom-overlay');
  var zoomImg = $('#zoom-img');
  var zoomCloseBtn = $('#zoom-close-btn');
  var endingScreen = tid('ending-screen');
  var screenFlash = $('#screen-flash');
  var toastEl = tid('toast');
  var scanlines = $('.scanlines');
  var galleryOverlay = tid('gallery-overlay');
  var galleryList = $('#gallery-list');
  var galleryPreview = tid('gallery-preview');
  var galleryPreviewImg = tid('gallery-preview-img');
  var galleryPreviewTitle = $('#gallery-preview-title');
  var galleryPreviewCaption = $('#gallery-preview-caption');

  /* ---------------- 小工具 ---------------- */
  function mk(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function mkTest(tag, cls, testid, text) {
    var e = mk(tag, cls, text);
    if (testid) e.setAttribute('data-testid', testid);
    return e;
  }
  function mkBtn(cls, testid, text) {
    var b = mk('button', cls, text);
    b.type = 'button';
    if (testid) b.setAttribute('data-testid', testid);
    return b;
  }
  var toastTimer = null;
  function showToast(text, ms) {
    try {
      toastEl.textContent = text;
      toastEl.hidden = false;
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.hidden = true; }, ms || 1800);
    } catch (e) {}
  }
  function flashScreen() {
    try {
      screenFlash.classList.remove('is-on');
      void screenFlash.offsetWidth;
      screenFlash.classList.add('is-on');
      setTimeout(function () { screenFlash.classList.remove('is-on'); }, 320);
    } catch (e) {}
  }
  function blackoutOn() { try { screenFlash.classList.add('is-black'); } catch (e) {} }
  function blackoutOff() { try { screenFlash.classList.remove('is-black'); } catch (e) {} }

  /* ---------------- 打字机 ---------------- */
  var typer = { queue: [], timer: null, current: null };
  var logsLive = false;
  function cancelTyper() {
    if (typer.timer) { clearTimeout(typer.timer); typer.timer = null; }
    if (typer.current) {
      try { typer.current.line.textContent = typer.current.text; } catch (e) {}
      typer.current = null;
    }
    typer.queue = [];
  }
  function flushTyper() {
    if (typer.timer) { clearTimeout(typer.timer); typer.timer = null; }
    if (typer.current) {
      try { typer.current.line.textContent = typer.current.text; } catch (e) {}
      typer.current = null;
    }
    while (typer.queue.length) {
      var q = typer.queue.shift();
      try { q.line.textContent = q.text; } catch (e) {}
    }
  }
  function pumpTyper() {
    if (typer.timer || typer.current) return;
    if (!typer.queue.length) return;
    var next = typer.queue.shift();
    if (C.isFast() || C.prefersReducedMotion()) {
      next.line.textContent = next.text;
      pumpTyper();
      return;
    }
    typer.current = { line: next.line, text: next.text, i: 0 };
    var step = function () {
      if (!typer.current) { typer.timer = null; return; }
      typer.current.i += 1;
      typer.current.line.textContent = typer.current.text.slice(0, typer.current.i);
      if (typer.current.i >= typer.current.text.length) {
        typer.current = null;
        typer.timer = null;
        pumpTyper();
        return;
      }
      typer.timer = setTimeout(step, 8);
    };
    step();
  }
  function appendLogDom(item, instant) {
    var line = document.createElement('div');
    line.className = 'log-line';
    line.setAttribute('data-kind', item.kind || 'text');
    terminalScreen.appendChild(line);
    if (instant || C.isFast() || C.prefersReducedMotion()) {
      line.textContent = item.text;
    } else {
      line.textContent = '';
      typer.queue.push({ line: line, text: item.text });
      pumpTyper();
      if (item.kind === 'sys' || item.kind === 'ok') C.AudioSys.tick();
    }
    scrollTerminalBottom();
    return line;
  }
  function scrollTerminalBottom() {
    try { terminalScroll.scrollTop = terminalScroll.scrollHeight; } catch (e) {}
  }
  function addLog(kind, text, opts) {
    var item = { kind: kind || 'text', text: String(text == null ? '' : text) };
    S.terminalLog.push(item);
    if (logsLive) appendLogDom(item, opts && opts.instant);
    return item;
  }
  function addLogs(items, opts) {
    var out = [];
    (items || []).forEach(function (it) {
      if (typeof it === 'string') out.push(addLog('text', it, opts));
      else out.push(addLog(it.kind || 'text', it.text, opts));
    });
    return out;
  }
  function renderLogsAll() {
    cancelTyper();
    terminalScreen.innerHTML = '';
    S.terminalLog.forEach(function (it) { appendLogDom(it, true); });
    logsLive = true;
    scrollTerminalBottom();
  }
  function clearLogsNow(items) {
    cancelTyper();
    S.terminalLog = [];
    terminalScreen.innerHTML = '';
    logsLive = true;
    if (items && items.length) addLogs(items);
  }

  /* ---------------- 计时器显示 ---------------- */
  function fmtClock(sec, plus) {
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (plus ? '+' : '') + pad2(h) + ':' + pad2(m) + ':' + pad2(s);
  }
  function timerText() {
    if (S.state === 'TITLE' || S.state === 'ENDING') return '--:--:--';
    if (S.timerMode === 'countup') return fmtClock(S.timerSecs || 1, true);
    if (S.timerMode === 'stuck') return '00:00:01';
    if (S.timerMode === 'counting') return fmtClock(S.timerSecs, false);
    return '00:00:00';
  }
  function updateStatus() {
    var inGame = C.GAME_STATES.indexOf(S.state) >= 0;
    statusOnline.textContent = 'ONLINE: ' + (inGame || S.state === 'ENDING' ? S.online : '0004');
    statusOnline.classList.toggle('is-red', S.online === '0005' && inGame);
    statusOnline.classList.toggle('is-zero', S.online === '0000');
    statusPing.textContent = 'PING: ' + (inGame || S.state === 'ENDING' ? S.ping : '18ms');
    statusPing.classList.toggle('is-neg', String(S.ping).indexOf('-') === 0);
    statusTimer.textContent = timerText();
    statusTimer.classList.toggle('is-stuck', S.timerMode === 'stuck' && inGame);
    statusTimer.classList.toggle('is-countup', S.timerMode === 'countup' && inGame);
    soundBtn.textContent = C.meta.sound ? '[ 音效：开 ]' : '[ 音效：关 ]';
    soundBtn.classList.toggle('is-off', !C.meta.sound);
    forceCloseBtn.hidden = !(S.state === 'FINALE');
    if (S.state === 'FINALE') forceCloseBtn.textContent = SB.finale.forceCloseLabel;
  }
  function applyScreenVisibility() {
    var inTitle = S.state === 'TITLE';
    var inGame = C.GAME_STATES.indexOf(S.state) >= 0;
    startScreen.hidden = !inTitle;
    panelTerminal.hidden = !(inGame && S.tab === 'terminal');
    panelComms.hidden = !(inGame && S.tab === 'comms');
    panelCache.hidden = !(inGame && S.tab === 'cache');
    tabbar.hidden = !inGame;
    if (!inTitle) { startScreen.innerHTML = ''; }
  }
  function updateBadges() {
    var total = (S.unread.squad || 0) + (S.unread.mika || 0) + (S.unread['0x04'] || 0);
    if (commsBadge) {
      commsBadge.hidden = !(total > 0);
      commsBadge.textContent = total > 99 ? '99+' : String(total);
    }
    if (unreadMika) {
      unreadMika.hidden = !(S.unread.mika > 0);
      unreadMika.textContent = String(S.unread.mika || 0);
    }
    if (unreadZero) {
      unreadZero.hidden = !(S.unread['0x04'] > 0);
      unreadZero.textContent = String(S.unread['0x04'] || 0);
    }
  }
  function renderTabsState() {
    var tabs = [['terminal', tid('tab-terminal')], ['comms', tid('tab-comms')], ['cache', tid('tab-cache')]];
    tabs.forEach(function (pair) {
      var key = pair[0], btn = pair[1];
      if (!btn) return;
      var active = S.tab === key && C.GAME_STATES.indexOf(S.state) >= 0;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    updateBadges();
  }
  function updateChatPlaceholder() {
    if (!chatInput) return;
    var ph;
    if (S.state === 'PROLOGUE' && !S.firstMsgSent && S.channel === 'squad') ph = SB.prologue.firstMsgPlaceholderSquad;
    else ph = SB.common.chatPlaceholders[S.channel] || '发送消息…';
    chatInput.placeholder = ph;
  }

  /* ---------------- 标题页 ---------------- */
  function renderTitle() {
    if (S.state !== 'TITLE') { startScreen.innerHTML = ''; return; }
    var endings = C.meta.endings.slice();
    var saveObj = C.PARAM_FRESH ? null : C.readSaveRaw();
    var canContinue = !!(saveObj && saveObj.state !== 'ENDING' && saveObj.state !== 'TITLE');
    var T = SB.title;
    var slotsHtml = ['A', 'B', 'C'].map(function (k) {
      var on = endings.indexOf(k) >= 0;
      var slot = T.slots[k];
      return '<div class="ending-slot" data-testid="ending-slot-' + k + '" data-unlocked="' + (on ? 'true' : 'false') + '">' +
        '<span class="slot-name">' + (on ? slot.name : T.lockedSlot) + '</span>' +
        '<span class="slot-line">' + slot.line + '</span></div>';
    }).join('');
    var bgInfo = C.imgInfo('img-21');
    var html = '';
    html += '<div class="title-bg" aria-hidden="true"><img data-testid="title-art" alt="' + bgInfo.alt.replace(/"/g, '&quot;') + '" src="' + bgInfo.src + '" draggable="false"></div>';
    html += '<div class="start-inner">';
    html += '<div class="logo-block">';
    html += '<h1 class="logo-title">ENDLESS <span class="slash">//</span> 永不下线<span class="cursor">_</span></h1>';
    html += '<p class="logo-sub">' + T.subtitle + '</p>';
    html += '<p class="logo-wait">' + T.waiting + '</p>';
    html += '</div>';
    html += '<div class="title-actions">';
    html += '<button type="button" class="btn primary big" data-testid="start-btn">[ ' + T.start + ' ]</button>';
    if (canContinue) html += '<button type="button" class="btn" data-testid="continue-btn">[ ' + T.cont + ' ]</button>';
    html += '<button type="button" class="btn ghost" data-testid="gallery-btn">[ ' + (SB.galleryButton || '原画设定集') + ' ]</button>';
    html += '</div>';
    html += '<div class="archive-box">';
    html += '<p class="archive-title">' + T.endingsCount.replace('{n}', String(endings.length)) + '</p>';
    html += '<div class="ending-slots">' + slotsHtml + '</div>';
    if (endings.indexOf('A') >= 0) html += '<div class="title-echo" data-testid="title-echo">' + T.echo + '</div>';
    html += '</div>';
    if (C.isCorruptSave && C.isCorruptSave()) {
      html += '<div class="title-corrupt">' + T.corruptWarn + '</div>';
    }
    if (C.resetArmed) {
      html += '<div class="confirm-box" role="dialog" aria-label="清除档案确认">';
      html += '<div class="confirm-title">' + T.resetConfirmTitle + '</div>';
      html += '<div class="confirm-body">' + T.resetConfirmBody + '</div>';
      html += '<div class="confirm-sub">' + T.resetConfirmSub + '</div>';
      html += '<div class="confirm-actions">';
      html += '<button type="button" class="btn danger" data-testid="reset-confirm">[ ' + T.resetConfirmOk + ' ]</button>';
      html += '<button type="button" class="btn ghost" data-testid="reset-cancel">[ ' + T.resetCancel + ' ]</button>';
      html += '</div></div>';
    }
    html += '<div class="title-foot">';
    html += '<button type="button" class="link-btn danger" data-testid="reset-btn">[ ' + T.reset + ' ]</button>';
    html += '<button type="button" class="link-btn hum-toggle" data-testid="hum-toggle">' + (C.meta.hum ? '[ 电流底噪：开 ]' : '[ 电流底噪：关 ]') + '</button>';
    html += '</div>';
    html += '<div class="title-mini">&gt; 本地档案：' + C.SAVE_KEY + '<br>&gt; 全部界面均为游戏内模拟 · 无外链资源</div>';
    html += '</div>';
    startScreen.innerHTML = html;
    var ta = tid('title-art', startScreen);
    if (ta) ta.addEventListener('error', function () { if (!ta.dataset.fell) { ta.dataset.fell = '1'; ta.src = C.fallbackImage('img-21'); } });
    applyScreenVisibility();
  }

  /* ---------------- 终端媒体 ---------------- */
  var currentMediaIds = [];
  var zoomTargetId = null;
  var invertOn = false;
  function hasExtra(id) { return Array.isArray(S.extraMedia) && S.extraMedia.indexOf(id) >= 0; }
  function extraImagesPlan() {
    var list = [];
    if (hasExtra('img-09')) list.push({ id: 'img-09', cls: 'img-09', caption: (SB.ch1.imgCaptions && SB.ch1.imgCaptions['img-09']) || SB.newArt['img-09'] });
    if (hasExtra('img-11')) list.push({ id: 'img-11', cls: 'img-11', caption: (SB.ch1.imgCaptions && SB.ch1.imgCaptions['img-11']) || SB.newArt['img-11'] });
    return list;
  }
  function terminalImagePlan() {
    var list = [];
    if (S.state === 'PROLOGUE') {
      list.push({ id: 'img-01', cls: 'img-01', caption: SB.prologue.imgNote, hint: '点击图片切换反色', invert: true });
    } else if (S.state === 'CH1') {
      if (!S.doorOpen) {
        list.push({ id: 'img-02', cls: 'img-02', hotspots: true });
        if (S.ch1North >= 3) list.push({ id: 'img-03', cls: 'img-03' });
      } else {
        list.push({ id: 'img-04', cls: 'img-04', hotspots: true });
      }
      extraImagesPlan().forEach(function (x) { list.push(x); });
    } else if (S.state === 'CH2_SAVEPOINT') {
      list.push({ id: 'img-04', cls: 'img-04', hotspots: true });
      list.push({ id: 'img-06', cls: 'img-06', hotspots: true });
      extraImagesPlan().forEach(function (x) { list.push(x); });
    } else if (S.state === 'CH2_LOOP') {
      list.push({ id: 'img-12', cls: 'img-12', caption: SB.artCaptions && SB.artCaptions['img-12'] });
      list.push({ id: 'img-05', cls: 'img-05', note: true });
    } else if (S.state === 'CH3') {
      if (hasExtra('img-16')) list.push({ id: 'img-16', cls: 'img-16', caption: SB.artCaptions && SB.artCaptions['img-16'] });
    } else if (S.state === 'FINALE') {
      list.push({ id: 'img-17', cls: 'img-17', caption: SB.artCaptions && SB.artCaptions['img-17'] });
      list.push({ id: 'img-08', cls: 'img-08 cursor', cover: true });
    }
    return list;
  }
  function adjustNoteFont(el, text) {
    var len = Array.from(text || '').length;
    if (len <= 12) el.style.fontSize = 'clamp(16px, 4.6vw, 22px)';
    else if (len <= 28) el.style.fontSize = 'clamp(13px, 3.8vw, 18px)';
    else if (len <= 52) el.style.fontSize = 'clamp(11px, 3.1vw, 15px)';
    else el.style.fontSize = 'clamp(10px, 2.8vw, 13.5px)';
  }
  function renderTerminalMedia() {
    terminalMedia.innerHTML = '';
    var plan = terminalImagePlan();
    currentMediaIds = plan.map(function (p) { return p.id; });
    plan.forEach(function (it, idx) {
      var info = C.imgInfo(it.id);
      var card = mk('div', 'media-card ' + it.cls);
      card.dataset.img = it.id;
      if (it.cover) card.classList.add('fit-cover');
      if (it.invert && invertOn) card.classList.add('inverted');
      var img = document.createElement('img');
      img.className = 'art-img';
      img.setAttribute('data-testid', it.id);
      img.alt = info.alt || it.id;
      img.draggable = false;
      img.src = info.src;
      img.addEventListener('error', function () {
        if (!img.dataset.fell) { img.dataset.fell = '1'; img.src = C.fallbackImage(it.id); }
      });
      card.appendChild(img);
      if (it.note) {
        var tb = (C.ART_NOTES['img-05'] && C.ART_NOTES['img-05'].textBox) || { x: 14, y: 30, w: 72, h: 34 };
        var noteBox = mk('div', 'note-paper');
        noteBox.style.left = tb.x + '%'; noteBox.style.top = tb.y + '%';
        noteBox.style.width = tb.w + '%'; noteBox.style.height = tb.h + '%';
        var nt = mk('div', 'note-text', S.userFirstMsg || '');
        nt.setAttribute('data-testid', 'note-text');
        adjustNoteFont(nt, S.userFirstMsg || '');
        noteBox.appendChild(nt);
        card.appendChild(noteBox);
      }
      if (it.hotspots) {
        C.hotspotsFor(it.id).forEach(function (h) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'hotspot';
          b.setAttribute('data-testid', 'hotspot-' + h.id);
          b.setAttribute('aria-label', h.label || h.id);
          b.style.left = h.x + '%'; b.style.top = h.y + '%';
          b.style.width = h.w + '%'; b.style.height = h.h + '%';
          var sp = mk('span', '', h.label || h.id);
          b.appendChild(sp);
          card.appendChild(b);
        });
      }
      if (it.id === 'img-08') {
        var cur = mk('div', 'cursor-blink', '_');
        card.appendChild(cur);
      }
      if (idx === plan.length - 1) {
        var zb = mkBtn('zoom-btn', 'img-zoom', '⤢');
        zb.setAttribute('aria-label', '放大查看');
        card.appendChild(zb);
      }
      if (it.caption) {
        var cap = mk('div', 'media-caption', it.caption);
        if (it.hint) cap.appendChild(mk('span', 'cap-hint', ' · ' + it.hint));
        card.appendChild(cap);
      }
      terminalMedia.appendChild(card);
    });
    if (zoomTargetId) {
      var zbs = terminalMedia.querySelectorAll('.zoom-btn[data-testid="img-zoom"]');
      zbs.forEach(function (b) { b.removeAttribute('data-testid'); });
      zoomCloseBtn.setAttribute('data-testid', 'img-zoom');
    } else {
      zoomCloseBtn.removeAttribute('data-testid');
    }
  }
  function openZoom() {
    if (!currentMediaIds.length) return;
    var last = currentMediaIds[currentMediaIds.length - 1];
    zoomTargetId = last;
    var info = C.imgInfo(last);
    zoomImg.src = info.src;
    zoomImg.alt = info.alt || last;
    zoomOverlay.hidden = false;
    var zbs = terminalMedia.querySelectorAll('.zoom-btn[data-testid="img-zoom"]');
    zbs.forEach(function (b) { b.removeAttribute('data-testid'); });
    zoomCloseBtn.setAttribute('data-testid', 'img-zoom');
  }
  function closeZoom() {
    if (!zoomTargetId) { zoomOverlay.hidden = true; zoomCloseBtn.removeAttribute('data-testid'); return; }
    zoomTargetId = null;
    zoomOverlay.hidden = true;
    zoomCloseBtn.removeAttribute('data-testid');
    renderTerminalMedia();
  }

  /* ---------------- 动作按钮 / 快捷胶囊 ---------------- */
  function renderActions() {
    actionBar.innerHTML = '';
    var list = [];
    if (S.state === 'CH1' && !S.doorOpen) {
      list.push(['action-north', '向北走', '']);
      list.push(['action-noticeboard', '查看公告板', '']);
      list.push(['action-wait', '原地等待', '']);
      if (S.ch1North >= 3) list.push(['action-door', '铁门', 'is-primary']);
    } else if (S.state === 'CH2_SAVEPOINT') {
      list.push(['action-save-exit', '保存进度并退出', 'is-primary']);
      list.push(['action-leave-terminal', '离开终端', '']);
    } else if (S.state === 'CH2_LOOP') {
      list.push(['action-north', '向北走', '']);
      list.push(['action-east', '向东走', '']);
      list.push(['action-back', '向后退', '']);
    } else if (S.state === 'CH3') {
      if (S.zero04Climax) list.push(['action-enter-core', '前往第 0 扇区', 'is-primary']);
    }
    list.forEach(function (a) {
      var b = mkBtn('act-btn ' + a[2], a[0], a[1]);
      actionBar.appendChild(b);
    });
  }
  function renderChips() {
    chipBar.innerHTML = '';
    var list = [];
    if (S.state === 'PROLOGUE') {
      if (!S.syncDone) list.push({ id: 'cmd-chip-sync', label: '/sync', cmd: '/sync' });
    } else if (S.state === 'CH3') {
      list.push({ id: 'cmd-chip-inspect-ash', label: '/inspect Ash', cmd: '/inspect Ash' });
      list.push({ id: 'cmd-chip-inspect-mika', label: '/inspect Mika', cmd: '/inspect Mika' });
      list.push({ id: 'cmd-chip-inspect-0x04', label: '/inspect 0x04', cmd: '/inspect 0x04' });
      if (S.zero04Climax) list.push({ id: 'cmd-chip-enter', label: '/goto 0', cmd: '/goto 0' });
      if (S.killUnlocked) list.push({ id: 'cmd-chip-kill', label: '/kill -9 --all', cmd: '/kill -9 --all' });
    } else if (S.state === 'FINALE') {
      list.push({ id: 'cmd-chip-logout', label: '/logout --swap 0x04', cmd: '/logout --swap 0x04' });
      list.push({ id: 'cmd-chip-save', label: '/save', cmd: '/save' });
      list.push({ id: 'cmd-chip-kill', label: '/kill -9 --all', cmd: '/kill -9 --all', locked: !S.killUnlocked });
    }
    list.forEach(function (c) {
      var b = mkBtn('cmd-chip' + (c.locked ? ' is-locked' : ''), c.id, '[' + c.label + ']');
      b.dataset.cmd = c.cmd || '';
      if (c.locked) b.dataset.locked = 'true';
      chipBar.appendChild(b);
    });
  }
  function renderTerminalMeta() {
    updateStatus();
    if (S.state === 'TITLE' || S.state === 'ENDING') return;
    panelTerminal.classList.toggle('finale-mode', S.state === 'FINALE');
    if (S.state === 'PROLOGUE' && !S.syncDone) {
      broadcastEl.hidden = false;
      broadcastEl.textContent = SB.prologue.broadcast;
    } else {
      broadcastEl.hidden = true;
    }
    renderTerminalMedia();
    renderActions();
    renderChips();
    updateBadges();
  }

  /* ---------------- 频道 ---------------- */
  var NAME_MAP = { ash: 'Ash', mika: 'Mika', '0x04': '0x04', you: '你' };
  function chatMsgEl(m, channel) {
    var from = m.from || 'ash';
    if (from === 'system') {
      var sdiv = document.createElement('div');
      sdiv.className = 'chat-msg from-system chat-sys';
      sdiv.setAttribute('data-testid', 'chat-msg');
      sdiv.dataset.from = 'system';
      sdiv.dataset.channel = channel;
      sdiv.dataset.recalled = 'false';
      sdiv.appendChild(mk('div', 'chat-sys-text', m.text || ''));
      return sdiv;
    }
    var synced = m.synced === true || (from === '0x04' && S.zero04Climax);
    var div = document.createElement('div');
    div.className = 'chat-msg from-' + from + (synced ? ' is-synced' : '') + (m.glitching ? ' is-glitching' : '');
    div.setAttribute('data-testid', 'chat-msg');
    div.dataset.from = from;
    div.dataset.channel = channel;
    div.dataset.recalled = m.recalled ? 'true' : 'false';
    div.dataset.synced = synced ? 'true' : 'false';
    if (m.recalled && m.originalText) div.dataset.originalText = m.originalText;
    var avatarKey = from === 'you' ? 'you' : (from === '0x04' ? (synced ? '0x04-synced' : '0x04') : from);
    var av = document.createElement('img');
    av.className = 'avatar';
    av.alt = NAME_MAP[from] || from;
    av.src = C.avatarSrc(avatarKey);
    av.addEventListener('error', function () {
      if (!av.dataset.fell) { av.dataset.fell = '1'; av.src = C.avatarSrc('0x04'); }
    });
    div.appendChild(av);
    var body = mk('div', 'msg-body');
    var metaRow = mk('div', 'msg-meta');
    metaRow.appendChild(mk('span', 'msg-name', NAME_MAP[from] || from));
    metaRow.appendChild(mk('span', 'msg-time', '[' + (m.ts || '') + ']'));
    body.appendChild(metaRow);
    var bubble = mk('div', 'bubble' + (m.recalled ? ' bubble-recalled' : ''), m.text || '');
    body.appendChild(bubble);
    if (m.recalled) {
      body.appendChild(mk('div', 'recall-note', SB.ch1.mikaDM.recallNote));
    }
    div.appendChild(body);
    return div;
  }
  function chatKey(channel) { return channel === '0x04' ? 'zero04' : channel; }
  function renderChatList() {
    chatList.innerHTML = '';
    var channel = S.channel;
    var msgs = S.chats[chatKey(channel)] || [];
    if (S.state === 'CH1' && channel === 'mika' && S.mikaRecallStarted && !S.mikaRecalled) {
      chatList.appendChild(mk('div', 'typing-hint', SB.ch1.mikaDM.typingHint));
    }
    if (!msgs.length) {
      chatList.appendChild(mk('div', 'chat-empty', SB.common.emptyChat[channel] || ''));
    } else {
      msgs.forEach(function (m) { chatList.appendChild(chatMsgEl(m, channel)); });
    }
    try { chatList.scrollTop = chatList.scrollHeight; } catch (e) {}
  }
  function renderFarewellBar() {
    if (S.state !== 'FINALE') {
      farewellBar.hidden = true;
      farewellBar.innerHTML = '';
      return;
    }
    farewellBar.hidden = false;
    farewellBar.innerHTML = '';
    farewellBar.appendChild(mk('div', 'farewell-hint', SB.finale.farewellHint));
    SB.finale.farewellChips.forEach(function (chip) {
      var b = mkBtn('farewell-btn', chip.id, chip.text);
      b.dataset.text = chip.text;
      farewellBar.appendChild(b);
    });
  }
  function renderChannelTabs() {
    document.querySelectorAll('.ch-tab').forEach(function (btn) {
      var ch = btn.dataset.channel;
      var active = S.channel === ch && C.GAME_STATES.indexOf(S.state) >= 0;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    updateBadges();
  }
  function renderChatArea() {
    renderChannelTabs();
    renderChatList();
    renderFarewellBar();
    updateChatPlaceholder();
  }
  function pushChat(channel, msg, opts) {
    opts = opts || {};
    var key = chatKey(channel);
    if (!S.chats[key]) S.chats[key] = [];
    if (msg.tag && C.findMsgByTag(key, msg.tag)) return null;
    if (S.state === 'TITLE' || S.state === 'ENDING') return null;
    var m = {
      id: ++S.chatSeq,
      from: msg.from || 'ash',
      text: msg.text == null ? '' : String(msg.text),
      ts: msg.ts || C.localHHMM(),
      recalled: !!msg.recalled,
      synced: msg.synced === true
    };
    if (msg.tag) m.tag = msg.tag;
    if (msg.originalText) m.originalText = msg.originalText;
    if (msg.glitching) m.glitching = true;
    S.chats[key].push(m);
    var viewing = (S.tab === 'comms' && S.channel === channel);
    if (!opts.silent && !opts.noUnread && !viewing && m.from !== 'you' && C.GAME_STATES.indexOf(S.state) >= 0) {
      S.unread[channel] = (S.unread[channel] || 0) + 1;
    }
    if (C.GAME_STATES.indexOf(S.state) >= 0) renderChatArea();
    return m;
  }

  /* ---------------- 缓存 ---------------- */
  function renderCache() {
    cacheView.innerHTML = '';
    var docs = S.cacheDocs.slice().sort(function (a, b) {
      return (SB.docs[a].order || 99) - (SB.docs[b].order || 99);
    });
    if (!docs.length) {
      cacheView.appendChild(mk('div', 'cache-empty', SB.common.emptyCache));
      return;
    }
    var gmHeaderShown = false;
    docs.forEach(function (id) {
      var d = SB.docs[id];
      if (!d) return;
      if (d.group === 'gm' && !gmHeaderShown) {
        gmHeaderShown = true;
        var head = mk('div', 'cache-section-title is-gm');
        head.appendChild(mk('span', '', '【GM_ONLY】'));
        head.appendChild(mk('span', 'cache-section-sub', '隐藏目录 · 只读'));
        cacheView.appendChild(head);
        var gmArt = mk('div', 'gm-only-art');
        gmArt.setAttribute('data-testid', 'gm-only-art');
        var gimg = makeArtImg('img-15', 'img-15');
        gmArt.appendChild(gimg);
        var gcap = mk('div', 'gm-only-cap', '[GM_ONLY] 这里是 2019-11-14 当夜的值班工位。烧焦的值班表、工牌、对讲机都停在原处；有人把最后一份工单留给了后来者。');
        gmArt.appendChild(gcap);
        cacheView.appendChild(gmArt);
      }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'doc-card' + (d.group === 'gm' ? ' is-gm' : '');
      btn.setAttribute('data-testid', 'cache-doc-' + id);
      btn.dataset.docId = id;
      btn.appendChild(mk('span', 'doc-card-title', d.title));
      btn.appendChild(mk('span', 'doc-card-cat', d.cat));
      var isNew = S.cacheRead.indexOf(id) < 0;
      var mark = mk('span', 'doc-mark' + (isNew ? ' is-new' : ''), isNew ? 'NEW' : 'CACHE');
      btn.appendChild(mark);
      cacheView.appendChild(btn);
    });
    if (!gmHeaderShown) { /* noop */ }
  }

  /* ---------------- 全屏结局 ---------------- */
  C.endingRoomEl = null;
  function makeArtImg(id, testid, altOverride) {
    var info = C.imgInfo(id);
    var img = document.createElement('img');
    if (testid) img.setAttribute('data-testid', testid);
    img.alt = altOverride || info.alt || id;
    img.draggable = false;
    img.src = info.src;
    img.addEventListener('error', function () { if (!img.dataset.fell) { img.dataset.fell = '1'; img.src = C.fallbackImage(id); } });
    return img;
  }
  function endingArtBlock(E) {
    if (!E || !E.art) return null;
    var art = E.art;
    var wrap = mk('div', 'ending-art');
    wrap.appendChild(makeArtImg(art.id, art.testid));
    var cap = mk('div', 'ending-art-cap');
    cap.appendChild(mk('span', 'ending-art-title', art.title || ''));
    cap.appendChild(mk('span', 'ending-art-note', art.note || ''));
    wrap.appendChild(cap);
    return wrap;
  }
  function endingMiniStatus(onlineText, pingText) {
    var mini = mk('div', 'ending-mini-status');
    mini.appendChild(mk('span', '', '● SERVER-00'));
    mini.appendChild(mk('span', '', onlineText));
    mini.appendChild(mk('span', '', pingText));
    return mini;
  }
  function endingActions(E) {
    var actions = mk('div', 'ending-actions');
    actions.appendChild(mkBtn('btn primary', 'ending-restart', '[ ' + E.restart + ' ]'));
    actions.appendChild(mkBtn('btn', 'ending-home', '[ ' + E.home + ' ]'));
    return actions;
  }
  function renderEndingA() {
    var E = SB.endings.A;
    endingScreen.className = 'ending-screen ending-a';
    endingScreen.dataset.ending = 'A';
    endingScreen.innerHTML = '';
    var inner = mk('div', 'ending-inner');
    inner.appendChild(endingMiniStatus('ONLINE: 0004', 'PING: 18ms'));
    var artA = endingArtBlock(E);
    if (artA) inner.appendChild(artA);
    inner.appendChild(mk('div', 'ending-big', E.big));
    var sys = mk('div', 'ending-sys-lines');
    E.lines.forEach(function (l) { sys.appendChild(mk('div', 'ending-line', l)); });
    inner.appendChild(sys);
    var wrap = mk('div', 'reopen-wrap');
    wrap.appendChild(mkBtn('btn', 'reopen-app', '[ ' + E.reopen + ' ]'));
    var room = mk('div', 'ending-room');
    room.hidden = true;
    room.appendChild(mk('pre', 'ending-room-pre', E.room.join('\n')));
    var lastMsg = S.lastUserMsg || S.userFirstMsg || '……';
    var bubble = mk('div', 'bubble', E.quote.replace('{lastMsg}', function () { return lastMsg; }));
    room.appendChild(bubble);
    var foot = mk('div', 'ending-foot', E.foot);
    room.appendChild(foot);
    wrap.appendChild(room);
    inner.appendChild(wrap);
    inner.appendChild(endingActions(E));
    endingScreen.appendChild(inner);
    C.endingRoomEl = room;
    C.later(function () {
      if (C.endingActive && endingScreen.dataset.ending === 'A' && C.endingRoomEl) C.endingRoomEl.hidden = false;
    }, C.fastDelay(2500));
  }
  function revealEndingRoom() {
    if (C.endingRoomEl) C.endingRoomEl.hidden = false;
  }
  function renderEndingB() {
    var E = SB.endings.B;
    endingScreen.className = 'ending-screen ending-b';
    endingScreen.dataset.ending = 'B';
    endingScreen.innerHTML = '';
    var inner = mk('div', 'ending-inner');
    inner.appendChild(endingMiniStatus('ONLINE: 0004', 'PING: -999ms'));
    var artB = endingArtBlock(E);
    if (artB) inner.appendChild(artB);
    inner.appendChild(mk('div', 'ending-title', E.title));
    var mika = mk('div', 'ending-mika');
    var av = document.createElement('img');
    av.className = 'avatar'; av.alt = 'Mika'; av.src = C.avatarSrc('mika');
    mika.appendChild(av);
    var mb = mk('div', 'msg-body');
    var mm = mk('div', 'msg-meta');
    mm.appendChild(mk('span', 'msg-name', 'Mika'));
    mm.appendChild(mk('span', 'msg-time', '[00:00]'));
    mb.appendChild(mm);
    mb.appendChild(mk('div', 'bubble', E.mikaLine));
    mika.appendChild(mb);
    inner.appendChild(mika);
    inner.appendChild(mk('div', 'ending-main', E.main));
    var sub = mk('div', 'ending-sub');
    E.sub.forEach(function (l) { sub.appendChild(mk('div', '', l)); });
    inner.appendChild(sub);
    inner.appendChild(endingActions(E));
    endingScreen.appendChild(inner);
  }
  function renderEndingC() {
    var E = SB.endings.C;
    endingScreen.className = 'ending-screen ending-c' + (C.isFast() ? ' is-fast' : '');
    endingScreen.dataset.ending = 'C';
    endingScreen.innerHTML = '';
    var stage = mk('div', 'c-stage is-blackout');
    stage.id = 'c-stage';
    var status = mk('div', 'c-status');
    status.appendChild(mk('span', '', '● SERVER-00'));
    status.appendChild(mk('span', 'c-online is-zero', 'ONLINE: 0000'));
    status.appendChild(mk('span', '', 'PING: --ms'));
    stage.appendChild(status);
    var body = mk('div', 'c-body');
    body.id = 'c-body';
    var chat = mk('div', 'c-chat');
    chat.id = 'c-chat';
    E.chat.forEach(function (m, i) {
      var row = mk('div', 'c-msg from-' + m.from + (m.from === '0x04' ? ' is-synced' : ''));
      row.dataset.idx = String(i);
      var av = document.createElement('img');
      av.className = 'avatar';
      av.alt = NAME_MAP[m.from] || m.from;
      av.src = C.avatarSrc(m.from === '0x04' ? '0x04-synced' : m.from);
      row.appendChild(av);
      var b = mk('div', 'msg-body');
      var meta = mk('div', 'msg-meta');
      meta.appendChild(mk('span', 'msg-name', NAME_MAP[m.from] || m.from));
      meta.appendChild(mk('span', 'msg-time', '[00:00]'));
      b.appendChild(meta);
      b.appendChild(mk('div', 'bubble', m.text));
      row.appendChild(b);
      chat.appendChild(row);
    });
    body.appendChild(chat);
    var term = mk('div', 'c-term');
    term.id = 'c-term';
    E.termLines.forEach(function (t, i) {
      var l = mk('div', 'c-term-line', t);
      l.dataset.idx = String(i);
      term.appendChild(l);
    });
    body.appendChild(term);
    stage.appendChild(body);
    var finalEl = mk('div', 'c-final');
    finalEl.id = 'c-final';
    var artC = endingArtBlock(E);
    if (artC) finalEl.appendChild(artC);
    finalEl.appendChild(mk('div', 'c-final-title', E.final[0]));
    finalEl.appendChild(mk('div', 'c-final-line', E.final[1]));
    finalEl.appendChild(mk('div', 'c-final-node', E.final[2]));
    finalEl.appendChild(mk('div', 'c-final-status', 'ONLINE 0000 · PING --ms'));
    finalEl.appendChild(endingActions(E));
    stage.appendChild(finalEl);
    endingScreen.appendChild(stage);

    var fast = C.isFast();
    var t0 = C.fastDelay(800);
    C.later(function () { stage.classList.remove('is-blackout'); }, t0);
    E.chat.forEach(function (m, i) {
      C.later(function () {
        var row = chat.querySelector('.c-msg[data-idx="' + i + '"]');
        if (row) row.classList.add('is-shown');
      }, t0 + i * C.fastDelay(1000));
    });
    var afterChat = t0 + (E.chat.length - 1) * C.fastDelay(1000);
    var clearGap = fast ? 0 : 250;
    var clearStart = afterChat + C.fastDelay(300);
    E.termLines.forEach(function (m, i) {
      C.later(function () {
        var l = term.querySelector('.c-term-line[data-idx="' + i + '"]');
        if (l) l.classList.add('is-cleared');
      }, clearStart + i * clearGap);
    });
    var clearedAt = clearStart + E.termLines.length * clearGap;
    var blackoutAt = clearedAt + C.fastDelay(900);
    C.later(function () { stage.classList.add('is-blackout'); }, blackoutAt);
    var finalAt = blackoutAt + C.fastDelay(3000);
    C.later(function () { finalEl.classList.add('is-on'); }, finalAt);
    C.later(function () { finalEl.classList.add('is-ready'); }, finalAt + C.fastDelay(600));
  }
  function renderEnding(letter) {
    endingScreen.hidden = false;
    endingScreen.classList.add('ending-screen');
    if (letter === 'A') renderEndingA();
    else if (letter === 'B') renderEndingB();
    else renderEndingC();
  }
  function hideEnding() {
    endingScreen.hidden = true;
    endingScreen.innerHTML = '';
    endingScreen.className = 'ending-screen';
    endingScreen.removeAttribute('data-ending');
    C.endingRoomEl = null;
  }

  /* ---------------- 原画设定集（图鉴） ---------------- */
  function galleryEntries() {
    var fallback = SB.galleryFallback || [];
    var byId = {};
    fallback.forEach(function (f) { byId[f.id] = f; });
    var raw = (C.ART && Array.isArray(C.ART.gallery)) ? C.ART.gallery : [];
    var list = [];
    var seen = {};
    raw.forEach(function (g) {
      if (!g || !g.id || seen[g.id]) return;
      var f = byId[g.id] || {};
      seen[g.id] = true;
      list.push({
        id: g.id,
        group: g.group || f.group || '场景原画',
        title: g.title || f.title || g.id,
        caption: g.caption || f.caption || '',
        spoiler: g.spoiler !== undefined ? !!g.spoiler : !!f.spoiler
      });
    });
    fallback.forEach(function (f) {
      if (seen[f.id]) return;
      seen[f.id] = true;
      list.push({ id: f.id, group: f.group, title: f.title, caption: f.caption, spoiler: !!f.spoiler });
    });
    return list;
  }
  function renderGallery() {
    if (!galleryList) return;
    galleryList.innerHTML = '';
    var entries = galleryEntries();
    var groupsOrder = (SB.galleryGroups || []).slice();
    entries.forEach(function (e) { if (groupsOrder.indexOf(e.group) < 0) groupsOrder.push(e.group); });
    groupsOrder.forEach(function (g) {
      var items = entries.filter(function (e) { return e.group === g; });
      if (!items.length) return;
      var title = mk('div', 'gallery-group-title');
      title.appendChild(mk('span', '', g));
      title.appendChild(mk('span', '', '· ' + items.length + ' 张'));
      galleryList.appendChild(title);
      var grid = mk('div', 'gallery-grid');
      items.forEach(function (e) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gallery-item';
        btn.setAttribute('data-testid', 'gallery-item-' + e.id);
        btn.dataset.artId = e.id;
        var info = C.imgInfo(e.id);
        var img = document.createElement('img');
        img.setAttribute('data-art-id', e.id);
        img.alt = info.alt || e.title;
        img.draggable = false;
        img.src = info.src;
        img.addEventListener('error', function () { if (!img.dataset.fell) { img.dataset.fell = '1'; img.src = C.fallbackImage(e.id); } });
        btn.appendChild(img);
        btn.appendChild(mk('span', 'gi-title', e.title));
        btn.appendChild(mk('span', 'gi-caption', e.caption));
        if (e.spoiler) btn.appendChild(mk('span', 'gi-spoiler', '含剧透'));
        grid.appendChild(btn);
      });
      galleryList.appendChild(grid);
    });
  }
  function openGallery() {
    if (!galleryOverlay) return;
    closeGalleryPreview();
    renderGallery();
    galleryOverlay.hidden = false;
    try { galleryList.scrollTop = 0; } catch (e) {}
  }
  function closeGallery() {
    if (galleryPreview) galleryPreview.hidden = true;
    if (galleryOverlay) galleryOverlay.hidden = true;
  }
  function openGalleryPreview(id) {
    var entry = null;
    galleryEntries().forEach(function (e) { if (e.id === id) entry = e; });
    if (!entry) return;
    var info = C.imgInfo(entry.id);
    galleryPreviewImg.src = info.src;
    galleryPreviewImg.alt = info.alt || entry.title;
    galleryPreviewImg.onerror = function () { if (!galleryPreviewImg.dataset.fell) { galleryPreviewImg.dataset.fell = '1'; galleryPreviewImg.src = C.fallbackImage(entry.id); } };
    galleryPreviewImg.dataset.artId = entry.id;
    galleryPreviewTitle.textContent = entry.title;
    galleryPreviewCaption.textContent = entry.caption;
    galleryPreviewImg.dataset.fell = '';
    galleryPreview.hidden = false;
  }
  function closeGalleryPreview() {
    if (galleryPreview) galleryPreview.hidden = true;
  }
  function isGalleryOpen() { return !!(galleryOverlay && !galleryOverlay.hidden); }
  function isGalleryPreviewOpen() { return !!(galleryPreview && !galleryPreview.hidden); }
  function addExtraMedia(id) {
    if (!Array.isArray(S.extraMedia)) S.extraMedia = [];
    if (S.extraMedia.indexOf(id) >= 0) return false;
    S.extraMedia.push(id);
    renderTerminalMedia();
    return true;
  }

  /* ---------------- 全局渲染汇总 ---------------- */
  function renderAll() {
    updateStatus();
    applyScreenVisibility();
    renderTabsState();
    if (S.state === 'TITLE') { renderTitle(); return; }
    if (S.state === 'ENDING') { return; }
    startScreen.innerHTML = '';
    panelTerminal.classList.toggle('finale-mode', S.state === 'FINALE');
    if (S.state === 'PROLOGUE' && !S.syncDone) {
      broadcastEl.hidden = false;
      broadcastEl.textContent = SB.prologue.broadcast;
    } else {
      broadcastEl.hidden = true;
    }
    renderTerminalMedia();
    renderActions();
    renderChips();
    renderLogsAll();
    renderChatArea();
    renderCache();
    if (C.currentDocId && C.renderDocViewer) C.renderDocViewer(C.currentDocId);
  }

  C.UI = {
    addLog: addLog, addLogs: addLogs, clearLogsNow: clearLogsNow, renderLogsAll: renderLogsAll, flushTyper: flushTyper,
    cancelTyper: cancelTyper, updateStatus: updateStatus, applyScreenVisibility: applyScreenVisibility,
    renderTabsState: renderTabsState, updateBadges: updateBadges, renderTitle: renderTitle,
    renderTerminalMedia: renderTerminalMedia, renderActions: renderActions, renderChips: renderChips,
    renderTerminalMeta: renderTerminalMeta, renderChatArea: renderChatArea, renderChatList: renderChatList,
    renderFarewellBar: renderFarewellBar, pushChat: pushChat, renderCache: renderCache,
    renderEnding: renderEnding, renderEndingA: renderEndingA, renderEndingB: renderEndingB, renderEndingC: renderEndingC,
    hideEnding: hideEnding, revealEndingRoom: revealEndingRoom, openZoom: openZoom, closeZoom: closeZoom,
    flashScreen: flashScreen, blackoutOn: blackoutOn, blackoutOff: blackoutOff, showToast: showToast,
    renderAll: renderAll, updateChatPlaceholder: updateChatPlaceholder, adjustNoteFont: adjustNoteFont,
    setLogsLive: function (v) { logsLive = v; },
    getDom: function () { return { terminalScreen: terminalScreen, terminalScroll: terminalScroll, terminalMedia: terminalMedia, terminalInput: terminalInput, chatInput: chatInput, chatList: chatList, actionBar: actionBar, chipBar: chipBar, chatForm: chatForm, keypadEl: keypadEl, keypadDisplay: keypadDisplay, keypadError: keypadError, fakePopup: fakePopup, docViewer: docViewer, docBody: docBody, docHeadCat: docHeadCat, zoomOverlay: zoomOverlay, zoomImg: zoomImg, zoomCloseBtn: zoomCloseBtn, endingScreen: endingScreen, screenFlash: screenFlash }; },
    getInvert: function () { return invertOn; },
    toggleInvert: function () { invertOn = !invertOn; renderTerminalMedia(); return invertOn; },
    openGallery: openGallery, closeGallery: closeGallery, renderGallery: renderGallery,
    openGalleryPreview: openGalleryPreview, closeGalleryPreview: closeGalleryPreview,
    isGalleryOpen: isGalleryOpen, isGalleryPreviewOpen: isGalleryPreviewOpen,
    galleryEntries: galleryEntries, addExtraMedia: addExtraMedia
  };
  // 导出日志函数供 overlays/app 直接访问
  window.ENDLESS_UI = C.UI;
})();
