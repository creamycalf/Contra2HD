from PIL import Image
import numpy as np,json
from pathlib import Path
root=Path('assets/candidates/stage-1-slope-local')
new=np.array(Image.open(root/'redraw-small.png').convert('RGBA')).astype(float)/255
old=np.array(Image.open(root/'base.png').convert('RGBA')).astype(float)/255
h,w=new.shape[:2];registration=json.loads(Path('public/hdpack/candidates/alignment/manifest.json').read_text())['registration']
x=(np.arange(w)+.5)/w*160+1920;y=(np.arange(h)+.5)/h*registration['h']+registration['y']
depth=y[:,None]+.5*x[None,:]-1560
weight=np.clip((16-depth)/8,0,1)*np.clip((x[None,:]-1920)/8,0,1)*np.clip((2080-x[None,:])/8,0,1)
# Above the contact retain the installed building; elsewhere the ROM-guided
# narrow repair owns the exposed sky. Below the contact blend only material.
weight=np.where(depth<0,0,weight)
background=old.copy()
# Identify tall opaque columns above the contact, not the ragged ramp alpha.
# Only continuous runs at least12 native pixels wide can protect buildings.
probe=(depth>=-40)&(depth<=-20)
coverage=((old[:,:,3]>.95)&probe).sum(0)/np.maximum(1,probe.sum(0))
solid=coverage>.85
protected=np.zeros(w,dtype=bool)
starts=np.flatnonzero(np.diff(np.r_[False,solid,False].astype(int))==1)
ends=np.flatnonzero(np.diff(np.r_[False,solid,False].astype(int))==-1)
for left,right in zip(starts,ends):
    if (right-left)*160/w>=12:
        protected[max(0,left-int(w/160)):min(w,right+int(w/160))]=True
# Feather on the sky side of the protected footprint; never erase its columns.
distance=np.full(w,w,dtype=float)
for col in np.flatnonzero(protected):
    distance=np.minimum(distance,abs(np.arange(w)-col))
clear=(depth<0)&(depth>=-16)
sky_weight=np.clip(distance/(4*w/160),0,1)[None,:]
edge=np.minimum(np.clip((x-1920)/4,0,1),np.clip((2080-x)/4,0,1))[None,:]
background[:,:,3]*=1-clear*edge*sky_weight
alpha=weight*new[:,:,3]+(1-weight)*background[:,:,3]
rgb=weight[:,:,None]*new[:,:,:3]*new[:,:,3,None]+(1-weight[:,:,None])*background[:,:,:3]*background[:,:,3,None]
rgb=np.divide(rgb,alpha[:,:,None],out=np.zeros_like(rgb),where=alpha[:,:,None]>0)
out=np.concatenate([rgb,alpha[:,:,None]],2)
Image.fromarray(np.uint8(np.clip(out*255+.5,0,255))).save(root/'blended.png')
Image.fromarray(np.uint8(np.clip(out*255+.5,0,255))).save('public/hdpack/candidates/alignment/slope-blended.png')
path=Path('public/hdpack/candidates/alignment/manifest.json');spec=json.loads(path.read_text());spec['image']='/hdpack/candidates/alignment/slope-blended.png';spec['composite']='Original building above contact; generated ramp below;8px lower and end feather. Candidate visual review required.';path.write_text(json.dumps(spec,indent=2),encoding='utf8')
print('Saved single-source composite',w,h)
report=dict(status='候选',protectedColumns=int(protected.sum()),protectedBuildingAlphaLoss=float(np.maximum(old[:,:,3]-out[:,:,3],0)[(depth<0)&protected[None,:]].max(initial=0)),clearanceFeatherNativePixels=4,scope='Tall opaque building columns20..40px above the contact retained; ramp sky clearance feathered outside. Contact fit remains the independent350-column measurement; whole-stage acceptance pending.')
Path('verification/hd-kit/stage-1-slope-seam.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps(report,indent=2))

