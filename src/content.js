/* 《ENDLESS // 永不下线》内容数据 —— 对齐 docs/STORY_BIBLE.md v1.0 定稿 */
(function () {
  'use strict';

  var S = {};

  /* ---------------- 标题页 ---------------- */
  S.title = {
    name: 'ENDLESS // 永不下线',
    subtitle: '服务器第 0 扇区 · 2019 旧客户端 v1.04',
    waiting: '> 正在等待接入...',
    start: '接入服务器',
    cont: '继续会话',
    reset: '清除档案',
    resetConfirmTitle: '[ 清除档案 ]',
    resetConfirmBody: '确定清除全部本地档案？',
    resetConfirmSub: '已归档结局与残留会话将一并抹除，此操作无法撤销。',
    resetConfirmOk: '确认清除',
    resetCancel: '取消',
    endingsCount: '已归档结局 {n}/3',
    echo: '[SYS] 检测到残留会话：0x04 仍在 Room-009 等待。',
    soundOn: '[ 音效：开 ]',
    soundOff: '[ 音效：关 ]',
    corruptWarn: '[WARN] 本地存档校验失败，已回到标题页。',
    slots: {
      A: { name: 'A ·《替身登出》', line: '你走了，另一个你留下了。' },
      B: { name: 'B ·《永久维护》', line: '欢迎成为新的常驻 NPC。' },
      C: { name: 'C ·《断电》', line: '他们终于真正下线了。' }
    },
    lockedSlot: '[未归档]'
  };

  /* ---------------- 序章 ---------------- */
  S.prologue = {
    boot: [
      { kind: 'sys', text: '[SYS] 正在连接至 ENDLESS 移动端网关...' },
      { kind: 'sys', text: '[SYS] 当前网关：SERVER-00 (旧址备用节点)' },
      { kind: 'sys', text: '[SYS] 检测到本地客户端版本：v1.04' },
      { kind: 'sys', text: '[SYS] 正在同步历史会话...' },
      { kind: 'ok', text: '[OK]  已加入固定小队：[Room-009]' }
    ],
    broadcast: '【系统广播】服务器将于 00:05:00 后进入最终停机维护。请当前小队前往第 0 扇区完成登出校验。',
    imgNote: '> 信号来源：旧址备用节点 / 延时 18ms',
    squadIntro: [
      { from: 'ash', text: '人齐了？', ts: '23:54', tag: 'intro-1' },
      { from: 'ash', text: '新来的，报个到，别划水。', ts: '23:54', tag: 'intro-2' },
      { from: 'mika', text: '欢迎新人呀~ 这把打完我们应该就能正常下线了吧！', ts: '23:55', tag: 'intro-3' },
      { from: 'mika', text: '我是辅助 Mika，有事可以私信我哦~', ts: '23:55', tag: 'intro-4' },
      { from: '0x04', text: '...', ts: '23:55', tag: 'intro-5' }
    ],
    secondRunZero04: '……你回来了。',
    firstMsgPlaceholderSquad: '在 #小队频道 说点什么…',
    afterFirst: { kind: 'log', text: '[LOG] 已记录首句：{userFirstMsg}' },
    afterFirstChat: { from: 'ash', text: '行，进本。', ts: '23:56', tag: 'after-first' },
    stuckWarn: { kind: 'warn', text: '[WARN] 倒计时已停滞。剩余时间：00:00:01' },
    stuckChat: [
      { from: 'mika', text: '诶，是不是卡住了？我这边画面一直不动。', ts: '23:58', tag: 'stuck-mika' },
      { from: 'ash', text: '看缓存里的更新日志。', ts: '23:58', tag: 'stuck-ash' }
    ],
    stuckHint: { kind: 'sys', text: '[SYS] 缓存已更新：v1.04 补丁说明' },
    syncLogs: [
      { kind: 'sys', text: '[SYS] 正在执行状态刷新...' },
      { kind: 'warn', text: '[WARN] 倒计时协议已过期。' },
      { kind: 'warn', text: '[WARN] 已切换为：会话保持模式（Keep-Alive）。' },
      { kind: 'sys', text: '[SYS] 检测到新会话接入。正在延长当前副本生命周期。' },
      { kind: 'sys', text: '[SYS] 倒计时已重置为：+00:00:01' }
    ],
    syncEarlyErr: '[ERR] 倒计时尚未停滞。'
  };

  /* ---------------- 第一章 ---------------- */
  S.ch1 = {
    entryLogs: [
      { kind: 'sys', text: '[SYS] 正在切换副本扇区...' },
      { kind: 'sys', text: '[SYS] 章节载入：第一章《四人队与多余的脚步》' },
      { kind: 'text', text: '> 位置：副本 [旧走廊 - B1层]' },
      { kind: 'text', text: '> 可见出口：[向北走]  [查看公告板]  [原地等待]' }
    ],
    north: [
      {
        logs: [
          { kind: 'text', text: '> 位置：B1-N1' },
          { kind: 'text', text: '> 走廊很安静，只有头顶的日光灯管发出低频的电流声。' }
        ],
        zero: { from: '0x04', text: 'B1-N1', ts: '23:58', tag: 'north-1' }
      },
      {
        logs: [
          { kind: 'text', text: '> 位置：B1-N2' },
          { kind: 'text', text: '> 脚下是潮湿的水泥地，空气里有一股说不出的焦味。' }
        ],
        zero: { from: '0x04', text: 'B1-N2', ts: '23:59', tag: 'north-2' }
      },
      {
        logs: [
          { kind: 'text', text: '> 位置：B1-N3' },
          { kind: 'text', text: '> 前方出现一扇上了密码锁的铁门。门上贴着一张褪色的编号牌：3__。' },
          { kind: 'text', text: '> [铁门] 密码锁屏幕亮着微弱的绿光，等待输入。' }
        ],
        zero: { from: '0x04', text: 'B1-N3', ts: '00:00', tag: 'north-3' }
      }
    ],
    northBlocked: { kind: 'text', text: '> 铁门挡在面前，门牌上写着 3__。' },
    coordHint: '（0x04 的位置总比你早 1 分钟。）',
    noticeboard: [
      '[观察] 公告板上钉着半张被水汽泡皱的值班表。日期停在 2019/11/14，最后一格的时间被指甲反复划出了三道痕。',
      '[观察] 公告板角落贴着一张巡检须知：「夜间巡查请走北侧通道，逐柜确认后返回休息室。」落款处被人用力涂黑。',
      '[观察] 公告板上的纸被水汽泡得发皱，字迹晕成一片。值班表上「Ash」和「Mika」的名字被划掉又写回，日期栏只剩 2019/11/14 还能辨认。',
      '[观察] 检查表的每一行都被反复涂改，最后一个名字被划得最重，只剩下一个看不清的「K」。',
      '[观察] 手电光移开时，玻璃裂缝后的纸角还在滴水。公告板下面压着半张没贴牢的巡检单，上面写着「北侧通道，逐柜确认」。'
    ],
    wait: [
      '> 你站在原地等了一会儿。头顶的灯管闪了两下，时间戳却没有任何变化。',
      '> 日光灯管发出「滋——」的一声长响。你低头看表，秒针在同一个格子里来回抖动。'
    ],
    mikaDM: {
      distress: '救……救命……机房门被反锁了……温度到……\n机房……烟好大……谁在锁门？',
      recalled: '哈哈我键盘进水啦，刚才发错字了~',
      typingHint: '23:59 · 正在输入…',
      recallNote: '该消息已被系统撤回并替换'
    },
    afterRecall: [
      { from: 'ash', text: '别听她瞎说，继续找密码。', ts: '00:01', tag: 'after-recall-ash' },
      { from: '0x04', text: '门后有 5 双鞋。', ts: '00:01', tag: 'after-recall-zero' }
    ],
    recallLog: { kind: 'log', text: '[LOG] @Mika 的一条消息已被系统撤回并替换。' },
    doorLocked: '[观察] 走廊尽头有一扇带密码锁的铁门。',
    img09Obs: '[观察] 公告板上的纸被水汽泡得发皱，边角卷起。值班表的日期停在 2019/11/14，最后一格被指甲反复划出三道痕。',
    img11Obs: '[观察] 第5双鞋的鞋带是系紧的，鞋面留着一层灰黑焦痕，鞋边散着细碎的灰烬。',
    lightV11: '[观察] 头顶唯一一根冷白灯管微微发颤，低频电流声贴着走廊墙面爬过来。',
    doorV11: '[观察] 走廊尽头的铁门锈迹斑驳，门右侧的密码锁亮着一点绿光；门牌 3__ 在暗处若隐若现。',
    imgCaptions: {
      'img-09': '公告板特写 · 纸张被水汽泡皱，名字与日期被反复划掉',
      'img-11': '第五双鞋特写 · 系紧的鞋带与灰黑焦痕'
    },
    doorReadyObs: '[观察] 铁门上的密码锁屏幕亮着微弱的绿光，门牌写着 3__。',
    hotspots: {
      light: '[观察] 头顶的日光灯管发出低频电流声，光在轻轻发抖。',
      'shoe-1': '[观察] 第1双鞋，鞋头磨得发白，像是被同一个人穿了很多年。',
      'shoe-2': '[观察] 第2双鞋，鞋带散着，鞋底沾着早已干透的水泥灰。',
      'shoe-3': '[观察] 第3双鞋，尺码和其余几双一样，鞋垫却不见了。',
      'shoe-4': '[观察] 第4双鞋，鞋口朝里摆着，像刚脱下没多久。',
      'shoe-5': '[观察] 第5双鞋的鞋带是系紧的，里面似乎还有温度。',
      beds: '[观察] 四张行军床，床单都叠得整整齐齐。只有最靠里的那张，被角被攥出了深深的褶。'
    },
    keypad: {
      title: '铁门 · 3__',
      sub: '请输入三位密码',
      empty: '_ _ _',
      wrong: '[ERR] 密码错误。'
    },
    doorSuccess: [
      { kind: 'sys', text: '[SYS] 密码校验通过。' },
      { kind: 'sys', text: '[SYS] 门锁解除：B1-N3 / 铁门 3__' },
      { kind: 'text', text: '> 铁门向内打开了。里面是一间狭小的员工休息室。' },
      { kind: 'text', text: '> 这里摆放着 4 张行军床。' },
      { kind: 'text', text: '> 床边整齐地放着 5 双鞋。' },
      { kind: 'text', text: '> 鞋尖都朝着门口，像是有人刚刚离开。' }
    ],
    doorWarn: [
      { kind: 'warn', text: '[WARN] 在线会话数异常：0004 → 0005' },
      { kind: 'sys', text: '[SYS] 第 1 章完成。正在载入休息室...' }
    ]
  };

  /* ---------------- 第二章 ---------------- */
  S.ch2 = {
    savepointLogs: [
      { kind: 'text', text: '> 位置：员工休息室' },
      { kind: 'text', text: '> 桌子上有一台屏幕发绿的旧终端机，上面只有两个按钮：' },
      { kind: 'text', text: '> [保存进度并退出]    [离开终端]' },
      { kind: 'text', text: '> 屏幕的雪花点后面，隐约映出一个模糊的人影轮廓。' }
    ],
    savepointSquad: [
      { from: 'ash', text: '终于到存档点了，点保存就能下了。', ts: '00:03', tag: 'sp-ash' },
      { from: 'mika', text: '嗯嗯！快点保存吧，我好想睡觉哦~', ts: '00:03', tag: 'sp-mika' }
    ],
    savepointZeroDM: [
      { from: '0x04', text: '别点保存。', ts: '00:03', tag: 'sp-zero-1' },
      { from: '0x04', text: '你每保存一次，就会覆盖掉一部分原来的自己。', ts: '00:03', tag: 'sp-zero-2' }
    ],
    saveExitLogs: [
      { kind: 'sys', text: '[SYS] 正在写入存档快照...' },
      { kind: 'sys', text: '[SYS] 快照写入成功。正在重载 [旧走廊 - B1层]' }
    ],
    leaveLogs: [
      { kind: 'text', text: '> 你伸手去按「离开终端」。屏幕闪了一下。' },
      { kind: 'warn', text: '[WARN] 检测到未完成的保存请求。队长 Ash 已代为执行。' },
      { kind: 'sys', text: '[SYS] 正在写入存档快照...' },
      { kind: 'sys', text: '[SYS] 快照写入成功。正在重载 [旧走廊 - B1层]' }
    ],
    savepointHotspot: '[观察] 屏幕上只有一个亮着的按钮：「保存进度并退出」。玻璃反光里，那个人影也抬起了手。',
    loopIntro: [
      { kind: 'text', text: '> 位置：副本 [旧走廊 - B1层]（第 {round} 轮）' },
      { kind: 'text', text: '> 地上多了一张被踩皱的纸条。你捡起来看了一眼：' },
      { kind: 'text', text: '> “{note}”' },
      { kind: 'text', text: '> 纸条背面写着一行小字：字迹是你自己的。' },
      { kind: 'text', text: '> 可行动方向：[向北走]  [向东走]  [向后退]' }
    ],
    loopSquad: [
      { from: 'ash', text: '新来的，你刚才不是已经报过到了吗？', ts: '00:04', tag: 'loop-ash' },
      { from: 'mika', text: '我网络好像有点卡~', ts: '00:04', tag: 'loop-mika' }
    ],
    round3: {
      north: [
        { kind: 'text', text: '> 位置：副本 [旧走廊 - B1层]（第 3 轮）' },
        { kind: 'text', text: '> 向北走。走廊比刚才更暗了一点，日光灯管的电流声低了下去。' },
        { kind: 'text', text: '> 脚下还是潮湿的水泥地，焦味却更重了。' },
        { kind: 'text', text: '> 保存点终端在身后闪了一下红光：' },
        { kind: 'err', text: '[ERR] 快照写入失败：目标已被覆盖。' }
      ],
      east: [
        { kind: 'text', text: '> 位置：副本 [旧走廊 - B1层]（第 3 轮）' },
        { kind: 'text', text: '> 向东走。走廊尽头还是那扇铁门，门牌上的 3__ 似乎被谁重新描过一遍。' },
        { kind: 'text', text: '> 你回头，来时的路已经看不见了。' },
        { kind: 'text', text: '> 保存点终端在身后闪了一下红光：' },
        { kind: 'err', text: '[ERR] 快照写入失败：目标已被覆盖。' }
      ],
      zeroNorth: 'B1-N1',
      zeroEast: '别往东。',
      mika: '好想...睡觉...',
      ts: '00:05'
    },
    round4: {
      north: [
        { kind: 'text', text: '> 位置：副本 [旧走廊 - B1层]（第 4 轮）' },
        { kind: 'text', text: '> 向北走。灯又暗了一层，几乎看不清门牌上的数字。' },
        { kind: 'text', text: '> 墙面上多了一行水汽写成的字：别往前。' },
        { kind: 'text', text: '> 保存点终端在身后闪了一下红光：' },
        { kind: 'err', text: '[ERR] 快照写入失败：目标已被覆盖。' }
      ],
      east: [
        { kind: 'text', text: '> 位置：副本 [旧走廊 - B1层]（第 4 轮）' },
        { kind: 'text', text: '> 向东走。脚步声跟在你的后面，你停下，它也停了一下。' },
        { kind: 'text', text: '> 空气越来越热，像有什么东西在墙里烧。' },
        { kind: 'text', text: '> 保存点终端在身后闪了一下红光：' },
        { kind: 'err', text: '[ERR] 快照写入失败：目标已被覆盖。' }
      ],
      zeroNorth: 'B1-N1',
      zeroEast: '别往东。',
      zeroWarn: '往后退。',
      mika: '好...热...',
      ts: '00:06'
    },
    round5: {
      descNorth: [
        { kind: 'text', text: '> 位置：副本 [旧走廊 - B1层]（第 {round} 轮）' },
        { kind: 'text', text: '> 向北走。灯灭了，只剩门牌上的 3__ 在黑暗里发绿。' },
        { kind: 'text', text: '> 保存点终端在身后闪了一下红光：' },
        { kind: 'err', text: '[ERR] 快照写入失败：目标已被覆盖。' }
      ],
      descEast: [
        { kind: 'text', text: '> 位置：副本 [旧走廊 - B1层]（第 {round} 轮）' },
        { kind: 'text', text: '> 向东走。灯灭了，只有脚步声还跟着你。' },
        { kind: 'text', text: '> 保存点终端在身后闪了一下红光：' },
        { kind: 'err', text: '[ERR] 快照写入失败：目标已被覆盖。' }
      ],
      zeroNorth: 'B1-N1',
      zeroEast: '别往东。',
      zeroWarn: '往后退。',
      mika: '好...热...',
      ts: '00:07'
    },
    backs: [
      {
        logs: [
          { kind: 'text', text: '> 你后退了一步。头顶的灯管暗了一格。' },
          { kind: 'text', text: '> 走廊恢复成最初的样子，可墙角的影子比刚才长了一截。' }
        ],
        mika: '好想...睡觉...',
        ts: '00:07'
      },
      {
        logs: [
          { kind: 'text', text: '> 你又后退了一步。灯管只剩下一线微弱的白光。' },
          { kind: 'text', text: '> 空气变热了，呼吸里带着一股铁锈和灰尘的味道。' }
        ],
        mika: '好...热...',
        ts: '00:07'
      },
      {
        logs: [
          { kind: 'text', text: '> 你退到了原点。灯光几乎完全熄灭，只剩屏幕自己发亮。' },
          { kind: 'text', text: '> 黑暗里，有人贴着你的耳边说了一句：别保存...' }
        ],
        mika: '别保存...',
        ts: '00:08'
      }
    ],
    popup: {
      corner: 'ENDLESS 客户端 · 游戏内模拟界面',
      title: '[ENDLESS 客户端请求]',
      body: '程序正在尝试读取你的"本地操作记忆"',
      sub: '（仅限本游戏内模拟存档 · 不会访问真实设备）',
      allow: '[允许]',
      deny: '[拒绝]'
    },
    syncDone: [
      { kind: 'sys', text: '[SYS] 同步完成。' },
      { kind: 'log', text: '[LOG] 已记录参数：本地时间 {HH:MM}' },
      { kind: 'log', text: '[LOG] 已记录参数：刚才你的犹豫时长 {X.X} 秒' },
      { kind: 'warn', text: '[WARN] 恭喜你，你已解锁隐藏权限：[GM_READONLY]' }
    ],
    lateNight: { kind: 'sys', text: '[SYS] 凌晨了还不睡，陪他们再待一会儿吧。' },
    cacheUnlock: { kind: 'sys', text: '[SYS] 缓存已解锁：GM_ONLY 目录' },
    toCh3: [
      { kind: 'sys', text: '[SYS] 第二章完成。权限已更新。' },
      { kind: 'sys', text: '[SYS] 章节载入：第三章《管理员工单 #000》' }
    ]
  };

  /* ---------------- 第三章 ---------------- */
  S.ch3 = {
    entryLogs: [
      { kind: 'sys', text: '[SYS] 权限校验完成。当前权限：[GM_READONLY]' },
      { kind: 'sys', text: '[SYS] 已解锁管理指令：/inspect' },
      { kind: 'sys', text: '[SYS] 已解压隐藏目录：【GM_ONLY】' },
      { kind: 'text', text: '> 缓存里多了三份工单，和一张烧焦的机房平面图。' }
    ],
    inspect: {
      ash: [
        '[INSPECT] Ash',
        'STATE: LOOPING (2,591 days)',
        'ROLE: 队长 / 停服前最后会话',
        'LAST_SEEN: 2019-11-14 23:59',
        'BEHAVIOR: 重复执行「催进度 / 指挥 / 确认登出」逻辑',
        'NOTE: 时间戳恒定早于当前会话 1 分钟。',
        '      他在等一个永远不会开始的下一把。'
      ],
      mika: [
        '[INSPECT] Mika',
        'STATE: LOOPING (2,591 days)',
        'ROLE: 辅助 / 停服前最后会话',
        'LAST_SEEN: 2019-11-14 23:59',
        'BEHAVIOR: 重复发送安慰语句；原始求救包被系统拦截并替换',
        'NOTE: 语音转写残留：温度偏高、烟、锁门。',
        '      她记得那晚的事，只是每说一次就被改写一次。'
      ],
      '0x04': [
        '[INSPECT] 0x04',
        'STATE: SYNCING_WITH_USER（正在与你同步）',
        'ROLE: 第 4 空位 / 锚点',
        'SOURCE: 当前接入客户端的操作习惯、输入内容与停顿间隔',
        'NOTE: 没有历史头像，没有注册时间。',
        '      它不是鬼。',
        '      它是这台服务器用你至今为止的所有选择，',
        '      拼出来的「替身」。'
      ]
    },
    inspectUsageNoArg: '[ERR] 用法：/inspect Ash | Mika | 0x04',
    inspectUsageBad: '[ERR] 查无此成员：{arg}。可用成员：Ash / Mika / 0x04',
    climaxLogs: [
      { kind: 'sys', text: '[SYS] 小队底层状态审查完成。' },
      { kind: 'sys', text: '[SYS] 已解锁行动：[前往第 0 扇区]' }
    ],
    climaxMsgs: [
      { from: '0x04', text: '别查了。', ts: '00:04', tag: 'climax-1' },
      { from: '0x04', text: '你知道他们已经等了多久吗？', ts: '00:04', tag: 'climax-2' },
      { from: '0x04', text: '{userFirstMsg}', ts: '00:04', tag: 'climax-3' },
      { from: '0x04', text: '我已经准备好替你留在这里了。去第 0 扇区吧。', ts: '00:04', tag: 'climax-4' }
    ],
    gotoLocked: '[ERR] 核心扇区尚未开放。',
    gotoLogs: [
      { kind: 'sys', text: '[SYS] 正在前往 Server-00 核心扇区...' },
      { kind: 'sys', text: '[SYS] 正在卸载副本图形层...' }
    ],
    floorRevealLogs: [
      { kind: 'ok', text: '[OK] 已识别隐藏批注：物理断电口令：/kill -9 --all' },
      { kind: 'sys', text: '[SYS] 指令已解锁：/kill -9 --all' }
    ],
    floorPlan: {
      title: '机房平面图（烧焦残片）',
      cat: 'GM_ONLY',
      desc: '[观察] 图纸烧掉了大半，只剩三个红圈还能辨认：1 号应急出口、3 号机柜、电源室。',
      hint: '（用手指擦除遮罩，看看 K 还留了什么）',
      redNote: '物理断电口令：/kill -9 --all',
      clearBtn: '[ 一键擦除 ]'
    },
    killLocked: '[ERR] 指令尚未解锁。',
    killBadUsage: '[ERR] 指令尚未解锁或当前扇区不可用。'
  };

  /* ---------------- 缓存文档 ---------------- */
  S.docs = {
    'patch-104': {
      title: 'v1.04 补丁说明',
      cat: '系统公告',
      order: 1,
      blocks: [
        { t: 'pre', text: '[PATCH v1.04 - 2019/11/14]\n\n1. 移除了所有非必要的图形渲染，仅保留核心终端。\n2. 修复了"登出后会话仍留在内存中"的显示问题。\n3. 备注：若停机倒计时在 00:00:01 处停滞，请在终端手动执行 /sync 强制刷新队列状态。\n\n[维护组备注]\n本次更新后，所有异常掉线会话将被自动保留。\n请勿手动结束进程。' },
        { t: 'muted', text: '—— 管理员 K' }
      ]
    },
    'error-log-b1': {
      title: 'B1层错误日志（未清洗）',
      cat: '系统日志',
      order: 2,
      headImg: { id: 'img-10', testid: 'doc-img-error-log-b1' },
      lead: '[观察] 打印件上三处方括号被红笔圈住，数字位依次是 3、1、9；纸边的水渍还没干透。',
      entries: [
        { id: 'LOG_ERR_101', digit: '3', original: '现在已经是第 [3] 号机柜起火了！', replaced: '前面小怪挺好打的~' },
        { id: 'LOG_ERR_102', digit: '1', original: '烟越来越大了，我就在 [1] 号应急出口后面！', replaced: '我蓝量还够，不用管我！' },
        { id: 'LOG_ERR_103', digit: '9', original: 'K！快开锁！现在都凌晨 [9] 点了！不对，表停了...', replaced: '网速好像恢复了一点点~' }
      ],
      blocks: [{ t: 'muted', text: '—— 以上日志未经过滤，请勿外传。' }]
    },
    'recall-record': {
      title: '撤回记录',
      cat: '系统日志',
      order: 3,
      blocks: [
        { t: 'pre', text: '[RECALL LOG - 23:59]\n对象：[Mika]\n原始内容：\n"救……救命……机房门被反锁了……温度到……\n机房……烟好大……谁在锁门？"\n\n系统替换为：\n"哈哈我键盘进水啦，刚才发错字了~"\n\n备注：为保障会话稳定，原始内容已从频道缓存中清除。\n（本地残留副本未清除。）' }
      ]
    },
    'snapshot-diff': {
      title: '系统快照差异',
      cat: '系统日志',
      order: 4,
      headImg: { id: 'img-13', testid: 'doc-img-snapshot-diff' },
      lead: '[观察] 双栏对比档案：左栏是第 1 轮，右栏是第 2 轮，红笔箭头从旧的一行指向新的一行。',
      blocks: [
        { t: 'pre', text: '[DIFF - 第 1 轮 vs 第 2 轮]\n- Ash: "新来的，报个到，别划水。"\n+ Ash: "新来的，你刚才不是已经报过到了吗？" (新增逻辑)\n- Mika: "我网络好像有点卡~"\n+ Mika: "我网络好像有点卡~" (完全复制，无变化)\n- 0x04: "往后退。" (连续 3 次不要点保存)' },
        { t: 'muted', text: '—— 差异来源：残留会话缓存。' }
      ]
    },
    'inspect-report': {
      title: '小队底层状态',
      cat: 'GM_ONLY',
      group: 'gm',
      order: 7,
      dynamic: 'inspect-report'
    },
    'dossier-ash': {
      title: '档案：Ash（队长）',
      cat: '小队成员档案',
      order: 5,
      dossier: { key: 'ash', charId: 'char-ash', testid: 'doc-img-dossier-ash', date: '2019-11-14', code: 'ARCHIVE-001 / B1-SQUAD' },
      blocks: [
        { t: 'pre', text: '[档案：Ash（队长）]\n档案编号：ARCHIVE-001 / B1-SQUAD\n分类：小队成员档案 ｜ 日期：2019-11-14\n\nAsh，Room-009 固定小队队长。\n定位：推进、指挥、确认登出。\n登记状态：在线。\n异常记录：账号累计在线 2,591 天，期间没有任何登出记录。\n队员备注：说话极短，习惯催人「打完这把就睡」。\n观察疑点：他回复你的时间戳总比你发出的消息慢 3 分钟，却常常在你发问之前就给出答复。\n系统备注：该成员的会话被标记为「高优先级保持」，原因栏空白。' },
        { t: 'muted', text: '观察备注：\n[观察备注] 系统把 2,591 天记成「正常在线」，时间戳慢 3 分钟的缺口没有人修复，也没有人提起。' }
      ]
    },
    'dossier-mika': {
      title: '档案：Mika（辅助）',
      cat: '小队成员档案',
      order: 6,
      dossier: { key: 'mika', charId: 'char-mika', testid: 'doc-img-dossier-mika', date: '2019-11-14', code: 'ARCHIVE-002 / B1-SQUAD' },
      blocks: [
        { t: 'pre', text: '[档案：Mika（辅助）]\n档案编号：ARCHIVE-002 / B1-SQUAD\n分类：小队成员档案 ｜ 日期：2019-11-14\n\nMika，Room-009 固定小队辅助。\n定位：补给、安抚、活跃频道气氛。\n登记状态：在线。\n异常记录：头像文件损坏，边缘持续出现裂图与雪花噪点。\n聊天样本：句尾常带「~」「！」，爱发表情，自称「有事可以私信我哦~」。\n疑点：23:59 的私信被系统撤回并替换，原始发包中含「机房」「烟」「锁门」等被拦截词。\n系统备注：拦截记录显示她曾连续发送求救包，均被自动改写为日常台词。' },
        { t: 'muted', text: '观察备注：\n[观察备注] 撤回前的乱码像是从很远的地方挤出来的求救；撤回后的语气又轻快得不像同一个人。' }
      ]
    },
    'dossier-0x04': {
      title: '档案：0x04（替身）',
      cat: '小队成员档案 · 高权限',
      order: 8,
      dossier: { key: '0x04', charId: 'char-0x04', testid: 'doc-img-dossier-0x04', date: '同步时间：当前会话', code: 'ARCHIVE-004 / B1-SQUAD' },
      extraImg: { id: 'img-16', caption: '0x04 摊牌原画', lead: '观察备注：\n[观察备注] 它复读你的第一句话时，连标点都没改。真正让人发冷的不是它像人，是它太像你。', lead2: '[观察] 监控室的两面屏幕像一对镜子：外面是你的背影，里面是与你同姿同形的 0x04，亮绿噪点在它身上流动。' },
      blocks: [
        { t: 'pre', text: '[档案：0x04（替身）]\n档案编号：ARCHIVE-004 / B1-SQUAD\n分类：小队成员档案 · 高权限 ｜ 同步时间：当前会话\n\n0x04，Room-009 第 4 空位，代号锚点。\n登记状态：SYNCING_WITH_USER（正在与你同步）。\n数据来源：当前接入客户端的操作习惯、点击间隔、输入内容与停顿时长。\n外观：无历史头像，无注册时间；摊牌后头像变为与 [你] 相同的亮绿终端图标。\n结论：它不是鬼，也不是当年的玩家。它是服务器用你至今为止的所有选择拼出的「替身」，准备替你留在第 0 扇区。\n系统备注：它复读「{userFirstMsg}」时，连标点都没有改动。' }
      ]
    },
    'dossier-you': {
      title: '档案：[你]（玩家）',
      cat: '小队成员档案 · 当前会话',
      order: 9,
      dossier: { key: 'you', charId: 'char-you', testid: 'doc-img-dossier-you', date: '当前', code: 'ARCHIVE-000 / CURRENT-SESSION' },
      blocks: [
        { t: 'pre', text: '[档案：[你]（玩家）]\n档案编号：ARCHIVE-000 / CURRENT-SESSION\n分类：小队成员档案 · 当前会话 ｜ 日期：当前\n\n[你]，Room-009 第 4 位成员，本次接入的新客户端。\n登记状态：在线。\n异常记录：后台工单显示该账号早已在线 2,591 天，远早于本次安装时间。\n权限：GM_READONLY（只读管理员权限）。\n备注：0x04 正在实时复刻你的输入习惯、点击频率与说话方式。\n结论：不是服务器抓住了你，是它早就把你登记成了小队的一员。你以为的第一次登入，只是第 2,591 天的又一次重演。' },
        { t: 'muted', text: '观察备注：\n[观察备注] 你以为是来体验旧游戏的。档案却写着你已经在线 2,591 天——连这次登录，都像是第无数次重演。' }
      ]
    },
    'dossier-k': {
      title: '档案：K（GM_K / 运维工程师）',
      cat: 'GM_ONLY · 运维档案',
      group: 'gm',
      order: 14,
      dossier: { key: 'k', charId: 'char-k', testid: 'doc-img-dossier-k', date: '2019-11-14', code: 'ARCHIVE-K / GM_ONLY' },
      lead: '[观察] CRT 绿光照着摊开的工单夹，签名栏里反复出现同一个名字：GM_K。',
      blocks: [
        { t: 'pre', text: '[档案：K（GM_K / 运维工程师）]\n档案编号：ARCHIVE-K / GM_ONLY\n分类：GM_ONLY · 运维档案 ｜ 日期：2019-11-14\n\nK，ENDLESS 服务器末任运维工程师，工单签名 GM_K。\n2019-11-14 机房火灾当晚，他将电源室铁门从内侧锁死，拒绝执行停机。\n随后部署「会话保持协议（Session Keep-Alive）」：只要还有一个客户端连着，服务器就不释放内存，并用聊天记录与操作习惯生成镜像，让三名数据残影以为自己还在副本里。\n他留下的工单写着：「如果我停服，一切都会消失。」\n从此，愧疚与执念一起运行了 2,591 天。' },
        { t: 'muted', text: '观察备注：\n[观察备注] 工牌上的照片已经烧掉一角。愧疚和执念被一起写进了协议，2,591 天里没有第二个人能改写它。' }
      ]
    },
    'work-order-001': {
      title: '工单 #001 · 副本卡死，退不出去',
      cat: 'GM_ONLY',
      group: 'gm',
      order: 10,
      blocks: [
        { t: 'pre', text: '[工单 #001]\n提交人：Ash\n时间：2019-11-14 23:12\n标题：副本卡死，退不出去\n\n正文：\n我和 Mika 在 B1 测试最后的关服流程，门怎么打不开了？\n退出按钮全灰了。管理员 K 你在不在？\n\n[处理状态] 待处理\n[系统备注] 该会话未完成登出，已转入保持队列。' }
      ]
    },
    'work-order-002': {
      title: '工单 #002 · 救命',
      cat: 'GM_ONLY',
      group: 'gm',
      order: 11,
      headImg: { id: 'img-14', testid: 'doc-img-work-order-002' },
      lead: '[监控残帧] 2019-11-14 23:27，B1 机房。3 号机柜冒烟，1 号应急出口红灯亮起，电源室的铁门从内侧锁死。',
      blocks: [
        { t: 'pre', text: '[工单 #002]\n提交人：Mika\n时间：2019-11-14 23:29\n标题：救命\n\n正文：\n机房着火了，外面好浓的烟。\nK，我看到你在监控里，你为什么锁了服务器电源室的门？\n你不是在维护，你是在让我们陪着你的程序跑下去！\n\n[处理状态] 已拦截\n[系统备注] 敏感词已替换。原始文本保留于错误日志。' }
      ]
    },
    'work-order-000': {
      title: '工单 #000 · Session Keep-Alive 协议说明',
      cat: 'GM_ONLY',
      group: 'gm',
      order: 12,
      blocks: [
        { t: 'pre', text: '[工单 #000]\n提交人：GM_K\n时间：2019-11-14 23:41\n标题：Session Keep-Alive 协议说明\n\n正文：\n如果我拔掉电源，他们连同这段记录都会彻底消失。\n我部署了会话保持协议——\n只要世界上还有一个客户端连着，哪怕只有纯文字，\n他们就会以为自己还在副本里，还在"等这把打完"。\n\n补充：\n为了防止协议崩溃，系统会自动克隆当前接入的真实玩家的数据，\n填入第 4 个空位作为锚点（代号 0x04）。\n如果玩家想独自离开，请使用替换指令；\n如果要彻底结束这一切……物理断电口令是：\n/kill -9 --all\n\n[指令备忘]\n替换指令：/logout --swap 0x04\n常驻写入：/save\n成员状态审查：/inspect <成员>\n权限标识：GM_READONLY\n归档节点：NODE-00' },
        { t: 'muted', text: '[维护备注]\n致后来者：这份协议已经独自运行了 2,591 天。\n若你正读到这里，说明又有新的会话接入了。\n请替他们做一次正确的选择。\n—— K' }
      ]
    },
    'floor-plan': {
      title: '机房平面图（烧焦残片）',
      cat: 'GM_ONLY',
      group: 'gm',
      order: 13,
      special: 'floor-plan'
    }
  };
  S.docOrder = ['patch-104', 'error-log-b1', 'recall-record', 'snapshot-diff', 'dossier-ash', 'dossier-mika', 'inspect-report', 'dossier-0x04', 'dossier-you', 'work-order-001', 'work-order-002', 'work-order-000', 'floor-plan', 'dossier-k'];
  S.gmDocs = ['inspect-report', 'work-order-001', 'work-order-002', 'work-order-000', 'floor-plan', 'dossier-k'];

  /* ---------------- 终章 ---------------- */
  S.finale = {
    introLogs: [
      { kind: 'text', text: '> 位置：SERVER-00 / 核心扇区' },
      { kind: 'text', text: '> 当前在线会话：Ash / Mika / 0x04 / [你]' },
      { kind: 'text', text: '> [SYS] 若要关闭当前会话，请输入最终指令。' }
    ],
    introChats: [
      { from: 'ash', text: '别划水，打完这把就睡。', ts: '00:00', tag: 'fin-ash-1' },
      { from: 'mika', text: '我网络好像有点卡，等我一下哦~', ts: '00:00', tag: 'fin-mika-1' }
    ],
    ashRepeats: ['打完这把就睡。', '别划水，打完这把就睡。'],
    mikaRepeats: ['我网络有点卡~', '我网络好像有点卡，等我一下哦~'],
    zeroReplies: ['我在。', '{userFirstMsg}', '别怕。'],
    forceWarn: '[WARN] 检测到强退请求。会话保持中……请再确认一次。',
    forceCloseLabel: '[× 关闭]',
    farewellChips: [
      { id: 'farewell-ash', text: 'Ash，辛苦了，晚安。' },
      { id: 'farewell-mika', text: 'Mika，晚安，可以睡了。' }
    ],
    farewellHint: '（向 Ash 和 Mika 好好道个别吧。比如：辛苦了、晚安、再见、谢谢……）',
    farewellBothSys: '[SYS] 告别已记录。Ash 和 Mika 的循环出现了短暂的停顿。',
    farewellPrivateHint: '[提示] 请到 #小队频道 道别。',
    farewellKeywords: ['辛苦', '再见', '拜拜', '晚安', '睡', '休息', '谢谢', '安息', '走好', '解脱', 'end'],
    farewellLogs: {
      both: '[LOG] 已记录告别：Ash ✔ · Mika ✔',
      ash: '[LOG] 已记录告别：Ash ✔ · Mika —',
      mika: '[LOG] 已记录告别：Ash — · Mika ✔'
    },
    farewellAnyLogs: {
      both: 'Ash ✔ · Mika ✔',
      ash: 'Ash ✔ · Mika —',
      mika: 'Ash — · Mika ✔',
      none: 'Ash — · Mika —'
    },
    killLocked: '[ERR] 指令尚未解锁。',
    killAbort: [
      '[ERR] 物理断电已中止：尚有成员未收到告别。',
      '[ERR] 请在 #小队频道 向 Ash 和 Mika 道别。'
    ],
    killLogPrefix: '[LOG] 已告别：',
    killAccepted: [
      { kind: 'sys', text: '[SYS] 正在请求物理断电...' },
      { kind: 'ok', text: '[OK] 物理断电指令已受理。' },
      { kind: 'ok', text: '[OK] 会话保持协议已终止。' }
    ],
    saveLogs: [
      { kind: 'sys', text: '[SYS] 正在写入最终存档...' },
      { kind: 'sys', text: '[SYS] 快照写入成功。会话已锁定至 SERVER-00。' }
    ],
    logoutLogs: [
      { kind: 'sys', text: '[SYS] 正在执行替换登出...' },
      { kind: 'sys', text: '[SYS] 已将会话 0x04 绑定至当前客户端。' },
      { kind: 'sys', text: '[SYS] 正在分离当前会话...' }
    ],
    lowBattery: '[SYS] 电量只剩 {n}%，你也快离线了。',
    oldCmdErr: '[ERR] 当前扇区不可用。',
    saveOutsideErr: '[ERR] 当前不在第 0 扇区，无法写入存档。',
    logoutOutsideErr: '[ERR] 替换登出仅在 Server-00 核心扇区可用。',
    offlineMatch: '[SYS] 你在离线期间完成了 1 次匹配。',
    endingCleanupLog: '[SYS] 0x04 仍在等待下一位接入者。'
  };

  /* ---------------- 新原画观察文本（v1.1） ---------------- */
  S.newArt = {
    'img-09': '[观察] 公告板上的纸被水汽泡得发皱，边角卷起。值班表的日期停在 2019/11/14，最后一格被指甲反复划出三道痕。',
    'img-10': '[观察] 热敏纸皱成一团，水渍晕开了几行字。三处方括号被红笔重重圈住，像有人怕后来者看不见。',
    'img-11': '[观察] 第5双鞋的鞋带是系紧的，鞋面留着一层灰黑焦痕，鞋边散着细碎的灰烬。',
    'img-12': '[观察] 同一个机位，同一段走廊，只是灯又暗了一层。地面中央多了一张被踩皱的纸条。',
    'img-13': '[观察] 泛黄的打印纸被拼成左右两栏：左边是第 1 轮，右边是第 2 轮，红笔在右栏画满了箭头。',
    'img-14': '[观察] 2019-11-14 的监控残帧。3 号机柜冒出浓烟，暗红火光映在墙上；1 号应急出口的红灯亮着。',
    'img-15': '[观察] 桌面像被时间按下暂停键：烧焦一角的值班表、工牌、对讲机、冷掉的咖啡和手电。',
    'img-16': '[观察] 监控室的两面屏幕像一对镜子：外面是你的背影，里面是与你同姿同形的 0x04，亮绿噪点在它身上流动。',
    'img-17': '[观察] SERVER-00 核心机柜间。黑色机柜排成沉默的阵列，中央那台旧 CRT 亮着绿光，地面缠满线缆。',
    'img-02-board': '[观察] 左墙的公告板泡得发皱，值班表上的名字被反复划掉；手电光斑扫过时，纸角还在轻轻翘动。',
    'img-02-light': '[观察] 头顶唯一一根冷白灯管微微发颤，低频电流声贴着走廊墙面爬过来。',
    'img-02-door': '[观察] 走廊尽头的铁门锈迹斑驳，门右侧的密码锁亮着一点绿光；门牌 3__ 在暗处若隐若现。'
  };
  S.artCaptions = {
    'img-12': '[观察] 同一个机位，同一段走廊，只是灯又暗了一层。地面中央多了一张被踩皱的纸条。',
    'img-14': '[观察] 2019-11-14 的监控残帧。3 号机柜冒出浓烟，暗红火光映在墙上；1 号应急出口的红灯亮着。',
    'img-16': '[观察] 监控室的两面屏幕像一对镜子：外面是你的背影，里面是与你同姿同形的 0x04，亮绿噪点在它身上流动。',
    'img-17': '[观察] SERVER-00 核心机柜间。黑色机柜排成沉默的阵列，中央那台旧 CRT 亮着绿光，地面缠满线缆。'
  };

  /* ---------------- 原画设定集（v1.1，缺省清单；manifest.gallery 优先） ---------------- */
  S.galleryFallback = [
    { id: 'img-21', group: '场景原画', title: '走廊深处', caption: '监控视角下的 B1 走廊，四个人都在画面里。', spoiler: false },
    { id: 'img-01', group: '场景原画', title: '旧机房登录', caption: '旧机房登录界面，雪花噪点里浮着 ROOM-009。', spoiler: false },
    { id: 'img-02', group: '场景原画', title: '旧走廊', caption: '左公告板、顶灯微闪、尽头铁门与密码锁。', spoiler: false },
    { id: 'img-03', group: '场景原画', title: '门牌 3__', caption: '锈蚀铁门与褪色门牌，门缝透着绿光。', spoiler: false },
    { id: 'img-09', group: '场景原画', title: '公告板', caption: '受潮起皱的纸、被反复划掉的名字与日期。', spoiler: false },
    { id: 'img-04', group: '场景原画', title: '员工休息室', caption: '四张行军床，床边摆着五双旧鞋。', spoiler: true },
    { id: 'img-11', group: '场景原画', title: '第五双鞋', caption: '鞋带系紧，焦痕未冷，里面似乎还有温度。', spoiler: true },
    { id: 'img-10', group: '场景原画', title: '错误日志打印件', caption: '三处方括号被红笔圈住，数字仍是 3、1、9。', spoiler: true },
    { id: 'img-06', group: '场景原画', title: '绿屏终端机', caption: '破裂的绿屏与反光里那个没有脸的人影。', spoiler: true },
    { id: 'img-05', group: '场景原画', title: '被踩皱的纸条', caption: '折痕与鞋印之间，留着你第一句话的位置。', spoiler: true },
    { id: 'img-12', group: '场景原画', title: '循环走廊', caption: '同一个机位，灯更暗，地上多了一张纸条。', spoiler: true },
    { id: 'img-13', group: '场景原画', title: '快照差异档案', caption: '左旧右新，红笔圈出那句不该出现的话。', spoiler: true },
    { id: 'img-14', group: '场景原画', title: '火灾夜监控残帧', caption: '3号机柜冒烟，1号出口红灯，电源室被锁。', spoiler: true },
    { id: 'img-15', group: '场景原画', title: 'K的运维工位', caption: '冷掉的咖啡、烧焦的值班表和一副旧对讲机。', spoiler: true },
    { id: 'img-16', group: '场景原画', title: '替身摊牌', caption: '屏幕内外两个同姿的背影，分不清谁是真的。', spoiler: true },
    { id: 'img-17', group: '场景原画', title: '核心机柜间', caption: '黑色机柜、亮绿 CRT，侧墙挂着物理断电闸。', spoiler: true },
    { id: 'img-07', group: '场景原画', title: '烧焦的平面图', caption: '1号出口、3号机柜与电源室，浸在焦痕里。', spoiler: true },
    { id: 'img-08', group: '场景原画', title: '终章光标', caption: '纯黑 CRT 上，只剩一枚绿色光标在等你。', spoiler: true },
    { id: 'img-18', group: '结局原画', title: '替身登出', caption: '门外的光很冷，门里的你还没走。', spoiler: true },
    { id: 'img-19', group: '结局原画', title: '永久维护', caption: '空椅、屏幕与 0004 的绿光，永远停在原地。', spoiler: true },
    { id: 'img-20', group: '结局原画', title: '断电', caption: '所有屏幕熄灭，晨光从 1 号出口门缝照进来。', spoiler: true },
    { id: 'char-ash', group: '角色原画', title: 'Ash·队长', caption: '灰蓝冷调，站姿挺拔，时间戳总比你慢三分钟。', spoiler: false },
    { id: 'char-mika', group: '角色原画', title: 'Mika·辅助', caption: '暗粉暖灰的温柔轮廓，脸颊一侧有裂图侵蚀。', spoiler: false },
    { id: 'char-0x04', group: '角色原画', title: '0x04·替身', caption: '黑底虚线空框，亮绿噪点拼成与你同姿的形状。', spoiler: false },
    { id: 'char-you', group: '角色原画', title: '[你]·玩家', caption: '绿光映着侧脸，旧终端屏幕里全是雪花。', spoiler: false },
    { id: 'char-k', group: '角色原画', title: 'K·运维工程师', caption: '手停在门锁上，身后是烟雾与烧焦的值班表。', spoiler: true }
  ];
  S.galleryGroups = ['场景原画', '结局原画', '角色原画'];
  S.galleryHint = '含剧透 · 通关后再看体验更佳';
  S.gallerySubtitle = '26 张原画 · 场景 / 结局 / 角色';
  S.galleryButton = '原画设定集';
  S.galleryPreviewHint = '点击空白处或按 Esc 返回图鉴';
  S.galleryGroups = ['场景原画', '结局原画', '角色原画'];
  S.galleryHint = '含剧透 · 通关后再看体验更佳';
  S.galleryButton = '原画设定集';

  /* ---------------- 结局文案 ---------------- */
  S.endings = {
    A: {
      art: { id: 'img-18', testid: 'img-18', title: '替身登出', note: '你推开那扇门，留下另一个自己。' },
      big: '离线',
      lines: ['[SYS] 会话已分离。', '[SYS] 你已安全离开。'],
      reopen: '再次打开 App',
      room: [
        '> [Room-009]',
        '> 小队列表：',
        '  Ash    [在线]',
        '  Mika   [在线]',
        '  0x04   [在线]',
        '  0x04   [在线]',
        '> 第四位成员正在输入：'
      ],
      quote: '> “{lastMsg}”',
      foot: '[SYS] 0x04 仍在等待下一位接入者。',
      home: '返回标题',
      restart: '重新开始'
    },
    B: {
      art: { id: 'img-19', testid: 'img-19', title: '永久维护', note: '你成了新的常驻，0004 永不熄灯。' },
      title: '永久维护',
      online: 'ONLINE: 0004',
      mikaName: 'Mika',
      mikaLine: '欢迎新人呀~ 这把打完我们应该就能下线了吧！',
      main: '感谢游玩，你已成为新的常驻 NPC。',
      sub: ['[SYS] 会话 0004 已永久驻留 Server-00。', '[SYS] 等待下一位接入者。'],
      home: '返回标题',
      restart: '重新开始'
    },
    C: {
      art: { id: 'img-20', testid: 'img-20', title: '断电', note: '门缝透进晨光，他们终于睡着了。' },
      chat: [
        { from: 'ash', text: '……行，今天不打了。' },
        { from: 'mika', text: '终于可以睡一会儿了，谢谢你呀。' },
        { from: '0x04', text: '再见。' }
      ],
      termLines: [
        '[SYS] 正在请求物理断电...',
        '[OK] 物理断电指令已受理。',
        '[OK] 会话保持协议已终止。',
        '[SYS] 正在关闭会话：Ash / Mika / 0x04 / [你]'
      ],
      final: ['《ENDLESS // 永不下线》', '感谢你，让他们真正下了线。', 'NODE-00 · 已归档'],
      home: '返回标题',
      restart: '重新开始',
      onlineZero: 'ONLINE: 0000',
      pingGone: 'PING: --ms'
    },
    home: '返回标题',
    restart: '重新开始'
  };

  /* ---------------- 通用 ---------------- */
  S.common = {
    unknown: '[ERR] 未知指令：{raw}。提示：线索通常在「缓存」里。',
    locked: '[ERR] 指令尚未解锁或当前扇区不可用。',
    tabs: { terminal: '终端', comms: '频道', cache: '缓存' },
    channelNames: { squad: '小队频道', mika: 'Mika', '0x04': '0x04' },
    chatPlaceholders: {
      squad: '在 #小队频道 说点什么…',
      mika: '私信 Mika…',
      '0x04': '私信 0x04…'
    },
    emptyChat: {
      squad: '[ 频道里暂时没有消息。 ]',
      mika: '[ 这里很安静，只有电流声。 ]',
      '0x04': '[ 没有新消息。 ]'
    },
    emptyCache: '[ 缓存为空。去终端看一眼吧。 ]',
    imgFailDoc: '[ 图像信号丢失，文字记录仍然有效。 ]',
    imgFailAlt: '图像信号暂时丢失',
    on: '[ 音效：开 ]',
    off: '[ 音效：关 ]'
  };

  window.ENDLESS_STORY = S;
})();
