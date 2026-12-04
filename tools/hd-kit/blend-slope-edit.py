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
clear=(depth<0)&(depth>=-16)&((x[None,:]<2000)|(x[None,:]>=2068))
edge=np.minimum(np.clip((x-1920)/4,0,1),np.clip((2080-x)/4,0,1))[None,:]
background[:,:,3]*=1-clear*edge
alpha=weight*new[:,:,3]+(1-weight)*background[:,:,3]
rgb=weight[:,:,None]*new[:,:,:3]*new[:,:,3,None]+(1-weight[:,:,None])*background[:,:,:3]*background[:,:,3,None]
rgb=np.divide(rgb,alpha[:,:,None],out=np.zeros_like(rgb),where=alpha[:,:,None]>0)
out=np.concatenate([rgb,alpha[:,:,None]],2)
Image.fromarray(np.uint8(np.clip(out*255+.5,0,255))).save(root/'blended.png')
Image.fromarray(np.uint8(np.clip(out*255+.5,0,255))).save('public/hdpack/candidates/alignment/slope-blended.png')
path=Path('public/hdpack/candidates/alignment/manifest.json');spec=json.loads(path.read_text());spec['image']='/hdpack/candidates/alignment/slope-blended.png';spec['composite']='Original building above contact; generated ramp below;8px lower and end feather. Candidate visual review required.';path.write_text(json.dumps(spec,indent=2),encoding='utf8')
print('Saved single-source composite',w,h)

