// 抖音小站版入口：Feed + 详情双场景、安全区布局、生命周期与首屏就绪
import { UI } from './ui.js';
import { createFeed } from './scenes/feed.js';

const ready = dy.deferFeedReady();
if (typeof dy.setPreferredFramesPerSecond === 'function') {
  try { dy.setPreferredFramesPerSecond(60); } catch (e) { /* ignore */ }
}
const canvas = document.getElementById('game');
const ui = new UI(canvas);
const state = { time: 0, dt: 0, visible: true, scene: 'feed', snapshot: null };

const ctx = { canvas, ui, state, snapshot: null };

let active = null;
let activeName = '';
let detailScene = null;
let detailPromise = null;
let detailEntering = false;
const feed = createFeed(ctx);

function loadDetail() {
  if (detailScene) return Promise.resolve(detailScene);
  if (!detailPromise) {
    detailPromise = import('./scenes/detail.js')
      .then((mod) => mod.createDetail(ctx))
      .then((scene) => { detailScene = scene; if (state.scene === 'detail') showScene('detail'); return scene; })
      .catch((err) => { detailPromise = null; console.warn('[endless] detail load failed', err); return null; });
  }
  return detailPromise;
}
function showScene(name) {
  if (activeName === name && active) return;
  if (active && active.unmount) active.unmount();
  if (name === 'feed') { active = feed; activeName = 'feed'; if (active.mount) active.mount(); }
  else if (detailScene) { active = detailScene; activeName = 'detail'; if (active.mount) active.mount(); }
  else { active = null; activeName = ''; loadDetail(); }
}
function layoutAll() {
  ui.applySnapshot(ctx.snapshot);
  state.snapshot = ctx.snapshot;
  if (active && active.layout) active.layout();
}
function resize() {
  const W = Math.max(1, window.innerWidth || 390);
  const H = Math.max(1, window.innerHeight || 844);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ui.resize(W, H, dpr);
  layoutAll();
}
function eventPos(ev) {
  const r = canvas.getBoundingClientRect();
  if (r.width > 0 && r.height > 0 && Number.isFinite(ev.clientX) && Number.isFinite(ev.clientY)) {
    return { x: ((ev.clientX - r.left) / r.width) * ui.W, y: ((ev.clientY - r.top) / r.height) * ui.H };
  }
  return null;
}
let downPos = null;
canvas.addEventListener('pointerdown', (ev) => {
  const p = eventPos(ev); if (!p) return;
  downPos = p;
  if (activeName === 'feed') active.pointerDown(p.x, p.y);
  else if (active && active.pointerDown) active.pointerDown(p.x, p.y);
}, { passive: false });
canvas.addEventListener('pointermove', (ev) => {
  const p = eventPos(ev); if (!p) return;
  if (activeName === 'detail' && active && active.pointerMove) active.pointerMove(p.x, p.y);
}, { passive: false });
canvas.addEventListener('pointerup', (ev) => {
  const p = eventPos(ev) || downPos || { x: 0, y: 0 };
  if (activeName === 'feed') {
    const action = active.pointerUp(p.x, p.y);
    if (action === 'enter-detail' && !detailEntering) {
      detailEntering = true;
      Promise.resolve().then(() => (typeof dy.enterDetail === 'function' ? dy.enterDetail() : null)).catch(() => {}).finally(() => { detailEntering = false; });
    }
  } else if (active && active.pointerUp) active.pointerUp(p.x, p.y);
  downPos = null;
}, { passive: false });
canvas.addEventListener('pointercancel', () => {
  if (activeName === 'feed') active.pointerCancel && active.pointerCancel();
  else if (active && active.pointerCancel) active.pointerCancel();
  downPos = null;
}, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault && e.preventDefault());

let rafId = null;
let lastTime = performance.now();
let firstFrame = false;
let readySent = false;
let disposed = false;
function frame(now) {
  if (disposed) return;
  rafId = requestAnimationFrame(frame);
  let dt = (now - lastTime) / 1000; lastTime = now;
  if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1;
  state.dt = dt; state.time += dt;
  if (active) {
    if (active.update) active.update(dt, state.time);
    if (active.render) active.render(state.time, dt);
    if (!firstFrame) {
      firstFrame = true;
      if (!readySent) {
        readySent = true;
        try { ready(); } catch (e) { /* ignore */ }
        setTimeout(() => { loadDetail(); }, 300);
      }
    }
  }
}
function boot() {
  resize();
  try {
    if (typeof dy.watchSafeArea === 'function') {
      ctx.safeSub = dy.watchSafeArea((next) => { ctx.snapshot = next; state.snapshot = next; layoutAll(); });
    }
  } catch (e) { /* ignore */ }
  if (!ctx.snapshot) {
    ctx.snapshot = { safeArea: { left: 10, top: Math.max(20, ui.H * 0.06), right: ui.W - 10, bottom: ui.H - Math.max(28, ui.H * 0.08) }, avoidAreas: [] };
    layoutAll();
  }
  try {
    dy.onLifecycleChange((s) => {
      state.visible = s.visible !== false;
      const next = s.scene === 'detail' ? 'detail' : 'feed';
      const changed = next !== state.scene;
      state.scene = next;
      if (!state.visible) {
        if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
        if (active && active.onHide) active.onHide();
        return;
      }
      if (changed || activeName !== next) { layoutAll(); showScene(next); }
      else if (active && active.onShow) active.onShow();
      lastTime = performance.now();
      if (rafId === null) rafId = requestAnimationFrame(frame);
    });
  } catch (e) { /* ignore */ }
  window.addEventListener('resize', resize);
  window.addEventListener('pagehide', () => {
    disposed = true;
    if (active && active.onHide) active.onHide();
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  });
  window.addEventListener('pageshow', () => {
    if (!disposed) return; disposed = false;
    lastTime = performance.now(); rafId = requestAnimationFrame(frame);
  });
  showScene('feed');
  lastTime = performance.now();
  rafId = requestAnimationFrame(frame);
}
boot();
