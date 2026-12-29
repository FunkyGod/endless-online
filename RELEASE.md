# 《ENDLESS // 永不下线》发布说明（给发布助理）

> 本文件由游戏开发任务维护，供发布与平台适配时参考；每完成一个平台的发布请把结果追加到文末「发布记录」。
> 派单任务（回传目标）：`8a4c08f0-dea4-4633-8c8b-f586e1398f70`（用 `send_to_session` 回传；可带 `receipt_status=done/failed/blocked`）。

## 一、基本信息

- **游戏名**：《ENDLESS // 永不下线》（英文名：ENDLESS // 永不下线 / Endless Online）
- **类型**：移动端竖屏、纯图文、伪界面互动式恐怖解谜游戏（单机离线 H5）
- **时长**：约 20–35 分钟通关；含序章 + 三章 + 终章、3 个可归档结局（A《替身登出》/ B《永久维护》/ C《断电》）、隐藏彩蛋（凌晨/低电量/二周目/残留会话/后台回归）。
- **内容结构**：终端 / 频道 / 缓存 三 Tab 伪界面；谜题包括错误日志提取密码 `319`、连续 3 次向后退打破循环、伪系统弹窗（明确标注「游戏内模拟界面」水印）、擦除烧焦平面图解锁物理断电口令、终端指令 `/sync`、`/inspect Ash|Mika|0x04`、`/logout --swap 0x04`、`/save`、`/kill -9 --all`。
- **美术**：26 张原创原画（21 张场景/线索/结局 + 5 张角色概念原画，Cindy Art / openai/gpt-image-2 quality=high）+ 5 头像 + 应用图标；游戏内含「原画设定集」图鉴、5 份成员档案文档。
- **技术**：纯 HTML/CSS/JS，**零运行时依赖、零外部网络请求、无账号/支付/广告 SDK、无外链字体/图片/音频**；音效为 WebAudio 合成（带开关），震动使用 `navigator.vibrate`（可降级），存档使用 `localStorage`；单文件离线版可 `file://` 直接打开。
  - 例外（2026-12-29）：仅 TapTap 开发者平台 H5 包 `publish/taptap-platform/endless-h5.zip` 接入了玩家主动点击的可选 TapTap 激励视频入口（H5 端仅 TapTap 运行时提供 `tap.createRewardedVideoAd`，无 SDK 时自动降级）；主版本 `dist/endless-online.html`、`src/` 与其它平台包不含广告代码。
- **体积**：`dist/endless-online.html` 6.44 MB（26 张原画 + 头像全部 base64 内联）；`assets/art/` 运行图总量 4,010,379 字节。提供 `?fast=1` 快速模式与 `?fresh=1`。
- **适配验证**：Playwright 实测 390×844、320×568 无横向溢出；E2E 30/30 通过、审计 179/179 钩子（详见 `docs/TEST_REPORT.md`）。真机软键盘/真实 iOS Safari 尚未实测（发布前建议用平台预览或手机浏览器走一遍主线）。
- **作者/主体名**：待与用户确认（若平台需要开发者主体名，优先沿用用户账号已有主体：TapTap「猫咪不吃愚的taptap工作室」、B站「猫咪不吃愚」、redapp「thirdAgent」等，具体以本机已登录账号为准；不确定时按阻塞点通知用户）。
- **合规说明**：
  - 全部伪系统弹窗均带游戏内边框/水印「ENDLESS 客户端 · 游戏内模拟界面」，不调用真实系统权限、不伪造真实运营商/支付/防沉迷提示。
  - 恐怖题材克制：无血腥直白描写、无自残/自杀诱导、无现实机房/机构影射、无脏话、无鬼脸；恐惧来自时间错位、撤回记录、替身与身份替换。
  - 完全免费、无内购；主线单机离线、不收集/不上传任何个人数据、首次启动不联网。主版本与其它平台包无广告；仅 TapTap 开发者平台 H5 包含玩家主动点击的可选激励视频（观看完整才解锁当日额外线索，不看/失败/取消均可正常通关，不自动弹广告、不阻断主线）。
  - 建议适龄提示：16+（恐怖/悬疑氛围、轻微惊悚文字与画面）。
- **用户授权（重要）**：用户于 2026-12-28 在本任务再次明确：「告知 伙伴 游戏发布助理 发布游戏」「我授权 游戏发布助理 全权发布」。结合用户长期授权（user_publish_assistant_authority）：发布助理**全权处理游戏发布**，无需逐项再请用户确认；要在**各个常用、用户可见的平台**确保发布成功；遇到平台细节不合适可在本项目内单独适配改造（建议放 `dist/<平台名>/`）后继续发布，不要因适配麻烦轻易跳过；发布助理拥有本机电脑操作权限，可直接用文件、命令行、浏览器/后台操作；遇到阻塞点（扫码登录、实名认证、资质/隐私声明、平台人工审核等需要用户本人操作）时，**及时通知用户**（通过 `send_to_session` 回传本任务并写明需要用户做什么），同时继续推进其他平台。**不含微信小游戏（用户此前明确排除，无需适配发布）**。

## 二、文件清单（项目根目录）

| 路径 | 说明 |
|---|---|
| `dist/endless-online.html` | **主成品**：单文件离线可玩版（6.44 MB，全部资源内联），可直接分发/做 H5 套壳 |
| `index.html` + `src/` + `assets/` + `scripts/serve.mjs` | 开发入口与本地静态服务器（`node scripts/serve.mjs` → http://127.0.0.1:8080/） |
| `assets/art/img-01..img-21.jpg`、`char-ash/mika/0x04/you/k.jpg` | 26 张原创原画（运行用；见 `assets/art/manifest.json`） |
| `assets/art/app-icon.svg`、`app-icon-512.png` | 应用图标（512×512 PNG 可上传平台） |
| `assets/art/avatar-*.svg` | 5 个头像（Ash/Mika/0x04/0x04-synced/你） |
| `art-src/contact-sheet.jpg` | 26 张原画接触表（可用于宣传排版/预览，不必随包发布） |
| `art-src/review-*.jpg`、`hotspot-review.jpg` | 美术审阅图（不必随包发布） |
| `tests/results/screenshots/*.png` | 实机截图 390×844 与 320×568（标题/图鉴/序章/频道/第一章/缓存/终章/结局 B 等；可用于平台宣传图或商品页） |
| `docs/STORY_BIBLE.md`、`docs/ART_GUIDE.md`、`docs/TEST_REPORT.md`、`README.md`、`RELEASE.md` | 剧情/美术/测试/玩法/发布说明 |
| `tests/` | Playwright E2E 与审计（`node tests/e2e.mjs`、`node tests/audit.mjs`；依赖在 `tests/node_modules`） |

## 三、各平台参考（本机已知可用工具/账号线索，以实时后台为准）

1. **TapTap Play 创作工作台**（`taptap-play` 插件）：可先 `manage_game guide` / `check_game` 看是否适合 H5 作品；如可发布，先在项目内做 `dist/taptap-play/` 适配（H5 资源压缩/首屏、安全区、平台存档桥接），`verify_game` 通过后 `publish_game` 公开发布。前作账号为「古妞妞 / 闲闲的号」。
2. **TapTap 开发者平台**（`taptap-cli` 插件）：账号前作主体「猫咪不吃愚的taptap工作室」（developer 588792）。H5 包 `dist/taptap-platform/`（zip）；需上传图标、宣传图（建议 16:9 横版与方形，可从 img-21 主视觉 + 实机截图用 PIL 排版生成，避免“纯原生截图”驳回）、游戏简介、标签（文字/解谜/恐怖/独立/单机/免费）、资质/隐私政策（单机无收集说明）、适龄提示；`taptap-cli` 提交审核并跟踪。若需要实名/资质/补充材料 → 及时通知用户。
3. **抖音小站 H5**（`douyin-game-publisher` 插件 / `douyin-interact-bridge-cli` + `douyin-interact-bridge-skill`）：本机 CLI 已登录（前作账号，v1.3.1，抖音号以实时为准）；按技能做 H5 转换/校验/打包到 `dist/douyin/`，上传需竖版封面（可从 img-21/截图生成 9:16），`douyin_site_upload` → 投稿页由用户本人点最终投稿（若需用户扫码/确认则通知）。注意首屏样式与主按钮遮挡、资源大小限制，需适配 Canvas/安全区时在 dist/douyin 单独处理。前作已跑通此链路。
4. **小红书小工具**（`redapp-cli` 技能 + `minitool-zip-builder` 技能；`redapp-cli` 技能见技能目录 SKILL.md）：按 minitool 规范离线 zip 校验/打包（注意端能力限制与容器 CSP；若需移除下载/外链按钮按规范改），上传预览 → 用户扫码确认（阻塞通知）→ 送审；前作账号 thirdAgent。
5. **B站 Toy**（`bilibili-toy-publisher` 插件，`toy_*`）：注意 Toy 入口 `index.html` 上限 1MB/包体限制，6.44 MB 单文件需专门适配（拆分资源、压缩图片 WebP/减少内联或按 Toy 打包要求），先 `toy_preflight` 通过再 `toy_preview`→`toy_submit`；账号前作「猫咪不吃愚」曾因 Toy 资格白名单（TOY_AUTH_DENIED）在申请资格中；先 `toy_status` / `toy_review_info` 实时核对，欠资格则走申请/记录阻塞，不要绕过白名单。
6. **网页版镜像 / GitHub / Cloudflare Pages**（如有账号/凭据可用）：可上传单文件版或静态站点到自有域（前作 `funkygod.vip` / Cloudflare Pages / GitHub FunkyGod），作为 PC/评测/传播的在线可玩链接；如没有凭据或权限则记录原因。
7. **其他常见 H5/小游戏平台**（itch.io、4399、QQ 小游戏等）：账号/工具可用则按同样流程适配发布；不可用如实记录，不要硬闯。**不发布微信小游戏**。
8. **备用发布素材**：主视觉 `assets/art/img-21.jpg`、应用图标 `app-icon-512.png`、接触表 `art-src/contact-sheet.jpg`、实机截图 `tests/results/screenshots/390x844-*.png` 与 `lead-final-*.png`（标题/图鉴）。平台需要的横版/竖版宣传图、封面可用 Pillow（已装）+ 上述素材在 `dist/<平台名>/assets/` 下生成，保持调色板与「低保真赛博废墟」风格，不引入外链字体。

## 四、适配与发布要点

1. **建议输出结构**：每个平台单独放 `dist/<平台名>/`（如 `dist/taptap-play/`、`dist/douyin/`、`dist/bilibili-toy/`、`dist/taptap-platform/`、`dist/xhs/`），保留根目录与 `dist/endless-online.html` 主版本不动；适配改造不改原 `src/` 主流程（除非必要且已备份）。
2. **通用运行检查**：发布前用无头 Chrome 以 390×844（及 320×568）打开 `dist/endless-online.html` 或平台适配包，确认首屏、开始→序章→发首句→/sync→第一章、图鉴 26 项、无 console/404/外链请求；`?fast=1` 可加速自动化；全流程三结局已有 E2E 可复跑（`node tests/e2e.mjs`）。
3. **平台限制应对**：
   - 平台若要求体积更小：优先保留核心 8 张场景图 + 关键新图，或将图片转 WebP/降 JPEG 质量、按章节懒加载；`dist/endless-online.html` 主版本不动，改动放平台目录。若删减需保证图鉴与钩子不崩（可保留降级）。
   - 若平台禁用 `navigator.vibrate`/WebAudio/下载/外链：现有代码已有 try/catch 与音效开关，必要时在平台副本中默认静音或隐藏无关入口；外链数为 0。
   - 若平台要求竖屏/安全区：当前已按 `100dvh` + safe-area 设计，可在平台副本微调。
   - 需要登录/实名/资质/隐私声明/人工审核/扫码：属正常阻塞；通过 `send_to_session` 回传本任务（`8a4c08f0-dea4-4633-8c8b-f586e1398f70`）说明**平台 + 阻塞点 + 需要用户做什么 + 当前已完成的平台**，同时继续推进其他平台；不要伪造材料或绕过平台规则。
4. **内容合规与文案**：恐怖/悬疑但克制；如平台对「恐怖」标签、伪系统弹窗或「自杀/自杀诱导」相关词敏感，可按平台规则在平台副本中调整简介/标签或弱化个别措辞（保留「游戏内模拟界面」声明与故事核心），并把改动记录在发布记录。完全免费、无广告、无内购，简介请明确写「完全免费、无广告、无内购的单机离线纯图文解谜，约 20–35 分钟」。
5. **发布完成后**：
   - 在下方「发布记录」追加一行：平台、状态、账号/主体、包/链接、审核状态或备注、时间。
   - 用 `send_to_session` 回传派单任务（`8a4c08f0-dea4-4633-8c8b-f586e1398f70`），`receipt_status=done`（全部可做平台完成/已送审）或 `blocked`（有需要用户处理的阻塞），附：已上线/送审平台清单与链接、需用户操作的平台与步骤、剩余风险。**阻塞点出现时立即回传，不要等全部做完。**
   - 未发布成功的平台如实说明原因与已尝试路径；不要声称未核实的上线状态。

## 五、发布记录

| 平台 | 状态（已发布/送审中/需用户操作/不适合） | 账号/主体 | 包或链接 | 审核状态 / 备注 | 时间 |
| --- | --- | --- | --- | --- | --- |
| （待发布助理填写） | | | | | |

### 2026-12-28 全平台发布记录（发布助理）

| 平台 | 状态（已发布/送审中/需用户操作/不适合） | 账号/主体 | 包或链接 | 审核状态 / 备注 | 时间 |
| --- | --- | --- | --- | --- | --- |
| GitHub 开源 | ✅ 已开源（MIT） | FunkyGod | https://github.com/FunkyGod/endless-online | 源码/素材/测试/发布工具/文档已脱敏并推送；AI 美术来源已注明 | 2026-12-28 |
| Cloudflare Pages | ✅ 已上线 | Cloudflare `10be1d93655424fcd323ee3b7b65da2c` | https://endless.funkygod.vip ｜ https://endless-online.pages.dev | GitHub `main` 自动构建部署 success；HTTP 200、标题正确、无外链 | 2026-12-28 |
| TapTap Play | ✅ 已上线 | 古妞妞（993） | https://play.taptap.com/p/hex6bj-endless-online （game `u-hmnz3x6nev`，code `hex6bj`，快照 `0641e410c00d9510e2c1`） | `check` 3 条非阻断提示；`publish_game(public:true)` 成功 `status=live`；公开页 HTTP 200 | 2026-12-28 14:18 |
| TapTap 开发者平台 | ⛔ 提审被首发额度阻塞（未送审/未上线） | 猫咪不吃愚的taptap工作室（588792） | app `1225126`，资料版本 `V-20261228`（draft），资料页 https://developer.taptap.cn/v3/588792/app/1225126/store/update | H5 包 `publish/taptap-platform/endless-h5.zip`（2026-12-29 更新为 1,376,305 B，sha256 `5758f2ca…becd62`；h5VersionId `1055619`、h5PackageId `418633`、artifactId `474001`，main 槽位已绑定）；图标/横版/方图/6 截图/27.5s 实机录屏（videoId `6377969`）已保存；隐私（audit 50991）、AI 声明（546320）、适龄 16+（546320）均已 approved；TapTap H5 可选激励视频已接入，`miniapp_ad_enabled` 已由 `false` 保存为 `true` 并回读；precheck passed（blockers=[]）；2026-12-29 submit-review 仍被 422 首发额度不足拒绝（log_id `d403800e-d8bf-45a2-ad94-5f72fc7f0d8d`），待额度窗口恢复后重试 | 2026-12-28 14:50；2026-12-29 更新 |
| 小红书小工具 | 🕒 已送审·审核中 | redapp `thirdAgent` | appId `6b31ff80261c1b00159edc31` v1.0.0；ZIP `publish/endless-online-xhs-1.0.0.zip`（1,369,329 B，md5 `49c97b9136f730db05132226c29a1b55`） | `audit_artifact.py` PASS（41 文件 0 warning）；上传→预览→按授权直接 submit --confirm；`status=1`「审核中」、rejectReason 空 | 2026-12-28 14:20 |
| 抖音小站 | ✅ 已投稿（审核中） | 抖音账号（CLI 已登录） | task_id `7724205745377610534`，app_id `tt84a1f21c1b89f32c21`，v0.0.1；https://creator.douyin.com/doubridge/?task_id=7724205745377610534 | Canvas 2D 适配（复用原剧情状态机，静音、云存档、Feed/Detail）；check 0 error；动作用例 A/B 双 DPR + 详情冷启动通过；首屏样式校验通过；门户确认协议并点击发布到抖音；status 回读 `publish_status=2`「已投稿」，published_at 2026-12-28T06:59:48.009Z | 2026-12-28 14:59 |
| B站 Toy | ⏭️ 按用户要求不发布 | — | — | 2026-12-27 用户明确「B站 Toy 暂不发布任何游戏」：未适配、未登录、未授权、未提审 | — |
| 其他 H5 平台（itch.io / 4399 / QQ 小游戏） | ➖ 不可用 | — | — | 本机无账号/CLI，未硬闯；微信小游戏按用户要求排除 | — |

详细适配说明、验证与剩余风险见 `docs/PUBLISHING.md`。

### 2026-12-29 22:10（北京时间）TapTap 开发者平台 H5 接入可选激励视频

- 官方依据：`taptap-cli development docs --sources ads`、`development docs ads`、`development template ad-manager --dev-id 588792 --app-id 1225126 --runtime h5`；广告配置 `ad-config get` 回读 `status=active`、`selected_space_id=1065044`（广告位 `1065044` / `1065042`），`development integrate ads --check --app-id 1225126 --dev-id 588792` 返回 `ok:true`、`check_status=completed`、`can_generate_code=true`。
- 接入范围：仅 TapTap 开发者平台 H5 包（`tools/taptap-platform-src/AdManager.js`、`tap-reward.js`、`tap-reward.css`，由 `tools/build-adapters.mjs` 注入）；标题页「每日提示 · 自愿看视频」+ 游戏内状态栏「提示」入口，先确认再拉起激励视频，只有 `isEnded === true` 才解锁当日额外线索；失败/取消/无 SDK 均有友好降级，不自动弹广告、不阻断主线、不伪造系统弹窗；主版本、TapTap Play、小红书、抖音不含广告代码。
- 包体与开关：`publish/taptap-platform/endless-h5.zip` 1,376,305 B，sha256 `5758f2cac98cbb908a4cbe848d1bc20c62942c2e45c72162a83956b925becd62`，43 项；上传 `h5VersionId=1055619`/`h5PackageId=418633`/`artifactId=474001`；`select-package` 绑定 main 槽位 `1025916→1055619`；`miniapp_ad_enabled` 从 `false` 经 dry-run/--yes 改为 `true` 并回读（revision 1617826）。
- 预检/提审：`precheck-review` passed（blockers=[]，1 warning `QUALIFICATION_FACTS_UNCONFIRMED`）；`submit-review --yes` 仍被 422「发布额度不足：滚动 168 小时最多首次发布 10 款」拒绝，`log_id=d403800e-d8bf-45a2-ad94-5f72fc7f0d8d`，版本仍为 draft、未上线、线上无收益。
- 本地验证：`node tools/verify-adapters.mjs` 6/6 PASS；`node tools/verify-tap-reward.mjs` 4/4 PASS（无 SDK 降级、提前关闭不发奖、完整观看发奖、错误降级）；`node tests/audit.mjs` issues=[]。
- 回执留档：`publish/taptap-platform/receipts/` 下 `upload-h5-ads*.json`、`select-package-ads*.json`、`module-package-ads-before/after.json`、`save-ads*.json`、`integrate-ads-check.json`、`precheck-ads.json`、`submit-ads.json`、`analyze-status-ads.json`。
