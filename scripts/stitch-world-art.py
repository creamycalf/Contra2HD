import json,sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
Image.MAX_IMAGE_PIXELS=None
if '--review-world' in sys.argv:
 stage=int(sys.argv[1]);audit=int(sys.argv[2]);d=Path(f'assets/candidates/rom-foreground/stage-{stage}');cp=d/f'world-delivery-audit{audit}.json';c=json.loads(cp.read_text(encoding='utf-8'));r=c['worldRect'];density=c['density'];im=Image.open(c['source']).convert('RGBA');ps=c['screens'];ids=([0,4,10,len(ps)-1] if stage==4 else [0,len(ps)//3,len(ps)*2//3,len(ps)-1]);sheet=Image.new('RGB',(768,480),(24,28,30));draw=ImageDraw.Draw(sheet);proof=[]
 for j,p in enumerate(ps):
  q=p['rect'];cx=q['x']-8;cy=q['y']-8;box=tuple(round(v*density) for v in (cx-r['x']-85.333333,cy-r['y'],cx-r['x']+341.333333,cy-r['y']+240));view=im.crop(box);a=view.getchannel('A').getextrema();proof.append(dict(id=p['id'],camera=dict(x=cx,y=cy),allViewOpaque=a==(255,255)))
  if j in ids:
   k=ids.index(j);thumb=view.convert('RGB').resize((384,216),Image.Resampling.LANCZOS);x=k%2*384;y=k//2*240;sheet.paste(thumb,(x,y));draw.text((x+3,y+220),p['id']+' offline16:9',fill='white')
 sheet.save(d/f'audit{audit}-offline-focus-thumb.jpg',quality=94);low=im.resize((r['w'],r['h']),Image.Resampling.LANCZOS);bg=Image.new('RGBA',low.size,(24,28,30,255));bg.alpha_composite(low);ld=ImageDraw.Draw(bg)
 for j in ids:
  q=ps[j]['rect'];x=q['x']-8-r['x']-85.333333;y=q['y']-8-r['y'];ld.rectangle((x,y,x+426.666666,y+240),outline='magenta',width=2);ld.text((x+3,y+3),ps[j]['id'],fill='white')
 bg.convert('RGB').save(d/f'audit{audit}-world-16x9-frames.png');bg.thumbnail((768,1200));bg.convert('RGB').save(d/f'audit{audit}-world-16x9-frames-thumb.jpg',quality=92);c['offlineWideViews']=proof;c['wideViewAlphaPassed']=all(p['allViewOpaque'] for p in proof);c['review']={'status':'needs-visual-review','focus':str(d/f'audit{audit}-offline-focus-thumb.jpg'),'worldFrames':str(d/f'audit{audit}-world-16x9-frames.png'),'noGameReplay':True};cp.write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print('offline16:9 alpha',stage,sum(p['allViewOpaque'] for p in proof),'/',len(proof),flush=True);sys.exit(0)
stage=int(sys.argv[1]);audit=int(sys.argv[2]) if len(sys.argv)>2 else 22;scale=5;d=Path(f"assets/candidates/rom-foreground/stage-{stage}");local=d/"integration-manifest.json";use_public=not local.exists();mf=json.loads((Path(f"public/hdpack/scenes/stage-{stage}-preview-b/manifest.json") if use_public else local).read_text(encoding="utf-8-sig"));screens=mf["screens"];ext=[]
if use_public:
 for q in screens:q['_publicComposite']=True
ef=d/"wide-extensions-audit21.json"
if ef.exists():ext=json.loads(ef.read_text(encoding="utf-8-sig"))["extensions"]
rects=[p["rect"] for p in screens+ext];x0=min(p["x"] for p in rects)-104;y0=min(p["y"] for p in rects)-112;x1=max(p["x"]+p["w"] for p in rects)+104;y1=max(p["y"]+p["h"] for p in rects)+112;W=x1-x0;H=y1-y0
world=Image.new("RGB",(W*scale,H*scale),(55,55,55));native=np.zeros((H,W,3),dtype=np.uint8);valid=np.zeros((H,W),bool);coverage=Image.new("L",(W*scale,H*scale))
def add(p,extension=False,hold=False):
 global native,valid
 r=p["rect"];x=r["x"]-x0;y=r["y"]-y0;w=r["w"];h=r["h"];src=Image.open(p.get("source",p.get("fullSource"))).convert("RGB") if not p.get('_publicComposite') else Image.open('public'+p['far']).convert('RGBA')
 if p.get('_publicComposite'):
  near=Image.open('public'+p['near']).convert('RGBA').resize(src.size,Image.Resampling.LANCZOS);src=Image.alpha_composite(src,near).convert('RGB')
 small=np.array(src.resize((w,h),Image.Resampling.LANCZOS));old=native[y:y+h,x:x+w];seen=valid[y:y+h,x:x+w].copy();take=~seen
 if hold:seen &= ~originalValid[y:y+h,x:x+w]
 if not extension:
  take=np.ones((h,w),bool);cols=np.flatnonzero(seen.any(axis=0))
  if len(cols)>3:
   rows=np.flatnonzero(seen.any(axis=1));ox0=int(cols[0]);ox1=int(cols[-1])+1;oy0=int(rows[0]);oy1=int(rows[-1])+1
   vertical=(ox1-ox0)>(oy1-oy0);cost=np.mean(np.abs(old[oy0:oy1,ox0:ox1].astype(float)-small[oy0:oy1,ox0:ox1].astype(float)),axis=2);cost[~seen[oy0:oy1,ox0:ox1]]=1000
   if vertical:cost=cost.T
   cost+=np.abs(np.arange(cost.shape[1])-(cost.shape[1]-1)/2)[None,:]*.03;dp=cost.copy();back=np.zeros(dp.shape,dtype=np.int8)
   for k in range(1,len(dp)):
    prev=dp[k-1];options=np.stack([np.r_[1e9,prev[:-1]],prev,np.r_[prev[1:],1e9]]);ix=options.argmin(axis=0);back[k]=ix-1;dp[k]+=options[ix,np.arange(dp.shape[1])]
   j=int(dp[-1].argmin());path=np.zeros(len(dp),int)
   for k in range(len(dp)-1,-1,-1):path[k]=j;j=int(np.clip(j+int(back[k,j]),0,dp.shape[1]-1))
   if vertical:
    path=path+oy0;cut=np.full(w,(oy0+oy1)//2);cut[ox0:ox1]=path
    newpos=np.nonzero(~seen)[0];oldpos=np.nonzero(seen)[0];below=not len(newpos) or newpos.mean()>=oldpos.mean();take=((np.arange(h)[:,None]>=cut[None,:]) if below else (np.arange(h)[:,None]<=cut[None,:]))|~seen
   else:
    path=path+ox0;cut=np.full(h,(ox0+ox1)//2);cut[oy0:oy1]=path;take=(np.arange(w)[None,:]>=cut[:,None])|~seen
 if extension:take=~seen
 if hold:take &= ~originalValid[y:y+h,x:x+w]
 mask=Image.fromarray(take.astype("uint8")*255).resize((w*scale,h*scale),Image.Resampling.NEAREST);src=src.resize((w*scale,h*scale),Image.Resampling.LANCZOS);world.paste(src,(x*scale,y*scale),mask);old[take]=small[take];valid[y:y+h,x:x+w]|=take;coverage.paste(255,(x*scale,y*scale,(x+w)*scale,(y+h)*scale),mask)
for e in screens:add(e)
for e in ext:add(e,True)
# Legacy independent B extension patches are deliberately excluded from this master.
world.save(d/f"audit{audit}-world-raw.png");coverage.save(d/f"audit{audit}-world-coverage.png");preview=world.copy();preview.thumbnail((4096,4096));preview.save(d/f"audit{audit}-world-layout.png");thumb=world.copy();thumb.thumbnail((768,1200));thumb.save(d/f"audit{audit}-world-thumb.jpg",quality=93)
contract=dict(audit=audit,stage=stage,worldRect=dict(x=x0,y=y0,w=W,h=H),density=scale,source=str(d/f"audit{audit}-world-raw.png"),coverage=str(d/f"audit{audit}-world-coverage.png"),method="one world canvas, single-owner minimum-error seam, no crossfade of different structures; exact screen rects unchanged",screens=[dict(id=p['id'],rect=p['rect']) for p in screens],status="raw assembled; unified sky/fill pending" )
(d/f"world-delivery-audit{audit}.json").write_text(json.dumps(contract,ensure_ascii=False,indent=2)+"\n",encoding="utf-8");print(stage,contract['worldRect'],world.size,flush=True)


# AUDIT23 uses one reusable world-art workflow; no per-frame check scripts.
if '--prepare-regions' in sys.argv:
 regions=[]
 if stage==4:
  for y in range(y0,y1,704):regions.append(dict(x=672,y=y,w=x1-672,h=min(768,y1-y)))
  for x in [-96,480]:regions.append(dict(x=x,y=2776,w=min(640,x1-x),h=y1-2776))
 elif W<=600:
  for y in range(y0,y1,704):regions.append(dict(x=x0,y=y,w=W,h=min(768,y1-y)))
 else:
  for x in range(x0,x1,576):
   w=min(640,x1-x);touch=[p['rect'] for p in screens if p['rect']['x']-104<x+w and p['rect']['x']+p['rect']['w']+104>x]
   if not touch:continue
   lo=max(y0,min(q['y'] for q in touch)-80);hi=min(y1,max(q['y']+q['h'] for q in touch)+80)
   for y in range(lo,hi,704):regions.append(dict(x=x,y=y,w=w,h=min(768,hi-y)))
 unique=[]
 for q in regions:
  if q not in unique:unique.append(q)
 jobs=[]
 for i,q in enumerate(unique):
  box=((q['x']-x0)*scale,(q['y']-y0)*scale,(q['x']+q['w']-x0)*scale,(q['y']+q['h']-y0)*scale);im=world.crop(box);im.thumbnail((2400,2400));name=d/f'audit23-region-{i:02}-input.png';im.save(name);t=im.copy();t.thumbnail((384,384));t.save(d/f'audit23-region-{i:02}-thumb.jpg');jobs.append(dict(id=i,rect=q,input=str(name),output=str(d/f'audit23-region-{i:02}-edit.png')))
 (d/'audit23-world-regions.json').write_text(json.dumps(dict(stage=stage,audit=23,worldRect=contract['worldRect'],regions=jobs),ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print('prepared world regions',stage,len(jobs),flush=True)
if '--fill-regions' in sys.argv:
 originalValid=valid.copy();jobfile=d/'audit23-world-regions.json';jobs=json.loads(jobfile.read_text(encoding='utf-8'))['regions'];used=[];missing=[]
 for q in jobs:
  if q.get('required') is False:continue
  f=Path(q['output'])
  if not f.exists():missing.append(q['id']);continue
  im=Image.open(f);used.append(dict(id=q['id'],rect=q['rect'],source=str(f),effectiveDensity=im.width/q['rect']['w']));add(dict(rect=q['rect'],source=str(f)),False,True)
 # A single slowly varying world-coordinate luminance field, not independent screen grades.
 lum=native.astype(np.float32).mean(2);axis=0 if H>W else 1;cnt=valid.sum(axis=1-axis);means=(lum*valid).sum(axis=1-axis)/np.maximum(1,cnt);good=np.flatnonzero(cnt);means=np.interp(np.arange(len(means)),good,means[good])
 def smooth(v,n):
  n=min(n,len(v)//2*2-1);n=max(n,3);return np.convolve(np.pad(v,(n//2,n//2),mode='edge'),np.ones(n)/n,mode='valid')[:len(v)]
 base=smooth(means,65);target=smooth(means,385);gain=smooth(np.clip(target/np.maximum(1,base),.88,1.12),33)
 for py in range(0,world.height,256):
  h=min(256,world.height-py);a=np.array(world.crop((0,py,world.width,py+h))).astype(np.float32)
  if axis==0:g=gain[np.minimum(H-1,np.arange(py,py+h)//scale)][:,None,None]
  else:g=gain[np.minimum(W-1,np.arange(world.width)//scale)][None,:,None]
  a=np.clip(np.round(a*g),0,255).astype('uint8');world.paste(Image.fromarray(a),(0,py))
 alpha=Image.fromarray(valid.astype('uint8')*255).resize(world.size,Image.Resampling.NEAREST);rgba=world.convert('RGBA');rgba.putalpha(alpha);out=d/'audit23-world-final.png';rgba.save(out);t=world.copy();t.thumbnail((768,1200));t.save(d/'audit23-world-final-thumb.jpg',quality=94)
 want=np.zeros((H,W),bool)
 for p in screens:
  q=p['rect'];a=max(0,q['x']-104-x0);b=min(W,q['x']+q['w']+104-x0);lo=max(0,q['y']-16-y0);hi=min(H,q['y']+q['h']+16-y0);want[lo:hi,a:b]=True
 holes=int((want&~valid).sum());contract.update(source=str(out),revision=f'audit23-stage{stage}-world-material-continuous',status='A offline candidate; B import/build and final replay pending',worldFillRegions=used,missingGenerationRegions=missing,visibleCoverageMissingNativePixels=holes,trialReady=holes==0,method='single world canvas; original route held unchanged in position; gray wide margins painted at regional world scale with minimal-error ownership joins; one global luminosity field max12percent; no repeated/mirrored scene',alphaOutside='unobserved world outside camera route remains transparent, never draw gray as artwork',view='overhead' if stage in [2,6] else 'side');(d/'world-delivery-audit23.json').write_text(json.dumps(contract,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print('FINAL',stage,'regions',len(used),'missing',missing,'uncovered camera-route pixels',holes,flush=True)
