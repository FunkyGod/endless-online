# ENDLESS // 永不下线

> 服务器第 0 扇区 · 2019 旧客户端 v1.04
> 一款完全免费、无广告、无内购的移动端竖屏伪界面图文恐怖解谜游戏。

你下载了一款 2019 年停运的旧网游移植版，被自动编入固定小队 `[Room-009]`。三个队友看起来还在线，可他们的时间戳、头像和说话方式都不太对劲。停机倒计时卡死在 `00:00:01`，缓存里的错误日志、被撤回的私信、机房里多出来的第五双鞋……都在提示你：这台服务器从来没有真正关服。

游戏全程只需单手：在 **终端 / 频道 / 缓存** 三个 Tab 之间交叉比对线索、输入指令、擦除打码、做出选择。完整流程约 20–35 分钟，含 **26 张完整原画体系**（21 张场景/线索/结局原画 + 5 张角色概念原画）、**原画设定集图鉴**、**5 份成员档案**、**3 个可归档结局**（A《替身登出》/ B《永久维护》/ C《断电》）与若干隐藏彩蛋。

---

## 快速开始

### 方式一：直接打开单文件成品（离线、推荐分发）

```text
dist/endless-online.html
```

双击即可在浏览器（Chrome / Edge / Safari）中离线游玩。所有 CSS、JS、8 张场景图、头像均已 base64 内联，**不会发出任何网络请求**，也不会依赖 `fetch`/外链字体。

### 方式二：开发入口 + 本地静态服务器

```bash
# 零依赖 Node 静态服务器，默认 http://127.0.0.1:8080/
node scripts/serve.mjs
# 或指定端口
node scripts/serve.mjs 9000
```

然后访问 `http://127.0.0.1:8080/`（根目录 `index.html` 直接引用 `src/*.js` 与 `assets/art/*`）。
也可以直接用任意静态服务器（`python -m http.server` 等）托管项目根目录。

### 重新构建单文件

```bash
node scripts/build.mjs
# 等价于 npm run build
```

构建脚本会动态读取 `assets/art/manifest.json`（v2）中的 `images` 全部 26 张原画（`img-01..img-21` + `char-ash/mika/0x04/you/k`）与 5 个头像，连同 CSS/JS 一起内联进 `dist/endless-online.html`，同时把完整 `images / hotspots / notes / gallery / chars / avatars` 写入开发入口使用的 `src/art-data.js`。新图尚未落盘时会跳过缺失项并给出控制台提示，运行时自动使用内置 SVG 占位图（不显示空框、不出现 404 或报错）；美术全部落盘后重跑一次 `node scripts/build.mjs` 即可 26 图全量内联。

### URL 参数

| 参数 | 作用 |
|---|---|
| `?fast=1` | 快速模式：所有自动延迟缩短为 ≤0.15×（倒计时卡死 ≤0.2s、1.5s 撤回停留变 0.225s 等），逻辑、文案、震动调用不变；也可设 `localStorage.setItem('endless_fast','1')` |
| `?fresh=1` | 忽略现有存档，从标题页开始，且不改动已有存储 |
| `?fakeHour=2` | 覆盖“本地小时”（0–23），用于触发/测试凌晨 00:00–04:59 的同步日志彩蛋 |

---

## 玩法简介

1. **标题页**：以 `img-21` 主视觉作暗化背景（`title-art`，不挡文字与按钮）；`[ 接入服务器 ]` 开新局；有存档时出现 `[ 继续会话 ]`；`[ 原画设定集 ]` 打开 26 张原画图鉴；三个结局槽会记录已归档结局（A 解锁后标题页还有残留会话彩蛋）；`[ 清除档案 ]` 需二次确认。
2. **序章《维护公告》**：终端滚动 boot 日志，顶部广播倒计时从 `00:05:00` 跳到 `00:00:01` 后卡死。在 `#小队频道` 发出你的第一句话（≤80 字，会被系统记住并在后面反复回收），查看缓存里的《v1.04 补丁说明》，然后在终端执行 `/sync`。
3. **第一章《四人队与多余的脚步》**：在终端点 `[向北走]`（最多 3 次）、`[查看公告板]`、`[原地等待]`，观察走廊图上的门 / 公告板 / 灯管热区。查看公告板会追加公告板特写 `img-09`；点第五双鞋会追加鞋特写 `img-11`；缓存同时解锁《B1层错误日志（未清洗）》（带打印件头图 `img-10`）以及两份成员档案《档案：Ash（队长）》《档案：Mika（辅助）》（附角色原画 `char-ash` / `char-mika`）。留意 0x04 的坐标时间戳、`@ Mika` 私信从求救到被撤回替换的过程，以及错误日志里被拦截的方括号数字。凑齐三位密码，在铁门密码盘（或终端直接输入）开门。
4. **第二章《无限回廊与自我覆盖》**：休息室的“保存点”（`img-06` 仅在存档点出现）无论点 `[保存进度并退出]` 还是 `[离开终端]` 都会触发快照重载。循环走廊主场景换成更暗的 `img-12`，同时保留 `img-05` 纸条与动态叠字 `note-text`（你的第一句话）。对比《系统快照差异》（带双栏档案头图 `img-13`），找出真正的出口——连续 3 次 `[向后退]`。之后会出现一个带「游戏内模拟界面」水印的伪系统弹窗，无论允许或拒绝都会记录你的本地时间与真实犹豫时长，并解锁 `GM_READONLY`。
5. **第三章《管理员工单 #000》**：缓存里出现红色 `[GM_ONLY]` 目录（首屏头图 `img-15` K 的运维工位）：三份 2019 年火灾当晚的工单（#002 附火灾夜监控残帧 `img-14`）、一张烧焦的机房平面图与《档案：K（GM_K / 运维工程师）》（`char-k`）。此外新解锁《档案：0x04（替身）》（`char-0x04` + 摊牌原画 `img-16`）与《档案：[你]（玩家）》（`char-you`）。用手指/鼠标擦除平面图遮罩（≥55% 或点 `[ 一键擦除 ]`，三处标签坐标来自 manifest）解锁 `/kill -9 --all`。用 `/inspect Ash | Mika | 0x04` 审查三人底层状态，全部查完后 0x04 会在 `#小队频道` 摊牌，终端媒体区同时附加 `img-16`。随后前往第 0 扇区。
6. **终章《登出协议》**：`PING` 变为 `-999ms`。核心机柜间主场景 `img-17` 与 CRT 黑屏层 `img-08` 同时呈现。`#小队频道` 里 Ash 与 Mika 只会机械复读，0x04 仍可回应。三个结局各自有专属原画与题记：A→`img-18`、B→`img-19`、C→`img-20`。你可以：
   - 输入 `/logout --swap 0x04` → **结局 A《替身登出》**；
   - 输入 `/save`，或点击右上角 `[× 关闭]` 强退累计两次 → **结局 B《永久维护》**；
   - 先在 `#小队频道` 向 Ash 和 Mika 道别（含告别关键词），再输入 `/kill -9 --all` → **结局 C《断电》**。

> 提示：所有按钮、热区、指令输入框均已在界面给出；卡住时优先翻「缓存」，并留意频道里的未读红点。

---

## 完整指令表

终端指令不区分大小写，自动 trim 并合并多空格（如 `/SyNc`、`/Logout   --swap   0X04`、`/KILL  -9   --ALL` 均可）。

| 指令 / 输入 | 可用时机 | 效果 |
|---|---|---|
| `/sync`（或胶囊 `cmd-chip-sync`） | 序章，倒计时卡死后 | 输出状态刷新 5 行日志，计时器翻转为 `+00:00:01` 正计时，震动 + 暗闪，1.2s 后进入第一章。倒计时未卡死时提示 `[ERR] 倒计时尚未停滞。` |
| `319`（或密码盘输入 319） | 第一章，向北走满 3 次后 | 打开铁门，进入休息室；`ONLINE` 变 `0005` 约 3 秒后回到 `0004`。其它三位数提示 `[ERR] 密码错误。` |
| `/inspect Ash` | 第三章（终章不可用） | 输出 Ash 底层状态，含 `STATE: LOOPING (2,591 days)` |
| `/inspect Mika` | 第三章 | 输出 Mika 底层状态，含 `STATE: LOOPING (2,591 days)` |
| `/inspect 0x04` | 第三章 | 输出 0x04 底层状态，含 `STATE: SYNCING_WITH_USER（正在与你同步）`；三人全部检查后触发摊牌 |
| `/goto 0`、`/enter`（或胶囊 `cmd-chip-enter`、动作 `[前往第 0 扇区]`） | 第三章，0x04 摊牌后 | 进入终章；摊牌前提示 `[ERR] 核心扇区尚未开放。` |
| `/logout --swap 0x04`（或胶囊 `cmd-chip-logout`） | 终章 | 触发 **结局 A《替身登出》**；非终章提示 `[ERR] 替换登出仅在 Server-00 核心扇区可用。` |
| `/save`（或胶囊 `cmd-chip-save`） | 终章 | 触发 **结局 B《永久维护》**；非终章提示 `[ERR] 当前不在第 0 扇区，无法写入存档。` |
| `/kill -9 --all`（或胶囊 `cmd-chip-kill`） | 终章，且已在平面图解锁 | 若 Ash 与 Mika 的告别均已记录 → 触发 **结局 C《断电》**；否则中止并列出当前告别状态。未解锁时提示 `[ERR] 指令尚未解锁。` |
| `[× 关闭]`（`force-close`） | 终章 | 第一次仅警告；累计第二次触发 **结局 B《永久维护》** |
| 频道发送任意消息 | 任意章节 | 序章第一条成为 `userFirstMsg` / `lastUserMsg`；终章 `#小队频道` 的消息会按告别关键词与点名规则判定 Ash / Mika 告别 |
| 未知指令 | 任意章节 | `[ERR] 未知指令：{原文}。提示：线索通常在「缓存」里。` |

### 终章告别判定

- 关键词（不区分大小写）：`辛苦`、`再见`、`拜拜`、`晚安`、`睡`、`休息`、`谢谢`、`安息`、`走好`、`解脱`、`end`。
- 点名 `ash` / `@ash` / `艾什` / `队长` → 只记 Ash；点名 `mika` / `@mika` / `米卡` → 只记 Mika；**不点名任何一方**（如「辛苦了，可以睡了」）→ 同时记 Ash 与 Mika。
- 频道底部提供两枚快捷句：`Ash，辛苦了，晚安。`（`farewell-ash`）与 `Mika，晚安，可以睡了。`（`farewell-mika`）。
- 判定仅在 `#小队频道` 生效，私信里发会提示去小队频道。

---

## 原画设定集（图鉴）与成员档案

### 原画设定集

- 标题页点击 `[ 原画设定集 ]`（`gallery-btn`）打开全屏图鉴 `gallery-overlay`，顶部常驻提示「含剧透 · 通关后再看体验更佳」与副标题「26 张原画 · 场景 / 结局 / 角色」。
- 全部 26 张原画按 manifest v2 的 `gallery` 顺序与分组渲染：**场景原画** 18 张（`img-21, img-01, img-02, img-03, img-09, img-04, img-11, img-10, img-06, img-05, img-12, img-13, img-14, img-15, img-16, img-17, img-07, img-08`）、**结局原画** 3 张（`img-18..20`）、**角色原画** 5 张（`char-ash, char-mika, char-0x04, char-you, char-k`）。每项为 `gallery-item-<id>`，图片带 `data-art-id` 与 `alt`，含题名与一句说明。
- 点击任一项打开预览层 `gallery-preview`：大图 `gallery-preview-img`、题名、说明与 `[ 关闭预览 ]`；点击空白处或按 `Esc` 返回图鉴；`[ 关闭 ]`（`gallery-close`）关闭图鉴。
- 图鉴可在移动端滚动，390×844 与 320×568 均无横向溢出；**打开/关闭图鉴不会改动存档、进度或任何 `localStorage` 数据**。

### 五份成员档案（缓存文档）

| 文档 id | 标题 | 解锁时机 | 配图（容器 / 图片） |
|---|---|---|---|
| `dossier-ash` | 档案：Ash（队长） | 进入第一章 | `doc-img-dossier-ash` / `char-ash` |
| `dossier-mika` | 档案：Mika（辅助） | 进入第一章 | `doc-img-dossier-mika` / `char-mika` |
| `dossier-0x04` | 档案：0x04（替身） | 进入第三章 | `doc-img-dossier-0x04` / `char-0x04` + `img-16` |
| `dossier-you` | 档案：[你]（玩家） | 进入第三章 | `doc-img-dossier-you` / `char-you` |
| `dossier-k` | 档案：K（GM_K / 运维工程师） | 进入第三章（GM_ONLY 组） | `doc-img-dossier-k` / `char-k` |

档案正文、观察备注与图鉴题名/说明均来自 `docs/STORY_BIBLE.md` §9；`dossier-0x04` 正文里的「{userFirstMsg}」会替换为玩家在序章说出的第一句话。

### 文档头图与场景附图一览

| 位置 | 图片（testid） | 容器 / 出现条件 |
|---|---|---|
| 标题页背景 | `img-21`（`title-art`） | 始终暗化显示，不遮挡按钮与文字 |
| 第一章公告板 | `img-09` | 点击 `action-noticeboard` 或 `hotspot-noticeboard` 后追加到终端媒体区并持久保留 |
| 第一章第五双鞋 | `img-11` | 点击 `hotspot-shoe-5` 后追加到终端媒体区，不替换 `img-04` |
| 第二章循环走廊 | `img-12` | `CH2_LOOP` 主场景图（与 `img-05` 纸条及 `note-text` 并存） |
| 错误日志头图 | `img-10` | `error-log-b1` 文档，容器 `doc-img-error-log-b1`，含 `notes.img-10.markers` 圈注 |
| 快照差异头图 | `img-13` | `snapshot-diff` 文档，容器 `doc-img-snapshot-diff` |
| 火灾夜监控残帧 | `img-14` | `work-order-002` 文档，容器 `doc-img-work-order-002` |
| GM_ONLY 头图 | `img-15` | `GM_ONLY` 分组首屏，容器 `gm-only-art` |
| 0x04 摊牌 | `img-16` | 摊牌后终端媒体区 + `dossier-0x04` 档案 |
| 终章 | `img-17` 主场景 + `img-08` CRT 层 | `FINALE` 终端媒体区，两者并存 |
| 结局原画 | `img-18` / `img-19` / `img-20` | 结局 A / B / C 屏幕内，附 STORY_BIBLE §9.3 题名与题记 |
| 机房平面图 | `img-07` | 保留原擦除逻辑与 `scratch-canvas`；`notes.img-07.labels` 三处标签以坐标叠加 |

所有图片宽度 100%、圆角 10px、1px 边框沿用旧风格，全部带 `alt`；加载失败时会自动回退到内置 SVG 占位图，不产生 404 与未捕获异常。

## 界面与交互

- 三段式布局：顶部状态栏（`SERVER-00` / `ONLINE` / `PING` / 计时器 / 音效开关 / 终章 `[× 关闭]`）、中间内容区、底部 Tab 栏（终端 / 频道 / 缓存）。
- 调色板与字体：深灰黑底 `#0B0D10`、面板 `#14181E`、青绿 `#3EE0A8`、告警红 `#E5484D`；终端/状态栏用等宽字体，正文/聊天用无衬线中文字体。全部系统字体，无外链。
- 移动端：`100dvh` 全屏、`safe-area-inset-*` 适配刘海与底部横条、320px 宽无横向溢出、输入框 16px 字号防 iOS 聚焦缩放、按钮/热区触控目标 ≥40px。
- 图片热区：走廊（门 / 公告板 / 灯管）、休息室（鞋 1–5 / 床）、保存点（保存点），透明热区位置由 `assets/art/manifest.json` 提供；右上角放大镜按钮可全屏查看原图再点退出；序章图片可点击切换反色视图。
- 平面图擦除：Canvas 指针/鼠标/触摸涂抹，进度 ≥55% 自动全部揭开；`[ 一键擦除 ]` 为无障碍兜底入口。
- 反馈：章节暗闪、撤回乱码抖动、红色广播条呼吸、CRT 扫描线与暗角、`navigator.vibrate(30)` 短震动（仅 `/sync`、撤回、ONLINE 0005、同步完成、断电等关键时刻，失败静默跳过）、WebAudio 合成打字/提示音/低频底噪（默认开启音效、底噪关闭；首次手势后才启动 AudioContext；全部异常保护）。`prefers-reduced-motion` 下关闭非必要动画并即时完成打字机。
- 所有伪系统弹窗（包括第二章的“读取本地操作记忆”请求）都带游戏内边框与「ENDLESS 客户端 · 游戏内模拟界面」水印，不调用任何真实系统权限，不涉及真实支付/运营商/防沉迷信息。

---

## 彩蛋

1. **凌晨彩蛋**：本地时间 00:00–04:59（或 `?fakeHour=2`）完成第二章同步后，终端追加 `[SYS] 凌晨了还不睡，陪他们再待一会儿吧。`
2. **低电量彩蛋**：终章进入时若浏览器提供 `navigator.getBattery` 且电量 <20% 未充电，追加 `[SYS] 电量只剩 {n}%，你也快离线了。`（拿不到则静默跳过）。
3. **残留会话**：已归档结局 A 时，标题页显示 `[SYS] 检测到残留会话：0x04 仍在 Room-009 等待。`
4. **二周目**：已有任意归档结局后新开一局，序章 `#小队频道` 中 0x04 的首句由 `...` 变为 `……你回来了。`
5. **后台回归**：游玩中切到后台再回来（`visibilitychange`），终端追加一次 `[SYS] 你在离线期间完成了 1 次匹配。`（每次会话最多一次）。

---

## 存档与数据

- `localStorage['endless.save.v1']`：当前进度（状态机 `state`、章节、`userFirstMsg` / `lastUserMsg`、章节 flags、终端日志 `terminalLog`、聊天记录 `chats`（`squad` / `mika` / `zero04`）、缓存 `cacheDocs` / `cacheRead`、当前 Tab/频道、`archiveEndings` 等）。状态变化时自动写入；`TITLE` 与结局归档后不写进度。存档损坏（非 JSON / 未知状态）时回退标题页并显示一次性提示，不会崩溃。
- `localStorage['endless.meta.v1']`：`{ endings: ['A'|'B'|'C'], sound, hum, fast }`。清除档案会清空 `endless.save.v1` 与 `endings`，保留音效/底噪偏好。
- `window.__ENDLESS_TEST__`：`{ version, getState(), isFast() }`，只读查询接口，供自动化断言使用。

---

## 文件结构

```text
.
├── index.html                  # 开发/静态服务入口（引用 src/*.js 与 assets/art）
├── package.json                # 脚本：build / serve / test（零运行时依赖）
├── README.md
├── src/
│   ├── content.js              # 全部上屏文案、五份档案、图鉴与文档数据（对齐 docs/STORY_BIBLE.md §1–§9）
│   ├── core.js                 # 常量、存档、状态、计时任务、美术兜底、WebAudio
│   ├── ui.js                   # 状态栏/标题/原画设定集/终端/频道/缓存/结局渲染与打字机
│   ├── overlays.js             # 密码盘、游戏内伪弹窗、文档阅读器（档案/头图/平面图标签）、平面图擦除
│   ├── flow.js                 # 章节流程、事件、计时器、三结局与档案解锁
│   ├── app.js                  # 指令路由、消息/告别判定、点击路由、初始化
│   ├── art-data.js             # 由 scripts/build.mjs 自动生成（开发入口素材路径）
│   └── styles.css              # 调色板、布局、CRT 视觉、响应式与动效降级
├── scripts/
│   ├── build.mjs               # 生成单文件 dist/endless-online.html
│   └── serve.mjs               # 零依赖本地静态服务器
├── dist/
│   └── endless-online.html     # 单文件成品（CSS/JS/图片全内联，file:// 离线可玩）
├── assets/art/                 # 26 张原画（img-01..21 + char-*）、5 个头像、应用图标、manifest.json v2（美术同事产出）
├── docs/
│   ├── GAME_SPEC.md            # 开发总规格（接口契约）
│   ├── STORY_BIBLE.md          # 剧情文案定稿
│   ├── ART_GUIDE.md            # 美术风格与资产说明
│   ├── TEST_REPORT.md          # 测试报告
│   └── Gemini分享原文-无尽在线.md
└── tests/                      # Playwright E2E 用例与 harness（测试同事产出，含独立 package.json/依赖）
```

### 运行测试

```bash
npm test
# 等价于 node tests/e2e.mjs（自动优先测试 dist file://，并对 index.html 做静态服务冒烟）
# 仅跑部分用例：node tests/e2e.mjs --only=结局
```

测试套件位于 `tests/`，由测试同事维护；`tests/node_modules` 仅用于测试，不影响游戏零依赖运行。

---

## 团队分工

| 角色 | 负责产物 |
|---|---|
| 游戏策划 | `docs/STORY_BIBLE.md`（全章节定稿文案、角色语气、结局与彩蛋文案） |
| 美术 | `assets/art/**`（8 张场景图、头像 SVG、图标、`manifest.json`）、`docs/ART_GUIDE.md` |
| 开发 | `index.html`、`src/**`、`scripts/**`、`package.json`、`README.md`、`dist/**` |
| 测试 | `tests/**`、`docs/TEST_REPORT.md` |
| Lead | `docs/GAME_SPEC.md`、验收与最终集成 |

开发实现完全对齐 `docs/GAME_SPEC.md`、`docs/GAME_SPEC_v1.1_ART.md` 的状态机/钩子契约与 `docs/STORY_BIBLE.md`（含 §9 美术扩展文案）；美术资源加载自 `assets/art/manifest.json` v2（26 张原画 + 5 头像全量内联，`gallery/chars/notes/hotspots` 同步输出）。若美术文件缺失，`scripts/build.mjs` 会跳过缺失项并在运行时使用内置 SVG 兜底，保证无 404、无未捕获异常；26 图落盘后重跑构建即自动完成替换。

---

## 已知限制

- 纯本地单机：没有后端、账号或云存档；进度只保存在当前浏览器/设备的 `localStorage`。清除站点数据会丢失存档与归档结局。
- `dist/endless-online.html` 内联了全部图片，文件大小随 26 张原画体积而定（目标 ≤13 MB），首次加载会解析较大的 HTML；本机打开仍远快于 1.5s。
- WebAudio 合成音效需要用户首次点击/触摸后才能启动（浏览器自动播放策略）；不支持 WebAudio 或拒绝音频时静默无音，不影响流程。底噪默认关闭，可在标题页开启。
- 震动依赖 `navigator.vibrate`，iOS Safari 等不支持的环境静默跳过。
- 低电量彩蛋依赖 `navigator.getBattery`（Chromium 系支持；Safari/Firefox 可能不可用，此时不显示，属预期行为）。
- 正常（非 `?fast=1`）模式下结局 C 的黑场演出约 8–9 秒、序章倒计时约 3.8 秒，属于氛围节奏；测试与不耐烦的玩家请使用 `?fast=1`。
- 游戏内全部“系统弹窗/请求”均为游戏内模拟界面，不会读取真实设备数据；「本地时间 / 犹豫时长」仅使用页面内 `Date` 与 `performance.now()` 并显示在终端日志中。

---

## 开源与素材说明

- 授权协议：MIT（见 `LICENSE`）。
- 游戏内 26 张原画（21 张场景/线索/结局 + 5 张角色概念原画）与头像、图标均为开发阶段使用 AI 图像生成工具（Cindy Art / openai/gpt-image-2，quality=high）生成的原创素材；不包含第三方版权图片、字体或音频。游戏运行时不调用任何 AI 生成服务，也不发起外部网络请求。
- 完整玩法、剧情、测试与上架记录见 `docs/`、`RELEASE.md`、`docs/PUBLISHING.md`。
- 未经授权不得使用本项目的名称、美术素材进行二次商业发行；代码部分遵循 MIT 协议。
