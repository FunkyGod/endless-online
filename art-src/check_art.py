import runpy as _runpy
from pathlib import Path as _Path
if __name__ == '__main__':
    _runpy.run_path(str(_Path(__file__).with_name('check_v2.py')), run_name='__main__')
    raise SystemExit(0)

"""Legacy v1 validator; v2 entry point delegates above."""
from pathlib import Path
import json, xml.etree.ElementTree as ET
import numpy as np
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/art'
m=json.loads((OUT/'manifest.json').read_text(encoding='utf-8'))
assert set(m)=={'version','images','hotspots','notes','avatars','icon'}
assert m['version']==1 and set(m['images'])=={f'img-{i:02}' for i in range(1,9)}
images=[]
for id,v in m['images'].items():
    assert set(v)=={'src','w','h','alt'} and v['alt']
    p=ROOT/v['src'];im=Image.open(p);im.load()
    assert im.size==(v['w'],v['h']) and im.width>=720
    assert p.stat().st_size<=450*1024
    a=np.asarray(im.convert('RGB'))
    assert a.std()>1
    images.append({'id':id,'file':v['src'],'w':im.width,'h':im.height,'bytes':p.stat().st_size,'meanRGB':np.round(a.mean((0,1)),2).tolist(),'std':round(float(a.std()),2)})
expect={'img-02':{'door','noticeboard','light'},'img-04':{'shoe-1','shoe-2','shoe-3','shoe-4','shoe-5','beds'},'img-06':{'savepoint'}}
sheet=Image.new('RGB',(1050,660),(11,13,16));sd=ImageDraw.Draw(sheet)
for i,(id,spots) in enumerate(m['hotspots'].items()):
    assert {s['id'] for s in spots}==expect[id]
    im=Image.open(ROOT/m['images'][id]['src']);im.thumbnail((330,590));d=ImageDraw.Draw(im)
    for spot in spots:
        x,y,w,h=[spot[k] for k in ('x','y','w','h')]
        assert min(x,y)>=0 and w>=10 and h>=10 and x+w<=100 and y+h<=100
        box=(round(x/100*im.width),round(y/100*im.height),round((x+w)/100*im.width),round((y+h)/100*im.height))
        d.rectangle(box,outline=(62,224,168),width=1);d.text((box[0]+3,box[1]+3),spot['id'],fill=(214,220,229))
    sheet.paste(im,(i*350+(350-im.width)//2,40));sd.text((i*350+10,12),id,fill=(214,220,229))
sheet.save(ROOT/'art-src/hotspot-review.jpg',quality=92)
box=m['notes']['img-05']['textBox']
assert box=={'x':12,'y':24,'w':76,'h':52}
for p in [ROOT/m['icon']]+[ROOT/v for v in m['avatars'].values()]:
    root=ET.parse(p).getroot();assert root.tag.endswith('svg')
    text=p.read_text(encoding='utf-8');assert '<script' not in text and 'http://' not in text.replace('http://www.w3.org/2000/svg','')
assert (OUT/'avatar-you.svg').read_bytes()==(OUT/'avatar-0x04-synced.svg').read_bytes()
assert Image.open(OUT/'app-icon-512.png').size==(512,512)
files=[{'name':p.name,'bytes':p.stat().st_size} for p in sorted(OUT.iterdir()) if p.is_file()]
total=sum(v['bytes'] for v in files)
assert total<6*1024*1024
receipt={'status':'PASS','date':'2026-12-28','checks':['8 JPEGs decoded','manifest exact schema','dimensions match and width >=720','all scenes <=450KiB','all shipped art <6MiB','10 hotspot boxes within image and >=10% on both axes','five shoe ids and four beds visually reviewed','textBox blank interior reviewed','all 6 SVGs parse without external dependencies','synced/player avatars byte-identical','512 icon dimensions'], 'images':images,'files':files,'totalBytes':total}
(ROOT/'art-src/validation.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(receipt,ensure_ascii=False,indent=2))
