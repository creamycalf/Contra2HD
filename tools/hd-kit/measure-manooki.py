"""Compare silhouette landmarks to the independent ROM sprite; no art mutation."""
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(sys.argv[1] if len(sys.argv)>1 else 'assets/candidates/stage-7-manooki')
provenance=json.loads((root/'provenance.json').read_text(encoding='utf-8'))
assets=[];measurements=[]
for entry in provenance['assets']:
    im=np.array(Image.open(entry['image']).convert('RGBA'));mask=im[:,:,3]>=96
    ref=np.array(Image.open(entry['reference']).convert('RGBA'));rm=(ref[:,:,:3].max(axis=2)>20)&(ref[:,:,3]>=96)
    def bands(m):
        yy,xx=np.where(m);box=[int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)]
        nx=(xx-box[0])/(box[2]-box[0])*31
        ny=(yy-box[1])/(box[3]-box[1])*64
        rows=[]
        for y in range(0,64,8):
            xs=nx[(ny>=y)&(ny<y+8)]
            rows.append([float(xs.min()),float(xs.max())] if len(xs) else None)
        return box,rows
    box,actual=bands(mask);rbox,expected=bands(rm)
    anchors=[];details=[]
    for index,(a,e) in enumerate(zip(actual,expected)):
        if a is None or e is None: raise ValueError('Missing silhouette band')
        for side in (0,1):anchors.append(dict(pixel=[a[side],index*8+4],native=[e[side]-16,index*8+4-31],origin=[-16,-31],scale=1))
        details.append(dict(y=[index*8,index*8+8],actual=a,expected=e,deviation=max(abs(a[i]-e[i]) for i in (0,1))))
    assets.append(dict(id=entry['id'],image=entry['image'],nativeSize=[31,64],nativeAspectTolerance=.1,transparent=True,toneRange=[40,190],requiresAnchors=True,anchors=anchors))
    measurements.append(dict(id=entry['id'],alphaCrop=box,referenceCrop=rbox,bands=details))
(root/'gate-spec.json').write_text(json.dumps(dict(assets=assets),indent=2),encoding='utf-8')
suffix='-round-2' if root.name=='round-2' else ''
Path(f'verification/hd-kit/stage-7-manooki-landmarks{suffix}.json').write_text(json.dumps(dict(status='候选',method='Independent nonblack ROM silhouette: left/right extrema in eight8-native-pixel bands after exact runtime alpha-crop transform; no rescaling of stored image. Internal holes/teeth still require visual inspection.',measurements=measurements),indent=2),encoding='utf-8')
print([(m['id'],round(max(b['deviation'] for b in m['bands']),3)) for m in measurements])
