"""Offline composition/edge/feather measurements for model-generated details."""
from pathlib import Path
import json,sys,hashlib
import numpy as np
from PIL import Image

root=Path(sys.argv[1])
ref=Image.open(root/'reference.png').convert('RGBA')
meta=json.loads((root/'reference.json').read_text(encoding='utf8'))
scale=meta['referenceScale']
def blur(a,sigma=1.5,radius=5):
    k=np.exp(-np.arange(-radius,radius+1,dtype=float)**2/(2*sigma*sigma));k/=k.sum()
    for axis in (0,1):
        pads=[(0,0)]*a.ndim;pads[axis]=(radius,radius);p=np.pad(a,pads,mode='reflect');out=np.zeros_like(a,dtype=float)
        for i,v in enumerate(k):
            sl=[slice(None)]*a.ndim;sl[axis]=slice(i,i+a.shape[axis]);out+=p[tuple(sl)]*v
        a=out
    return a
rgb=np.array(ref,dtype=float)[:,:,:3]
alpha=np.array(ref)[:,:,3]>=240
def ssim(candidate):
    a=rgb/255;b=np.array(candidate.convert('RGB'),dtype=float)/255
    u,v=blur(a),blur(b);va=blur(a*a)-u*u;vb=blur(b*b)-v*v;cov=blur(a*b)-u*v
    q=((2*u*v+.01**2)*(2*cov+.03**2))/((u*u+v*v+.01**2)*(va+vb+.03**2))
    return float(q[5:-5,5:-5][alpha[5:-5,5:-5]].mean())
def edges(candidate):
    a=blur(rgb.mean(2));b=blur(np.array(candidate.convert('RGB'),dtype=float).mean(2));errors=[];scores=[]
    for axis in (0,1):
        ga,gb=np.gradient(a,axis=axis),np.gradient(b,axis=axis)
        for fixed in range(24,a.shape[1-axis]-24,40):
            p=ga[:,fixed] if axis==0 else ga[fixed,:];q=gb[:,fixed] if axis==0 else gb[fixed,:]
            mask=alpha[:,fixed] if axis==0 else alpha[fixed,:]
            for start in range(24,len(p)-56,64):
                center=start+int(np.argmax(abs(p[start:start+40])))
                if abs(p[center])<5 or not mask[center-20:center+21].all():continue
                v=p[center-16:center+17];v=v-v.mean();matches=[]
                for shift in sorted(range(-8,9),key=abs):
                    u=q[center-16+shift:center+17+shift];u=u-u.mean()
                    matches.append((float(np.dot(u,v)/(np.linalg.norm(u)*np.linalg.norm(v)+1e-12)),shift))
                score,shift=max(matches,key=lambda m:m[0]);errors.append(abs(shift)/scale);scores.append(score)
    return dict(samples=len(errors),maxError=max(errors,default=None),minimumCorrelation=min(scores,default=None))
reports=[]
for filename in ('generated-a.png','generated-b.png'):
    gen=Image.open(root/filename).convert('RGBA');base=np.array(ref.resize(gen.size,Image.Resampling.LANCZOS),dtype=float)
    new=np.array(gen,dtype=float)[:,:,:3];detail=new-blur(new,3.5,11)
    h,w=new.shape[:2];yy,xx=np.mgrid[:h,:w]
    distance=np.minimum.reduce([xx,yy,w-1-xx,h-1-yy]);weight=np.clip(distance/(8*w/meta['rect']['w']),0,1)
    tested=[];selected=None
    for gain in (1,.75,.5,.35,.25):
        result=base.copy();result[:,:,:3]=np.clip(base[:,:,:3]+detail*gain*weight[:,:,None],0,255)
        image=Image.fromarray(np.uint8(result+.5));down=image.resize(ref.size,Image.Resampling.LANCZOS)
        value=ssim(down);edge=edges(down);tested.append(dict(gain=gain,SSIM=value,edges=edge))
        if value>=.9 and edge['samples']>=30 and edge['maxError']<=1 and edge['minimumCorrelation']>=.7:
            selected=image;break
    density=min(w/meta['rect']['w'],h/meta['rect']['h'])
    report=dict(source=filename,size=list(gen.size),density=density,sha256=hashlib.sha256((root/filename).read_bytes()).hexdigest(),tested=tested,compositionAccepted=selected is not None and density>=4.5)
    if selected:
        output='detail-'+filename.removeprefix('generated-');selected.save(root/output);report['output']=output
        r=np.array(selected,dtype=int);border=np.concatenate([r[0]-base[0],r[-1]-base[-1],r[:,0]-base[:,0],r[:,-1]-base[:,-1]])
        report['boundaryMaxChannelDifference']=int(abs(border).max())
        report['alphaMaxDifference']=int(abs(r[:,:,3]-np.uint8(base[:,:,3]+.5).astype(int)).max())
    reports.append(report)
out=dict(status='候选',scope='Opaque-region SSIM, distributed strong structure gradient profiles relative to installed painting only. Original alpha retained;8px feather borders. ROM contact, fixed-enemy state exclusions, character contact and full stage seams still require evidence; not runtime acceptance.',reference=meta,reports=reports)
(root/'measurement.json').write_text(json.dumps(out,indent=2),encoding='utf8')
print(json.dumps([{k:v for k,v in r.items() if k!='tested'}|{'selected':r['tested'][-1]} for r in reports],indent=2))
