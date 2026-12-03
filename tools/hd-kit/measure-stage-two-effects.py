"""Independent reference landmarks; measure only, never mutate candidate art."""
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image

root=Path(sys.argv[1] if len(sys.argv)>1 else 'assets/candidates/stage-2-effects')
spec=json.loads((root/'gate-spec.json').read_text(encoding='utf-8'))
manifest=json.loads(Path('public/hdpack/actors/manifest.json').read_text(encoding='utf-8'))
measurements=[]
for asset in spec['assets']:
    code=int(asset['id'].split('-')[1],16)
    frame=next(f for p in manifest['pages'] for f in p['frames'] if f['code']==code and (p['kind']=='native' if code>=84 else p['kind']=='shared' and p.get('palette')==2))
    b=frame['nativeBounds']; im=np.array(Image.open(asset['image']).convert('RGBA'))
    visible=im[:,:,3]>=96; yy,xx=np.where(visible)
    x0,y0,x1,y1=int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)
    ref=np.array(Image.open(f'references/nes-super-c/docs/sprite_library/super_c_sprites/sprite_{code:02x}.png').convert('RGBA'))
    rm=(ref[:,:,:3].max(axis=2)>20)&(ref[:,:,3]>96)
    ry,rx=np.where(rm); rx0,ry0,rx1,ry1=rx.min(),ry.min(),rx.max()+1,ry.max()+1
    # Runtime crops and stretches to nativeBounds independently on both axes.
    # Normalize measured pixel landmarks to that exact transform before gate.
    nx=(np.arange(im.shape[1])-x0)/(x1-x0)*b['width']
    ny=(np.arange(im.shape[0])-y0)/(y1-y0)*b['height']
    rnx=(np.arange(ref.shape[1])-rx0)/(rx1-rx0)*b['width']
    rny=(np.arange(ref.shape[0])-ry0)/(ry1-ry0)*b['height']
    bands=[(0,.2),( .8,1)] if code>=84 else [(0,1)]
    if code>=85: bands += [(.2,.4),(.4,.6),(.6,.8)]
    anchors=[]; details=[]
    for lo,hi in bands:
        m=visible & (nx[None,:]>=lo*b['width']) & (nx[None,:]<hi*b['width'])
        r=rm & (rnx[None,:]>=lo*b['width']) & (rnx[None,:]<hi*b['width'])
        ay,ax=np.where(m); by,bx=np.where(r)
        if not len(ax) or not len(bx): continue
        actual=[float(nx[ax].mean()),float(ny[ay].mean())]
        expected=[float(rnx[bx].mean()),float(rny[by].mean())]
        anchors.append(dict(pixel=actual,native=[expected[0]+b['x'],expected[1]+b['y']],scale=1,origin=[b['x'],b['y']]))
        details.append(dict(band=[lo,hi],actual=actual,expected=expected,deviation=max(abs(actual[i]-expected[i]) for i in (0,1))))
    asset['anchors']=anchors
    measurements.append(dict(id=asset['id'],alphaCrop=[x0,y0,x1,y1],referenceAlphaCrop=[int(rx0),int(ry0),int(rx1),int(ry1)],landmarks=details))
(root/'gate-spec.json').write_text(json.dumps(spec,indent=2),encoding='utf-8')
Path('verification/hd-kit/stage-2-effects-landmarks'+('-round-2' if root.name=='round-2' else '')+'.json').write_text(json.dumps(dict(status='候选',method='Opaque-alpha centroid per left/right terminal and three spark bands against nonblack ROM reference, using exact independent XY runtime crop transform. Additional shape review required.',measurements=measurements),indent=2),encoding='utf-8')
print([(m['id'],round(max(d['deviation'] for d in m['landmarks']),3)) for m in measurements])
