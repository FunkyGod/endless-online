// Feed 沉浸流：主视觉 + 自绘入口按钮（单击进入详情）
const ART_SRC = 'assets/art/img-21.jpg';
export function createFeed(ctx) {
  const { ui } = ctx;
  let img = null;
  let imgTried = false;
  let pressed = false;
  let time = 0;
  let btn = { x: 0, y: 0, w: 0, h: 0 };
  function ensureImg() {
    if (imgTried) return; imgTried = true;
    try { img = new Image(); img.onload = () => {}; img.src = ART_SRC; } catch (e) { img = null; }
  }
  function layout() {
    const W = ui.W, H = ui.H;
    const h = Math.max(52, Math.min(62, H * 0.074));
    const y = ui.safe.bottom - 26 - h;
    const band = ui.symmetricBand(y - 10, y + h + 10);
    const w = Math.min(W * 0.78, Math.max(190, band.width - 16));
    btn = { x: band.cx - w / 2, y, w, h };
    return { W, H, cx: band.cx, band };
  }
  function pointerDown(x, y) {
    layout();
    pressed = x >= btn.x - 8 && x <= btn.x + btn.w + 8 && y >= btn.y - 8 && y <= btn.y + btn.h + 8;
    return null;
  }
  function pointerUp(x, y) {
    if (!pressed) return null;
    pressed = false; layout();
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) return 'enter-detail';
    return null;
  }
  function pointerCancel() { pressed = false; }
  function update(dt) { time += dt; }
  function mount() { ensureImg(); }
  function unmount() {}
  function render() {
    const c = ui.ctx; const { W, H, cx } = layout();
    c.save();
    c.fillStyle = '#0B0D10'; c.fillRect(0, 0, W, H);
    if (img && img.complete && img.naturalWidth > 0) {
      c.globalAlpha = 0.78;
      ui.drawCover(img, 0, 0, W, H);
      c.globalAlpha = 1;
    }
    // 暗角
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(5,7,10,0.82)');
    g.addColorStop(0.45, 'rgba(5,7,10,0.18)');
    g.addColorStop(0.75, 'rgba(5,7,10,0.55)');
    g.addColorStop(1, 'rgba(5,7,10,0.96)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const top = ui.safe.top + 16;
    // 终端角标
    c.strokeStyle = 'rgba(62,224,168,0.55)'; c.lineWidth = 1;
    c.strokeRect(ui.safe.left + 6, top - 8, ui.safe.right - ui.safe.left - 12, H - top - ui.safe.bottom + 40);
    ui.text('SERVER-00  ·  NODE-09', cx, top + 2, { size: 12, weight: 700, color: 'rgba(62,224,168,0.9)' });
    const ts = Math.min(52, Math.max(34, W * 0.125));
    ui.text('ENDLESS', cx, top + 62, { size: ts, weight: 900, color: '#D6DCE5' });
    ui.text('永不下线', cx, top + 62 + ts * 0.92, { size: ts * 0.78, weight: 900, color: '#3EE0A8' });
    c.fillStyle = '#3EE0A8'; c.fillRect(cx - 58, top + 62 + ts * 1.34, 116, 3);
    ui.text('伪界面互动式恐怖解谜 · 约 20–35 分钟', cx, top + 62 + ts * 1.34 + 24, { size: 13, weight: 600, color: 'rgba(214,220,229,0.78)' });
    ui.text('26 张原创原画 · 3 个结局 · 离线单机', cx, top + 62 + ts * 1.34 + 46, { size: 12, weight: 600, color: 'rgba(155,168,184,0.9)' });
    ui.text('完全免费 · 无广告 · 无内购', cx, top + 62 + ts * 1.34 + 68, { size: 11, weight: 600, color: 'rgba(107,119,133,0.95)' });
    // 入口按钮
    const oy = pressed ? 2 : 0;
    ui.rr(btn.x, btn.y + oy, btn.w, btn.h, 10);
    c.fillStyle = '#0F2A22'; c.fill();
    c.strokeStyle = '#3EE0A8'; c.lineWidth = 2; c.stroke();
    ui.text('[ 接入服务器 · 开始解谜 ]', btn.x + btn.w / 2, btn.y + oy + btn.h / 2 + 1, { size: Math.min(18, ui.fitText('[ 接入服务器 · 开始解谜 ]', btn.w - 24, 18, 13, 800)), weight: 800, color: '#3EE0A8' });
    ui.text('> 正在等待接入...', cx, ui.safe.bottom - 6, { size: 11, weight: 600, color: 'rgba(107,119,133,0.9)' });
    c.restore();
  }
  return { mount, unmount, layout, pointerDown, pointerUp, pointerCancel, update, render };
}
