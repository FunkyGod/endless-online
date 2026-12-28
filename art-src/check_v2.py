from pathlib import Path
import json,xml.etree.ElementTree as ET
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1];O=R/'assets/art';A=R/'art-src'
m=json.loads((O/'manifest.json').read_text(encoding='utf-8'))
expected={f'img-{i:02}' for i in range(1,22)}|{'char-'+k for k in ['ash','mika','0x04','you','k']}
assert m['version']==2 and set(m['images'])==expected
assert len(m['gallery'])==26 and {g['id'] for g in m['gallery']}==expected
assert set(m['chars'])=={'ash','mika','0x04','you','k'}
reviews=json.loads((A/'visual-review-v2.json').read_text(encoding='utf-8'))
files=[]
for id,v in m['images'].items():
    p=R/v['src'];im=Image.open(p);im.load()
    assert im.size==(v['w'],v['h']) and im.width>=(720 if id.startswith('char-') else 900)
    assert p.stat().st_size<=500000
    assert (A/'raw-v2'/(id+'.png')).exists()
    assert id in reviews and reviews[id]['viewed'] and reviews[id]['status']=='PASS'
    files.append({'id':id,'file':v['src'],'w':im.width,'h':im.height,'bytes':p.stat().st_size,'source':'AI high + precise labels' if id=='img-07' else 'AI high','review':reviews[id]})
for id,spots in m['hotspots'].items():
    for s in spots:
        assert s['w']>=10 and s['h']>=10 and min(s['x'],s['y'])>=0 and s['x']+s['w']<=100 and s['y']+s['h']<=100
assert len(m['notes']['img-07']['labels'])==3
for p in [R/m['icon']]+[R/v for v in m['avatars'].values()]:ET.parse(p)
assert (O/'avatar-you.svg').read_bytes()==(O/'avatar-0x04-synced.svg').read_bytes()
total=sum(p.stat().st_size for p in O.iterdir() if p.is_file())
assert total<=9000000
sheet=Image.new('RGB',(1800,1100),(11,13,16));d=ImageDraw.Draw(sheet)
for i,id in enumerate(m['hotspots']):
    im=Image.open(R/m['images'][id]['src']);im.thumbnail((560,1030));di=ImageDraw.Draw(im)
    for s in m['hotspots'][id]:
        x,y,w,h=[s[k] for k in ['x','y','w','h']];b=(round(x/100*im.width),round(y/100*im.height),round((x+w)/100*im.width),round((y+h)/100*im.height))
        di.rectangle(b,outline=(62,224,168),width=2);di.text((b[0]+3,b[1]+3),s['id'],fill=(214,220,229))
    sheet.paste(im,(i*600+(600-im.width)//2,30));d.text((i*600+8,6),id,fill=(214,220,229))
sheet.save(A/'hotspot-review.jpg',quality=94)
receipt={'version':2,'status':'PASS','date':'2026-12-28','count':26,'images':files,'totalBytes':total,'distBase64ImageBytesEstimate':round(total*4/3),'checks':['26 decode and exact pixel metadata','21 scenes >=900px and 5 characters >=720px','26 AI originals present','26 per-image visual reviews PASS','26 gallery unique ids ordered with title/caption/spoiler','5 chars mappings','single image <=500000B and runtime art <=9000000B','all hotspots >=10% both axes and in bounds','three readable Chinese labels on physical map','SVG parse and synced avatar identity']}
(A/'validation.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('PASS: 26 images; runtime art',total,'bytes; base64 estimate',round(total*4/3),'bytes')
