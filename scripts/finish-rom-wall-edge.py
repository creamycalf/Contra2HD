"""Confine local image edit to edge band, reapply wall/floor ownership, measure actual layer alpha."""
import sys,json,hashlib
from pathlib import Path
from collections import deque
import numpy as np
from PIL import Image,ImageFilter
sid=sys.argv[1];root=Path('assets/candidates/rom-foreground/stage-2');p=root/f'{sid}.json';m=json.loads(p.read_text(encoding='utf-8'));w,h=m['rect']['w'],m['rect']['h']
base=Image.open(root/f'{sid}-mask-corrected.png').convert('RGBA');edited=Image.open(root/f'{sid}-edge-edit.png').convert('RGBA').resize(base.size,Image.Resampling.LANCZOS);band=Image.open(root/f'{sid}-edge-band.png').convert('L').resize(base.size)
combined=Image.composite(edited,base,band);a=np.asarray(combined.resize((w,h),Image.Resampling.LANCZOS)).astype(float)
actual=(a[:,:,0]>25)&(a[:,:,2]<a[:,:,0]*1.6)&(a[:,:,2]>a[:,:,0]*.4)&(a[:,:,1]>a[:,:,0]*.65)
mask=Image.open(root/f'{sid}-wall-mask.png').convert('L').resize((w,h),Image.Resampling.NEAREST);target=np.asarray(mask)>127
yy,xx=np.indices((h,w));sy=yy.copy();sx=xx.copy()
inside=np.array(mask.filter(ImageFilter.MinFilter(7)))>127;outside=np.array(mask.filter(ImageFilter.MaxFilter(7)))<=127
editable=np.array(band.resize((w,h),Image.Resampling.NEAREST))>127
# Preserve one native pixel of chipped material; anything larger is clipped back into its owner.
for wall in (False,True):
 valid=(actual==wall);seen=valid.copy();ny=yy.copy();nx=xx.copy();q=deque(zip(*np.where(valid)))
 if not q:raise SystemExit('Missing wall/floor material')
 while q:
  y,x=q.popleft()
  for v,u in [(y-1,x),(y+1,x),(y,x-1),(y,x+1)]:
   if 0<=v<h and 0<=u<w and not seen[v,u]:seen[v,u]=True;ny[v,u]=ny[y,x];nx[v,u]=nx[y,x];q.append((v,u))
 needs=(inside if wall else outside)&(actual!=wall)&editable;sy[needs]=ny[needs];sx[needs]=nx[needs]
W,H=base.size;Y,X=np.indices((H,W));cy=np.minimum((Y*h/H).astype(int),h-1);cx=np.minimum((X*w/W).astype(int),w-1)
py=np.clip(np.rint(Y+(sy[cy,cx]-cy)*H/h).astype(int),0,H-1);px=np.clip(np.rint(X+(sx[cy,cx]-cx)*W/w).astype(int),0,W-1);pixels=np.asarray(combined)[py,px]
coverage=Image.open(m['original']).getchannel('A').resize((W,H),Image.Resampling.NEAREST);pixels[:,:,3]=np.asarray(coverage)
wall_alpha=mask.resize((W,H),Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.35));wall=Image.fromarray(pixels.copy());wall.putalpha(Image.fromarray((np.asarray(wall_alpha).astype(float)*np.asarray(coverage)/255).astype('uint8')));floor=Image.fromarray(pixels.copy());floor.putalpha(Image.fromarray(((255-np.asarray(wall_alpha)).astype(float)*np.asarray(coverage)/255).astype('uint8')))
wall.save(root/f'{sid}-wall-layer.png');floor.save(root/f'{sid}-floor-layer.png');Image.fromarray(pixels).save(root/f'{sid}-aligned.png')
# The contour measured here is the alpha of the actual rendered wall layer, not a claimed texture-edge measurement.
rendered=np.array(wall.getchannel('A').resize((w,h),Image.Resampling.LANCZOS))>127;reference=np.array(Image.open(root/f'{sid}-rom-wall-mask.png'))>127
def edge(v):
 e=np.zeros((h,w),bool);e[1:]|=v[1:]!=v[:-1];e[:,1:]|=v[:,1:]!=v[:,:-1];e[:3]=False;e[-3:]=False;e[:,:3]=False;e[:,-3:]=False;return e
re=edge(reference);ce=edge(rendered)
def distances(e):
 d=np.full((h,w),20.,dtype=float);d[e]=0
 for _ in range(20):d[1:]=np.minimum(d[1:],d[:-1]+1);d[:-1]=np.minimum(d[:-1],d[1:]+1);d[:,1:]=np.minimum(d[:,1:],d[:,:-1]+1);d[:,:-1]=np.minimum(d[:,:-1],d[:,1:]+1)
 return d
errors=np.concatenate([distances(ce)[re],distances(re)[ce]]);p95=float(np.quantile(errors,.95));maximum=float(errors.max());passed=p95<=2 and maximum<=3
result={'passed':passed,'method':'Rendered wall-layer alpha versus original-ROM wall silhouette, bidirectional Manhattan boundary distance; 1-native-pixel closing removes minor chips. Separate material appearance is visual review, not certified by this metric.','nativeSamples':len(errors),'p95NativeError':p95,'maxNativeError':maximum,'thresholds':{'p95':2,'maximum':3},'edgeEditSha256':hashlib.sha256((root/f'{sid}-edge-edit.png').read_bytes()).hexdigest(),'defaultEnabled':False}
report=root/f'{sid}-mask-check.json';report.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');m['checks']=list(dict.fromkeys(m.get('checks',[])+[str(report)]));m['maskCorrection']['status']='边缘带已重绘并复核';m['status']='候选' if passed else '遮罩需修正';m['previewEligible']=False
p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(sid,result)
