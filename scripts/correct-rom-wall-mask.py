"""Recompose only existing generated wall/floor pixels to the original silhouette."""
import sys,json
from pathlib import Path
from collections import deque
import numpy as np
from PIL import Image,ImageFilter
sid=sys.argv[1];attempt=int(sys.argv[2]);root=Path('assets/candidates/rom-foreground/stage-2');p=root/f'{sid}.json';m=json.loads(p.read_text(encoding='utf-8'))
source=Path(sys.argv[3]) if len(sys.argv)>3 else root/f'{sid}-generated-{attempt}.png'
candidate=Path(sys.argv[4]) if len(sys.argv)>4 else root/f'{sid}-candidate-wall-mask-{attempt}.png'
tag=sys.argv[5] if len(sys.argv)>5 else ''
prefix=f'{sid}-{tag}' if tag else sid
im=Image.open(source).convert('RGBA');w,h=m['rect']['w'],m['rect']['h']
target=np.array(Image.open(root/f'{sid}-rom-wall-mask.png'))>127
actual=np.array(Image.open(candidate).convert('L').resize((w,h),Image.Resampling.NEAREST))>127
# Smooth small chipped protrusions without moving large structural corners.
target=np.array(Image.fromarray(target.astype('uint8')*255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)))>127
yy,xx=np.indices((h,w));sy=yy.copy();sx=xx.copy()
for wall in [False,True]:
 valid=actual==wall;seen=valid.copy();ny=yy.copy();nx=xx.copy();q=deque(zip(*np.where(valid)))
 if not q:raise SystemExit('Missing material source: needs local image edit')
 while q:
  y,x=q.popleft()
  for a,b in [(y-1,x),(y+1,x),(y,x-1),(y,x+1)]:
   if 0<=a<h and 0<=b<w and not seen[a,b]:seen[a,b]=True;ny[a,b]=ny[y,x];nx[a,b]=nx[y,x];q.append((a,b))
 needs=(target==wall)&(actual!=wall);sy[needs]=ny[needs];sx[needs]=nx[needs]
H,W=im.height,im.width;Y,X=np.indices((H,W));cy=np.minimum((Y*h/H).astype(int),h-1);cx=np.minimum((X*w/W).astype(int),w-1)
py=np.clip(np.rint(Y+(sy[cy,cx]-cy)*H/h).astype(int),0,H-1);px=np.clip(np.rint(X+(sx[cy,cx]-cx)*W/w).astype(int),0,W-1)
out=np.array(im)[py,px];Image.fromarray(out).save(root/f'{prefix}-mask-corrected.png')
mask=Image.fromarray(target.astype('uint8')*255);mask.resize((W,H),Image.Resampling.LANCZOS).save(root/f'{prefix}-wall-mask.png')
outer=np.array(mask.filter(ImageFilter.MaxFilter(25)));inner=np.array(mask.filter(ImageFilter.MinFilter(25)));band=outer-inner
Image.fromarray(band).resize((W,H),Image.Resampling.NEAREST).save(root/f'{prefix}-edge-band.png')
m['maskCorrection']={'input':str(source),'wallMask':f'{prefix}-wall-mask.png','edgeBand':f'{prefix}-edge-band.png','output':f'{prefix}-mask-corrected.png','method':'Original ROM silhouette, 1px morphological closing; same generated image nearest wall/floor material extension, no old gray artwork. Band +/-12 native pixels. Edge-only image editing next.','status':'边缘带待重绘'}
p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(sid)
