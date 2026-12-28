from pathlib import Path
import json
R=Path(__file__).resolve().parents[1];A=R/'art-src';O=R/'assets/art'
m=json.loads((O/'manifest.json').read_text(encoding='utf-8'));v=json.loads((A/'validation.json').read_text(encoding='utf-8'))
s={x['id']:x for x in json.loads((A/'prompts-v2.json').read_text(encoding='utf-8'))}
g={x['id']:x for x in m['gallery']}
lines=['# ENDLESS // 永不下线 · 美术指南 v2','','2026-12-28。26张原画全部以 Cindy Art 的 openai/gpt-image-2 / openai、quality=high 生成；没有以简单线稿或渐变代替主场景。原始PNG：art-src/raw-v2/；完整英文提示词：art-src/prompts-v2.json；各批来源回执：art-src/receipts-*.json。','','## 风格与色板','','低保真赛博废墟，以电影档案摄影表现真实空间、证据与替身。细节由潮湿水泥、剥落油漆、锈蚀门锁、磨损织物、纸纤维、裂玻璃构成。惊悚来自数量异常、同姿替身、反锁门和重复走廊，人物均无清晰正脸；无二次元、血腥、鬼脸或真实品牌。','','#0B0D10 黑位，#14181E 面板，#232A34 钢灰，#D6DCE5 冷白，#6B7785 辅灰；#3EE0A8 仅终端绿光，#E5484D 仅异常与火光，#9A727F 仅Mika暗粉。暖白灯与晨光只作叙事变化，禁止霓虹紫和高饱和彩灯。所有题名说明对齐 STORY_BIBLE §9.4.2。','','## 每张原画的内容、来源与实际审阅','','| id / 题名 | 尺寸 / bytes | 来源与内容 | 审阅结论 / 迭代 |','|---|---|---|---|']
for x in v['images']:
 id=x['id'];rv=x['review'];lines.append(f"| {id} · {g[id]['title']} | {x['w']}×{x['h']} / {x['bytes']} | {x['source']}；{s[id]['caption']} | {rv['conclusion']}；{rv['attempts']}次 |")
lines+=['','## 提示词与施工','','每张prompt写明机位、朝向、数量、方位、材质、焦点与光线，并带 no readable text / no logos / no gore / no purple / no anime / no distorted anatomy / no clear frontal faces。完整逐图英文提示词与画幅见 prompts-v2.json。图鉴分组与顺序由manifest.gallery提供：18场景、3结局、5角色。','','IMG-12以IMG-02为源图进行编辑，保持完全相同的机位、门、公告板和密码锁位置，再添加纸条、熏黑、暗灯。IMG-07在精细真实扫描底图上用微软雅黑叠加三个中文标签；第三列机柜已有精细标识。IMG-08仅从AI玻璃图裁切压暗，保留真实灰尘与弧面反光。其他主场景没有程序化替代。部分图经AI编辑去除自动生成的铭牌文字，次数与检查结论见上表和validation.json。','','统一降低饱和度、保留原生宽高比、JPEG progressive优化；压缩预算严格按500000 bytes计，所有场景宽1000、角色宽900。自包含头像和图标延续v1；同步0x04与玩家SVG逐字节相同。','','## 新热区（百分比 x/y/w/h）','']
for id,spots in m['hotspots'].items():
 for p in spots:lines.append(f"- {id}/{p['id']}：{p['x']} / {p['y']} / {p['w']} / {p['h']}")
lines+=['','所有热区宽高≥10%，并按新图重新校准，图片必须保持原比且不能cover裁切。带框图：art-src/hotspot-review.jpg。','','## 纸面与标签坐标','','IMG-05 textBox = '+json.dumps(m['notes']['img-05']['textBox'],ensure_ascii=False)+'；中央无烘焙首句，UI以深灰文字等比定位。','','IMG-07标签已精确烘焙；前端若叠加应避免重复。坐标百分比，左上角+宽高：']
for l in m['notes']['img-07']['labels']:lines.append('- '+l['text']+'：'+str([l[k] for k in ['x','y','w','h']]))
lines+=['','IMG-10 markers提供三处红圈空方括号位置，数字3/1/9由UI叠加。IMG-13双栏正文与IMG-08动态光标由前端提供。','','## 预算、文件清单与复现','',f"运行美术总量 {v['totalBytes']:,} bytes；base64约 {v['distBase64ImageBytesEstimate']:,} bytes，加游戏代码预计低于dist 13MB目标（最终值由开发构建确认）。原始PNG和接触表不应打进运行包。",'','运行 python art-src/build_art.py 重建原画、manifest v2与接触表；python art-src/check_art.py 验证26图解码/尺寸/体积/gallery/chars/热区/SVG/逐图审阅记录。只读取本地AI原图，不重复付费。最终回执为 art-src/validation.json。','','接触表 art-src/contact-sheet.jpg 覆盖26图；review-1..7.jpg 为逐图可放大审阅页；hotspot-review.jpg 为带框审阅图。','','| 其他运行文件 | bytes |','|---|---:|']
for p in sorted(O.iterdir()):
 if p.is_file() and not p.name.startswith(('img-','char-')):lines.append(f'| {p.name} | {p.stat().st_size} |')
(R/'docs/ART_GUIDE.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
print('ART_GUIDE v2 written')

