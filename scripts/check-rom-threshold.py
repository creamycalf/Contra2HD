"""Stage-2 top-down floor threshold: exact ROM row, global translation only."""
from pathlib import Path
from PIL import Image
import numpy as np,json
p=Path('assets/candidates/rom-foreground/stage-2/screen-004.json');m=json.loads(p.read_text(encoding='utf-8'));src=p.with_name('screen-004-generated-1.png')
a=np.array(Image.open(m['original']).convert('RGB')).astype(float);im=Image.open(src).convert('RGBA');b=np.array(im.convert('RGB').resize((240,224),Image.Resampling.LANCZOS)).astype(float)
def lines(a):
 blue=(a[:,:,2]>40)&(a[:,:,2]>a[:,:,1]*.9)&(a[:,:,2]>a[:,:,0]*1.5)
 return np.array([next((y for y in range(90,106) if blue[y,x]),-999) for x in range(8,232)])
ref=lines(a);out=lines(b);dy=int(np.rint(np.median(ref-out)));delta=np.abs(ref-out-dy);passed=bool((ref>=0).all() and (out>=0).all() and delta.max()<=1)
result={'attempt':1,'nativeSamples':len(ref),'referenceRows':sorted(set(ref.tolist())),'candidateRows':sorted(set(out.tolist())),'transform':{'scale':1,'dx':0,'dy':dy},'maxNativeError':float(delta.max()),'passed':passed,'scope':'Only stage-2 traversable green/blue threshold, 224 native columns; no side-view landing platforms in this overhead screen. Turret removed by visual review. Floor tile geometry still needs final density/seam review.'}
report=p.with_name('screen-004-check-1.json');report.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');m.update(attempts=1,checks=[str(report)],status='候选' if passed else '待补绘',previewEligible=False)
if passed:
 scale=im.height/224;im=im.transform(im.size,Image.Transform.AFFINE,(1,0,0,0,1,-dy*scale),Image.Resampling.BICUBIC);im.save(p.with_name('screen-004-aligned.png'))
p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(result)
