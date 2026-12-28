import runpy as _runpy
from pathlib import Path as _Path
if __name__ == '__main__':
    _runpy.run_path(str(_Path(__file__).with_name('build_v2.py')), run_name='__main__')
    raise SystemExit(0)

"""Legacy v1 art production; v2 entry point delegates above.
Run: python art-src/build_art.py (AI originals live under art-src/raw).
Only writes assets/art, docs/ART_GUIDE.md and art-src.
"""
from pathlib import Path
import json, math, hashlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/art'
RAW = ROOT / 'art-src/raw'
OUT.mkdir(parents=True, exist_ok=True)
RAW.mkdir(parents=True, exist_ok=True)
RNG = np.random.default_rng(1042019)
BG = (11,13,16)

def noise_field(w,h,scale=32):
    a=RNG.integers(0,256,(max(2,h//scale),max(2,w//scale)),dtype=np.uint8)
    return np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC),dtype=float)/255-.5

def material(w,h,base,rough=4,cloud=12):
    a=np.zeros((h,w,3),float)+base
    a+=noise_field(w,h,64)[:,:,None]*cloud
    a+=RNG.normal(0,rough,(h,w,1))
    return Image.fromarray(np.uint8(np.clip(a,0,255)))

def finish(im,grain=.8,scan=.4,vignette=.13):
    w,h=im.size
    a=np.asarray(im.convert('RGB'),float)
    yy,xx=np.mgrid[0:h,0:w]
    rr=((xx-w/2)/(w*.72))**2+((yy-h/2)/(h*.8))**2
    a*=np.clip(1-vignette*rr,.6,1)[:,:,None]
    a+=RNG.normal(0,grain,(h,w,1))
    a[::3]-=scan
    return Image.fromarray(np.uint8(np.clip(a,0,255)))

def save(id,im):
    path=OUT/(id+'.jpg')
    im=im.convert('RGB')
    for quality in (90,86,82,78,74):
        im.save(path,'JPEG',quality=quality,optimize=True,progressive=True,subsampling=0)
        if path.stat().st_size<=450*1024: break
    return path

def plaque():
    w,h=1000,750
    im=material(w,h,(25,29,34),3,24)
    d=ImageDraw.Draw(im)
    for _ in range(650):
        x,y=RNG.integers(0,w),RNG.integers(0,h)
        k=int(RNG.integers(20,55))
        d.line((x,y,x+int(RNG.integers(1,65)),y+int(RNG.integers(-1,3))),fill=(k,k+2,k+4),width=1)
    # Broad steel plate, undercut shadow and aged enamel.
    shadow=Image.new('RGBA',(w,h)); sd=ImageDraw.Draw(shadow)
    sd.rounded_rectangle((119,240,905,568),16,fill=(0,0,0,210))
    im=Image.alpha_composite(im.convert('RGBA'),shadow.filter(ImageFilter.GaussianBlur(16)))
    plate=material(800,320,(79,87,92),3,20).convert('RGBA')
    pd=ImageDraw.Draw(plate)
    pd.rounded_rectangle((2,2,797,317),14,outline=(122,129,131),width=3)
    pd.rounded_rectangle((9,9,790,310),10,outline=(40,45,48),width=3)
    for _ in range(1000):
        x,y=int(RNG.integers(0,800)),int(RNG.integers(0,320))
        edge=min(x,800-x,y,320-y)
        if edge<25 or RNG.random()<.11:
            r=int(RNG.integers(1,6)); pd.ellipse((x,y,x+r*2,y+r),fill=(39,44,46,220))
    # Worn 3__ is the sole permitted diegetic numeral, drawn as chipped incisions.
    marks=Image.new('RGBA',(800,320)); md=ImageDraw.Draw(marks)
    ink=(178,184,182,235)
    md.line([(254,94),(320,91),(341,109),(337,139),(306,157),(338,170),(340,205),(320,223),(249,221)],fill=ink,width=11,joint='curve')
    md.line((402,222,479,222),fill=ink,width=10)
    md.line((536,222,614,222),fill=ink,width=10)
    for _ in range(190):
        x,y=int(RNG.integers(240,625)),int(RNG.integers(85,230))
        md.rectangle((x,y,x+int(RNG.integers(2,12)),y+3),fill=(0,0,0,0))
    plate=Image.alpha_composite(plate,marks.filter(ImageFilter.GaussianBlur(1.8)))
    pd=ImageDraw.Draw(plate)
    for x,y in [(36,38),(764,38),(36,282),(764,282)]:
        pd.ellipse((x-11,y-11,x+11,y+11),fill=(33,38,42),outline=(114,121,124),width=2)
        pd.line((x-6,y+3,x+6,y-3),fill=(12,15,17),width=3)
    im.alpha_composite(plate,(100,215))
    return finish(im,1.1,.7,.24)

def paper_note():
    w,h=1000,750
    im=material(w,h,(30,34,39),2,20).convert('RGBA')
    # Torn silhouette keeps the central 12/24/76/52 overlay perfectly unrotated.
    pts=[(70,147),(210,135),(354,139),(506,128),(640,139),(784,133),(930,151),(925,243),(936,346),(923,453),(930,584),(770,606),(630,593),(471,610),(310,598),(158,610),(65,583),(76,463),(64,356),(78,242)]
    shadow=Image.new('RGBA',(w,h)); ImageDraw.Draw(shadow).polygon([(x+12,y+19) for x,y in pts],fill=(0,0,0,220))
    im=Image.alpha_composite(im,shadow.filter(ImageFilter.GaussianBlur(15)))
    mask=Image.new('L',(w,h)); ImageDraw.Draw(mask).polygon(pts,fill=255)
    paper=material(w,h,(173,178,178),.8,15)
    a=np.asarray(paper,float)
    yy,xx=np.mgrid[0:h,0:w]
    # Large folded planes + thin highlight/shadow pairs; most creases avoid textBox.
    fold=np.zeros((h,w),float)
    for cx,cy,dx,dy,amp in [(125,180,1,.4,15),(870,200,1,-.5,13),(125,570,1,-.2,18),(850,565,1,.4,17),(510,620,0,1,9)]:
        dist=((xx-cx)*dx+(yy-cy)*dy)/math.hypot(dx,dy)
        fold+=amp*np.exp(-(dist/2.3)**2)-amp*.8*np.exp(-((dist-5)/4)**2)
    # Blank interior is intentionally quieter for up to 80 Chinese characters.
    protect=(xx>120)&(xx<880)&(yy>180)&(yy<570)
    fold[protect]*=.18
    a+=fold[:,:,None]
    paper=Image.fromarray(np.uint8(np.clip(a,0,255)))
    im.paste(paper,(0,0),mask)
    d=ImageDraw.Draw(im)
    # Partial rubber sole impression, peripheral dirt and tiny frayed paper fibers.
    for i in range(15):
        x=100+i*16; y=578+int(7*math.sin(i/3))
        d.line((x,y,x+10,y+22),fill=(119,126,127,110),width=5)
    for _ in range(400):
        x,y=int(RNG.integers(75,930)),int(RNG.integers(140,600))
        if 120<x<880 and 180<y<570:continue
        if RNG.random()<.7:d.point((x,y),fill=(108,116,119,255))
    return finish(im,.55,.2,.12)

def floor_plan():
    w,h=1000,750
    im=material(w,h,(35,39,44),2,18).convert('RGBA')
    pts=[(61,49),(911,41),(938,137),(923,607),(891,655),(812,645),(776,684),(682,669),(640,700),(594,665),(537,678),(485,649),(58,670)]
    mask=Image.new('L',(w,h)); ImageDraw.Draw(mask).polygon(pts,fill=255)
    page=material(w,h,(153,160,161),1.5,30)
    pd=ImageDraw.Draw(page)
    # Measured technical layout with broken door openings, racks and emergency route.
    c=(66,78,84); faint=(112,122,126)
    for x in range(112,901,28):pd.line((x,81,x,629),fill=(141,149,151),width=1)
    for y in range(81,630,28):pd.line((112,y,900,y),fill=(141,149,151),width=1)
    pd.rectangle((115,133,872,575),outline=c,width=5)
    pd.line([(115,277),(349,277),(349,133)],fill=c,width=4)
    pd.line((349,344,349,575),fill=c,width=4)
    pd.line([(654,133),(654,317),(872,317)],fill=c,width=4)
    pd.line([(654,389),(654,575)],fill=c,width=4)
    # Door swings and architectural symbols.
    for x,y in [(349,277),(654,317),(432,575)]:
        pd.line((x,y,x+64,y),fill=(155,162,163),width=8)
        pd.line((x,y,x,y+62),fill=c,width=2)
        pd.arc((x-62,y-62,x+62,y+62),0,90,fill=c,width=2)
    for row in range(3):
        for col in range(3):
            x=406+col*62;y=185+row*112
            pd.rectangle((x,y,x+39,y+78),outline=c,width=2)
            for n in range(5):pd.line((x+5,y+9+n*12,x+34,y+9+n*12),fill=faint,width=2)
    # Exit pictogram, power room pictogram; story labels rendered by application.
    pd.rectangle((137,156,197,204),outline=c,width=2)
    pd.line([(145,180),(187,180),(176,168)],fill=c,width=3)
    pd.line((187,180,176,192),fill=c,width=3)
    pd.polygon([(751,365),(731,401),(751,397),(737,429),(777,383),(754,389)],outline=c)
    # Map route is a faint, broken ochre-free graphite line.
    for y in range(302,550,18):pd.line((310,y,310,y+9),fill=(95,111,109),width=2)
    for x in range(196,312,18):pd.line((x,305,x+9,305),fill=(95,111,109),width=2)
    # Scanned unintelligible ink fragments, deliberately no words/numerals.
    for x,y,count in [(126,92,26),(132,235,12),(704,465,14),(132,597,40)]:
        for i in range(count):
            z=x+i*int(RNG.integers(4,7)); v=int(RNG.integers(2,8))
            pd.line((z,y,z+v,y+int(RNG.integers(-2,3))),fill=(100,111,116),width=2)
    im.paste(page,(0,0),mask)
    # Charred lower-right corner, soot feathered over paper and top ash specks.
    soot=Image.new('RGBA',(w,h)); sd=ImageDraw.Draw(soot)
    for r in range(210,0,-3):
        alpha=int(4+8*(1-r/210))
        sd.ellipse((907-r,678-r,907+r,678+r),fill=(14,16,18,alpha))
    im=Image.alpha_composite(im,soot.filter(ImageFilter.GaussianBlur(7)))
    d=ImageDraw.Draw(im)
    d.line([(537,678),(594,665),(640,700),(682,669),(776,684),(812,645),(891,655),(923,607)],fill=(37,34,32),width=13)
    for _ in range(230):
        x,y=int(RNG.integers(500,930)),int(RNG.integers(560,700))
        if mask.getpixel((x,y)):
            r=int(RNG.integers(1,5));d.ellipse((x,y,x+r,y+r),fill=(52,52,50,255))
    a=np.asarray(im.convert('RGB'),float)
    yy,xx=np.mgrid[0:h,0:w]
    burn=np.clip(1-((xx-895)/240)**2-((yy-665)/180)**2,0,1)**1.3
    burn*=np.asarray(mask)/255
    a*=1-.85*burn[:,:,None]
    im=Image.fromarray(np.uint8(np.clip(a,0,255)))
    return finish(im,.9,.5,.13)

def final_crt():
    w,h=900,1600
    yy,xx=np.mgrid[0:h,0:w]
    a=np.zeros((h,w,3),float)+np.array((3,5,7))
    # Curved glass highlights create form without a baked glyph/cursor.
    ellipse=((xx-450)/435)**2+((yy-805)/790)**2
    arc=np.exp(-((ellipse-.88)/.023)**2)
    upper=np.exp(-((xx-360)/370)**2-((yy-130)/170)**2)
    a+=arc[:,:,None]*np.array((2.8,4.6,5.7))
    a+=upper[:,:,None]*np.array((4,6,8))
    glow=np.exp(-((xx-450)/50)**2-((yy-810)/30)**2)
    a+=glow[:,:,None]*np.array((1,9,6))
    a+=RNG.normal(0,.55,(h,w,1))
    a[::3]*=.92
    return Image.fromarray(np.uint8(np.clip(a,0,255)))

def svg_assets():
    def svg(title,body):
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" role="img"><title>'+title+'</title><rect x=".5" y=".5" width="39" height="39" rx="9" fill="#0B0D10" stroke="#232A34"/>'+body+'</svg>\n'
    ash=svg('Ash', '<path d="M11 29 18 10h4l7 19h-4l-1.5-4.5h-7L15 29zm6.8-8h4.4L20 14z" fill="#8C9EAE"/><path d="M4 8h2v2H4zm29 4h2v2h-2zM5 29h3v1H5zm27 2h2v3h-2zM11 4h1v2h-1zm16 32h3v1h-3z" fill="#6B7785" opacity=".65"/><path d="M9 22h22" stroke="#14181E" stroke-width="1"/>')
    mika=svg('Mika', '<g fill="none" stroke="#9A727F" stroke-width="1.6" stroke-linejoin="round"><path d="M10 10h11l-3 6 5 5-4 5 2 5H10zM25 10h5v21h-6l2-6-5-5 3-5z"/><path d="m12 25 4-5 4 5m4 0 3-3 3 3"/></g><circle cx="15" cy="15" r="1.6" fill="#9A727F"/><path d="M5 26h3m25-12h2" stroke="#6B505A"/>')
    empty=svg('0x04 尚未同步', '<rect x="8.5" y="8.5" width="23" height="23" rx="2" fill="#050608" stroke="#56616B" stroke-width="1" stroke-dasharray="3 3"/><path d="M16 20h8" stroke="#171D23"/>')
    player=svg('终端会话', '<rect x="7.5" y="9.5" width="25" height="21" rx="3" fill="#10251E" stroke="#3EE0A8" stroke-width="1.3"/><path d="m12 16 4 4-4 4m8 0h7" fill="none" stroke="#3EE0A8" stroke-width="2" stroke-linecap="square"/><circle cx="29" cy="12.5" r=".8" fill="#3EE0A8" opacity=".6"/>')
    for name,body in [('avatar-ash',ash),('avatar-mika',mika),('avatar-0x04',empty),('avatar-you',player),('avatar-0x04-synced',player)]:
        (OUT/(name+'.svg')).write_text(body,encoding='utf-8')
    icon='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img"><title>ENDLESS 永不下线</title><defs><radialGradient id="g"><stop stop-color="#1A302B"/><stop offset="1" stop-color="#0B0D10"/></radialGradient><pattern id="s" width="4" height="8" patternUnits="userSpaceOnUse"><path d="M0 1h4" stroke="#0B0D10" stroke-opacity=".42" stroke-width="2"/></pattern></defs><rect width="512" height="512" rx="108" fill="#0B0D10"/><rect x="24" y="24" width="464" height="464" rx="89" fill="url(#g)" stroke="#232A34" stroke-width="2"/><path d="M100 145h312v210H100z" fill="#0C1415" stroke="#3A6157" stroke-width="6"/><path d="m136 185 44 37-44 37" stroke="#3EE0A8" stroke-width="12" fill="none"/><g fill="none" stroke="#3EE0A8" stroke-width="8" stroke-linejoin="miter"><path d="M136 285h32v36h-32zM191 285h32v36h-32zM246 285h32v36h-32zM333 285h-32v18h32v18h-32"/></g><path d="M357 322h28" stroke="#3EE0A8" stroke-width="8"/><path d="M224 382h64" stroke="#51675E" stroke-width="5"/><path d="M411 145v24" stroke="#E5484D" stroke-width="5"/><rect x="102" y="148" width="308" height="205" fill="url(#s)"/><path d="M42 202h19m388 127h18M83 436h9" stroke="#6B7785" stroke-width="2" opacity=".55"/></svg>'''
    (OUT/'app-icon.svg').write_text(icon+'\n',encoding='utf-8')
    # Raster companion follows exact same custom vector geometry, no font dependency.
    im=Image.new('RGB',(512,512),BG);d=ImageDraw.Draw(im)
    d.rounded_rectangle((24,24,488,488),89,fill=(15,25,25),outline=(35,42,52),width=2)
    d.rectangle((100,145,412,355),fill=(12,20,21),outline=(58,97,87),width=6)
    green=(62,224,168)
    d.line([(136,185),(180,222),(136,259)],fill=green,width=12)
    for x in (136,191,246):d.rectangle((x,285,x+32,321),outline=green,width=8)
    d.line([(333,285),(301,285),(301,303),(333,303),(333,321),(301,321)],fill=green,width=8)
    d.line((357,322,385,322),fill=green,width=8);d.line((224,382,288,382),fill=(81,103,94),width=5)
    d.line((411,145,411,169),fill=(229,72,77),width=5)
    for y in range(149,353,8):d.line((104,y,408,y),fill=(15,30,26),width=1)
    im.save(OUT/'app-icon-512.png',optimize=True)

ALTS={
 'img-01':'旧机房 CRT 玻璃上的雪花与模糊登录光斑，周围机柜隐入黑暗。',
 'img-02':'监控视角的水泥走廊；左墙公告板、顶端日光灯与尽头带密码锁的铁门。',
 'img-03':'剥落的旧铁门铭牌，模糊刻痕仅残留 3 与两段横线。',
 'img-04':'休息室四张行军床前有五双旧鞋，最右侧第五双带有灰黑焦痕。',
 'img-05':'被踩皱的灰白纸条，四周有折痕和污迹，中间空白等待写入你的第一句话。',
 'img-06':'破损绿屏终端，弧面屏幕反射出模糊人影，下方留有空白保存框。',
 'img-07':'烧焦右下角的机房平面扫描件，可见应急出口符号、机柜与电源间。',
 'img-08':'几乎全黑的弧面 CRT，仅残留极微弱的冷色反光与中央绿色余辉。'}

def manifest():
    images={}
    for id in ALTS:
        p=OUT/(id+'.jpg');im=Image.open(p)
        images[id]={'src':'assets/art/'+p.name,'w':im.width,'h':im.height,'alt':ALTS[id]}
    data={'version':1,'images':images,'hotspots':{
      'img-02':[
       {'id':'door','label':'铁门','x':39,'y':32,'w':36,'h':34},
       {'id':'noticeboard','label':'公告板','x':2,'y':34,'w':25,'h':32},
       {'id':'light','label':'日光灯','x':20,'y':8,'w':61,'h':10}],
      'img-04':[{'id':f'shoe-{i+1}','label':f'第{i+1}双鞋'+('（焦痕）' if i==4 else ''),'x':x,'y':78,'w':17,'h':17} for i,x in enumerate([3,22,41,60,79])]+[
       {'id':'beds','label':'四张行军床','x':2,'y':30,'w':96,'h':45}],
      'img-06':[{'id':'savepoint','label':'保存点','x':33,'y':42,'w':35,'h':12}]},
      'notes':{'img-05':{'textBox':{'x':12,'y':24,'w':76,'h':52}}},
      'avatars':{k:'assets/art/'+v+'.svg' for k,v in [('ash','avatar-ash'),('mika','avatar-mika'),('0x04','avatar-0x04'),('0x04-synced','avatar-0x04-synced'),('you','avatar-you')]},
      'icon':'assets/art/app-icon.svg'}
    (OUT/'manifest.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return data

def contact_sheet(data):
    sheet=Image.new('RGB',(1000,740),(11,13,16));d=ImageDraw.Draw(sheet)
    for i,(id,m) in enumerate(data['images'].items()):
        im=Image.open(ROOT/m['src']);im.thumbnail((232,320))
        x=(i%4)*250+(250-im.width)//2;y=(i//4)*370+30
        sheet.paste(im,(x,y));d.text(((i%4)*250+10,(i//4)*370+10),id,fill=(214,220,229))
    sheet.save(ROOT/'art-src/contact-sheet.jpg',quality=92)

def main():
    for id,size in [('img-01',(1000,750)),('img-02',(900,1600)),('img-04',(900,1000)),('img-06',(900,1000))]:
        src=RAW/(id+'.png')
        if src.exists():
            im=Image.open(src).convert('RGB').resize(size,Image.Resampling.LANCZOS)
            # AI scenes remain photographic; palette and black point matched once.
            im=ImageEnhance.Color(im).enhance(.68)
            save(id,finish(im,.35,0,.03))
    for id,fn in [('img-03',plaque),('img-05',paper_note),('img-07',floor_plan),('img-08',final_crt)]:save(id,fn())
    svg_assets()
    if all((OUT/(id+'.jpg')).exists() for id in ALTS):
        data=manifest();contact_sheet(data)
        print(json.dumps({'images':data['images'],'files':[{'name':p.name,'bytes':p.stat().st_size} for p in sorted(OUT.iterdir()) if p.is_file()]},ensure_ascii=False,indent=2))
    else: print('Procedural plates complete; waiting for AI originals in art-src/raw.')

if __name__=='__main__':main()
