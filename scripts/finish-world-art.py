import json,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageFilter
import numpy as np
from collections import deque
Image.MAX_IMAGE_PIXELS=None
stage=int(sys.argv[1]);d=Path(f'assets/candidates/rom-foreground/stage-{stage}');cp=d/'world-delivery-audit22.json';c=json.loads(cp.read_text(encoding='utf-8'));r=c['worldRect'];W,H=r['w'],r['h'];scale=c['density'];raw=Image.open(d/'audit22-world-raw.png').convert('RGB');size=raw.size;native=np.array(raw.resize((W,H),Image.Resampling.NEAREST));unknown=np.all(native==55,axis=2);geo=Image.new('L',(W,H));mf=json.loads((d/'integration-manifest.json').read_text(encoding='utf-8-sig'))
for e in mf['screens']:
 m=json.loads((d/(e['id']+'.json')).read_text(encoding='utf-8-sig'));f=m.get('layers',{}).get('ownershipMask')
 if f:
  q=e['rect'];im=Image.open(f).convert('L').resize((q['w'],q['h']),Image.Resampling.NEAREST);layer=Image.new('L',(W,H));layer.paste(im,(q['x']-r['x'],q['y']-r['y']));geo=ImageChops.lighter(geo,layer)
protected=np.array(geo)>128;final=raw.copy();fill=Image.open(d/'audit22-world-edit.png').convert('RGB').resize(size,Image.Resampling.LANCZOS);missing=Image.fromarray(unknown.astype('uint8')*255).resize(size,Image.Resampling.NEAREST);final.paste(fill,(0,0),missing)
if stage==1:
 alpha=np.array(Image.open(d/'audit22-architecture-cutout.png').convert('RGBA').getchannel('A').resize((W,H),Image.Resampling.LANCZOS));arch=alpha>16
 ground=np.full(W,np.nan)
 for x in range(W):
  rows=np.flatnonzero(protected[:,x])
  if len(rows):ground[x]=rows[0]
 good=np.flatnonzero(np.isfinite(ground));ground=np.interp(np.arange(W),good,ground[good]);wx=np.arange(W)+r['x'];wy=np.arange(H)+r['y'];arch[:,wx>=3031]=False;arch[(wy[:,None]>=400)&(wy[:,None]<432)&(wx[None,:]>=3136)&(wx[None,:]<3216)]=True;sky=(~arch)&~protected&((~unknown)|(np.arange(H)[:,None]<ground[None,:]));sm=Image.fromarray(sky.astype('uint8')*255).resize(size,Image.Resampling.NEAREST);skyfile=d/'audit22-sky-continuous.png';skyim=Image.open(skyfile).convert('RGB').resize(size,Image.Resampling.LANCZOS);final.paste(skyim,(0,0),sm);sm.save(d/'audit22-sky-world-mask.png');c['skyLayer']=dict(source=str(skyfile),worldRect=r,mask=str(d/'audit22-sky-world-mask.png'),method='one continuous panorama across original sky AND missing sky; architecture alpha protected; no per-screen sky rectangles',effectiveDensity=Image.open(skyfile).width/W)
# Preserve exact source RGB for all originally-owned collision material.
final.paste(raw,(0,0),geo.resize(size,Image.Resampling.NEAREST))
if stage==1 and (d/'audit22-facade-continuous.png').exists():
 from PIL import ImageEnhance
 facade=Image.open(d/'audit22-facade-continuous.png').convert('RGB').resize(size,Image.Resampling.LANCZOS);below=unknown&(np.arange(H)[:,None]>=ground[None,:]);final.paste(facade,(0,0),Image.fromarray(below.astype('uint8')*255).resize(size,Image.Resampling.NEAREST));walls=[]
 for n,a,b,floor in [(3,122,202,194),(12,153,233,200),(16,145,225,200),(17,65,145,200)]:
  m=json.loads((d/f'screen-{n:03}.json').read_text(encoding='utf-8-sig'));q=m['rect'];mk=np.array(Image.open(m['layers']['ownershipMask']).convert('L').resize((240,224),Image.Resampling.NEAREST));rows=[]
  for x in [a-4,min(239,b+4)]:
   rr=np.flatnonzero(mk[120:,x]>128);rows.append(int(rr[0]+120) if len(rr) else floor-32)
  top=min(rows);x0=q['x']+a-r['x'];x1=q['x']+b-r['x'];y0=q['y']+top-r['y'];y1=q['y']+floor-r['y'];box=(x0*scale,y0*scale,x1*scale,y1*scale);patch=ImageEnhance.Brightness(facade.crop(box)).enhance(.6);mask=ImageChops.invert(geo.crop((x0,y0,x1,y1))).resize(patch.size,Image.Resampling.NEAREST);part=final.crop(box);part.paste(patch,(0,0),mask);final.paste(part,(box[0],box[1]));walls.append(dict(screen=n,worldRect=dict(x=q['x']+a,y=q['y']+top,w=b-a,h=floor-top)))
 final.paste(raw,(0,0),geo.resize(size,Image.Resampling.NEAREST));c['revision']='audit22-continuous-sky-facade-final';c['pitBackwalls']=walls;c['facadeLayer']=dict(source=str(d/'audit22-facade-continuous.png'),worldRect=r,method='continuous factory sidewall only, no added floors/stairs/water',effectiveDensity=Image.open(d/'audit22-facade-continuous.png').width/W)
f=d/'audit22-world-final.png';final.save(f);c['source']=str(f);c['status']='candidate world master; B offline16:9 review then one game replay';c['noGeometryChanges']=True;c['grayVoidFillDensity']=Image.open(d/'audit22-world-edit.png').width/W;c['precisionBlocking']=False
if stage==1:
 vr=dict(x=-120,y=360,w=566,h=694);box=tuple(round(v*scale) for v in (vr['x']-r['x'],vr['y']-r['y'],vr['x']+vr['w']-r['x'],vr['y']+vr['h']-r['y']));vf=d/'audit22-opening-vertical.png';final.crop(box).save(vf);c['verticalSegment']=dict(source=str(vf),worldRect=vr,density=scale)
preview=final.copy();preview.thumbnail((768,1200));preview.save(d/'audit22-world-final-thumb.jpg',quality=93);low=final.resize((W,H),Image.Resampling.LANCZOS);draw=ImageDraw.Draw(low)
for frame,cx,cy in ([(305,0,480),(600,149,710),(1249,798,676),(8737,3063,224)] if stage==1 else [(21345,0,0),(23752,1657,0),(25885,3530,0),(32785,4864,0)]):
 x=cx-r['x']-85.333;y=cy-r['y'];draw.rectangle((x,y,x+426.667,y+240),outline='magenta',width=2);draw.text((x+3,y+3),str(frame),fill='white')
low.save(d/'audit22-world-16x9-frames.png');low.thumbnail((768,1200));low.save(d/'audit22-world-16x9-frames-thumb.jpg');cp.write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(stage,'final',r,'original geometry RGB preserved; density notes recorded',flush=True)
