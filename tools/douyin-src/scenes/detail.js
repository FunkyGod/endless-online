// 抖音小站详情页：完整《ENDLESS // 永不下线》Canvas 2D 版（复用原版 content/core/flow 状态机）
export function createDetail(ctx) {
  const { ui } = ctx;
  let ready = false;
  let failed = null;
  let ctrl = null;
  let C = null;
  let mounted = false;
  let saveTimer = null;
  let pendingSave = null;
  let cloudReady = false;
  let saving = false;
  let restored = false;
  let lastNow = 0;

  function applyArchive(saved) {
    if (!saved || typeof saved !== 'object') return false;
    if (saved.meta && typeof saved.meta === 'object') {
      if (Array.isArray(saved.meta.endings)) C.meta.endings = saved.meta.endings.filter((x) => x === 'A' || x === 'B' || x === 'C');
      if (typeof saved.meta.sound === 'boolean') C.meta.sound = saved.meta.sound;
      if (typeof saved.meta.hum === 'boolean') C.meta.hum = saved.meta.hum;
    }
    const sv = saved.save;
    if (sv && typeof sv === 'object' && sv.state && sv.state !== 'TITLE' && sv.state !== 'ENDING') {
      const h = C.hydrate(sv);
      Object.keys(C.S).forEach((k) => { delete C.S[k]; });
      Object.assign(C.S, h);
      C.S.spBusy = false; C.S.backBusy = false; C.S.gotoBusy = false;
      try { C.persistOriginal = C.persist; } catch (e) {}
      return true;
    }
    return false;
  }
  function scheduleSave() {
    pendingSave = true;
    if (saveTimer) return;
    saveTimer = setTimeout(async () => {
      saveTimer = null;
      if (!pendingSave || saving) { if (pendingSave) scheduleSave(); return; }
      const text = pendingSave; pendingSave = null;
      if (typeof dy === 'undefined' || typeof dy.saveArchive !== 'function') return;
      saving = true;
      try {
        const payload = JSON.stringify({ v: 1, meta: C.meta, save: C.S });
        const r = await dy.saveArchive(payload);
        if (!r || !r.ok) console.warn('[endless] saveArchive failed', r && r.code);
      } catch (e) { /* ignore */ }
      saving = false;
      if (pendingSave) scheduleSave();
    }, 1500);
  }
  async function loadCloud() {
    try {
      if (typeof dy === 'undefined' || typeof dy.loadArchive !== 'function') return null;
      const r = await Promise.race([
        dy.loadArchive(),
        new Promise((res) => setTimeout(() => res(null), 1500)),
      ]);
      if (r && r.ok && r.exist && typeof r.archive === 'string') {
        try { return JSON.parse(r.archive); } catch (e) { return null; }
      }
    } catch (e) { /* ignore */ }
    return null;
  }
  async function init() {
    try {
      await import('../game/content.js');
      await import('../game/core.js');
      C = window.ENDLESS_CORE;
      const mod = await import('../game/endless-ui.js');
      ctrl = mod.installUI(ctx);
      const saved = await loadCloud();
      restored = applyArchive(saved);
      cloudReady = true;
      await import('../game/flow.js');
      const origPersist = C.persist;
      C.persist = function () {
        const r = origPersist.apply(this, arguments);
        scheduleSave();
        return r;
      };
      // 存档结构升级：同时持久化 meta
      const origSaveMeta = C.saveMeta;
      C.saveMeta = function () { const r = origSaveMeta.apply(this, arguments); scheduleSave(); return r; };
      ctrl.UI.renderAll();
      if (restored && C.F && typeof C.F.resumeRuntime === 'function') {
        try { C.F.resumeRuntime(); } catch (e) { console.warn('[endless] resume failed', e); }
      }
      ready = true;
    } catch (e) {
      failed = e;
      console.warn('[endless] init failed', e);
    }
  }
  function mount() {
    if (mounted) return;
    mounted = true;
    if (!ready && !failed) init();
  }
  function unmount() { mounted = false; }
  function layout() { if (ctrl) ctrl.redraw(); }
  function pointerDown(x, y) { if (ctrl) ctrl.pointerDown(x, y); }
  function pointerMove(x, y) { if (ctrl) ctrl.pointerMove(x, y); }
  function pointerUp(x, y) { if (ctrl) ctrl.pointerUp(x, y); }
  function pointerCancel() { if (ctrl) ctrl.pointerCancel(); }
  function update(dt) { lastNow += dt; }
  function render() {
    const c = ui.ctx;
    c.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0);
    if (!ready) {
      c.fillStyle = '#0B0D10'; c.fillRect(0, 0, ui.W, ui.H);
      ui.text(failed ? '载入失败，请关闭后重试' : '正在载入会话…', ui.W / 2, ui.H / 2, { size: 14, weight: 600, color: '#6B7785' });
      return;
    }
    ctrl.draw(1 / 60);
  }
  return { mount, unmount, layout, pointerDown, pointerMove, pointerUp, pointerCancel, update, render };
}
