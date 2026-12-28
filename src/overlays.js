/* 《ENDLESS // 永不下线》弹层：密码盘、游戏内伪弹窗、缓存文档与可擦除平面图 */
(function () {
  'use strict';
  var C = window.ENDLESS_CORE;
  var SB = C.SB;
  var S = C.S;
  var UI = C.UI;

  function mk(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function dom() { return UI.getDom(); }

  /* ---------------- 密码盘 ---------------- */
  var keypadEntry = '';
  var keypadErr = '';
  function updateKeypad() {
    var d = dom();
    d.keypadDisplay.textContent = keypadEntry ? keypadEntry : SB.ch1.keypad.empty;
    d.keypadError.textContent = keypadErr;
  }
  function openKeypad() {
    if (!(S.state === 'CH1' && S.ch1North >= 3 && !S.doorOpen)) return;
    keypadEntry = ''; keypadErr = '';
    var d = dom();
    d.keypadError.classList.remove('is-shake');
    d.keypadEl.hidden = false;
    updateKeypad();
  }
  function closeKeypad() {
    dom().keypadEl.hidden = true;
  }
  function keypadKey(digit) {
    if (keypadEntry.length >= 3) return;
    keypadEntry += String(digit);
    keypadErr = '';
    updateKeypad();
  }
  function keypadClear() {
    keypadEntry = ''; keypadErr = '';
    updateKeypad();
  }
  function keypadOk() {
    if (keypadEntry === '319') {
      closeKeypad();
      if (C.openDoor) C.openDoor();
      return;
    }
    keypadErr = SB.ch1.keypad.wrong;
    keypadEntry = '';
    updateKeypad();
    var errEl = dom().keypadError;
    errEl.classList.remove('is-shake');
    void errEl.offsetWidth;
    errEl.classList.add('is-shake');
    UI.addLog('err', '[ERR] 密码错误。');
    C.AudioSys.error();
    C.persist();
  }

  /* ---------------- 游戏内伪弹窗 ---------------- */
  function showFakePopup() {
    if (S.state !== 'CH2_LOOP' || S.popupDone) return;
    UI.blackoutOff();
    S.popupShown = true;
    S.backBusy = false;
    C.popupShownAt = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    dom().fakePopup.hidden = false;
    C.persist();
  }
  function resolvePopup(choice) {
    if (S.state !== 'CH2_LOOP' || S.popupDone) return;
    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var elapsed = Math.max(0.1, (now - (C.popupShownAt || now)) / 1000);
    S.hesitation = Math.round(elapsed * 10) / 10;
    if (S.hesitation < 0.1) S.hesitation = 0.1;
    S.popupDone = true;
    S.popupShown = true;
    S.popupChoice = choice;
    S.ch2Backs = 0;
    S.backBusy = false;
    dom().fakePopup.hidden = true;
    var hhmm = C.localHHMM();
    var logs = SB.ch2.syncDone.map(function (l) {
      var text = l.text.replace('{HH:MM}', function () { return hhmm; }).replace('{X.X}', function () { return S.hesitation.toFixed(1); });
      return { kind: l.kind, text: text };
    });
    if (C.isLateNight()) logs.push(SB.ch2.lateNight);
    logs.push(SB.ch2.cacheUnlock);
    UI.addLogs(logs);
    C.vibrate(30);
    C.AudioSys.ding();
    C.persist();
    C.later(function () {
      if (S.state === 'CH2_LOOP' && S.popupDone && C.enterCh3) C.enterCh3();
    }, C.fastDelay(1200));
  }
  function hidePopup() {
    dom().fakePopup.hidden = true;
  }

  /* ---------------- 缓存文档阅读器 ---------------- */
  var scratchApi = null;
  function openDoc(id) {
    if (S.cacheDocs.indexOf(id) < 0) return;
    C.currentDocId = id;
    if (S.cacheRead.indexOf(id) < 0) S.cacheRead.push(id);
    UI.renderCache();
    renderDocViewer(id);
    C.persist();
  }
  function closeDoc() {
    C.currentDocId = null;
    scratchApi = null;
    var d = dom();
    d.docViewer.hidden = true;
    d.docBody.innerHTML = '';
    d.docHeadCat.textContent = 'CACHE';
  }
  function preBlock(text, cls) {
    return mk('pre', 'doc-pre' + (cls ? ' ' + cls : ''), text);
  }
  function makeDocImg(imgId, withTestid) {
    var info = C.imgInfo(imgId);
    var img = document.createElement('img');
    if (withTestid !== false) img.setAttribute('data-testid', imgId);
    img.alt = info.alt || imgId;
    img.draggable = false;
    img.src = info.src;
    img.addEventListener('error', function () {
      if (!img.dataset.fell) { img.dataset.fell = '1'; img.src = C.fallbackImage(imgId); }
    });
    return img;
  }
  function figureBlock(containerTestid, imgId, caption) {
    var wrap = mk('div', 'doc-figure');
    if (containerTestid) wrap.setAttribute('data-testid', containerTestid);
    wrap.appendChild(makeDocImg(imgId));
    if (imgId === 'img-10') {
      var markers = C.ART_NOTES && C.ART_NOTES['img-10'] && C.ART_NOTES['img-10'].markers;
      if (Array.isArray(markers)) {
        markers.forEach(function (m) {
          var tag = mk('span', 'doc-marker', String(m.value != null ? m.value : ''));
          tag.style.left = m.x + '%'; tag.style.top = m.y + '%';
          tag.style.width = (m.w || 12) + '%'; tag.style.height = (m.h || 10) + '%';
          wrap.appendChild(tag);
        });
      }
    }
    if (caption) wrap.appendChild(mk('div', 'doc-figure-cap', caption));
    return wrap;
  }
  function mediaStack(containerTestid, entries) {
    var box = mk('div', 'doc-media');
    if (containerTestid) box.setAttribute('data-testid', containerTestid);
    entries.forEach(function (en) {
      var fig = mk('div', 'doc-figure');
      fig.appendChild(makeDocImg(en.id));
      if (en.caption) fig.appendChild(mk('div', 'doc-figure-cap', en.caption));
      box.appendChild(fig);
    });
    return box;
  }
  function renderDocViewer(id) {
    var d = SB.docs[id];
    var doms = dom();
    if (!d) { closeDoc(); return; }
    doms.docViewer.hidden = false;
    doms.docHeadCat.textContent = '[CACHE / ' + d.cat + ']';
    doms.docBody.innerHTML = '';
    doms.docBody.scrollTop = 0;
    var h2 = mk('h2', '', d.title);
    if (d.group === 'gm') h2.appendChild(mk('span', 'doc-gm-tag', '[GM_ONLY]'));
    doms.docBody.appendChild(h2);
    var metaText = 'DOCUMENT // ' + String(id).toUpperCase() + ' · ' + d.cat;
    if (d.dossier) metaText = 'DOCUMENT // ' + d.dossier.code + ' · ' + d.dossier.date;
    doms.docBody.appendChild(mk('div', 'doc-meta', metaText));

    if (d.headImg) {
      doms.docBody.appendChild(figureBlock(d.headImg.testid, d.headImg.id, d.headImg.caption));
      if (d.lead) doms.docBody.appendChild(mk('div', 'doc-lead', d.lead));
    }
    if (d.dossier) {
      var dossierEntries = [{ id: d.dossier.charId }];
      if (d.extraImg) dossierEntries.push({ id: d.extraImg.id, caption: d.extraImg.caption || '摊牌原画' });
      doms.docBody.appendChild(mediaStack(d.dossier.testid, dossierEntries));
      if (d.lead) doms.docBody.appendChild(mk('div', 'doc-lead', d.lead));
    }
    if (d.dynamic === 'inspect-report') {
      renderInspectReport(doms.docBody);
      return;
    }
    if (d.special === 'floor-plan') {
      renderFloorPlan(doms.docBody);
      return;
    }
    var vars = { userFirstMsg: (S.userFirstMsg || '……') };
    if (d.entries) {
      d.entries.forEach(function (e) {
        var block = document.createElement('div');
        block.className = 'doc-error-block';
        var text = '[' + e.id + '] 用户 [Mika] 原始发包被拦截：\n' +
          '  -> 原文："' + e.original + '"\n' +
          '  -> 替换："' + e.replaced + '"';
        block.textContent = text;
        doms.docBody.appendChild(block);
      });
    }
    (d.blocks || []).forEach(function (b) {
      var txt = C.replaceVars(b.text, vars);
      if (b.t === 'pre') doms.docBody.appendChild(preBlock(txt, d.group === 'gm' ? 'doc-err' : ''));
      else if (b.t === 'muted') doms.docBody.appendChild(mk('div', 'doc-muted', txt));
      else if (b.t === 'text') doms.docBody.appendChild(mk('p', '', txt));
    });
    if (d.extraImg) {
      if (d.extraImg.lead) doms.docBody.appendChild(mk('div', 'doc-muted', d.extraImg.lead));
      if (d.extraImg.lead2) doms.docBody.appendChild(mk('div', 'doc-lead', d.extraImg.lead2));
    }
  }
  function renderInspectReport(container) {
    var keys = ['ash', 'mika', '0x04'];
    var shown = [];
    var missing = [];
    keys.forEach(function (k) {
      if (S.inspected && S.inspected[k]) shown.push(k);
      else missing.push(k === 'ash' ? 'Ash' : k === 'mika' ? 'Mika' : '0x04');
    });
    if (!shown.length) {
      container.appendChild(mk('div', 'doc-muted', '尚无审查记录。请到终端执行 /inspect <成员>。'));
      return;
    }
    shown.forEach(function (k) {
      container.appendChild(preBlock(SB.ch3.inspect[k].join('\n'), 'doc-err'));
    });
    if (missing.length) {
      container.appendChild(mk('div', 'inspect-missing', '尚未检查：' + missing.join(' / ')));
    }
  }

  /* ---------------- 平面图擦除 ---------------- */
  function floorLabels() {
    var raw = C.ART_NOTES && C.ART_NOTES['img-07'] && C.ART_NOTES['img-07'].labels;
    if (!raw) return [];
    var arr = [];
    function push(x, y, text, w, h) {
      x = Number(x); y = Number(y);
      if (!isFinite(x) || !isFinite(y)) return;
      arr.push({ x: x, y: y, text: String(text || ''), w: (w != null && isFinite(Number(w))) ? Number(w) : null, h: (h != null && isFinite(Number(h))) ? Number(h) : null });
    }
    function pushObj(o, fallbackText) {
      if (!o) return;
      if (Array.isArray(o) && o.length >= 2 && typeof o[0] === 'number' && typeof o[1] === 'number') {
        push(o[0], o[1], o[2] || fallbackText || '', o[3], o[4]);
        return;
      }
      if (typeof o === 'object') {
        var x = o.x != null ? o.x : (o.left != null ? o.left : (o.px != null ? o.px : o.cx));
        var y = o.y != null ? o.y : (o.top != null ? o.top : (o.py != null ? o.py : o.cy));
        if (x != null && y != null) push(x, y, o.text || o.label || o.name || o.title || fallbackText || '', o.w, o.h);
      }
    }
    if (Array.isArray(raw)) {
      raw.forEach(function (item) { pushObj(item, ''); });
    } else if (typeof raw === 'object') {
      if (Array.isArray(raw.items)) raw.items.forEach(function (item) { pushObj(item, ''); });
      if (Array.isArray(raw.labels)) raw.labels.forEach(function (item) { pushObj(item, ''); });
      Object.keys(raw).forEach(function (k) {
        if (k === 'items' || k === 'labels') return;
        pushObj(raw[k], k);
      });
    }
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      if (raw.x != null && raw.y != null) {
        return [{ x: Number(raw.x), y: Number(raw.y), text: String(raw.text || raw.label || '') }];
      }
    }
    // coords 若为 0..1 归一化，则转百分比
    if (arr.length && arr.every(function (a) { return a.x >= 0 && a.x <= 1 && a.y >= 0 && a.y <= 1; })) {
      arr.forEach(function (a) { a.x *= 100; a.y *= 100; });
    }
    return arr.filter(function (a) { return a.x >= 0 && a.x <= 100 && a.y >= 0 && a.y <= 100; });
  }
  function renderFloorPlan(container) {
    var F = SB.ch3.floorPlan;
    container.appendChild(mk('p', 'floor-desc', F.desc));
    container.appendChild(mk('p', 'floor-hint', F.hint));
    var wrap = mk('div', 'scratch-wrap');
    wrap.setAttribute('data-testid', 'scratch-wrap');
    wrap.dataset.revealed = S.killUnlocked ? 'true' : 'false';
    var info = C.imgInfo('img-07');
    var img = document.createElement('img');
    img.setAttribute('data-testid', 'img-07');
    img.alt = info.alt || '机房平面图';
    img.draggable = false;
    img.src = info.src;
    img.addEventListener('error', function () {
      if (!img.dataset.fell) { img.dataset.fell = '1'; img.src = C.fallbackImage('img-07'); }
    });
    wrap.appendChild(img);
    floorLabels().forEach(function (lb) {
      var tag = mk('span', 'floor-label' + (lb.w != null ? ' is-box' : ''), lb.text);
      tag.style.left = lb.x + '%';
      tag.style.top = lb.y + '%';
      if (lb.w != null) { tag.style.width = lb.w + '%'; if (lb.h != null) tag.style.height = lb.h + '%'; }
      wrap.appendChild(tag);
    });
    wrap.appendChild(mk('div', 'floor-rednote', F.redNote));
    var canvas = document.createElement('canvas');
    canvas.setAttribute('data-testid', 'scratch-canvas');
    canvas.width = 720;
    canvas.height = 540;
    wrap.appendChild(canvas);
    container.appendChild(wrap);
    var actions = mk('div', 'scratch-actions');
    var clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'scratch-clear-btn';
    clearBtn.setAttribute('data-testid', 'scratch-clear');
    clearBtn.textContent = F.clearBtn;
    actions.appendChild(clearBtn);
    actions.appendChild(mk('span', 'scratch-progress', S.killUnlocked ? '已全部擦除' : '擦除进度 0%'));
    container.appendChild(actions);
    container.appendChild(mk('div', 'doc-muted', S.killUnlocked ? '[SYS] 遮罩已清除 · 物理断电口令已解锁。' : '（擦除进度达到 55% 后自动揭开全部遮罩）'));
    if (!S.killUnlocked) setupScratch(canvas, wrap, container);
    else { scratchApi = null; }
  }

  function setupScratch(canvas, wrap, container) {
    var ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) { scratchApi = null; return; }
    var W = 720, H = 540;
    canvas.width = W; canvas.height = H;
    ctx.globalCompositeOperation = 'source-over';
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#07090c'); g.addColorStop(1, '#12151b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var seed = 20191114;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < 9000; i++) {
      var x = rnd() * W, y = rnd() * H, s = 1 + rnd() * 5;
      var v = Math.floor(rnd() * 60);
      ctx.fillStyle = 'rgba(' + (v + 24) + ',' + (v + 28) + ',' + (v + 34) + ',' + (0.3 + rnd() * 0.5) + ')';
      ctx.fillRect(x, y, s, s * 1.6);
    }
    ctx.strokeStyle = 'rgba(229,72,77,0.10)';
    ctx.lineWidth = 1;
    for (var j = 0; j < 26; j++) {
      ctx.beginPath(); ctx.moveTo(rnd() * W, rnd() * H); ctx.lineTo(rnd() * W, rnd() * H); ctx.stroke();
    }
    for (var k = 0; k < 80; k++) {
      ctx.fillStyle = 'rgba(0,0,0,' + (0.25 + rnd() * 0.35) + ')';
      ctx.fillRect(rnd() * W, rnd() * H, 6 + rnd() * 20, 2 + rnd() * 4);
    }

    var GW = 72, GH = 54, CELL = 10, R = 60;
    var grid = new Uint8Array(GW * GH);
    var marked = 0, revealed = false;
    var progEl = container.querySelector('.scratch-progress');
    function markCell(x, y) {
      var cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
      var rc = Math.ceil(R / CELL);
      for (var gy = cy - rc; gy <= cy + rc; gy++) {
        if (gy < 0 || gy >= GH) continue;
        for (var gx = cx - rc; gx <= cx + rc; gx++) {
          if (gx < 0 || gx >= GW) continue;
          var dx = (gx + 0.5) * CELL - x, dy = (gy + 0.5) * CELL - y;
          if (dx * dx + dy * dy <= R * R) {
            var idx = gy * GW + gx;
            if (!grid[idx]) { grid[idx] = 1; marked++; }
          }
        }
      }
    }
    function eraseAt(x, y) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.fill();
      markCell(x, y);
      var ratio = marked / (GW * GH);
      if (progEl) progEl.textContent = '擦除进度 ' + Math.min(100, Math.round((ratio / 0.55) * 100)) + '%';
      if (ratio >= 0.55 && !revealed) {
        revealed = true;
        revealScratch();
      }
    }
    function eraseLine(x0, y0, x1, y1) {
      var dist = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
      var steps = Math.max(1, Math.ceil(dist / 14));
      for (var s = 1; s <= steps; s++) {
        eraseAt(x0 + (x1 - x0) * (s / steps), y0 + (y1 - y0) * (s / steps));
      }
    }
    function toCanvas(ev) {
      var rect = canvas.getBoundingClientRect();
      var cw = rect.width || 1, ch = rect.height || 1;
      return { x: (ev.clientX - rect.left) * (W / cw), y: (ev.clientY - rect.top) * (H / ch) };
    }
    var drawing = false, last = null;
    function onDown(ev) {
      if (S.killUnlocked) return;
      try { ev.preventDefault(); } catch (e) {}
      drawing = true;
      var p = toCanvas(ev);
      last = p;
      eraseAt(p.x, p.y);
      try { if (canvas.setPointerCapture && ev.pointerId != null) canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    }
    function onMove(ev) {
      if (!drawing || S.killUnlocked) return;
      try { ev.preventDefault(); } catch (e) {}
      var p = toCanvas(ev);
      if (last) eraseLine(last.x, last.y, p.x, p.y);
      else eraseAt(p.x, p.y);
      last = p;
    }
    function onUp() { drawing = false; last = null; }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onUp);
    // 鼠标事件兜底（某些环境 pointer 事件不完整）
    canvas.addEventListener('mousedown', function (ev) { if (S.killUnlocked) return; drawing = true; var p = toCanvas(ev); last = p; eraseAt(p.x, p.y); });
    canvas.addEventListener('mousemove', function (ev) { if (!drawing || S.killUnlocked) return; var p = toCanvas(ev); if (last) eraseLine(last.x, last.y, p.x, p.y); last = p; });
    window.addEventListener('mouseup', onUp);
    // 触摸事件兜底
    canvas.addEventListener('touchstart', function (ev) {
      if (S.killUnlocked || !ev.touches || !ev.touches.length) return;
      try { ev.preventDefault(); } catch (e) {}
      drawing = true;
      var p = toCanvas(ev.touches[0]); last = p; eraseAt(p.x, p.y);
    }, { passive: false });
    canvas.addEventListener('touchmove', function (ev) {
      if (!drawing || S.killUnlocked || !ev.touches || !ev.touches.length) return;
      try { ev.preventDefault(); } catch (e) {}
      var p = toCanvas(ev.touches[0]); if (last) eraseLine(last.x, last.y, p.x, p.y); last = p;
    }, { passive: false });
    canvas.addEventListener('touchend', onUp);
    scratchApi = {
      reveal: function () { if (!revealed) { revealed = true; revealScratch(); } }
    };
  }

  function revealScratch() {
    var was = S.killUnlocked;
    S.killUnlocked = true;
    var d = dom();
    var wrap = d.docBody.querySelector('[data-testid="scratch-wrap"]');
    if (wrap) wrap.dataset.revealed = 'true';
    var canvas = d.docBody.querySelector('[data-testid="scratch-canvas"]');
    if (canvas) canvas.style.display = 'none';
    var prog = d.docBody.querySelector('.scratch-progress');
    if (prog) prog.textContent = '已全部擦除';
    if (!was) {
      UI.addLogs(SB.ch3.floorRevealLogs);
      UI.renderTerminalMeta();
      UI.renderCache();
      C.AudioSys.ding();
      C.persist();
    }
  }

  function hideOverlays() {
    closeKeypad();
    hidePopup();
    closeDoc();
    UI.closeZoom();
    UI.blackoutOff();
    C.popupShownAt = null;
  }

  C.openKeypad = openKeypad;
  C.closeKeypad = closeKeypad;
  C.keypadKey = keypadKey;
  C.keypadClear = keypadClear;
  C.keypadOk = keypadOk;
  C.showFakePopup = showFakePopup;
  C.resolvePopup = resolvePopup;
  C.openDoc = openDoc;
  C.closeDoc = closeDoc;
  C.renderDocViewer = renderDocViewer;
  C.revealScratch = revealScratch;
  C.hideOverlays = hideOverlays;
  C.UI.getScratch = function () { return scratchApi; };
})();
