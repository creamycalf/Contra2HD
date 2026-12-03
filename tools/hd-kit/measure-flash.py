"""Measure generated flash core against the original ROM sprite origin."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
assets=[]; measures=[]
for i in range(1,5):
    path=f'public/hdpack/candidates/flash/flash-{i}.png'
    im=Image.open(path).convert('RGBA');a=np.array(im);mask=a[:,:,3]>=96
    yy,xx=np.where(mask);box=[int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)]
    rgb=a[:,:,:3].astype(float);lum=rgb@np.array([.2126,.7152,.0722])
    core=mask&(lum>=245);cy,cx=np.where(core)
    point=[float(cx.mean()-box[0]),float(cy.mean()-box[1])]
    scale=min((box[2]-box[0])/32,(box[3]-box[1])/30)
    measures.append(dict(id=f'flash-{i}',size=list(im.size),alphaCrop=box,corePixel=point,scale=scale,meanLuminance=float(lum[mask].mean()),projected=[-16+point[0]/scale,-14+point[1]/scale]))
    assets.append(dict(id=f'flash-{i}',image=path,nativeSize=[32,30],transparent=True,toneRange=[120,255],requiresAnchors=True,anchors=[dict(pixel=point,native=[0,0],scale=scale,origin=[-16,-14])]))
Path('public/hdpack/candidates/flash/art-gate.json').write_text(json.dumps(dict(assets=assets),indent=2),encoding='utf-8')
Path('verification/hd-kit/flash-measurements.json').write_text(json.dumps(dict(status='候选',reference='ROM catalog sprite-0f rotational centre at native origin; fixed existing nativeBounds [-16,-14,32,30]',tone='Candidate warm impact range 120..255, visual reference existing effect atlas',measurements=measures),indent=2),encoding='utf-8')
print(json.dumps(measures))
