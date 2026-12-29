# 《ENDLESS // 永不下线》全平台发布记录（PUBLISHING）

- 记录日期：2026-12-28（北京时间）
- 主版本：`dist/endless-online.html`（6.44 MB 单文件离线 H5，26 张原创原画 + 5 头像全部内联）与 `src/` 主流程未改动
- 源码协议：MIT
- 授权依据：用户长期授权发布助理全权处理发布（无需逐项确认）；2026-12-27 明确「B站 Toy 暂不发布任何游戏」；微信小游戏明确排除
- 平台适配与发布工具：`tools/optimize-art.py`、`tools/build-materials.py`、`tools/build-adapters.mjs`、`tools/record-gameplay.mjs`、`tools/verify-adapters.mjs`、`tools/build-douyin.mjs`、`tools/douyin-src/`、`tools/build-pages.mjs`

## 一、状态总览

| 平台 | 状态 | 账号 / 主体 | 编号 / 链接 | 包体 / 素材 | 审核 / 备注 | 时间（北京时间） |
| --- | --- | --- | --- | --- | --- | --- |
| GitHub 开源 | ✅ 已开源 | FunkyGod | https://github.com/FunkyGod/endless-online （public，MIT） | `main` 分支源码/素材/工具/文档/测试 | 已脱敏（无本机用户路径、邮箱、凭据；`.gitignore` 排除 `dist/`、`publish/`、`tests/results/*.json`、`art-src/raw*`、`node_modules`）；AI 生成美术已在 README 如实注明 | 2026-12-28 13:58 初推，随文档更新 |
| Cloudflare Pages | ✅ 已部署 | Cloudflare 账号 `10be1d93655424fcd323ee3b7b65da2c` | 自定义域 https://endless.funkygod.vip ；默认域 https://endless-online.pages.dev | 连接 GitHub `FunkyGod/endless-online` `main`，构建命令 `node scripts/build-pages.mjs`，输出目录 `dist` | 部署 `632f055` build/deploy success；自定义域 CNAME `endless` → `endless-online.pages.dev`（proxied）；Node 实测两域名 HTTP 200、标题正确、内容 6,719,912 字节 | 2026-12-28 14:00 |
| TapTap Play（社区版） | ✅ 已上线 | 古妞妞（账号 993） | game id `u-hmnz3x6nev`，code `hex6bj`，快照 `0641e410c00d9510e2c1`；https://play.taptap.com/p/hex6bj-endless-online | `publish/taptap-play/`（58 文件 1,716,182 B；拆分 WebP 美术 + 14 语言 locales + `tap-host-bridge.js`） | `check` 通过：0 block、3 warn（无自动演示、localStorage 静态扫描（桥接层已 shim）、首屏估算 1.4 MiB < 1.5 MiB 上限）；`publish_game(public:true)` 成功 `status=live`；公开页 HTTP 200；`verify_game` 因插件侧找不到浏览器未跑实测，不阻断发布 | 2026-12-28 14:18 |
| TapTap 开发者平台 | ⛔ 资料/包体/资质/预检全部就绪，提审被首发额度阻塞 | 猫咪不吃愚的taptap工作室（developer `588792`） | app `1225126`，资料版本 `V-20261228`（draft）；资料页 https://developer.taptap.cn/v3/588792/app/1225126/store/update | H5 包 `publish/taptap-platform/endless-h5.zip`（1,369,432 B，根目录 `endless-online/index.html`；h5VersionId `1025916`、h5PackageId `402306`、artifactId `456354`）；图标 asset 1862474；横版 1862476→1862487（终版见回执）；方图 1862477→…；6 张 780×1688 实机截图；实机录屏 videoId `6377969`（27.5s 780×1688 H.264） | 资料：简介、开发者的话、开发商/发行商 FunkyGod、标签/推荐语、小游戏广告关闭、Android/iOS 正式上线、标题「ENDLESS：永不下线」（平台预检不允许「//」，已适配并用原创原画重制横版/方图，去掉多余文案与原始截图拼接）；隐私声明「不处理个人信息」audit `50991` **approved**；AI 声明 `provide_aigc_service=false` audit `546320` **approved**；适龄分级 16+ audit `546320` **approved**；`precheck-review` blockers=[]、preaudit_status=passed；`submit-review` 返回 422「发布额度不足：滚动 168 小时最多首次发布 10 款」——**尚未送审/未上线**，需额度窗口恢复后重试提交；2026-12-29 已接入 TapTap H5 可选激励视频（`miniapp_ad_enabled=true`，新包 `h5VersionId 1055619`，line 见文末） | 2026-12-28 14:20–14:55；2026-12-29 更新 |
| 小红书小工具 | ✅ 已发布 | redapp `thirdAgent` | appId `6b31ff80261c1b00159edc31`，v1.0.0；预览 appId `6b31ff75f739ae0015d54001`（二维码 `publish/xiaohongshu-publish/preview-qr.png`） | ZIP `publish/endless-online-xhs-1.0.0.zip`（1,369,329 B，md5 `49c97b9136f730db05132226c29a1b55`，sha256 `361f4646d60e375f7ffb8d6544730faa5020877e6073ce1b575e727c284cb562`，fileId `red_app/oSAQNco_ZD5IVbtHBKb5nAQJX4ogugzgNUHUdCs_uinpLn8.zip`）；图标 512×512；封面 600×800 | 名称「ENDLESS 永不下线」（12/14）、简介「离线图文恐怖解谜」（8/14）、类目 `casual_game`、无权限；`audit_artifact.py` 目录与 ZIP 均 PASS（41 文件，0 warning）；适配：WebP 拆分资源、外置经典脚本、移除 `navigator.getBattery` 调用、Chrome 61 CSS 回退、静态首屏 `#bootSplash`；上传→预览→按用户授权直接 `submit --confirm` → `status: submitted`，`redapp status` 回读 `status=2`「已发布」、`rejectReason=""`（2026-12-28 18:00 回查确认） | 2026-12-28 14:20 |
| 抖音小站 | ✅ 已投稿（平台审核中） | 抖音账号（CLI 已登录 v1.3.1） | task_id `7724205745377610534`，app_id `tt84a1f21c1b89f32c21`，版本 `0.0.1`；作品页 https://creator.douyin.com/doubridge/?task_id=7724205745377610534 | 工程 `publish/douyin/`（由 `tools/build-douyin.mjs` 从 `tools/douyin-src/` 生成）；上传 ZIP 16,373,560 B，sha256 `19b83b16c86b689c544c108fe287ec87615a1de4950534b31e8dadd9455a4678`；封面 `publish/materials/cover-900x1200.jpg` | 按平台规范完成 Canvas 2D 迁移：复用原版 content/flow 状态机与全部剧情，Canvas 界面层实现标题/终端/频道/缓存/文档/密码盘/伪弹窗/结局，指令与告别用画布按钮触发，去掉 WebAudio 合成（静音可玩），云存档 `dy.loadArchive/saveArchive`，Feed 自绘入口 + 详情分包；`check` 0 error / 6 warning；动作用例 A（入口→开始→/sync→向北×3→铁门→密码 319→缓存）与 B（入口→聊天首句→/sync→缓存文档→返回→向北）双 DPR 全部 passed，独立详情冷启动 passed；首屏样式校验 stage 3 通过；门户勾选《抖音小站服务协议》并点击「发布到抖音」成功，`status` 回读 `publish_status=2`「已投稿」、`published_at=2026-12-28T06:59:48Z` | 2026-12-28 14:59 |
| B站 Toy | ⏭️ 按用户要求不发布 | — | — | — | 用户 2026-12-27 明确「B站 Toy 暂不发布任何游戏」：本次未适配、未登录、未授权、未提审，也未为白名单打扰用户 | — |
| itch.io / 4399 / QQ 小游戏等 | ➖ 不可用/未尝试 | — | — | — | 本机无对应账号登录态或发布 CLI/凭据，按「不可用如实记录，不硬闯」处理；微信小游戏按用户明确要求排除 | — |

## 二、适配与改造说明

### 1. 通用拆分构建（TapTap 双端 / 小红书）
- `tools/optimize-art.py` 把 `assets/art/` 26 张 JPG 压为 WebP（quality 62，合计 1.24 MiB）到 `publish/common/assets/art/`；主版本 `dist/endless-online.html` 与 `src/` 不改。
- `tools/build-adapters.mjs` 生成三套拆分版：`publish/taptap-platform/endless-online/`（+ zip）、`publish/taptap-play/`、`publish/xiaohongshu/`（+ zip）。图片按需加载（标题页仅加载 `img-21`），图鉴/章节图打开时才请求；音频仍为原版 WebAudio（带开关），无外链请求。
- 适配验证脚本 `node tools/verify-adapters.mjs`：三套适配包在 390×844 与 320×568 均通过「标题主视觉加载 → 图鉴 26 项全部加载 → 开始 → 序章发首句 → /sync → 第一章 → 缓存页」且无横向溢出、无外部请求、无 console/404 错误。

### 2. TapTap Play
- `publish/taptap-play/`：拆分 WebP 资源 + `tap-host-bridge.js`（`feedStore` localStorage shim、安全区 CSS 变量 `--tap-t/b/r/l`、首屏就绪 `ready` 与 `state` 心跳）+ `game.json` + 14 语言 `locales/*.json` + 600×800 封面（仅主视觉无文字）。
- `check` 估算首屏 1,421,283 B < 1.5 MiB 限值（高于 1.0 MiB 流畅目标，为提示项）；包体 1,716,182 B。

### 3. TapTap 开发者平台
- 新建 app `1225126`（category `puzzle`，`package_type=h5`，`is_level=false`，适龄 16）。
- H5 包：`endless-h5.zip`，唯一顶层目录 `endless-online/`，入口 `endless-online/index.html`，预检 violations=[] warnings=[]。
- 素材：图标 `icon-512.png`；横版 1920×1080 与方图 1440×1440 均为**单张原创原画（img-21）+ 艺术化标题排版 + 暗角/扫描线/终端角标**（前两版分别因「多余文案」「原始 UI 截图拼贴」「多图接缝」被机审打回，最终版 `precheck preaudit_status=passed`）；6 张 780×1688 实机截图（title/prologue/ch1/cache/finale/ending-b）；实机录屏 `gameplay-demo.mp4` 27.5s、780×1688、H.264、全程真实游戏画面（`tools/record-gameplay.mjs` 录制，移除尾部等待后 27.5s、961,431 B）。
- 资料：简介、开发者的话、推荐语「纯图文推理 · 离线单机 · 3 个结局」、首页推荐素材 `BANNER_4`、Android/iOS 正式上线、小游戏广告关闭。
- 资质：隐私声明（不处理个人信息，audit 50991）、AI 接入声明（`provide_aigc_service=false`，audit 546320）、适龄 16+（audit 546320）均已 **approved**。
- 标题适配：因平台机审不允许「//」，商店标题改为「ENDLESS：永不下线」，宣传图标题同步改为「ENDLESS 永不下线」；游戏内标题保持原样。
- **广告变现（2026-12-29）**：按官方 `taptap-cli development docs ads` 与 `template ad-manager` 接入 H5 激励视频（H5 仅支持激励视频；必须玩家主动点击；仅 `onClose` 的 `isEnded === true` 发奖；失败/取消/无 SDK 降级不阻断主线）。入口为标题页「每日提示 · 自愿看视频」与游戏内状态栏「提示」按钮，仅 TapTap 开发者平台 H5 包含 `src/AdManager.js` / `src/tap-reward.js`；其它平台包与主版本不含广告代码。
- **阻塞**：`submit-review` 返回 422「发布额度不足：滚动 168 小时最多首次发布 10 款」。资料版本仍为 draft，未送审、未上线；额度窗口恢复后可直接重跑 `precheck-review` + `submit-review --yes`（预检快照与素材已留存在 `publish/taptap-platform/`）。

### 4. 小红书小工具
- `publish/xiaohongshu/`：41 文件，WebP 资源外置、经典脚本外置（无 inline script / `type=module`）、无 fetch/XHR/外链、移除容器禁用的 `navigator.getBattery` 调用、Chrome 61 CSS 回退（`inset`/`dvh`/`env()`/`clamp()`/`min()`/`aspect-ratio`/flex gap 回退）、静态首屏 `#bootSplash`。
- 审计：`audit_artifact.py` 对目录与 ZIP 均 PASS（41 文件，0 warning）；ZIP 1.37 MB（≤10 MiB 硬限，低于 2 MiB 建议值）。
- 送审：上传 ZIP/图标/封面 → `preview` 生成二维码（留档）→ 按用户明确授权「小红书直接发，不需要我确认」直接 `submit --confirm`；回读 `status=1`「审核中」。审核通过前不称已发布。

### 5. 抖音小站
- 适配策略：不改原 H5 主版本，单独构建 `publish/douyin/`（生成脚本 `tools/build-douyin.mjs`，源文件在 `tools/douyin-src/`）。详情页用 Canvas 2D 重写界面层（`game/endless-ui.js`），复用原版 `content.js` / `flow.js` / `core.js` 的完整剧情状态机；图片资源本地加载；WebAudio 合成替换为静音（满足 `common.runtime-audio` 限制）；云存档读取/写入 `dy.loadArchive/saveArchive`，保留 localStorage 作为本地兜底；Feed 为 `img-21` 主视觉 + 自绘「接入服务器 · 开始解谜」入口；详情分包 `scenes/detail.js`。
- 交互替代：纯图文自由输入改为画布按钮（所有指令按钮原版均已提供；序章首句与终章告别提供快捷句按钮；密码盘为画布数字键盘；平面图擦除提供「一键擦除」按钮），玩法流程与三结局不变。
- 校验与自检：`check` 0 error（6 条非阻断提示：localStorage 静态提示、flow 中原版 DOM 辅助函数提示、4 条 Canvas 2D 性能提示）；动作用例 A/B 在 DPR 1、2 均全部 passed，Feed↔详情往返通过，独立详情冷启动通过（`publish/douyin-verify/final-*`）。
- 投稿：`upload` 成功（task `7724205745377610534`，app `tt84a1f21c1b89f32c21`，v0.0.1，首屏样式校验 stage 3「校验通过」）；在官方门户勾选《抖音小站服务协议》并点击「发布到抖音」，CLI `status` 回读 `publish_status=2`「已投稿」、`published_at=2026-12-28T06:59:48.009Z`。审核结果以创作者中心「内容管理」为准，不将「已投稿」表述为审核通过。

### 6. GitHub 与 Cloudflare Pages
- GitHub 仓库 `FunkyGod/endless-online`（public，MIT），已做敏感信息扫描/脱敏：移除 `tests/lib/harness.mjs` 中本机外部路径与用户目录依赖（改为环境变量/可移植默认值）；移除测试结果 JSON 中的本机路径（`.gitignore` 排除 `tests/results/*.json`）；去掉 `art-src/raw*` 大体积原图；文档中的本机绝对路径改为项目相对描述。保留源码、26 张原画、头像、图标、art-src 审阅图/提示词/回执、测试、文档与发布工具。
- Cloudflare Pages 项目 `endless-online` 连接仓库 `main`，构建 `node scripts/build-pages.mjs`（调用 `scripts/build.mjs` 生成单文件并复制为 `dist/index.html`）；自定义域 `endless.funkygod.vip` CNAME → `endless-online.pages.dev`（proxied）。线上验证：两域名 HTTP 200、标题《ENDLESS // 永不下线》、6,719,912 字节、脚本零外链。

## 三、验证与基线复核

- 主版本基线：`node tests/audit.mjs` → `issues: []`；`node tests/e2e.mjs --target=dist` → **30/30 通过**（117.3s，0 失败/0 跳过）。
- 主产物：`dist/endless-online.html` 6,747,888 字节，sha256 `2c8b1556a189d5a7e8cca4dfcb6d16eab710eba1d39249c0bb0b9641d61ec534`。
- 适配包本地验证：`node tools/verify-adapters.mjs` → 6/6 通过（3 包 × 390×844/320×568）。
- 小红书审计：目录与 ZIP `PASS: 41 file(s), 0 warning(s)`。
- 抖音自检：`check` 0 error；最终确认 ZIP 上动作 A/B 双 DPR + 独立详情冷启动均 `ok:true`，视觉门禁 `non_black_ratio` 0.471–0.691，远高于 0.05 阈值。
- 线上检查：GitHub HTTP 200；TapTap Play 公开页 HTTP 200；Cloudflare 自定义域/默认域 HTTP 200 且标题正确。

## 四、未完成项、阻塞与风险

1. **TapTap 开发者平台（唯一发布阻塞）**：app `1225126` 全部资料/素材/H5 包/隐私/AI/适龄资质已通过，`precheck-review` passed，但 `submit-review` 被平台首发额度限制（滚动 168 小时最多首次发布 10 款）拒绝。2026-12-29 已更新含可选激励视频的 H5 包并把 `miniapp_ad_enabled` 设为 `true`；仍需在额度释放后（或平台调整额度后）执行提交审核；当前**未送审、未上线**，无需用户补材料或扫码，线上尚无收益。
2. **小红书小工具**：status=1 审核中，需等待平台审核；结果以 `redapp status` 为准。
3. **抖音小站**：已投稿，审核结果需在抖音创作者中心「内容管理」查看；模拟器自检通过不代表真机，真机安全区/性能/云存档仍需真机验证。
4. **TapTap Play**：已 live；无自动演示（recommendation 需要会打回，但不影响公开上线）；首屏估算 1.4 MiB 高于 1.0 MiB 流畅目标；`verify_game` 未能在插件环境找到浏览器，未跑本地真实回放（已用独立 Playwright 验证包功能）。
5. **B站 Toy**：按用户要求不发布，无需任何操作。
6. **其他平台**：itch.io/4399/QQ 小游戏无账号/工具，未发布；微信小游戏按用户要求排除。


### 2026-12-28 18:00（北京时间）回查：小红书小工具已发布

- 小红书小工具：appId `6b31ff80261c1b00159edc31` v1.0.0 `status=2`「已发布」，`rejectReason` 为空。
- 抖音小站：task `7724205745377610534` 仍处理成功/已投稿（0.0.1）。
- TapTap 开发者平台：app `1225126` `V-20261228` 仍 `draft`「未发布」，18:00 再次 `submit-review` 仍被拒 422「发布额度不足：滚动 168 小时最多首次发布 10 款」`log_id=5ee4986a-5757-471f-9f13-92b47652238d`（precheck passed、blockers=[]）。
- TapTap Play、Cloudflare Pages（endless.funkygod.vip）、GitHub 均 HTTP 200。

### 2026-12-29 22:10（北京时间）：TapTap 开发者平台 H5 接入可选激励视频

- **授权与官方依据**：用户全权授权签署 TapTap 激励计划（现金 100% · 激励点数 0%，2026-12-29），app `1225126` 广告变现已开通；按 `taptap-cli development docs --sources ads`、`development docs ads` 与 `development template ad-manager --dev-id 588792 --app-id 1225126 --runtime h5` 接入，不凭猜测。
- **官方要求落地**：H5/Instant 仅支持激励视频；激励视频必须由玩家主动点击观看，仅在 `onClose` 回调 `isEnded === true` 时发奖；提前取消、加载失败、无广告填充、无 SDK 均不阻断主线；错误码按 `Number(err.errCode ?? err.errno)` 读取。模板已写入 `tools/taptap-platform-src/AdManager.js`（app `1225126`、orientation `0`、selected ad space `1065044`，`createTapAdManager(factory)` 单例复用）。
- **广告配置与开关**：`game-service ad-config get` 回读 `status=active`、`selected_space_id=1065044`、`ad_spaces=[1065044(orientation 0), 1065042(orientation 1)]`；`development integrate ads --check --app-id 1225126 --dev-id 588792` → `ok:true`、`check_status=completed`、`can_generate_code=true`。资料模块 `package` 的 `miniapp_ad_enabled`：更新前 `false` → `save-changes --dry-run` → `--yes`（expected `false`，revision `1617826`，stale `[]`）→ 回读 `true`。
- **代码与入口**：新增 `tools/taptap-platform-src/tap-reward.js` / `tap-reward.css`，由 `tools/build-adapters.mjs` 只打进 `publish/taptap-platform/`；标题页新增「每日提示 · 自愿看视频」入口，游戏内状态栏在非标题/结局界面显示「提示」入口，点击后先展示可选说明卡（可暂不观看），完整观看解锁当日 1 条情境线索（localStorage `endless_tap_reward_v1` 按本地日期记录），再次点击直接查看今日线索、不重复拉广告；广告未播放/失败/取消只显示非阻断提示，不伪造系统弹窗。
- **平台隔离**：真实广告代码仅在 TapTap 开发者平台 H5 包；`publish/taptap-play/`、`publish/xiaohongshu/`、`publish/douyin/` 及主版本 `dist/endless-online.html`、`src/` 均未改动、不含 `AdManager` / `tap-reward` / `createRewardedVideoAd`。
- **H5 包**：`publish/taptap-platform/endless-h5.zip`，`1,376,305` 字节，sha256 `5758f2cac98cbb908a4cbe848d1bc20c62942c2e45c72162a83956b925becd62`，43 项（新增 `src/AdManager.js`、`src/tap-reward.js`、`src/tap-reward.css`）；上传回执 `h5VersionId=1055619`、`h5PackageId=418633`、`artifactId=474001`；`select-package` 将 `main` 槽位由 `1025916` 绑定到 `1055619`（回读 `current_bindings[0].package_id=1055619`）。
- **预检与提审**：`precheck-review` → `preaudit_status=passed`、`blockers=[]`（仅 1 条 warning `QUALIFICATION_FACTS_UNCONFIRMED`）；`submit-review --yes` 仍被平台 422「发布额度不足：滚动 168 小时最多首次发布 10 款」拒绝，`log_id=d403800e-d8bf-45a2-ad94-5f72fc7f0d8d`，草稿版本 `V-20261228` 保留（`review_status=draft`、`app_publish_status=unpublished`）。**尚未送审/未上线，线上无广告收益**；后续额度窗口恢复后重跑 `precheck-review` + `submit-review --yes` 即可。
- **本地验证**：`node tools/verify-adapters.mjs` → 6/6 PASS（三套适配包 390×844/320×568）；`node tools/verify-tap-reward.mjs` → 4/4 PASS（无 SDK 降级不发奖且可进主线；提前关闭不发奖；完整观看发奖并写入今日记录、再次查看不重拉广告、320 宽无溢出；错误码字符串 `2004` 友好降级不发奖）；`node tests/audit.mjs` → `issues: []`。
- **回执文件**：`publish/taptap-platform/receipts/upload-h5-ads*.json`、`select-package-ads*.json`、`module-package-ads-before/after.json`、`save-ads*.json`、`integrate-ads-check.json`、`precheck-ads.json`、`submit-ads.json`、`analyze-status-ads.json`。


### 2026-12-30 07:35（北京时间）回查

- 《ENDLESS // 永不下线》TapTap 开发者平台 app 1225126 草稿 V-20261228（广告开关 true、代码入包、预检 passed）07:35 再次 submit-review 仍被额度 422 拒（log_id 8adb071c-bf3a-48e8-aa8a-38d9153805dd）；其它平台无变化。
