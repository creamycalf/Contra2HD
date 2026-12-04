from PIL import Image
import numpy as np,json,sys
from pathlib import Path
root=Path(sys.argv[1]);ref=Image.open(root/'reference.png').convert('RGB');gen=Image.open(root/'generated.png').convert('RGB');meta=json.loads((root/'reference.json').read_text(encoding='utf8'));scale=meta['referenceScale']
def blur(a,sigma=1.5,radius=5):
    kernel=np.exp(-np.arange(-radius,radius+1,dtype=float)**2/(2*sigma*sigma));kernel/=kernel.sum()
    for axis in [0,1]:
        pads=[(0,0)]*a.ndim;pads[axis]=(radius,radius);p=np.pad(a,pads,mode='reflect');out=np.zeros_like(a,dtype=float)
        for i,k in enumerate(kernel):
            slices=[slice(None)]*a.ndim;slices[axis]=slice(i,i+a.shape[axis]);out+=p[tuple(slices)]*k
        a=out
    return a
def ssim(a,b):
    a=a.astype(float)/255;b=b.astype(float)/255;u=blur(a);v=blur(b)
    va=blur(a*a)-u*u;vb=blur(b*b)-v*v;cov=blur(a*b)-u*v
    values=((2*u*v+.01**2)*(2*cov+.03**2))/((u*u+v*v+.01**2)*(va+vb+.03**2))
    return float(values[5:-5,5:-5].mean())
def edge_displacement(reference,candidate):
    a=np.array(reference,dtype=float).mean(2);b=np.array(candidate,dtype=float).mean(2)
    gradients=[np.gradient(a,axis=0),np.gradient(a,axis=1)];other=[np.gradient(b,axis=0),np.gradient(b,axis=1)]
    samples=[]
    for x in range(340,550,4):
        for lo,hi in [(178,203),(290,400)]:samples.append((0,x,int(np.argmax(abs(gradients[0][lo:hi,x]))+lo)))
    for y in range(420,550,4):samples.append((1,y,int(np.argmax(abs(gradients[1][y,270:310]))+270)))
    errors=[];correlations=[]
    for axis,fixed,center in samples:
        p=gradients[axis][:,fixed] if axis==0 else gradients[axis][fixed,:];q=other[axis][:,fixed] if axis==0 else other[axis][fixed,:]
        v=p[center-16:center+17];v=v-v.mean();scores=[]
        for shift in sorted(range(-8,9),key=abs):
            u=q[center-16+shift:center+17+shift];u=u-u.mean();score=float(np.dot(u,v)/(np.linalg.norm(u)*np.linalg.norm(v)+1e-12));scores.append((score,shift))
        score,shift=max(scores,key=lambda s:s[0]);errors.append(abs(shift)/scale);correlations.append(score)
    return dict(maxError=max(errors),minimumCorrelation=min(correlations),samples=len(samples),method='33px signed-gradient profile NCC, fixed reference features, +/-8px search. Concrete top/broken lip/left wall; profile matching avoids jumping between nearby cracks.')
small=gen.resize(ref.size,Image.Resampling.LANCZOS);raw=ssim(np.array(ref),np.array(small));raw_edges=edge_displacement(ref,small)
report=dict(status='候选',sourceSize=list(gen.size),referenceSize=list(ref.size),nativeRect=meta['rect'],density=min(gen.width/meta['rect']['w'],gen.height/meta['rect']['h']),rawSSIM=raw,SSIMMethod='RGB channel mean,11x11 Gaussian sigma1.5, data range255, cropped5px border',rawEdges=raw_edges)
# Restore the installed painting's low-frequency composition while retaining
# actual model-generated high-frequency detail, rather than sharpening a copy.
base=np.array(ref.resize(gen.size,Image.Resampling.LANCZOS),dtype=float);new=np.array(gen,dtype=float);detail=new-blur(new,3.5,11)
tested=[];selected=None
for gain in [1,.75,.5,.35,.25]:
    candidate=np.uint8(np.clip(base+detail*gain,0,255));image=Image.fromarray(candidate);down=image.resize(ref.size,Image.Resampling.LANCZOS);value=ssim(np.array(ref),np.array(down));edge=edge_displacement(ref,down);error=edge['maxError'];tested.append(dict(detailGain=gain,SSIM=value,edges=edge))
    if value>=.90 and error<=1 and edge['minimumCorrelation']>=.7:selected=(image,gain,value,error);break
report['automaticCorrection']=tested
if selected:
    image,gain,value,error=selected;image.save(root/'refined.png');report.update(acceptedComposition=True,detailGain=gain,correctedSSIM=value,correctedTopEdgeMaxError=error)
    yy,xx=np.mgrid[:gen.height,:gen.width];distance=np.minimum.reduce([xx,yy,gen.width-1-xx,gen.height-1-yy]);weight=np.clip(distance/(8*gen.width/meta['rect']['w']),0,1)
    feather=Image.fromarray(np.uint8(np.clip(base*(1-weight[:,:,None])+np.array(image)*weight[:,:,None],0,255)));feather.save(root/'blended.png');report['featheredSSIM']=ssim(np.array(ref),np.array(feather.resize(ref.size,Image.Resampling.LANCZOS)))
else:report['acceptedComposition']=False
report['scope']='Composition and139 fixed concrete top/broken lip/left edge gradient profiles relative to the installed painting; ROM collision alignment remains separate.'
(root/'measurement.json').write_text(json.dumps(report,indent=2),encoding='utf8');print(json.dumps(report,indent=2))
