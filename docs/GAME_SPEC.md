# 《ENDLESS // 永不下线》开发总规格（GAME_SPEC）

> 版本：v1.0 ｜ 负责人：Lead ｜ 目标：移动端竖屏、纯前端、可离线游玩的互动式图文恐怖解谜游戏
> 原文依据：`docs/Gemini分享原文-无尽在线.md`（用户提供的 Gemini 策划案，最高叙事依据）
> 本文件是团队协作的唯一接口契约：剧情文案、美术资产、开发实现、测试用例都以本文件为准；文案细节以 `docs/STORY_BIBLE.md` 为最终定稿。

---

## 1. 产品定义与交付物

- **名称**：《ENDLESS // 永不下线》
- **定位**：完全免费、无广告、无内购的纯图文伪界面恐怖解谜；移动端竖屏优先（单手操作），约 30–45 分钟通关；3 个结局 + 隐藏彩蛋。
- **核心体验**：玩家以为自己下载了一款 2019 年停运的旧网游移植版，实际上进入的是一台靠"会话保持协议"续命的幽灵服务器。3 个可切换 Tab（终端 / 频道 / 缓存）+ 顶部状态栏，通过跨 Tab 比对日志、擦除涂黑、伪弹窗、终端指令推进剧情。
- **合规底线**：所有伪系统弹窗必须带游戏内边框/水印，并标注「游戏内模拟界面」；不调用真实系统权限、不伪造真实支付/运营商/防沉迷提示；无血腥直白描写，不影射现实机构。
- **语言**：简体中文。
- **运行环境**：现代手机浏览器 / WebView（Android Chrome、iOS Safari 15+）；不依赖任何外部网络资源（无 CDN 字体、无外链图片、无运行时网络请求）。

### 最终交付物（Lead 验收）
| 路径 | 说明 |
|---|---|
| `index.html` + `src/` + `assets/` | 开发/静态服务入口，根目录即可通过任意静态服务器访问 |
| `dist/endless-online.html` | **单文件成品**：内联 CSS/JS/全部图片（base64），可直接双击离线打开，用于 Cindy 预览和分发 |
| `assets/art/img-01..08.*` 等 | 美术资产（见 §6） |
| `docs/STORY_BIBLE.md` | 游戏策划定稿文案 |
| `docs/ART_GUIDE.md` | 美术风格与资产说明 |
| `README.md` | 运行方式、指令表、玩法提示、团队分工 |
| `tests/` | 自动化 E2E 测试（`npm test` 可运行）+ `docs/TEST_REPORT.md` 测试报告 |

---

## 2. 团队分工与文件所有权（并行工作，禁止越界写别人的文件）

| 角色 | Worker | 负责文件 | 交付 |
|---|---|---|---|
| Lead | 当前会话 | `docs/GAME_SPEC.md`、最终集成、`dist/` 验收、交付 | 验收、预览、汇总 |
| 游戏策划 | `worker`（role 游戏策划） | `docs/STORY_BIBLE.md` | 全章节定稿文案（见 §5、§8） |
| 美术 | `worker-2`（role 美术） | `assets/art/**`、`docs/ART_GUIDE.md`、`art-src/**`（如需生成脚本） | 8 张场景图 + 头像 + 图标 + `assets/art/manifest.json` |
| 开发 | `developer` | `index.html`、`src/**`、`scripts/**`、`package.json`、`README.md`、`dist/**` | 完整可玩游戏 + 单文件成品 |
| 测试 | `tester` | `tests/**`、`docs/TEST_REPORT.md` | Playwright E2E 用例 + 测试报告 |

> 所有 Worker 共用同一工作目录 项目根目录。不要删除或改写他人文件。开发应在美术/策划产物未就绪时用**内置兜底**（占位图/默认文案）保证可运行，待文件出现后自动读取/构建；若发现契约冲突，按 `docs/GAME_SPEC.md` 执行并在最终汇报里说明。

---

## 3. 视觉与 UI 规范（移动端竖屏 9:16）

### 调色板（CSS 变量）
| 变量 | 色值 | 用途 |
|---|---|---|
| `--bg` | `#0B0D10` | 全局底色 |
| `--panel` | `#14181E` | 卡片、聊天气泡、缓存文档、顶栏 |
| `--line` | `#232A34` | 1px 边框、分割线 |
| `--text` | `#D6DCE5` | 正文 |
| `--muted` | `#6B7785` | 时间戳、已读、辅助说明 |
| `--green` | `#3EE0A8` | 正常/系统高亮、在线灯、0x04 摊牌后头像、玩家消息 |
| `--red` | `#E5484D` | 警告/异常/撤回/ONLINE 0005/工单 |

### 字体
- 终端、状态栏、时间戳、按钮前缀、数字：等宽 `ui-monospace, "Cascadia Mono", "JetBrains Mono", "SF Mono", Consolas, monospace`。
- 正文、聊天、工单：`"PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif`。
- 所有输入框字号 ≥ 16px（防 iOS 聚焦缩放）；正文 ≥ 14px；最小辅助文字 ≥ 11px 且仅用于时间戳等非关键信息。

### 三段式布局（全屏，`100dvh`，最大宽度 480px 居中；桌面显示手机框/暗色背景）
1. **顶部状态栏（约 44px + safe-area-top）**：左 `● SERVER-00`（绿点每 2s 呼吸）；中 `ONLINE: 0004`；右 `PING: 18ms`；第二行/紧凑显示计时器（`00:05:00` → 卡死 `00:00:01` → `/sync` 后 `+00:00:01` 正计时）。终章 PING 显示 `-999ms`。
2. **主内容区**（flex:1，可滚动，`-webkit-overflow-scrolling: touch`）：按当前 Tab 渲染。
3. **底部 Tab 栏（约 56px + safe-area-bottom）**：`[>_ 终端]`、`[频道 ●]`（有新消息红/绿小点 + 未读数）、`[缓存]`。`role="tablist"`，每个 tab 最小触控 44×44。

### 三个 Tab
- **终端（Client）**：等宽日志流（逐行打字机，点击屏幕可立即完成当前输出；`?fast=1` 时关闭延迟）+ 情境动作按钮（如 `[向北走]`）+ 底部命令输入框 + 发送按钮 + 已解锁指令快捷胶囊（在输入框上方，可横向滚动）。
- **频道（Comms）**：顶部频道切换（`# 小队频道` / `@ Mika` / `@ 0x04`，私信可用未读红点）；仿 IM 消息流（头像 40px、昵称、时间戳、气泡）；系统撤回/替换动画；底部输入框 + 发送（终章有告别快捷句）。
- **缓存（Cache）**：文档/档案网格（卡片标题 + 分类 + NEW 角标）；点击打开文档阅读器（全屏卡片，含正文、图片、擦除 canvas）。解谜核心是"缓存找线索 → 终端/频道输入"。

### 图像与热区
- 图片按宽度铺满内容区（圆角 10px、1px 边框）；支持按 manifest 坐标叠加透明热区按钮（至少 44×44 命中区域），点击后在终端/底部弹出 `[观察]` 文本。
- 角色头像：`avatar-ash`（灰蓝 A + 噪点）、`avatar-mika`（暗粉裂图）、`avatar-0x04`（黑色虚线空框）、`avatar-0x04-synced`（与玩家相同的亮绿终端图标）、`avatar-you`（亮绿终端图标）。可在开发侧用 CSS/SVG 兜底。

### 动效与反馈（克制）
- 屏幕暗闪 0.2s（章节切换）；消息撤回乱码抖动（150–300ms 一帧）；红色广播条呼吸；CRT 扫描线/噪点用纯 CSS 伪元素覆盖（低透明度，不能遮挡文字可读性）；`prefers-reduced-motion` 时关闭非必要动画。
- 震动：`navigator.vibrate(30)`（不支持时静默跳过），仅在：① `/sync` 后计时器翻转；② Mika 私信被撤回；③ ONLINE 0005；④ 终章断电瞬间。用 try/catch 包裹。
- 音效（WebAudio 合成，不依赖音频文件）：打字滴答、消息提示"咚"（第三章后降半音）、低频电流底噪（默认关/极低音量）。标题页或顶栏提供音效开关，默认开启合成音效但底噪关；首次用户手势后才能启动 AudioContext。测试环境不得因音频报错。
- **fast 模式**：URL `?fast=1` 或 `localStorage.endless_fast=1` 时：打字机即时完成，自动消息/倒计时/撤回动画/弹窗犹豫等所有 `setTimeout` 延迟缩短为 ≤ 0.15×（如 1.5s→0.15s），但**逻辑、震动调用、文案输出完全一致**。测试与不耐烦的玩家使用。普通模式保持文档中的 1.5s 等时长（序章倒计时加速到卡死总耗时 3–5s，不让玩家真的等 5 分钟）。

---

## 4. 状态机与章节流程（精确契约）

全局状态 `state`（存 `localStorage` key `endless.save.v1`，结构见 §7）：
`TITLE → PROLOGUE → CH1 → CH2_SAVEPOINT → CH2_LOOP → CH3 → FINALE → ENDING_A | ENDING_B | ENDING_C`
（子状态用 flag 表示：`ch1North` 0–3、`doorOpen`、`ch1Rest`、`ch2Backs` 0–3、`popupShown`、`inspected: {ash,mika,0x04}`、`zero04Climax`、`finaleEntered`、`farewellAsh`、`farewellMika`、`userFirstMsg`、`lastUserMsg`、`archiveEndings: []`。）

**输入规范化**：所有终端指令 trim、合并多空格、大小写不敏感（`/SYNC`、`/Sync` 均可）。`/inspect` 参数支持 `ash`/`Ash`/`ASH`、`mika`/`Mika`、`0x04`/`0X04`。未知指令统一输出 `[ERR] 未知指令：{原文}。提示：线索通常在「缓存」里。`（不改状态）。在错误的章节输入尚未解锁的指令 → `[ERR] 指令尚未解锁或当前扇区不可用。`

### 4.1 标题页（`state=title`）
- 黑底 + 极简终端 Logo：`ENDLESS // 永不下线`、副标题「服务器第 0 扇区 · 2019 旧客户端 v1.04」、`[ 接入服务器 ]` 主按钮（`data-testid="start-btn"`）；有存档时显示 `[ 继续会话 ]`（`continue-btn`）；有历史结局时显示「已归档结局 x/3」+ 三个结局槽 `data-testid="ending-slot-A|B|C"`（已解锁加 `data-unlocked="true"`），以及 `[ 清除档案 ]`（`reset-btn`，二次确认）。音效开关 `sound-toggle`。
- 若已解锁结局 A，标题页追加一行灰字彩蛋：`[SYS] 检测到残留会话：0x04 仍在 Room-009 等待。`
- 点击开始 → 清空当前进度（保留 `archiveEndings` 与设置）→ PROLOGUE；点击继续 → 恢复存档。

### 4.2 序章《维护公告》（PROLOGUE）
1. 进入后终端逐行输出 boot 日志（见 STORY_BIBLE）；状态栏显示 `[SERVER: 00] | [ONLINE: 0004] | [PING: 18ms]`，广播红条/公告：`【系统广播】服务器将于 00:05:00 后进入最终停机维护。请当前小队前往第 0 扇区完成登出校验。` 计时器从 `00:05:00` 快速跳秒至 `00:00:01` 后卡死（约 3–5 秒，不等待真实 5 分钟；fast 模式 ≤0.2s）。页面显示序章图片 IMG-01（`img-01`，旧机房登录界面/ROOM-009）。
2. 频道（#小队频道）出现 Ash/Mika/0x04 的欢迎消息（STORY_BIBLE 的 `squadIntro`）。输入框要求玩家发送第一句话（任意非空文本，≤80 字）：发送后存 `userFirstMsg`（原文 trim 保留，≤80 字）与 `lastUserMsg`，玩家消息以绿色气泡上屏；随后 Ash 回复 `行，进本。`（`afterFirstMsg`）。同时解锁缓存文档《v1.04 补丁说明》（`patch-104`，含 `/sync` 提示）。
3. 倒计时卡死时 Mika/Ash 发言提示看缓存更新日志（可由策划安排顺序：欢迎→玩家首句→Ash「行，进本」→倒计时卡死→Mika「诶，是不是卡住了？」→Ash「看缓存里的更新日志。」）。
4. 玩家在终端输入 `/sync`（或点快捷胶囊 `cmd-chip-sync`）：输出 STORY_BIBLE 的 sync 日志（含 `[WARN] 倒计时协议已过期。`、`[WARN] 已切换为：会话保持模式（Keep-Alive）。`、`[SYS] 倒计时已重置为：+00:00:01`）。计时器变为 `+00:00:01` 并每秒 +1 递增。短震动 + 屏幕暗闪 0.2s。1.2s 后（fast 0.2s）进入 CH1。
5. 边界：若玩家先输入别的指令 → 未知指令错误；在发送第一句话之前终端也可用，但 `/sync` 仅在倒计时卡死后生效（提前输入提示 `[ERR] 倒计时尚未停滞。`）。

### 4.3 第一章《四人队与多余的脚步》（CH1）
- 进入时终端输出位置/初始描述与三项动作按钮：`向北走`（`action-north`）、`查看公告板`（`action-noticeboard`）、`原地等待`（`action-wait`）；显示走廊图 IMG-02（`img-02`，带门/公告板/灯管热区）。同时解锁缓存文档《B1层错误日志（未清洗）》（`error-log-b1`）。
- **向北走** 最多累计 3 次有效：
  - 第 1 次：终端输出第 1 段走廊描述；0x04 在 #小队频道 发 `B1-N1`（时间戳比玩家早 1 分钟，如 `23:58` vs 玩家 `23:59`）。
  - 第 2 次：输出第 2 段描述；0x04 发 `B1-N2`。
  - 第 3 次：输出第 3 段描述——前方出现带密码锁的铁门，门牌 `3__`；0x04 发 `B1-N3`；显示 IMG-03（门牌特写）；终端出现 `[铁门]` 动作/图片热区（`action-door`），点击打开密码盘弹窗（`keypad`）。之后再点向北走输出「铁门挡在面前，门牌上写着 3__。」（不增加计数）。
  - 每次向北走，_fast 模式下消息也立即出现_。
- **查看公告板**：输出 1 段观察文本（STORY_BIBLE，可含对 319 的间接暗示，但不能直接写答案），重复点击轮换/同文即可。
- **原地等待**：输出一段诡异观察（时间戳/灯管），可用作氛围。
- **Mika 私信撤回事件**：在进入第一章后（可在第一次向北走之后，或进入后 1.5s 内）自动触发一次：切换到/通知频道有新私信（`@ Mika` 红点）——若玩家不在私信页，红点+未读 `1`，消息自动写入私信记录；玩家打开 `@ Mika` 时看到消息（或已在页面则实时出现）：先显示求救原文（STORY_BIBLE `mikaDM.distress`，停留 1.5s）→ 逐字乱码化（如 `救命→R#&@`，约 0.6–0.9s）→ 短震动 → 替换为伪装消息（STORY_BIBLE `mikaDM.recalled`），消息节点 `data-recalled="true"`、样式带删除线/灰化+红色小字「该消息已被系统撤回并替换」。时间戳显示 23:59。随后 #小队频道 追加 Ash 与 0x04 的回应（`ashAfterRecall`、`zero04AfterRecall`）。
  - 为防玩家错过：撤回后在缓存里新增一条《撤回记录》（`recall-record`，可选，STORY_BIBLE 可写），显示原始求救与替换文本摘要。测试只需验证 `data-recalled="true"` 的节点文本为替换后文本。
- **密码谜题**：缓存《B1层错误日志（未清洗）》列出 3 条 `LOG_ERR_101/102/103`，原文中被拦截的方括号数字分别 `[3]`、`[1]`、`[9]` → 按顺序拼成 `319`。也可通过数据 `errorLog.entries[].digit` 读取。
- **密码盘弹窗**（`keypad`）：标题「铁门 · 3__」、读数显示、3×4 键盘（1–9、清空、0、确认，`keypad-key-0..9`、`keypad-clear`、`keypad-ok`、`keypad-close`）、错误提示 `[ERR] 密码错误。`。输入 319 并确认（或终端直接输入 `319`）→ 成功：终端输出 STORY_BIBLE 的开门日志（`[SYS] 密码校验通过。`、铁门打开、休息室、4 张行军床、5 双鞋）；弹出/切到 IMG-04（`img-04`，带 5 双鞋热区与放大查看）；`ONLINE` 从 `0004` 变红色 `0005`，持续 3 秒（fast 0.6s）后闪回 `0004`；短震动；章节标记进入 CH2（稍后 1.2s 自动切到 CH2_SAVEPOINT 场景输出；或玩家点继续）。
- **图像观察热区**（IMG-02）：门（`hotspot-door`，等效 `action-door`；未走满 3 步时仅输出观察提示 `[观察] 走廊尽头有一扇带密码锁的铁门。`）、公告板（`hotspot-noticeboard`，同 action）、灯管（`hotspot-light`，输出 `[观察] 头顶的日光灯管发出低频电流声，光在轻轻发抖。`）。IMG-04：鞋 1–4（`hotspot-shoe-1..4`）分别输出简短观察，鞋 5（`hotspot-shoe-5`）输出 `[观察] 第5双鞋的鞋带是系紧的，里面似乎还有温度。`；支持点击放大镜（`img-zoom`）全屏查看原图，再点退出。

### 4.4 第二章《无限回廊与自我覆盖》（CH2）
- **CH2_SAVEPOINT**：终端输出休息室 + 坏掉的绿屏终端机（IMG-06 `img-06`，含「保存进度并退出」「离开终端」两个按钮：`action-save-exit`、`action-leave-terminal`；也可点击图片热区 `hotspot-savepoint` 触发保存）。频道追加 Ash「终于到存档点了，点保存就能下了。」Mika「嗯嗯！快点保存吧，我好想睡觉哦~」；0x04 私信自动到达（红点）：「别点保存。」+ 后一句（STORY_BIBLE `zero04DM`：「你每保存一次，就会覆盖掉一部分原来的自己。」）。缓存解锁《系统快照差异》（`snapshot-diff`，内容见原文）。
- 玩家点击任一按钮（[保存进度并退出] 或 [离开终端]——离开时 Ash 替你强制执行保存）→ 输出 `[SYS] 正在写入存档快照...` `[SYS] 快照写入成功。正在重载 [旧走廊 - B1层]` → 进入 **CH2_LOOP**（第 2 轮）。
- **CH2_LOOP**：
  - 终端输出 `> 位置：副本 [旧走廊 - B1层]（第 N 轮）`、纸条描述（捡起纸条，内容是 `userFirstMsg` 原文，纸条背面「字迹是你自己的。」）以及三个选项按钮：`向北走`（`action-north`）、`向东走`（`action-east`）、`向后退`（`action-back`）。显示 IMG-05（纸条图，`img-05`，其上叠加 `userFirstMsg` 文本层 `note-text`）。同时在频道可看到 Ash 新增逻辑/催进度，Mika 复读。
  - **规则**：`向后退` 连续 3 次 → 打破循环（见下）。选 `向北走` 或 `向东走`：`ch2Backs` 清零，`loopRound += 1`（显示轮次从 N 变 N+1），终端输出一段"循环加深"的描述（灯更暗/Mika 台词失真，STORY_BIBLE 按轮次提供 2–3 组变体），并输出保存点故障提示；不会触发结局。每选一次向南/东/北同样追加 0x04 的重复坐标或警告。
  - 三次向后退时依次输出：第 1 次 Mika 台词 `好想...睡觉...`（终端/频道），第 2 次 `好...热...`，第 3 次 `别保存...`，同时终端描述灯光逐次变暗（STORY_BIBLE 提供三段描述）。
  - 第 3 次向后退后：全屏黑场 0.4s → 弹出**游戏内**伪系统弹窗（`fake-popup`，带终端边框与角标「ENDLESS 客户端 · 游戏内模拟界面」，标题 `[ENDLESS 客户端请求]`，正文 `程序正在尝试读取你的"本地操作记忆"`，按钮 `[允许]`（`popup-allow`）`[拒绝]`（`popup-deny`））。记录弹窗展示到点击的犹豫时长（秒，保留 1 位小数，最小 0.1）。无论点击哪个按钮：弹窗关闭 → 终端输出 `[SYS] 同步完成。`、`[LOG] 已记录参数：本地时间 HH:MM`（真实本地时间，24 小时制补零）、`[LOG] 已记录参数：刚才你的犹豫时长 X.X 秒`、`[WARN] 恭喜你，你已解锁隐藏权限：[GM_READONLY]`；若本地小时处于 0–4 点，再追加 `[SYS] 凌晨了还不睡，陪他们再待一会儿吧。`；短震动；进入 CH3（1.2s 后，fast 0.2s）。
- 缓存《系统快照差异》内容按原文（`[DIFF - 第 1 轮 vs 第 2 轮]` 三行差异）。输入其它指令按通用错误处理。

### 4.5 第三章《管理员工单 #000》（CH3）
- 进入后：缓存新增隐藏文件夹【GM_ONLY】（`gm-only` 分组/标记红色 `[GM_ONLY]`），内含三份工单（`work-order-001`、`work-order-002`、`work-order-000`，完整正文见 STORY_BIBLE/原文）与《机房平面图（烧焦残片）》（`floor-plan`，使用 IMG-07 `img-07`，覆盖可手指涂抹擦除的黑色噪点遮罩 canvas `scratch-canvas`：擦除进度 ≥55% 自动全部揭开，露出底部红字备注：`物理断电口令：/kill -9 --all`，并解锁终端指令 `/kill -9 --all` 的提示；在擦除前终端输入该指令只会得到 `[ERR] 指令尚未解锁。`）。提示：擦除支持 touch 与 mouse/pointer，不要求精确轨迹，画布任意滑动均计入；提供按钮 `scratch-clear`（一键擦除）作为兜底无障碍入口；擦除后 `data-revealed="true"`。
- 终端自动输出：权限升级提示并解锁命令 `/inspect`（快捷胶囊 `cmd-chip-inspect-ash`、`cmd-chip-inspect-mika`、`cmd-chip-inspect-0x04` 也可分步提供，至少要有 `/inspect Ash` 等入口：可放三个胶囊或一个 `/inspect` 胶囊打开成员选择）。
- `/inspect Ash` → 输出 `[INSPECT] Ash` 详情，必须包含 `STATE: LOOPING (2,591 days)` + 氛围描述；`/inspect Mika` 同理；`/inspect 0x04` → 输出 `[INSPECT] 0x04` 详情，包含 `STATE: SYNCING_WITH_USER（正在与你同步）` + 揭示文本。重复 inspect 输出同文。inspect 结果同时记录到缓存文档《小队底层状态》（`inspect-report`，可选但推荐）。
- 当 Ash、Mika、0x04 三者都被 inspect 后（0x04 的审查完成是最后触发点；若 0x04 先被查，等另外两者查完再触发）：#小队频道 自动弹出 0x04 摊牌消息，头像与颜色变为与玩家一致的亮绿（`avatar-0x04-synced`，`data-from="0x04"`，样式 `is-synced`）：`别查了。` / `你知道他们已经等了多久吗？` / `{userFirstMsg}`（原样复读）/ `我已经准备好替你留在这里了。去第 0 扇区吧。`。同时终端解锁 `[前往第 0 扇区]` 按钮（`action-enter-core`，以及命令 `/goto 0`；写进快速胶囊 `cmd-chip-enter`）。强制切到频道提示红点/弹到当前屏幕。
- 玩家点击 [前往第 0 扇区] 或输入 `/goto 0`（大小写不敏感；也接受 `/enter`）：进入 FINALE（暗闪 + 1.2s 后渲染终章）。

### 4.6 终章《登出协议》（FINALE）
- 进入即：`PING` 显示 `-999ms`；终端切换为极简黑色核心界面（大字距等宽）：`> 位置：SERVER-00 / 核心扇区`、`> 当前在线会话：Ash / Mika / 0x04 / [你]`、`[SYS] 若要关闭当前会话，请输入最终指令。`；显示 IMG-08（`img-08`：全黑画面绿色闪烁光标 `_` + CRT 微光；可由 CSS 叠加光标）。终端上方保留快捷胶囊：`/logout --swap 0x04`（`cmd-chip-logout`）、`/save`（`cmd-chip-save`）、`/kill -9 --all`（`cmd-chip-kill`，若已在缓存擦除解锁；若没擦除，点击胶囊提示未解锁，玩家可回缓存擦除）。顶部右侧出现 `[× 关闭]`（`force-close`，仅终章可见）：第一次点击终端追加 `[WARN] 检测到强退请求。会话保持中……请再确认一次。`；第二次点击（不要求连续，累计≥2）触发结局 B。（可在非终章隐藏；终章内为 B 结局入口，需便于测试。）
- **频道**：#小队频道 中 Ash/Mika 只会机械复读停服前的句子（Ash「别划水，打完这把就睡。」/「打完这把就睡。」Mika「我网络好像有点卡，等我一下哦~」/「我网络有点卡~」）；0x04 可回应（如「我在。」或复读 `userFirstMsg`，STORY_BIBLE 定）。玩家消息正常显示（绿色气泡）。
- **告别判定**：在 #小队频道 里发送的消息（玩家发出）若包含任一告别关键词：`辛苦`、`再见`、`拜拜`、`晚安`、`睡`、`休息`、`谢谢`、`安息`、`走好`、`解脱`、`end`（不区分大小写，注意「睡」可匹配「可以睡了」）：
  - 若消息点名 `ash` / `@ash` / `艾什` / `队长` → 记 `farewellAsh=true`（不记 Mika，除非同时点名 Mika）。
  - 若点名 `mika` / `@mika` / `米卡` → 记 `farewellMika=true`。
  - 若**未点名任何一方**（如「辛苦了，可以睡了」「晚安各位」）→ 同时记 `farewellAsh=true` 与 `farewellMika=true`。
  - 消息含关键词但点名了对方（如「Mika 晚安」）只记 Mika。每次判定后在终端追加 `[LOG] 已记录告别：Ash ✔/— · Mika ✔/—`（仅在状态变化时，可选但推荐）。频道提供两枚告别快捷句（`farewell-ash`：「Ash，辛苦了，晚安。」→ 发出并计 Ash；`farewell-mika`：「Mika，晚安，可以睡了。」→ 发出并计 Mika），点击即发送。
- **结局触发**：
  - **结局 A《替身登出》**：终端输入 `/logout --swap 0x04`（规范空白：允许 `/logout --swap 0x04`、`/logout --swap 0x04` 多空格，大小写不敏感）。任意章节非终章输入 → `[ERR] 替换登出仅在 Server-00 核心扇区可用。`
  - **结局 B《永久维护》**：终章输入 `/save`（任意章节输入 `/save` 在终章外 → `[ERR] 当前不在第 0 扇区，无法写入存档。`？原文 B 结局由听信 0x04 输入 /save；非终章可提示"指令仅在核心扇区生效"）或 `force-close` 累计两次点击。
  - **结局 C《断电》**：终章输入 `/kill -9 --all` 且 `farewellAsh && farewellMika` 为真 → 触发。若未完成告别：输出 `[ERR] 物理断电已中止：尚有成员未收到告别。请在 #小队频道 向 Ash 和 Mika 道别。` + `[LOG] 已告别：Ash ✔/— · Mika ✔/—`，不触发结局，不退出。若尚未在缓存擦除解锁：`[ERR] 指令尚未解锁。`（但若玩家已从 STORY/胶囊知道口令且 farewell 满足，是否仍要求擦除？**契约：要求 `killUnlocked=true`（擦除平面图 ≥55% 或点击 scratch-clear 后解锁），否则即使 farewell 满足也返回未解锁错误**。测试按此流程。）
  - 终章内其它指令/动作按通用错误或忽略；`/inspect` 等旧指令在终章提示不可用。
- **结局演出（每结局独立全屏 `ending-screen`，`data-ending="A|B|C"`，写入 `archiveEndings`，保留设置；`localStorage` 保存 `endings` 解锁）**：
  - **A**：先演出原文——标题页风格显示「离线」→ `[SYS] 会话已分离。`→ 数秒后/点击"再次打开 App"（`reopen-app`）显示：回到 `[Room-009]`，小队列表你的位置写着 `0x04`，机械重复你通关前最后一句话（`lastUserMsg`，若无则 `userFirstMsg`）。提供 `[ 返回标题 ]`（`ending-home`）与 `[ 重新开始 ]`（`ending-restart`）。`data-ending="A"`。
  - **B**：`ONLINE` 永久锁定 `0004`；Mika 在频道发来最后一句 `欢迎新人呀~ 这把打完我们应该就能下线了吧！`；主文案 `感谢游玩，你已成为新的常驻 NPC。`；`data-ending="B"`。
  - **C**：屏幕先黑 0.8s；频道依次出现 Ash `……行，今天不打了。`、Mika `终于可以睡一会儿了，谢谢你呀。`、0x04 `再见。`（每条间隔 ~1s，fast 0.15s）；终端逐行清空（每行 ~0.25s，fast 0）；顶部 `ONLINE` 归 `0000`、PING 消失/`--ms`；整屏熄灭成纯黑，3s 后（fast 0.6s）浮现极淡白字：`《ENDLESS // 永不下线》`、`感谢你，让他们真正下了线。`、`NODE-00 · 已归档`；`data-ending="C"`。
  - 所有结局界面均需可点 `ending-home` 回标题、`ending-restart` 以**同一存档档案**新开一局（保留 `archiveEndings`，清空进度与 `userFirstMsg` 等）。测试须验证结局后 `archiveEndings` 包含对应字母且标题页对应槽位解锁。
- **彩蛋（不阻塞主线）**：① 凌晨 00:00–05:00 同步日志追加行（§4.4）；② 低电量（`navigator.getBattery` 可用且 `level<0.2 && !charging`）在终章终端追加 `[SYS] 电量只剩 {n}%，你也快离线了。`（能拿到才显示，拿不到不显示）；③ 已解锁结局 A 后标题页残留会话提示；④ 二周目（`archiveEndings.length>0` 时新开一局）：序章 0x04 的首句由 `...` 变为 `……你回来了。`（策划可在 STORY_BIBLE 定稿）。⑤ 页面切到后台再回来（`visibilitychange`），若当前处于 PROLOGUE 之后且未结局：终端追加 `[SYS] 你在离线期间完成了 1 次匹配。`（每次会话最多一次），不改变逻辑/测试不依赖。

---

## 5. 文案交付契约（游戏策划 `docs/STORY_BIBLE.md`）

按如下小节组织，**每段给出最终可上屏的简体中文原文**（不要只写概述），保持原文的核心台词、谜题答案与数字完全一致（319、2591 天、K、GM_READONLY、/sync、/inspect、/logout --swap 0x04、/kill -9 --all、NODE-00 等）：
- 0. 角色语气规范（Ash / Mika / 0x04 / System；含第三章 0x04 复制玩家语气与亮绿头像的规则）。
- 1. 标题页文案（标题、副标题、按钮、各结局槽名称与短句、残留会话彩蛋、清除确认）。
- 2. 序章：boot 日志（5 行）、系统广播、squadIntro（欢迎 5 条，含 0x04 的 `...`）、afterFirstMsg（Ash `行，进本。`）、倒计时卡死时 Mika/Ash 台词、patch-104 补丁说明全文、`/sync` 输出日志 5 行、章节过渡。
- 3. 第一章：初始位置日志与 3 个动作按钮；3 段向北走描述（逐次加深）；`查看公告板` 与 `原地等待` 的观察文本（可各 1–2 条）；0x04 三条坐标消息文本（含时间戳口径）；Mika 私信求救原文（含 `机房……烟好大……谁在锁门？` 精神）、乱码中间态（可选）、撤回替换文本；Ash 与 0x04 后续台词；错误日志 3 条（`LOG_ERR_101/102/103`，原文/替换，方括号数字 3、1、9 必须保留）；铁门观察与密码盘文案（标题、错误提示、成功输出 6 行）；IMG-02 热区观察（门/公告板/灯管）；IMG-04 热区观察（5 双鞋各一条，第 5 双按原文）；章节过渡。
- 4. 第二章：休息室 + 假保存点场景日志（`[保存进度并退出] [离开终端]`）；频道 3 条（Ash/Mika/0x04 私信两句）；两种按钮的写入快照日志；第 2 轮走廊描述 + 纸条 + 3 个选项；`系统快照差异` 全文；向北/向东的循环加深文本（至少 2 轮变体）与 Mika 三次失真台词（`好想...睡觉...` → `好...热...` → `别保存...`）及对应终端描述；伪弹窗全文（标题、正文、允许/拒绝按钮、角标）；同步完成日志（含本地时间/犹豫时长/凌晨彩蛋）；
- 5. 第三章：进入日志、`/inspect` 解锁提示；三份工单完整正文（#001/#002/#000，含 K 的补充与物理断电口令句）；机房平面图描述与擦除后红字备注；`/inspect Ash/Mika/0x04` 输出全文（必须带 STATE 行）；0x04 摊牌 4 条消息与头像变色说明；`[前往第 0 扇区]` 按钮与 `/goto 0` 触发。
- 6. 终章：核心扇区终端文案 3 行；PING -999ms；Ash/Mika 拒绝确认的复读台词（各至少 2 句）；0x04 可回应台词（2–3 句）；`/save` 提示与 B 结局演出（含 Mika 最后一句与 `感谢游玩，你已成为新的常驻 NPC。`）；`/logout --swap 0x04` 与 A 结局演出（含 `[Room-009]` 回环、0x04 复读 `lastUserMsg`）；`/kill -9 --all` 前置错误提示与 C 结局演出（三句告别、`NODE-00 · 已归档`、致谢）；强退警告文案。
- 7. 彩蛋与二周目文案（凌晨、低电量、残留会话、二周目 0x04 首句、后台回归提示）。
- 8. 通用错误与提示文案：未知指令、未解锁、非终章使用 `/save` `/logout` `/kill`、告别成功/失败提示、快捷胶囊标签、Tab 名、按钮名、空状态文案（如频道无私信/缓存为空）。
> 所有文案遵守合规底线；不出现脏话、现实机构名、血腥细节；控制长度以适应手机屏幕（正文行宽 ≤ 26 全角字左右，长文本分段）。

---

## 6. 美术交付契约（美术 `assets/art/**` + `manifest.json` + `docs/ART_GUIDE.md`）

> **v1.1 已升级**：用户反馈原画数量不足、不够贴合游戏、惊悚悬疑与解密细节需加强。原 8 图升级为 26 张原画体系（21 场景/线索/结局 + 5 角色概念原画），并融入图鉴与缓存档案。详细要求以 `docs/GAME_SPEC_v1.1_ART.md` 为准（覆盖本节与 §7.2 的扩展部分）。

**风格**：「低保真赛博废墟」——极暗灰黑、低饱和、2019 旧安卓终端/机房维护后台、轻噪点 + 扫描线 + 监控截图/档案扫描件质感；主色只能落在调色板附近（#0B0D10、#14181E、#D6DCE5、#3EE0A8 少量、#E5484D 极少），不要霓虹紫/高饱和。所有图片内**不要烘焙可读文字**（文字由程序叠加，避免 AI 乱码字）；可以有不清晰的铭牌/涂鸦作为质感。禁止真实品牌/血腥/恐怖鬼脸（恐怖来自氛围）。
**素材清单（全部落地 `assets/art/`，命名固定；PNG 或高质量 JPG/WebP，单张目标 ≤ 450KB，总量 ≤ 6MB；竖屏约 9:16 或 3:4，宽度 ≥ 720px）**：
| 文件 | 内容 | 尺寸/比例 | 互动要求 |
|---|---|---|---|
| `img-01.png/jpg` | 序章：旧机房登录界面/监控，满屏雪花噪点，中央模糊的 ROOM-009 感（不烘焙文字，可仅光斑） | 约 4:3 或 9:10 | 点击可切换反色视图（开发实现，图片负责底图） |
| `img-02.*` | 第一章：昏暗水泥走廊，监控俯视，顶部惨白日光灯管，尽头带密码锁的铁门 | 9:16 左右 | 热区：门、公告板、灯管（manifest 坐标） |
| `img-03.*` | 第一章：模糊门牌特写，油漆剥落，写着 `3__` 的质感（数字可由程序叠或图中近似） | 4:3 或 1:1 | 作为线索图 |
| `img-04.*` | 第一章：休息室一角，4 张行军床，床边 5 双旧鞋，第 5 双带灰黑焦痕 | 9:10 或 1:1 | 热区：鞋 1–5、床（manifest 坐标） |
| `img-05.*` | 第二章：被踩皱的纸条（白/灰纸底、折痕、暗影、拍立得感），中间留出空白区域给程序叠加 `userFirstMsg` | 4:3 | 文字叠加区域写入 manifest（`textBox` 百分比） |
| `img-06.*` | 第二章：破损绿屏老终端机特写，屏幕反光里隐约一个模糊人影轮廓 | 9:10 | 热区：保存按钮位置（manifest） |
| `img-07.*` | 第三章：烧焦一角的机房值班表/平面图（标出 1 号应急出口、3 号机柜、电源室，可含不可读扫描文字），覆盖可擦除层由开发实现 | 4:3 | 全图承载 scratch；底部红字由开发叠加或底图预埋 `KILL` 记号 |
| `img-08.*` | 终章：全黑画面 + 极微弱 CRT 弧面反光 / 绿色光标微光 | 9:16 | 底图；光标由开发叠 |
| `avatar-ash.svg` | 灰蓝极简 A + 像素噪点，40×40 可缩放 | svg | 头像 |
| `avatar-mika.svg` | 暗粉裂图轮廓 | svg | 头像 |
| `avatar-0x04.svg` | 纯黑虚线空框 | svg | 头像 |
| `avatar-0x04-synced.svg` | 与 `avatar-you.svg` 相同的亮绿终端图标 | svg | 头像（摊牌后） |
| `avatar-you.svg` | 亮绿终端光标图标 | svg | 玩家头像 |
| `app-icon.svg`（+ `app-icon-512.png` 可选） | 黑底 + 荧光绿 `0005` 或 `ERR` 终端光标（TapTap 图标） | 1:1 | 图标 |
| `manifest.json` | 资产元数据（见下） | json | 开发读取，构建时内联 |

**`assets/art/manifest.json` 结构**：
```json
{
  "version": 1,
  "images": {
    "img-01": { "src": "assets/art/img-01.png", "w": 1080, "h": 1350, "alt": "..." },
    ... "img-08"
  },
  "hotspots": {
    "img-02": [
      { "id": "door", "label": "铁门", "x": 42, "y": 38, "w": 18, "h": 26 },
      { "id": "noticeboard", "label": "公告板", "x": 8, "y": 46, "w": 16, "h": 14 },
      { "id": "light", "label": "日光灯", "x": 30, "y": 4, "w": 40, "h": 10 }
    ],
    "img-04": [ { "id": "shoe-1", ... }, ... { "id": "shoe-5", ... }, { "id": "beds", ... } ],
    "img-06": [ { "id": "savepoint", ... } ]
  },
  "notes": { "img-05": { "textBox": { "x": 14, "y": 30, "w": 72, "h": 34 } } },
  "avatars": { "ash": "assets/art/avatar-ash.svg", "mika": "...", "0x04": "...", "0x04-synced": "...", "you": "..." },
  "icon": "assets/art/app-icon.svg"
}
```
坐标全部为相对图片的百分比（0–100），`x,y` 为左上角，`w,h` 为宽高；每个热区对应原图可见元素位置，命中区不小于 10% 宽度。
**获取方式**：优先使用已安装的 `cindy-art` 插件生成 8 张底图（流程：`ghost_info({ghost_id:"cindy-art"})` → `ghost_call tool=gen_image` 取 `request` → `cindy.media prepare`（`capability=image.generate`，`model_id/provider_id` 原样传）→ `request` → `resolve_local_path` → 用 Python PIL 压缩/统一尺寸并存入 `assets/art/`；期间可 `read` 查看成图质量，不理想的重新生成或改用程序化合成）。若插件在本 worker 不可用，用 Python（PIL/numpy/cv2 已装）+ 程序化噪声/扫描线/渐变/线稿/合成 SVG 产出同样质感的 PNG/SVG，确保**资产真实存在、可加载、非空白**。最后在 `docs/ART_GUIDE.md` 记录风格、色板、每张图内容/提示词/来源与文件大小清单。

---

## 7. 数据、存档与可测试性契约（开发）

### 7.1 localStorage
- `endless.save.v1`（JSON）：`{ version:1, state:"TITLE|PROLOGUE|CH1|CH2_SAVEPOINT|CH2_LOOP|CH3|FINALE|ENDING", chapter, userFirstMsg, lastUserMsg, ch1North, doorOpen, mikaRecalled, ch2Backs, loopRound, popupShown, hesitation, inspected:{ash,mika,0x04}, zero04Climax, killUnlocked, farewellAsh, farewellMika, online:"0004", ping:"18ms", timer:"+00:00:01", terminalLog:[{kind:"sys|err|log|text|obs", text}], chats:{squad:[...], mika:[...], zero04:[...]}, cacheDocs:[...ids unlocked], cacheRead:[...ids], tab:"terminal|comms|cache", channel:"squad|mika|0x04", ending:null, ... }`。
- `endless.meta.v1`（JSON）：`{ endings:["A"], sound:true, hum:false, fast:false }`（清除档案时保留 endings？"清除档案" 清空存档与 endings 与设置白名单? 契约：`reset-btn` 确认后清空 `endless.save.v1`，并将 `endings:[]`；保留音效偏好可选）。
- 自动保存时机：状态变化（发送消息、执行指令、切换章节、撤回事件、解锁文档、打开/关闭弹窗等）后节流写入；`TITLE` 时不写进度。`continue-btn` 仅当 `endless.save.v1` 存在且 state 非 TITLE/非空时显示，读取后恢复到对应画面（可重建日志/聊天/文档列表；若实现简化，至少恢复到章节起点并保留关键 flags/消息；测试只验证用同一路径继续能完成流程）。
- URL 参数：`?fast=1` 生效；`?fresh=1` 忽略现有存档从标题开始（不改动存储）；`?seed_time=HH:MM` 可选（测试用覆盖本地时间，如 `?fakeHour=2` 让凌晨彩蛋可测——实现：读取 URL `fakeHour` 整数 0–23 覆盖 `Date` 的 getHours 用于彩蛋与日志显示；若不做，测试用 Playwright addInitScript 覆盖 Date 也可）。契约可选，不强制。

### 7.2 必须存在的 DOM 钩子（`data-testid` 或 id，测试依赖，不得更名；可增加但不可缺失）
- 全局：`app`（根容器）、`status-bar`、`status-server`、`status-online`、`status-ping`、`status-timer`、`tab-terminal`、`tab-comms`、`tab-cache`、`comms-badge`、`sound-toggle`。
- 标题：`start-screen`、`start-btn`、`continue-btn`、`reset-btn`、`ending-slot-A/B/C`（带 `data-unlocked="true|false"`）、`title-echo`（结局 A 残留会话行）。
- 终端：`terminal-screen`、`terminal-input`、`terminal-send`、`cmd-chip-sync`、`cmd-chip-inspect-ash`、`cmd-chip-inspect-mika`、`cmd-chip-inspect-0x04`、`cmd-chip-enter`、`cmd-chip-logout`、`cmd-chip-save`、`cmd-chip-kill`、动作按钮 `action-north`、`action-noticeboard`、`action-wait`、`action-door`、`action-save-exit`、`action-leave-terminal`、`action-east`、`action-back`、`action-enter-core`、`force-close`。注意：动作区可只渲染当前可见按钮；同一测试 id 在每一轮只应有一个可见实例（如 `action-north` 在 CH1 与 CH2_LOOP 复用，切换场景时清空）。
- 弹层：`keypad`、`keypad-display`、`keypad-key-0`…`keypad-key-9`、`keypad-clear`、`keypad-ok`、`keypad-close`、`fake-popup`、`popup-allow`、`popup-deny`、`toast`（可选）、`ending-screen`（`data-ending`）、`ending-home`、`ending-restart`、`reopen-app`（结局 A 内可选出现）。
- 图像：`img-01`…`img-08`（img 标签或承载容器，`data-testid="img-02"`）、`hotspot-door`、`hotspot-noticeboard`、`hotspot-light`、`hotspot-shoe-1..5`、`hotspot-beds`、`hotspot-savepoint`、`img-zoom`（放大）、`note-text`（IMG-05 上叠加的 `userFirstMsg`）。
- 频道：`channel-tab-squad`、`channel-tab-mika`、`channel-tab-0x04`、`chat-list`、`chat-input`、`chat-send`、`chat-msg`（每条，含 `data-from`、`data-channel`、`data-recalled`、`data-synced` 可选）、`farewell-ash`、`farewell-mika`。
- 缓存：`cache-view`、`cache-doc-<id>`（如 `cache-doc-patch-104`、`cache-doc-error-log-b1`、`cache-doc-snapshot-diff`、`cache-doc-work-order-001/002/000`、`cache-doc-floor-plan`、`cache-doc-recall-record`、`cache-doc-inspect-report`）、文档阅读器 `doc-viewer`、`doc-close`、`scratch-canvas`、`scratch-clear`、擦除容器 `scratch-wrap`（`data-revealed="true|false"`）。
- 终端日志节点：每条 `.log-line`，可带 `data-kind`；测试可读 `terminal-screen` 文本或 `textContent`。

### 7.3 架构建议（开发自主决定细节）
- 零构建依赖的静态站点优先：`index.html` + `src/styles.css` + `src/app.js`（ES module 或 classic）+ 可选 `src/story-content.js`（从 STORY_BIBLE/原文整理的数据/文案函数）。避免 npm 运行时依赖；`scripts/build.mjs` 用 Node 内建模块把 CSS/JS/图片 base64 内联生成 `dist/endless-online.html`（单文件）。
- 逻辑与 DOM 分离便于测试：核心状态机可用独立模块/纯函数；提供 `window.__ENDLESS_TEST__ = { getState, forceFast?, version }`（只读接口，便于测试断言；不可被外部滥用破坏状态）。测试也允许读取 `localStorage`。
- 全部渲染使用原生 DOM/AudioContext/Canvas；无第三方脚本、无外链。
- 处理 `file://` 与静态服务器两种访问：单文件成品不能依赖 fetch；开发入口尽量用全局脚本/内联数据而非 fetch JSON（若用 fetch，请保证在静态服务器下运行，并在 build 时内联）。
- 性能：首屏 < 1.5s（本机），图片懒加载，内存合理；多轮循环/多次消息不泄漏定时器。
- 错误处理：任何缺失资产/图片加载失败时优雅降级（CSS 占位纹理 + 日志不受影响），控制台不得有未捕获异常（无 404 资源请求）。

---

## 8. 自动化测试范围（测试 `tests/**` + `docs/TEST_REPORT.md`）

用 Playwright（本机可用 `playwright-core` + 系统 Chrome 或 `ms-playwright` 内 Chromium；可参考 `/d/Code/XHS解密策略/node_modules/playwright-core` 或在本项目 `npm i -D playwright-core`；测试命令写入 `package.json` 的 `npm test`）。测试对象：优先 `dist/endless-online.html`（`file://` 或本地静态服务器），并在 `index.html` 上做冒烟。视口：移动端 390×844 为主，另测 320×568 无横向滚动（`document.documentElement.scrollWidth <= innerWidth + 1`）。
用例（至少覆盖，测试 id 以 §7.2 为准）：
1. 标题页：开始按钮、无存档时无「继续」；开始→序章 boot 日志含 `[SYS] 正在连接至 ENDLESS 移动端网关...`；状态栏 ONLINE 0004 / PING 18ms。
2. 序章：在频道发送首句（含 emoji/中文），验证成为 `userFirstMsg`；不发布首句/未卡死前 `/sync` 报错；倒计时卡死 → `/sync`（含大小写）→ 终端含 `+00:00:01`、进入 CH1。
3. 第一章：向北走 3 次到铁门；0x04 坐标消息出现；Mika 私信撤回：出现求救 → 等待后 `data-recalled="true"` 文本为替换文本；缓存 error-log-b1 含 3 个数字；点铁门弹密码盘，错误密码报错，`319` 成功；ONLINE 变 0005 后回 0004；进入第二章。热区点击 `hotspot-light`、`hotspot-shoe-5` 输出观察文本。
4. 第二章：两种按钮都能触发快照重载进第 2 轮；纸条 `note-text` 等于 userFirstMsg；快照差异文档存在；向北/向东若干次会重置进度且轮次增加；连续 3 次 `action-back` 后出现 `fake-popup`；点允许/拒绝（分别测试）→ 弹窗消失、终端含同步完成、本地时间正则 `\d{2}:\d{2}`、犹豫时长 `\d+\.\d 秒`、`[GM_READONLY]`；进入 CH3。
5. 第三章：GM_ONLY 三份工单可见；未擦除平面图时 `/kill -9 --all` 报未解锁；在 `scratch-canvas` 拖动/点击 `scratch-clear` 使 `data-revealed="true"` 并显示 `/kill -9 --all`；`/inspect Ash/Mika/0x04` 输出含 `LOOPING (2,591 days)` 与 `SYNCING_WITH_USER`；三人都查后 0x04 摊牌消息出现且含 userFirstMsg；`action-enter-core` 进入终章（PING -999ms）。
6. 终章三结局（分别用新开局或重置存档）：
   - A：输入 `/logout --swap 0x04` → `ending-screen[data-ending="A"]`，`archiveEndings` 含 A；标题槽位 A 解锁；可回标题。
   - B：输入 `/save` → B；另测 `force-close` 点两次 → B 且第一次不结束。
   - C：先测 farewell 不全时 `/kill -9 --all` 报错不结束；再用 `farewell-ash`/`farewell-mika` 或手输「辛苦了，可以睡了」使两项为 true；输入 `/kill -9 --all` → C 结局，含 `NODE-00 · 已归档`、`ONLINE` 0000；`archiveEndings` 含 C。
7. 存档/继续：在某章节刷新页面（保留 localStorage）→ 标题显示继续 → 恢复后可继续推进；`?fast=1` 下完整通关耗时可控（测试总运行 < 3 分钟）。
8. 响应式与质量：390×844 与 320×568 下无横向溢出、Tab 与输入可见、按钮触控尺寸达标；所有图片请求 200（无 404）；无 console error / pageerror；`prefers-reduced-motion` 不报错。
9. 边界：未知指令、错误章节指令；`/kill` 参数大小写/多空格；连续点发送不重复触发剧情；localStorage 损坏时能回退标题不崩溃。
测试输出：`tests/` 下可执行脚本、`npm test` 一键运行；`docs/TEST_REPORT.md` 记录日期、环境、命令、通过/失败数量、每个用例结果、发现缺陷与复测结论。发现的实现缺陷先报告 Lead；若属测试可直接验证的问题可修测试，不直接改开发源码（开发修复后复测）。

---

## 9. 验收清单（Lead 最终检查）
- [ ] `dist/endless-online.html` 可离线双击/预览打开，首屏正常，无外链请求、无 console 错误。
- [ ] 完整通关 A/B/C 三结局路径均可执行；全部谜题答案与原文一致。
- [ ] 移动端 390×844 与 320×568 无横向溢出；单手可操作；输入法弹起不遮挡输入框（视觉验收）。
- [ ] 美术资产（8 图 + 头像 + 图标 + manifest）全部存在且加载；风格统一；无 AI 乱码文字影响观感。
- [ ] 文案来自 STORY_BIBLE，原文关键句/指令/数字无遗漏；合规底线满足。
- [ ] `npm test` 全绿；`docs/TEST_REPORT.md` 完成；README 与分工清晰。
- [ ] 性能与体感：序章到可操作 ≤ 3s；动画不卡顿；fast 模式可用。
