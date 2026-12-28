from pathlib import Path
import json,math,re
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
R=Path(__file__).resolve().parents[1]; O=R/'assets/art'; A=R/'art-src'
S=json.loads((A/'prompts-v2.json').read_text(encoding='utf-8'))
ORDER=['img-'+i for i in ['21','01','02','03','09','04','11','10','06','05','12','13','14','15','16','17','07','08']]+['img-18','img-19','img-20']+['char-ash','char-mika','char-0x04','char-you','char-k']
FONT=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',22)
LABELS=[{'id':'exit','text':'1号应急出口','x':12,'y':19,'w':23,'h':7},{'id':'rack','text':'3号机柜','x':43,'y':69,'w':18,'h':7},{'id':'power','text':'电源室','x':76,'y':43,'w':16,'h':7}]
def main():
    old=json.loads((O/'manifest.json').read_text(encoding='utf-8'))
    old['hotspots']={'img-02':[{'id':'door','label':'铁门','x':35,'y':37,'w':43,'h':35},{'id':'noticeboard','label':'公告板','x':0,'y':35,'w':30,'h':33},{'id':'light','label':'日光灯','x':20,'y':17,'w':63,'h':10}], 'img-04':[{'id':f'shoe-{i+1}','label':f'第{i+1}双鞋','x':x,'y':76,'w':17,'h':19} for i,x in enumerate([3,22,41,60,79])]+[{'id':'beds','label':'四张行军床','x':0,'y':28,'w':100,'h':43}], 'img-06':[{'id':'savepoint','label':'保存点','x':37,'y':37,'w':34,'h':11}]}
    images={}
    for s in S:
        id=s['id'];p=A/'raw-v2'/(id+'.png')
        target=O/(id+'.jpg')
        if p.exists():
            im=Image.open(p).convert('RGB');w=900 if id.startswith('char-') else 1000
            if id=='img-08':
                iw,ih=im.size;im=im.crop((int(iw*.16),int(ih*.24),int(iw*.87),int(ih*.90)))
                im=ImageEnhance.Brightness(im).enhance(.32)
            h=round(im.height*w/im.width);im=im.resize((w,h),Image.Resampling.LANCZOS)
            im=ImageEnhance.Color(im).enhance(.8)
            if id=='img-07':
                d=ImageDraw.Draw(im)
                for l in LABELS:
                    x=int(l['x']/100*w);y=int(l['y']/100*h)
                    box=d.textbbox((x,y),l['text'],font=FONT)
                    d.rectangle((x-5,y-3,box[2]+5,box[3]+4),fill=(151,155,151))
                    d.text((x,y),l['text'],font=FONT,fill=(32,40,43))
            for quality in [87,84,81,78,75,72]:
                im.save(target,quality=quality,optimize=True,progressive=True)
                if target.stat().st_size<=500000:break
            images[id]={'src':'assets/art/'+target.name,'w':w,'h':h,'alt':s['title']+'。'+s['caption']}
        else:
            ratio=[int(v) for v in s['ratio'].split(':')];w=900 if id.startswith('char-') else 1000
            images[id]={'src':'assets/art/'+target.name,'w':w,'h':round(w*ratio[1]/ratio[0]),'alt':s['title']+'。'+s['caption']}
    m={'version':2,'images':images,'hotspots':old['hotspots'],'notes':{'img-05':{'textBox':{'x':14,'y':25,'w':72,'h':48}},'img-07':{'coordinateFormat':'x/y/w/h as percent of original image; x,y are top-left; text baked into image','labels':LABELS},'img-10':{'markers':[{'id':str(i),'x':33,'y':y,'w':10,'h':10,'value':str(v)} for i,(y,v) in enumerate([(31,3),(47,1),(63,9)],1)]}},'gallery':[],'chars':{k:'assets/art/char-'+k+'.jpg' for k in ['ash','mika','0x04','you','k']},'avatars':old['avatars'],'icon':old['icon']}
    lookup={s['id']:s for s in S}
    # Story planner table is authoritative when available.
    story=(R/'docs/STORY_BIBLE.md').read_text(encoding='utf-8').split('#### 9.4.2')[-1]
    for line in story.splitlines():
        cells=[c.strip().strip('`') for c in line.strip().strip('|').split('|')]
        ids=[c for c in cells if c in lookup]
        if ids and len(cells)>=4:
            idx=cells.index(ids[0]);rest=cells[idx+1:]
            rest=[v for v in rest if v and v not in ['场景原画','结局原画','角色原画','true','false','是','否']]
            if len(rest)>=2 and len(rest[0])<=18 and len(rest[1])<=50:
                lookup[ids[0]]['title']=rest[0];lookup[ids[0]]['caption']=rest[1]
    for id in ORDER:
        group='角色原画' if id.startswith('char-') else '结局原画' if id in ['img-18','img-19','img-20'] else '场景原画'
        s=lookup[id];m['gallery'].append({'id':id,'group':group,'title':s['title'],'caption':s['caption'],'spoiler':id not in ['img-01','img-02','img-03','img-09','img-21','char-ash','char-mika']})
    (O/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    sheet=Image.new('RGB',(1800,math.ceil(26/5)*410),(11,13,16));d=ImageDraw.Draw(sheet)
    for i,id in enumerate(ORDER):
        p=R/images[id]['src']
        if not p.exists():continue
        im=Image.open(p);im.thumbnail((344,365));x=i%5*360+(360-im.width)//2;y=i//5*410+28
        sheet.paste(im,(x,y));d.text((i%5*360+8,i//5*410+7),id,fill=(214,220,229))
    sheet.save(A/'contact-sheet.jpg',quality=94)
    # Four per review page: inspect all originals without overflowing multimodal image limits.
    for start in range(0,len(S),4):
        page=Image.new('RGB',(1600,1200),(11,13,16));d=ImageDraw.Draw(page)
        for j,s in enumerate(S[start:start+4]):
            p=A/'raw-v2'/(s['id']+'.png')
            if not p.exists():continue
            im=Image.open(p);im.thumbnail((780,550));x=j%2*800+(800-im.width)//2;y=j//2*600+28
            page.paste(im,(x,y));d.text((j%2*800+10,j//2*600+8),s['id'],fill=(214,220,229))
        page.save(A/f'review-{start//4+1}.jpg',quality=94)
    print('manifest v2 written:',len(images),'ids;',sum((A/'raw-v2'/(s['id']+'.png')).exists() for s in S),'AI originals present')
if __name__=='__main__':main()
