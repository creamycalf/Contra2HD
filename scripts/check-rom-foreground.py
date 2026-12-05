"""Offline native structural silhouette check. Never substitutes texture edges for contact evidence."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
from collections import deque

meta_path=Path(sys.argv[1]); m=json.loads(meta_path.read_text(encoding='utf-8'))
source=Path(sys.argv[2]); attempt=int(sys.argv[3]); target=Image.open(m['original']).convert('RGBA'); w,h=target.size
ref=np.asarray(target); original=np.asarray(Image.open(source).convert('RGB').resize((w,h),Image.Resampling.LANCZOS))
valid=ref[:,:,3]>0
# Exclude unobserved pixels and their boundary. Transparent exports are unknown, not empty terrain.
for _ in range(3):
 v=valid.copy();v[1:] &= valid[:-1];v[:-1] &=valid[1:];v[:,1:] &=valid[:,:-1];v[:,:-1] &=valid[:,1:];valid=v
def material(a):
 a=a.astype(float);mask=(a[:,:,0]>25)&(a[:,:,2]<a[:,:,0]*1.6)&(a[:,:,2]>a[:,:,0]*.4)&(a[:,:,1]>a[:,:,0]*.65)&(np.max(a,axis=2)-np.min(a,axis=2)<180)
 # Reject isolated rivets/highlights; measure structural bodies, not material texture.
 seen=np.zeros((h,w),bool);out=np.zeros((h,w),bool)
 for yy,xx in zip(*np.where(mask)):
  if seen[yy,xx]:continue
  q=deque([(yy,xx)]);seen[yy,xx]=True;component=[]
  while q:
   y,x=q.popleft();component.append((y,x))
   for ny,nx in [(y-1,x),(y+1,x),(y,x-1),(y,x+1)]:
    if 0<=ny<h and 0<=nx<w and mask[ny,nx] and not seen[ny,nx]:seen[ny,nx]=True;q.append((ny,nx))
  if len(component)>=100:
   cy,cx=zip(*component);out[cy,cx]=True
 # Close subpixel material cracks and fill enclosed material holes before silhouette measurement.
 from PIL import ImageFilter
 out=np.array(Image.fromarray(out.astype('uint8')*255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)))>0
 outside=np.zeros((h,w),bool);q=deque()
 for y,x in [(y,x) for y in (0,h-1) for x in range(w)]+[(y,x) for x in (0,w-1) for y in range(h)]:
  if not out[y,x] and not outside[y,x]:outside[y,x]=True;q.append((y,x))
 while q:
  y,x=q.popleft()
  for ny,nx in [(y-1,x),(y+1,x),(y,x-1),(y,x+1)]:
   if 0<=ny<h and 0<=nx<w and not out[ny,nx] and not outside[ny,nx]:outside[ny,nx]=True;q.append((ny,nx))
 out=~outside
 return out
def edge(mask):
 e=np.zeros(mask.shape,bool);e[1:] |= mask[1:]!=mask[:-1];e[:,1:] |=mask[:,1:]!=mask[:,:-1];return e&valid
def distance(e):
 d=np.full((h,w),13.,dtype=float);d[e]=0
 for _ in range(13):
  d[1:]=np.minimum(d[1:],d[:-1]+1);d[:-1]=np.minimum(d[:-1],d[1:]+1);d[:,1:]=np.minimum(d[:,1:],d[:,:-1]+1);d[:,:-1]=np.minimum(d[:,:-1],d[:,1:]+1)
 return d
rm=material(ref);re=edge(rm);rd=distance(re);best=None;om=material(original)
for x,y,rw,rh in m.get('backgroundObjectRects',[]):rm[y:y+rh,x:x+rw]=False
re=edge(rm);rd=distance(re)
Image.fromarray(rm.astype('uint8')*255).save(meta_path.with_name(meta_path.stem+'-rom-wall-mask.png'))
Image.fromarray(om.astype('uint8')*255).save(meta_path.with_name(meta_path.stem+f'-candidate-wall-mask-{attempt}.png'))
# Search global uniform scale and translation only; no mesh or pixel displacement.
for scale in [0.96,0.98,1.,1.02,1.04]:
 for dx in range(-4,5):
  for dy in range(-4,5):
   yy,xx=np.indices((h,w)); sx=np.clip(np.rint((xx-dx-w/2)/scale+w/2).astype(int),0,w-1);sy=np.clip(np.rint((yy-dy-h/2)/scale+h/2).astype(int),0,h-1)
   a=original[sy,sx];cm=om[sy,sx];ce=edge(cm);cd=distance(ce)
   error=np.concatenate([cd[re],rd[ce]])
   if not len(error):continue
   score=float(np.mean(np.minimum(error,12)))+float(np.mean((rm!=cm)&valid))*2
   if best is None or score<best[0]:best=(score,scale,dx,dy,float(error.max()),float(np.quantile(error,.95)),int(re.sum()),a)
if best is None: raise SystemExit('No structural edges: manual/native contact evidence required')
score,scale,dx,dy,maximum,p95,count,a=best
passed=maximum<=1 and count>=8
result={'source':str(source),'sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'attempt':attempt,'transform':{'scale':scale,'dx':dx,'dy':dy},'maxNativeError':maximum if maximum<13 else None,'maxNativeErrorLowerBound':13 if maximum>=13 else maximum,'p95NativeErrorCappedAt13':p95,'nativeSamples':count,'passed':passed,'scope':'Conservative observed ROM neutral-wall silhouette check, distance capped at 13 native pixels. Unknown alpha excluded. Not a collision or gameplay certification. Fixed object removal and silhouettes also require visual review.'}
report=meta_path.with_name(meta_path.stem+f'-check-{attempt}.json');report.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
if passed:
 im=Image.open(source).convert('RGBA'); sx=im.width/w;sy=im.height/h
 im=im.transform(im.size,Image.Transform.AFFINE,(1/scale,0,(-dx-w/2)/scale*sx+im.width/2,0,1/scale,(-dy-h/2)/scale*sy+im.height/2),Image.Resampling.BICUBIC)
 alpha=target.getchannel('A').resize(im.size,Image.Resampling.NEAREST);im.putalpha(alpha);im.save(meta_path.with_name(meta_path.stem+'-aligned.png'))
m['attempts']=attempt;m['checks']=m.get('checks',[])+[str(report)];m['status']='候选' if passed else '待补绘' if attempt<2 else '保留底图';m['previewEligible']=False
meta_path.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(result))
