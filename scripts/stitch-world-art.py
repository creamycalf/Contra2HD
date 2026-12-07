import json,sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
Image.MAX_IMAGE_PIXELS=None
stage=int(sys.argv[1]);scale=5;d=Path(f"assets/candidates/rom-foreground/stage-{stage}");mf=json.loads((d/"integration-manifest.json").read_text(encoding="utf-8-sig"));screens=mf["screens"];ext=[]
ef=d/"wide-extensions-audit21.json"
if ef.exists():ext=json.loads(ef.read_text(encoding="utf-8-sig"))["extensions"]
rects=[p["rect"] for p in screens+ext];x0=min(p["x"] for p in rects)-88;y0=min(p["y"] for p in rects)-112;x1=max(p["x"]+p["w"] for p in rects)+88;y1=max(p["y"]+p["h"] for p in rects)+112;W=x1-x0;H=y1-y0
world=Image.new("RGB",(W*scale,H*scale),(55,55,55));native=np.zeros((H,W,3),dtype=np.uint8);valid=np.zeros((H,W),bool);coverage=Image.new("L",(W*scale,H*scale))
def add(p,extension=False):
 global native,valid
 r=p["rect"];x=r["x"]-x0;y=r["y"]-y0;w=r["w"];h=r["h"];src=Image.open(p.get("source",p.get("fullSource"))).convert("RGB");small=np.array(src.resize((w,h),Image.Resampling.LANCZOS));old=native[y:y+h,x:x+w];seen=valid[y:y+h,x:x+w];take=~seen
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
 mask=Image.fromarray(take.astype("uint8")*255).resize((w*scale,h*scale),Image.Resampling.NEAREST);src=src.resize((w*scale,h*scale),Image.Resampling.LANCZOS);world.paste(src,(x*scale,y*scale),mask);old[take]=small[take];valid[y:y+h,x:x+w]|=take;coverage.paste(255,(x*scale,y*scale,(x+w)*scale,(y+h)*scale),mask)
for e in screens:add(e)
for e in ext:add(e,True)
# Existing painted end buffers only outside real screen coverage.
for name,sid in ([('opening','screen-000'),('landing','screen-001'),('end','screen-017')] if stage==1 else [('opening','screen-000'),('ending','screen-025')] if stage==3 else []):
 f=Path(f"public/hdpack/scenes/stage-{stage}-preview-b/seam-repair/{name}-outpaint.png")
 if f.exists():
  r=next(p['rect'] for p in screens if p['id']==sid);er=dict(x=r['x']-120,y=r['y']-112,w=480,h=448)
  if er['x']>=x0 and er['y']>=y0 and er['x']+480<=x1 and er['y']+448<=y1:add(dict(rect=er,source=str(f)),True)
world.save(d/"audit22-world-raw.png");coverage.save(d/"audit22-world-coverage.png");preview=world.copy();preview.thumbnail((4096,4096));preview.save(d/"audit22-world-layout.png");thumb=world.copy();thumb.thumbnail((768,1200));thumb.save(d/"audit22-world-thumb.jpg",quality=93)
contract=dict(audit=22,stage=stage,worldRect=dict(x=x0,y=y0,w=W,h=H),density=scale,source=str(d/"audit22-world-raw.png"),coverage=str(d/"audit22-world-coverage.png"),method="one world canvas, single-owner minimum-error seam, no crossfade of different structures; exact screen rects unchanged",screens=[dict(id=p['id'],rect=p['rect']) for p in screens],status="raw assembled; unified sky/fill pending" )
(d/"world-delivery-audit22.json").write_text(json.dumps(contract,ensure_ascii=False,indent=2)+"\n",encoding="utf-8");print(stage,contract['worldRect'],world.size,flush=True)

