# 《ENDLESS // 永不下线》自动化测试与验收报告（v2 最终版 · 美术升级验收）

- 报告日期：2026-12-28
- 负责人：tester（Orca Worker）
- 最终状态：**已执行 · 全量通过 · 最终验收完成**
  - 主套件 `node tests/e2e.mjs`：**30 / 30 通过**（旧 20 + 美术 v1.1 新 10；0 失败、0 跳过，153.2s）
  - 独立审计 `node tests/audit.mjs`：**issues: []**（0 项问题，退出码 0）
  - 此前中期版的两项 P1（缺 `img-15`/`img-21`/5 张 `char-*`、dist 内联 25 < 31）已**全部清零**
  - 实现缺陷：**无 P0 / 无 P1 / 无 P2**
- 最终被测产物：
  - `dist/endless-online.html`：**6,747,889 字节（6.44 MB）**，`file://` 主测；`data:image` 出现 **37** 个；26 张原画与 5 个头像全部内联
  - `index.html` + `src/`：本地静态服务器主测 + 冒烟
  - `assets/art/`：26 张原画（`img-01..21` + `char-ash/mika/0x04/you/k`）全部落盘；`manifest.json` version 2 完整（gallery 26 项顺序正确，chars/notes/hotspots 齐全）
- 约束遵守：只修改 `tests/**` 与 `docs/TEST_REPORT.md`；未改 `src/`、`assets/`、`dist/`、`index.html` 或根 `package.json`；未手工重新构建。

---

## 1. 环境与运行命令

| 项目 | 值 |
|---|---|
| 操作系统 | Windows（本机） |
| Node.js | v22.13.0 |
| 浏览器 | 系统 Chrome（Chrome 159.0.8154.108，经 `tests/node_modules/playwright-core` 启动，路径由 `CHROME_PATH` 或默认安装位置解析） |
| 主视口 | 390×844（移动端 emulation：`isMobile: true`、`hasTouch: true`、`deviceScaleFactor: 2`） |
| 另测视口/模式 | 320×568；`prefers-reduced-motion: reduce` |
| 加速参数 | 主流程用例统一 `?fast=1`；仅「未卡死前 `/sync` 报错」用例使用 `?fast=0` 命中真实 3–5s 倒计时窗口 |
| 隔离方式 | 每用例新建 browser context，首次导航后 `localStorage.clear()` 再重载 |
| 主套件命令 | `npm test` 或 `node tests/e2e.mjs`（支持 `--target=dist|index|auto`、`--only=关键字`、`--headed`、`--bail`） |
| 独立审计命令 | `node tests/audit.mjs` |
| 结果文件 | `tests/results/e2e-v11-final.json`、`tests/results/e2e-v11-final.log`、`tests/results/last-run.json`、`tests/results/audit-v11-final.json`、`tests/results/audit-v11-final.log`、`tests/results/audit.json`、`tests/results/screenshots/*.png` |

### 最终实际执行输出

```text
> node tests/e2e.mjs
主测试目标：dist/endless-online.html（file://）
其他冒烟目标：index.html
合计：30 个用例执行 · 通过 30 · 失败 0 · 跳过 0 · 用时 153.2s
（最后结果文件：tests/results/e2e-v11-final.json / e2e-v11-final.log）

> node tests/audit.mjs
exit code 0 · issues: []（见 §5）
```

---

## 2. 最终测试用例表（30 例，全部通过）

> 执行时间快照：2026-12-28 12:54–12:58（本地）。旧 20 例（1–9 组 + 冒烟）原样保留且全部通过；新 10 例（10 美术 v1.1）全部通过。

| # | 分组 | 用例 | 结果 | 耗时 |
|---|---|---|---|---|
| 1 | 1 标题页 | 无存档标题页、开始进入序章、状态栏 ONLINE 0004 / PING 18ms | 通过 | 0.65s |
| 2 | 2 序章 | 未卡死前 `/sync` 报错（非 fast 计时窗口） | 通过 | 1.67s |
| 3 | 2 序章 | 发送首句（中文+emoji）、patch-104、倒计时卡死、混合大小写 `/SyNc` 进入 CH1 且计时器递增 | 通过 | 2.90s |
| 4 | 3 第一章 | 热区观察、向北走 3 次到铁门、0x04 坐标、Mika 撤回、错误日志、密码盘错/对 319、ONLINE 0005→0004、IMG-04 鞋 5 热区、进入第二章 | 通过 | 35.52s |
| 5 | 4 第二章 | 存档点（保存退出按钮）、0x04 私信、快照差异、纸条=userFirstMsg、向北/向东重置加轮、三次后退 Mika 台词、允许弹窗→同步日志→CH3 | 通过 | 4.75s |
| 6 | 4 第二章 | 点击 [离开终端] 也进循环；拒绝弹窗同样输出同步日志并进入 CH3 | 通过 | 3.79s |
| 7 | 5 第三章 | GM_ONLY 三工单、未擦除 /kill 报未解锁、scratch 拖动揭示 `/kill -9 --all`、/inspect 三人 STATE、0x04 摊牌含 userFirstMsg、进入终章 PING -999ms | 通过 | 13.69s |
| 8 | 6 终章三结局 | 结局 A：`/Logout --swap 0x04`（大小写+多空格）→ ending A、会话已分离、Room-009 复读首句、归档、标题槽位解锁与彩蛋 | 通过 | 7.86s |
| 9 | 6 终章三结局 | 结局 B：`/save` → ending B、常驻 NPC、Mika 最后一句、ONLINE 0004；`ending-restart` 保留档案并清空进度 | 通过 | 6.03s |
| 10 | 6 终章三结局 | 结局 B 另一入口：force-close 第一次仅警告不结束，第二次触发 ending B；回标题槽位 B 解锁 | 通过 | 6.30s |
| 11 | 6 终章三结局 | 结局 C：未告别 `/kill` 报错不结束；仅告别 Mika 仍报错；`farewell-ash` 补全后 `/kill -9 --all` → ending C（NODE-00、ONLINE 0000、归档、标题槽位） | 通过 | 10.20s |
| 12 | 6 终章三结局 | 结局 C 另一路径：`/GOTO 0` 进入终章，手输未点名告别「辛苦了，可以睡了」同时记 Ash+Mika → ending C | 通过 | 6.65s |
| 13 | 7 存档继续 | 刷新后标题出现 continue，继续会话恢复 CH1 进度与 userFirstMsg 并可继续通关至第二章 | 通过 | 3.32s |
| 14 | 8 响应式与质量 | 390×844 无横向滚动、Tab/按钮触控达标、输入字号≥16px、图片加载 | 通过 | 2.09s |
| 15 | 8 响应式与质量 | 320×568 无横向滚动、Tab/按钮触控达标、输入字号≥16px、图片加载 | 通过 | 2.13s |
| 16 | 8 响应式与质量 | prefers-reduced-motion 下主线流程可用且无报错 | 通过 | 1.72s |
| 17 | 9 边界 | 未知指令精确报错且不改状态；错误章节指令 `/inspect`、`/logout`、`/save`、`/kill` 均报错不推进 | 通过 | 3.03s |
| 18 | 9 边界 | 连续点击发送不重复写入首句、不重复触发剧情回复 | 通过 | 1.29s |
| 19 | 9 边界 | localStorage 损坏（save/meta 非 JSON、未知 state）回退标题不崩溃，仍可开始新游戏 | 通过 | 0.71s |
| 20 | 冒烟 | index 静态服务冒烟：开始→序章→发首句→/sync→CH1，无 console/page/资源错误 | 通过 | 1.56s |
| 21 | 10 美术 v1.1 | 图鉴：标题页 `gallery-btn` 打开、含剧透提示、26 项全部存在且缩略图加载、点击 `img-04`/`img-16`/`char-mika` 预览题名/说明、关闭、开始前 localStorage 不变（390×844） | 通过 | 1.98s |
| 22 | 10 美术 v1.1 | 图鉴：320×568 打开无横向溢出、可滚动、`gallery-close` 可关闭 | 通过 | 0.75s |
| 23 | 10 美术 v1.1 | 图鉴不改变存档/进度：开始后 CH1 存档刷新到标题，打开关闭图鉴前后 localStorage/状态完全一致且可继续恢复 CH1 | 通过 | 2.54s |
| 24 | 10 美术 v1.1 | 标题页 `title-art`（img-21）真实加载且不阻挡 `start-btn` | 通过 | 0.46s |
| 25 | 10 美术 v1.1 | 第一章美术融合：公告板追加 `img-09` 且保留 `img-02`、持久显示；鞋 5 追加 `img-11` 且保留 `img-04`；0x04 `B1-N3`/Mika 撤回/319 回归 | 通过 | 3.24s |
| 26 | 10 美术 v1.1 | 第二章美术融合：`img-06` 仅在存档点；CH2_LOOP 主图 `img-12` + `img-05` + `note-text=userFirstMsg` | 通过 | 2.91s |
| 27 | 10 美术 v1.1 | 第三章美术融合：CH1 解锁 `dossier-ash/mika`（0x04/you/k 不提前显示）；CH3 `gm-only-art`+`img-15`；五份档案正文/`doc-img-dossier-*`/`char-*` 加载（dossier-0x04 含 `img-16`）；`doc-img-error-log-b1`+`img-10`、`doc-img-snapshot-diff`+`img-13`、`doc-img-work-order-002`+`img-14`；摊牌后终端 `img-16` 并进入终章 PING -999ms | 通过 | 7.18s |
| 28 | 10 美术 v1.1 | 终章 `img-08` 与 `img-17` 均加载可见；ending A 加载 `img-18`（原结局文案仍在） | 通过 | 5.67s |
| 29 | 10 美术 v1.1 | 结局 B：终章 `img-08`+`img-17`；`/save` → ending B 加载 `img-19`，常驻 NPC 文案回归 | 通过 | 5.79s |
| 30 | 10 美术 v1.1 | 结局 C：终章 `img-08`+`img-17`；解锁平面图 + `farewell-ash`/`farewell-mika` 后 `/kill -9 --all` → ending C 加载 `img-20`，NODE-00/ONLINE 0000 回归 | 通过 | 6.70s |

> 说明：第 4 例本轮耗时 35.52s（首轮大图解码/并发运行环境下偏高），其余用例正常；总用时 153.2s 仍在 3 分钟预算内，全部通过，不构成功能缺陷。

### 全局质量断言（所有用例）

- `console.error`、`pageerror`、`requestfailed`（忽略 data:/favicon）、静态服务器 HTTP≥400（忽略 favicon）一律判失败；所有用例统一 `assertNoErrors()`，最终运行 0 条错误。
- 两视口 `innerWidth` 精确等于 390 / 320，`document/body.scrollWidth <= innerWidth + 1`；Tab 44×44、开始按钮 44×44、发送/动作按钮≥40、输入字号≥16px。
- 图鉴 `GALLERY_IDS` 共 26 项（`img-21,01,02,03,09,04,11,10,06,05,12,13,14,15,16,17,07,08,18,19,20,char-ash,char-mika,char-0x04,char-you,char-k`）全部加载；图鉴预览题名/说明与 `manifest.gallery` 一致。

---

## 3. 修复记录 / 缺陷清单

### 3.1 测试与审计脚本修正（非实现缺陷）

- v1 阶段：`tests/lib/harness.mjs` 的 `chatMsgLocator` 误声明为 `async` 导致 `.count is not a function`，已改为同步返回 Locator；修复后旧 20 例 20/20。
- v1.1 扩展阶段：审计脚本自身误报修正——背景 `title-art` 不参与命中检查（只检查 `start-btn` 可命中）；320×568 下可横向滚动 `.chip-bar` 与可纵向滚动结局屏/图鉴项在滚动到可见后检查；B/C 流程作用域与缺失文件列表去重；审计检查 `index` 图片需等待 `complete && naturalWidth>0` 后重读 DOM。均已在脚本中修正。

### 3.2 实现缺陷（P0/P1/P2）

**无。** 最终产物 E2E 30/30 全绿，独立审计 `issues: []`；此前中期版两项 P1 已随美术 26 图落盘与 `node scripts/build.mjs` 重建而清零：
- 缺图清零：`missingAssetFiles: []`；manifest images 26/26、chars 5/5、gallery 26/26、notes/hotspots 齐全。
- 内联数量清零：`data:image` 由 25 个升至 **37** 个（≥31）；`missingImgData: []`。
- 未发现需要记录的 P0/P1/P2 实现缺陷。

---

## 4. 美术 v1.1 最终验收摘要（26 图 + 图鉴 + 五份档案）

- **原画资产**：26 张原画全部落盘，`img-01..21`（21 张场景/线索/结局）+ `char-ash/mika/0x04/you/k`（5 张角色）；manifest v2 完整，`check_art PASS`（美术 v2 报告）。
- **资源统计**：美术报告运行图总量 4,010,379 B；审计脚本按 manifest 直接引用文件口径汇总 3,993,138 B（差异来自统计口径，如 `app-icon-512`/额外副本），均 ≤ 9MB 上限；单图均 ≤ 500KB，尺寸下限（场景 ≥900、角色 ≥720）全部满足。
- **dist 统计**：6,747,889 B（6.44 MB ≤ 13MB）；`data:image` 37 个；内联原画 26/26、头像 5/5。
- **图鉴**：标题页 `gallery-btn` 打开 `gallery-overlay`，显示「含剧透」提示与 `场景原画/结局原画/角色原画` 三分组；26 项 `gallery-item-<id>` 全部存在、`data-art-id` 正确、缩略图 `complete && naturalWidth>0`；`img-04/img-16/char-mika` 预览显示 manifest 对应题名/说明与 `gallery-preview-img`；`gallery-preview-close`/`gallery-close` 可关闭；打开图鉴前后（开始前与 CH1 存档后）localStorage 完全一致；390×844 与 320×568 无横向溢出。
- **游戏内融合**：
  - 标题页 `title-art`（img-21）真实加载且不阻挡开始按钮；
  - 第一章：公告板追加 `img-09` 且 `img-02` 保留并持久显示；鞋 5 追加 `img-11` 且 `img-04` 保留；0x04/Mika 撤回/319 回归通过；
  - 第二章：存档点 `img-06`（+`img-04`）；进入 CH2_LOOP 后 `img-06` 隐藏，`img-12` 与 `img-05` 并存且 `note-text=userFirstMsg`；
  - 第三章：CH1 即解锁 `dossier-ash/mika`；`dossier-0x04/you/k` 与 `GM_ONLY` 内容在 CH3 解锁；`gm-only-art`+`img-15` 加载；五份档案正文非空且标明成员、对应 `char-*` 与 `doc-img-dossier-*` 容器加载、`dossier-0x04` 含 `img-16`；`img-10/13/14` 文档头图加载；摊牌后终端媒体区 `img-16` 加载且进入终章回归；
  - 终章：`img-08` 与 `img-17` 同时加载可见；结局 A/B/C 分别加载 `img-18/19/20`，原有三结局路径/文案/归档/标题槽位断言全部保持通过；
  - 档案图片 `char-ash` / `char-mika` / `char-0x04` / `char-you` / `char-k` 以及 `img-16/17/18/19/20/21` 均实际加载成功（非兜底占位）。

---

## 5. 独立验收审计（v2 最终版）

审计脚本：`tests/audit.mjs`；完整数据：`tests/results/audit-v11-final.json`；最终退出码 `0`，`issues: []`。

### 5.1 §7.2 + v1.1 钩子核对

- 两个目标分别动态走完整主线 + 图鉴 + 五份档案 + 三结局 + continue 流程：
  - `dist/endless-online.html（file://）`：**179 / 179** 个规格钩子，`missingRequired: []`，交互/图片加载失败 `[]`。
  - `index.html（静态服务器）`：**179 / 179** 个规格钩子，`missingRequired: []`，交互/图片加载失败 `[]`。
- 新增钩子全部实际存在并可交互：`title-art`、`gallery-btn/overlay/close/preview/preview-img/preview-close`、26 个 `gallery-item-*`、`img-09..img-20`、`char-*` 5 个、`doc-img-error-log-b1/snapshot-diff/work-order-002`、`doc-img-dossier-*` 5 个、`gm-only-art`、`cache-doc-dossier-*` 5 个；额外实现钩子 `reset-confirm`/`reset-cancel` 也可交互。
- 属性核对：`gallery-item-<id>` `data-art-id` 与 id 一致；`chat-msg` 的 `data-from`/`data-channel`/`data-recalled`；0x04 摊牌 `data-synced="true"` + `is-synced`；`ending-screen[data-ending]`；`scratch-wrap[data-revealed]`；`ending-slot-[A-C][data-unlocked]`；`title-echo`；`gallery-overlay` 可滚动且 320px 无横向溢出。

### 5.2 manifest v2 与资产审计

| 项 | 结果 |
|---|---|
| manifest version | 2（通过） |
| images | 26 / 26（通过） |
| gallery | 26 项；顺序与契约完全一致；title/caption/group 齐全（通过） |
| chars | ash/mika/0x04/you/k 5/5（通过） |
| notes / hotspots | `img-05.textBox`、`img-07.labels`、`img-10` 等存在；`img-02/04/06` hotspots 齐全（通过） |
| 源文件缺失 | `missingAssetFiles: []`（此前 P1 已清零） |
| 单图体积 / 尺寸 | 无 >500KB 图片；无小于契约尺寸图片（通过） |
| 引用素材总量 | 3,993,138 B（≤9MB；美术报告总口径 4,010,379 B） |

### 5.3 dist 单文件离线审计

| 检查项 | 结果 |
|---|---|
| dist 文件大小 | 6,747,889 B（6.44 MB ≤ 13MB） |
| `data:image` 内联出现次数 | **37**（≥31：26 原画 + 5 头像 + 图标等） |
| `missingImgData` | []（26 图 id 全部在 dist 中） |
| 运行期外部请求（http/https 或 dist 外 file） | 0 |
| 外部 `<script src>` / `<link href>` / CSS `url()` / http(s) 引用 | 0 / 0 / 0 / 0 |
| console.error / pageerror / HTTP≥400 | 0 / 0 / 0 |
| 运行期实际渲染 `<img>` | dist 流程中全部为 `data:` URI 且 `complete && naturalWidth > 0`；`img-01..img-21`、`char-*` 全部加载 |
| index 静态服务器冒烟 | 通过，无 404 / console error / pageerror |

### 5.4 STORY_BIBLE §9 与文案一致性

- `STORY_BIBLE.md` 存在 `## 9. 美术扩展文案（v1.1）`。
- 旧版 26 条关键文案（boot、欢迎语、行，进本、Keep-Alive、3__、撤回文本、[3][1][9]、STATE 行、0x04 摊牌四句、B 结局常驻 NPC、NODE-00/致谢/标题、/logout --swap 0x04、/kill -9 --all 等）在 `STORY_BIBLE.md` 与 `src/content.js` 中 **26/26** 均存在。
- 新文案标识 `含剧透`、`原画设定集`、五个 `dossier-*` 在 STORY_BIBLE 与 content.js 均存在；`manifest.gallery` 26 项题名/说明全部能在 STORY_BIBLE 中找到（`galleryBibleMissing: []`）。
- 运行期五份档案正文非空且含对应成员标题/称谓；图鉴预览题名/说明与 manifest 一致；三结局原画题记/原结局文本无冲突。

### 5.5 布局与遮挡审计（390×844 与 320×568）

- 方法：每个视口在标题页、图鉴（新增 `01b-gallery`）、序章终端、序章频道、第一章终端、缓存、终章、终章频道、结局 B 共 9 个关键状态截图（两视口共 18 张，`tests/results/screenshots/<视口>-*.png`）；并对关键控件做 `getBoundingClientRect` + `elementFromPoint` 命中/可见/视口/横向溢出检查。
- 结果：**390×844 46 项检查 0 失败；320×568 46 项检查 0 失败。**
  - 输入框：两视口 `terminal-input` / `chat-input` 均可见、在视口内、字号 ≥16px、中心点命中自身，发送按钮不被遮挡。
  - 标题页：`title-art` 作为暗化背景不遮挡 `start-btn`（实际命中 `start-btn`）；`gallery-btn` 可命中。
  - 图鉴：390×844 直接位于视口；320×568 图鉴整体滚动到底部仍无横向溢出（`scrollWidth <= clientWidth` 与 `document.scrollWidth <= innerWidth`），`gallery-close`/`gallery-preview-close` 可命中；图鉴网格项位于可纵向滚动容器内，滚动后可点击。
  - 终章：320×568 下 `cmd-chip-kill` 位于 `.chip-bar` 横向可滚动区（CSS `overflow-x:auto`，按规格允许横向滑动/点击），其余胶囊/输入框/关闭按钮直接可命中。
  - 结局 B：320×568 下内容超出首屏时 `ending-screen` 自身 `overflow-y:auto`，滚动后 `ending-home`/`ending-restart` 均可见且可命中，未被遮挡；390×844 直接可见。
  - 两视口 `innerWidth` 精确为 390/320（viewport meta 生效），`document.scrollWidth` 与 `body.scrollWidth` 均 ≤ `innerWidth+1`。
- 说明：当前模型环境无法直接解析截图内容，视觉结论基于程序化几何/命中检测、截图产物留存与 DOM 结构检查；18 张截图可供人工目检。

---

## 6. 残余风险与未覆盖项

1. **真机软键盘与跨浏览器**：Playwright 移动 emulation 覆盖 390×844 / 320×568 布局、输入框字号与可见性，但未在真实 iOS Safari / Android WebView 上验证软键盘弹起后的视口收缩；跨浏览器 `file://` localStorage 仅以 Chrome 159 验证（index 静态服务器入口已通过）。
2. **正常模式全流程**：主流程在 `?fast=1` 下验证；`?fast=0` 仅单独覆盖「卡死前 `/sync` 报错」窗口；未做完整 30–45 分钟正常速度通关。规格要求两模式逻辑/文案一致，fast 下逻辑与震动/文本输出均已断言。
3. **音频、震动、音效底噪**：确认无运行时报错/未捕获异常，但无法断言真机听感与震动强度。
4. **低电量彩蛋**：实现路径已核对（`navigator.getBattery` 不可用时不显示），按规格为可选彩蛋；headless 环境无 Battery API，未做正向触发；凌晨彩蛋（`?fakeHour=2`）、二周目 0x04 首句、残留会话、后台回归已另行验证通过。
5. **视觉主观质量**：原画内容准确性（4 床、5 双鞋、人物数量、无乱码/无鬼脸等）由美术 `check_art` 与 `ART_GUIDE` 验收；自动化覆盖加载成功、尺寸/体积、布局、无溢出、遮挡与无报错，不评判审美。
6. **测试耗时**：最终全量 30 例耗时 153.2s（其中第一章旧用例首轮大图解码 35.52s 偏高），仍在 3 分钟预算内；在更慢的机器上可能接近上限。
7. **占位图兜底的测试语义**：E2E 图片断言为 `naturalWidth>0`，运行时 SVG 兜底图亦可能满足；真实图片落盘与内联数量由 `audit.mjs` 的 manifest 文件存在性、`data:image` 计数（当前 37≥31）与 dist 扫描强制把关，最终版已通过。

---

## 7. 最终结论

- `node tests/e2e.mjs`：**30 / 30 通过（0 失败、0 跳过，153.2s）**，旧 20 例无回归，美术 v1.1 新增 10 例全通过。
- `node tests/audit.mjs`：**issues: []**；`dist` 与 `index` 各 **179/179** 钩子，两视口各 **46** 项布局检查 0 失败，dist **6,747,889 B** / **37** 个 `data:image`，无外链/404/console/pageerror，STORY_BIBLE §9 与 manifest v2 一致。
- 中期版两项 P1 已清零；**无实现缺陷（P0/P1/P2 均为 0）**。
- 本报告为 v2 最终版，可随产物交付；截图位于 `tests/results/screenshots/` 供人工目检。
