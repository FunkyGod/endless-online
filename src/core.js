/* 《ENDLESS // 永不下线》核心：常量、存档、状态、音频、美术兜底 */
(function () {
  'use strict';

  var SB = window.ENDLESS_STORY;
  var META_KEY = 'endless.meta.v1';
  var SAVE_KEY = 'endless.save.v1';
  var STATES = ['PROLOGUE', 'CH1', 'CH2_SAVEPOINT', 'CH2_LOOP', 'CH3', 'FINALE', 'ENDING'];
  var GAME_STATES = ['PROLOGUE', 'CH1', 'CH2_SAVEPOINT', 'CH2_LOOP', 'CH3', 'FINALE'];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function tid(id, root) { return (root || document).querySelector('[data-testid="' + id + '"]'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function urlParam(k) {
    try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; }
  }
  var PARAM_FAST = urlParam('fast') === '1';
  var PARAM_FRESH = urlParam('fresh') === '1';
  var FAKE_HOUR = (function () {
    var v = urlParam('fakeHour');
    if (v == null || v === '') return null;
    var n = parseInt(v, 10);
    return (isFinite(n) && n >= 0 && n <= 23) ? n : null;
  })();

  /* ---------------- 设置与元数据 ---------------- */
  function defaultMeta() { return { endings: [], sound: true, hum: false, fast: false }; }
  function loadMeta() {
    try {
      var raw = localStorage.getItem(META_KEY);
      if (!raw) return defaultMeta();
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return defaultMeta();
      var m = defaultMeta();
      if (Array.isArray(o.endings)) m.endings = o.endings.filter(function (x) { return x === 'A' || x === 'B' || x === 'C'; });
      m.sound = o.sound !== false;
      m.hum = o.hum === true;
      m.fast = o.fast === true;
      return m;
    } catch (e) { return defaultMeta(); }
  }
  var meta = loadMeta();
  function saveMeta() {
    try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {}
  }
  var FAST_RUNTIME = PARAM_FAST;
  try { if (localStorage.getItem('endless_fast') === '1') FAST_RUNTIME = true; } catch (e) {}
  if (meta.fast) FAST_RUNTIME = true;
  function isFast() { return !!FAST_RUNTIME; }
  function fastDelay(ms) {
    if (!isFast()) return ms;
    if (ms <= 0) return 0;
    return Math.max(12, Math.round(ms * 0.15));
  }
  function prefersReducedMotion() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function getHour() { return FAKE_HOUR != null ? FAKE_HOUR : new Date().getHours(); }
  function localHHMM() {
    var d = new Date();
    return pad2(getHour()) + ':' + pad2(d.getMinutes());
  }
  function isLateNight() { var h = getHour(); return h >= 0 && h < 5; }
  function vibrate(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  /* ---------------- 状态 ---------------- */
  function freshState() {
    return {
      version: 1, state: 'TITLE', chapter: 0,
      userFirstMsg: '', lastUserMsg: '', firstMsgSent: false,
      ch1North: 0, doorOpen: false, ch1Rest: false, ch1IntroDone: false,
      mikaRecallStarted: false, mikaRecalled: false, recallFollowupDone: false,
      ch2Backs: 0, loopRound: 1, loopIntroDone: false, spIntroDone: false, spBusy: false,
      popupShown: false, popupDone: false, popupChoice: null, hesitation: null, backBusy: false,
      inspected: { ash: false, mika: false, '0x04': false },
      zero04Climax: false, killUnlocked: false, inspectReportUnlocked: false,
      farewellAsh: false, farewellMika: false, farewellBothNotified: false,
      online: '0004', ping: '18ms',
      timerMode: 'idle', timerSecs: 300,
      terminalLog: [], chats: { squad: [], mika: [], zero04: [] }, chatSeq: 0,
      cacheDocs: [], cacheRead: [],
      tab: 'terminal', channel: 'squad',
      unread: { squad: 0, mika: 0, '0x04': 0 },
      ending: null, archiveEndings: [],
      syncDone: false, stuckWarnLogged: false, stuckLinesAdded: false,
      coordHintShown: false, noticeIdx: 0, waitIdx: 0,
      ch3IntroDone: false, finaleIntroDone: false, gotoBusy: false,
      forceCloseCount: 0, lowBatteryChecked: false,
      visitedCh3: false, extraMedia: []
    };
  }
  function hydrate(o) {
    var s = freshState();
    if (o && typeof o === 'object') {
      for (var k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) s[k] = o[k]; }
    }
    s.version = 1;
    if (!s.chats || typeof s.chats !== 'object') s.chats = { squad: [], mika: [], zero04: [] };
    ['squad', 'mika', 'zero04'].forEach(function (k) { if (!Array.isArray(s.chats[k])) s.chats[k] = []; });
    if (!s.inspected || typeof s.inspected !== 'object') s.inspected = { ash: false, mika: false, '0x04': false };
    if (typeof s.inspected['0x04'] !== 'boolean') s.inspected['0x04'] = false;
    if (!s.unread || typeof s.unread !== 'object') s.unread = { squad: 0, mika: 0, '0x04': 0 };
    if (!Array.isArray(s.terminalLog)) s.terminalLog = [];
    if (!Array.isArray(s.cacheDocs)) s.cacheDocs = [];
    if (!Array.isArray(s.cacheRead)) s.cacheRead = [];
    if (!Array.isArray(s.archiveEndings)) s.archiveEndings = [];
    if (!Array.isArray(s.extraMedia)) s.extraMedia = [];
    s.archiveEndings = meta.endings.slice();
    return s;
  }

  var S = hydrate({});
  S.archiveEndings = meta.endings.slice();

  var corruptSaveFlag = false;
  function readSaveRaw() {
    var raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
    if (!raw) return null;
    try {
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object' || !o.state) throw new Error('bad save');
      if (STATES.indexOf(o.state) < 0) throw new Error('bad state');
      return o;
    } catch (e) { corruptSaveFlag = true; return null; }
  }
  function persist() {
    if (S.state === 'TITLE') return;
    S.archiveEndings = meta.endings.slice();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
  }
  function removeSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }

  /* ---------------- 异步任务管理 ---------------- */
  var asyncIds = new Set();
  var countdownInterval = null;
  var countupInterval = null;
  var glitchInterval = null;
  function later(fn, ms) {
    var id = setTimeout(function () { asyncIds.delete(id); fn(); }, ms);
    asyncIds.add(id);
    return id;
  }
  function stopCountdown() { if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; } }
  function stopCountup() { if (countupInterval) { clearInterval(countupInterval); countupInterval = null; } }
  function stopGlitch() { if (glitchInterval) { clearInterval(glitchInterval); glitchInterval = null; } }
  function clearAllAsync() {
    asyncIds.forEach(function (id) { clearTimeout(id); });
    asyncIds.clear();
    stopCountdown();
    stopCountup();
    stopGlitch();
    if (typeof cancelTyper === 'function') cancelTyper();
  }

  /* ---------------- 美术 ---------------- */
  var INLINE_ART = window.__ENDLESS_ART__ || null;
  var DEV_ART = window.__ENDLESS_DEV_ART__ || null;
  var ART = INLINE_ART || DEV_ART || null;
  var ART_IMAGES = (ART && ART.images) || {};
  var ART_HOTSPOTS = (ART && ART.hotspots) || {};
  var ART_NOTES = (ART && ART.notes) || {};
  var ART_AVATARS = (ART && ART.avatars) || {};

  var IMG_SIZE = {
    'img-01': [1000, 750], 'img-02': [900, 1600], 'img-03': [1000, 750], 'img-04': [900, 1000],
    'img-05': [1000, 750], 'img-06': [900, 1000], 'img-07': [1000, 750], 'img-08': [900, 1600],
    'img-09': [1000, 750], 'img-10': [1000, 750], 'img-11': [900, 1000], 'img-12': [900, 1600],
    'img-13': [1000, 750], 'img-14': [1000, 750], 'img-15': [1000, 750], 'img-16': [1000, 750],
    'img-17': [900, 1200], 'img-18': [1000, 750], 'img-19': [1000, 750], 'img-20': [1000, 750],
    'img-21': [900, 1600],
    'char-ash': [900, 1200], 'char-mika': [900, 1200], 'char-0x04': [900, 1200],
    'char-you': [900, 1200], 'char-k': [900, 1200]
  };
  var IMG_ALTS = {
    'img-09': '走廊公告板特写：受潮起皱的纸张、褪色值班表与玻璃裂缝。',
    'img-10': 'B1层错误日志打印件：旧打印纸、水渍与红笔圈注。',
    'img-11': '第五双鞋特写：系紧的鞋带与灰黑焦痕。',
    'img-12': '更暗的循环走廊监控画面：顶灯余光与地面纸条。',
    'img-13': '系统快照差异档案：左右双栏对比与红笔圈划。',
    'img-14': '2019-11-14 机房火灾夜监控残帧：3 号机柜浓烟与暗红火光。',
    'img-15': 'K 的运维工位桌面：值班表、工牌、对讲机与 CRT 绿光。',
    'img-16': '0x04 摊牌原画：屏幕内外完全对称的两个背影。',
    'img-17': 'SERVER-00 核心机柜间：黑色机柜阵列与中央绿色旧 CRT。',
    'img-18': '结局 A《替身登出》原画：走出 Room-009 后回望终端前的另一个你。',
    'img-19': '结局 B《永久维护》原画：空荡机房里亮着同一张空椅的屏幕。',
    'img-20': '结局 C《断电》原画：机柜熄灭后，清晨的光从 1 号应急出口透入。',
    'img-21': '标题主视觉：B1 走廊深处的四个背影与尽头铁门的绿光。',
    'char-ash': 'Ash：灰蓝冷调，旧外套、战术背包与工牌挂绳的侧影。',
    'char-mika': 'Mika：低饱和暗粉，耳机与旧便携终端，脸侧带雪花侵蚀。',
    'char-0x04': '0x04：黑底虚线轮廓与亮绿终端噪点，五官空白。',
    'char-you': '“你”：亮绿终端光映在侧脸，手端旧终端站在熄灯走廊。',
    'char-k': 'K：疲惫的运维背影与停在电闸上的手，背景是烧焦值班表。'
  };
  var DEFAULT_HOTSPOTS = {
    'img-02': [
      { id: 'door', label: '铁门', x: 39, y: 32, w: 36, h: 34 },
      { id: 'noticeboard', label: '公告板', x: 2, y: 34, w: 25, h: 32 },
      { id: 'light', label: '日光灯', x: 20, y: 8, w: 61, h: 10 }
    ],
    'img-04': [
      { id: 'shoe-1', label: '第1双鞋', x: 3, y: 78, w: 17, h: 17 },
      { id: 'shoe-2', label: '第2双鞋', x: 22, y: 78, w: 17, h: 17 },
      { id: 'shoe-3', label: '第3双鞋', x: 41, y: 78, w: 17, h: 17 },
      { id: 'shoe-4', label: '第4双鞋', x: 60, y: 78, w: 17, h: 17 },
      { id: 'shoe-5', label: '第5双鞋', x: 79, y: 78, w: 17, h: 17 },
      { id: 'beds', label: '四张行军床', x: 2, y: 30, w: 96, h: 45 }
    ],
    'img-06': [{ id: 'savepoint', label: '保存点', x: 33, y: 42, w: 35, h: 12 }]
  };
  function hotspotsFor(id) {
    var a = ART_HOTSPOTS[id];
    if (Array.isArray(a) && a.length) return a;
    return DEFAULT_HOTSPOTS[id] || [];
  }
  function svgUri(svg) { return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg); }
  var FALLBACK_IMG = {};
  var FALLBACK_PALETTE = {
    'img-01': ['#171c24', '#2b3644', '#3EE0A8'], 'img-02': ['#0e1218', '#242b35', '#3EE0A8'],
    'img-03': ['#14181f', '#2c333d', '#D6DCE5'], 'img-04': ['#12151b', '#2a2f37', '#3EE0A8'],
    'img-05': ['#1e2228', '#3a3f47', '#D6DCE5'], 'img-06': ['#0c1410', '#1f3b2f', '#3EE0A8'],
    'img-07': ['#17130f', '#3a2d22', '#E5484D'], 'img-08': ['#020304', '#0c1512', '#3EE0A8'],
    'img-09': ['#15130f', '#2c2620', '#D6DCE5'], 'img-10': ['#1b1915', '#35302a', '#E5484D'],
    'img-11': ['#101216', '#2a2b2e', '#D8A657'], 'img-12': ['#080b10', '#161d27', '#3EE0A8'],
    'img-13': ['#1c1a15', '#38332a', '#E5484D'], 'img-14': ['#0d0808', '#2e1512', '#E5484D'],
    'img-15': ['#12150f', '#2a3024', '#3EE0A8'], 'img-16': ['#050b09', '#0f2a22', '#3EE0A8'],
    'img-17': ['#050708', '#11181d', '#3EE0A8'], 'img-18': ['#0a1118', '#1d3344', '#D6DCE5'],
    'img-19': ['#070c0a', '#13241d', '#3EE0A8'], 'img-20': ['#101214', '#3a3f44', '#D8A657'],
    'img-21': ['#0a0c10', '#1d242d', '#3EE0A8'],
    'char-ash': ['#131b24', '#2a3a4b', '#9FB3C8'], 'char-mika': ['#20161a', '#3d2a32', '#C9859A'],
    'char-0x04': ['#050807', '#0e1d18', '#3EE0A8'], 'char-you': ['#0a1512', '#16332b', '#3EE0A8'],
    'char-k': ['#141414', '#2e2b28', '#D8A657']
  };
  function fallbackImage(id) {
    if (FALLBACK_IMG[id]) return FALLBACK_IMG[id];
    var sz = IMG_SIZE[id] || [1000, 750];
    var pal = FALLBACK_PALETTE[id] || ['#101318', '#222933', '#3EE0A8'];
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + sz[0] + '" height="' + sz[1] + '" viewBox="0 0 ' + sz[0] + ' ' + sz[1] + '">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + pal[0] + '"/><stop offset="1" stop-color="' + pal[1] + '"/></linearGradient>' +
      '<pattern id="n" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="none"/><rect x="1" y="2" width="1" height="1" fill="rgba(255,255,255,0.09)"/><rect x="4" y="5" width="1" height="1" fill="rgba(0,0,0,0.3)"/></pattern></defs>' +
      '<rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#n)"/>' +
      '<rect x="8%" y="10%" width="84%" height="80%" rx="14" fill="none" stroke="rgba(214,220,229,0.12)" stroke-width="2"/>' +
      '<circle cx="50%" cy="44%" r="16%" fill="none" stroke="' + pal[2] + '" stroke-opacity="0.25" stroke-width="3" stroke-dasharray="8 10"/>' +
      '<text x="50%" y="92%" text-anchor="middle" font-family="monospace" font-size="' + Math.round(sz[0] / 26) + '" fill="rgba(214,220,229,0.38)">[ ' + id.toUpperCase() + ' · 图像信号丢失 ]</text></svg>';
    FALLBACK_IMG[id] = svgUri(svg);
    return FALLBACK_IMG[id];
  }
  function imgInfo(id) {
    var a = ART_IMAGES[id];
    if (a && a.src) {
      return { src: a.src, w: a.w || (IMG_SIZE[id] ? IMG_SIZE[id][0] : 1000), h: a.h || (IMG_SIZE[id] ? IMG_SIZE[id][1] : 750), alt: a.alt || SB.common.imgFailAlt, real: true };
    }
    var sz = IMG_SIZE[id] || [1000, 750];
    return { src: fallbackImage(id), w: sz[0], h: sz[1], alt: IMG_ALTS[id] || SB.common.imgFailAlt, real: false };
  }
  var FALLBACK_AVATARS = {
    ash: svgUri('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" rx="10" fill="#1c2530"/><rect x="4" y="4" width="72" height="72" rx="8" fill="none" stroke="#5f7186" stroke-dasharray="3 3"/><text x="40" y="52" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="36" fill="#9fb3c8">A</text></svg>'),
    mika: svgUri('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" rx="10" fill="#2b1c22"/><path d="M18 20 L40 44 L62 18 L52 58 L26 60 Z" fill="none" stroke="#c9859a" stroke-width="2"/><path d="M40 44 L42 74 M26 60 L14 70" stroke="#c9859a" stroke-width="2"/><text x="40" y="52" text-anchor="middle" font-family="monospace" font-size="26" fill="#c9859a">M</text></svg>'),
    '0x04': svgUri('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" rx="10" fill="#07090c"/><rect x="6" y="6" width="68" height="68" rx="6" fill="none" stroke="#39424f" stroke-dasharray="5 4"/><text x="40" y="45" text-anchor="middle" font-family="monospace" font-size="13" fill="#4d5866">0x04</text></svg>'),
    '0x04-synced': svgUri('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" rx="10" fill="#0a1512"/><rect x="5" y="5" width="70" height="70" rx="8" fill="none" stroke="#3EE0A8" stroke-width="2"/><text x="40" y="50" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="26" fill="#3EE0A8">&gt;_</text></svg>'),
    you: svgUri('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" rx="10" fill="#0a1512"/><rect x="5" y="5" width="70" height="70" rx="8" fill="none" stroke="#3EE0A8" stroke-width="2"/><text x="40" y="50" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="26" fill="#3EE0A8">&gt;_</text></svg>')
  };
  function avatarSrc(key) {
    var a = ART_AVATARS[key];
    if (a) return a;
    return FALLBACK_AVATARS[key] || FALLBACK_AVATARS['0x04'];
  }

  /* ---------------- 音频（WebAudio 合成，全部异常保护） ---------------- */
  var AudioSys = {
    ctx: null, hum: null, humGain: null,
    ensure: function () {
      try {
        if (!this.ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          this.ctx = new AC();
        }
        if (this.ctx.state === 'suspended') { this.ctx.resume().catch(function () {}); }
        return this.ctx;
      } catch (e) { return null; }
    },
    tone: function (freq, dur, type, gain, delay) {
      if (!meta.sound) return;
      try {
        var ctx = this.ensure();
        if (!ctx) return;
        var t0 = ctx.currentTime + (delay || 0);
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = type || 'square';
        o.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.03), t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.05));
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + (dur || 0.05) + 0.03);
      } catch (e) {}
    },
    tick: function () { this.tone(860 + Math.random() * 200, 0.016, 'square', 0.01); },
    ding: function () {
      var base = (S.chapter >= 3) ? 392 : 466;
      this.tone(base, 0.16, 'sine', 0.06);
      this.tone(base * 1.5, 0.12, 'sine', 0.03, 0.06);
    },
    error: function () { this.tone(140, 0.16, 'sawtooth', 0.035); },
    startHum: function () {
      try {
        if (this.hum || !meta.sound || !meta.hum) return;
        var ctx = this.ensure();
        if (!ctx) return;
        var osc = ctx.createOscillator();
        var filter = ctx.createBiquadFilter();
        var g = ctx.createGain();
        osc.type = 'sawtooth'; osc.frequency.value = 48;
        filter.type = 'lowpass'; filter.frequency.value = 160;
        g.gain.value = 0.005;
        osc.connect(filter); filter.connect(g); g.connect(ctx.destination);
        osc.start();
        this.hum = osc; this.humGain = g;
      } catch (e) {}
    },
    stopHum: function () {
      try {
        if (this.hum) { this.hum.stop(); this.hum.disconnect(); this.hum = null; this.humGain = null; }
      } catch (e) { this.hum = null; this.humGain = null; }
    }
  };

  /* ---------------- 数据辅助（不触 DOM） ---------------- */
  function addDocToState(id) {
    if (!SB.docs[id]) return false;
    if (S.cacheDocs.indexOf(id) >= 0) return false;
    S.cacheDocs.push(id);
    S.cacheDocs.sort(function (a, b) { return (SB.docs[a].order || 99) - (SB.docs[b].order || 99); });
    return true;
  }
  function findMsgByTag(channel, tag) {
    var arr = S.chats[channel] || [];
    for (var i = 0; i < arr.length; i++) { if (arr[i].tag === tag) return arr[i]; }
    return null;
  }
  function replaceVars(str, vars) {
    var out = String(str);
    Object.keys(vars).forEach(function (k) { out = out.split('{' + k + '}').join(String(vars[k])); });
    return out;
  }

  window.ENDLESS_CORE = {
    SB: SB, META_KEY: META_KEY, SAVE_KEY: SAVE_KEY, STATES: STATES, GAME_STATES: GAME_STATES,
    $: $, tid: tid, pad2: pad2, urlParam: urlParam, PARAM_FAST: PARAM_FAST, PARAM_FRESH: PARAM_FRESH,
    FAKE_HOUR: FAKE_HOUR, meta: meta, saveMeta: saveMeta, isFast: isFast, fastDelay: fastDelay,
    prefersReducedMotion: prefersReducedMotion, getHour: getHour, localHHMM: localHHMM, isLateNight: isLateNight,
    vibrate: vibrate, S: S, freshState: freshState, hydrate: hydrate, persist: persist, removeSave: removeSave,
    readSaveRaw: readSaveRaw, isCorruptSave: function () { return corruptSaveFlag; },
    later: later, clearAllAsync: clearAllAsync, stopCountdown: stopCountdown, stopCountup: stopCountup, stopGlitch: stopGlitch,
    setCountdown: function (iv) { countdownInterval = iv; },
    setCountup: function (iv) { countupInterval = iv; },
    setGlitch: function (iv) { glitchInterval = iv; },
    ART: ART, ART_IMAGES: ART_IMAGES, ART_HOTSPOTS: ART_HOTSPOTS, ART_NOTES: ART_NOTES, ART_AVATARS: ART_AVATARS,
    IMG_SIZE: IMG_SIZE, IMG_ALTS: IMG_ALTS,
    hotspotsFor: hotspotsFor, fallbackImage: fallbackImage, imgInfo: imgInfo, avatarSrc: avatarSrc,
    AudioSys: AudioSys, addDocToState: addDocToState, findMsgByTag: findMsgByTag, replaceVars: replaceVars
  };
})();
