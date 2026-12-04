"""Independent CHR silhouette comparison, including internal support openings."""
from pathlib import Path
import json,sys
import numpy as np
from PIL import Image
root=Path(sys.argv[1] if len(sys.argv)>1 else 'assets/candidates/stage-1-supports')
provenance=json.loads((root/'provenance.json').read_text(encoding='utf8'))
ref=Image.open('output/stage-1-landmark-reference/first-tower-supports-known-native.png').convert('RGBA')
rm=np.array(ref)[:,:,3]>=96
ry,rx=np.where(rm);rbox=[int(rx.min()),int(ry.min()),int(rx.max()+1),int(ry.max()+1)]
w,h=rbox[2]-rbox[0],rbox[3]-rbox[1]
# Expected geometry is the independent ROM alpha crop, not generated art.
rm=rm[rbox[1]:rbox[3],rbox[0]:rbox[2]]
assets=[];measurements=[]
def foot_edges(a,box):
    rgb=a[:,:,:3].astype(float);visible=a[:,:,3]>=96
    gray=visible&(rgb.max(2)-rgb.min(2)<28)&(rgb.mean(2)>70)
    nx=(np.arange(a.shape[1])-box[0])/(box[2]-box[0])*w
    ny=(np.arange(a.shape[0])-box[1])/(box[3]-box[1])*h
    points=[]
    for lo,hi in [(8,16),(56,64),(72,80),(120,128)]:
        yy,xx=np.where(gray&(nx[None,:]>=lo)&(nx[None,:]<hi)&(ny[:,None]>=40)&(ny[:,None]<74))
        points.append(float(np.percentile(ny[yy],2)) if len(yy) else None)
    return points
expected_feet=foot_edges(np.array(ref),rbox)
def full_landmarks(a,box):
    rgb=a[:,:,:3].astype(float);visible=a[:,:,3]>=96
    nx=(np.arange(a.shape[1])-box[0])/(box[2]-box[0])*w;ny=(np.arange(a.shape[0])-box[1])/(box[3]-box[1])*h
    gray=visible&(rgb.max(2)-rgb.min(2)<28)&(rgb.mean(2)>70)
    red=visible&(rgb[:,:,0]-rgb[:,:,1]>15)&(rgb[:,:,0]-rgb[:,:,2]>15)
    points=[]
    for lo,hi in [(0,32),(40,70),(70,100),(104,140)]:
        yy,xx=np.where(gray&(nx[None,:]>=lo)&(nx[None,:]<hi)&(ny[:,None]>=63)&(ny[:,None]<69))
        points.append([float(nx[xx].mean()),66] if len(xx) else None)
    for lo,hi in [(26,46),(90,110)]:
        yy,xx=np.where(red&(nx[None,:]>=lo)&(nx[None,:]<hi)&(ny[:,None]>=20)&(ny[:,None]<36))
        points.append([float(nx[xx].mean()),float(ny[yy].mean())] if len(xx) else None)
    yy,xx=np.where(visible&(nx[None,:]>=136)&(nx[None,:]<143))
    points.append([139.5,float(np.percentile(ny[yy],2))] if len(xx) else None)
    points.append([139.5,float(np.percentile(ny[yy],98))] if len(xx) else None)
    return points
reference_full=full_landmarks(np.array(ref),rbox)
full='--full' in sys.argv
for e in provenance['assets']:
 im=np.array(Image.open(e['image']).convert('RGBA'));m=im[:,:,3]>=96;yy,xx=np.where(m);box=[int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)]
 sx=(box[2]-box[0])/w;sy=(box[3]-box[1])/h
 # Read original candidate alpha at mapped native cell centers. No image output resizing.
 cx=np.minimum(im.shape[1]-1,(box[0]+(np.arange(w)+.5)*sx).astype(int));cy=np.minimum(im.shape[0]-1,(box[1]+(np.arange(h)+.5)*sy).astype(int));actual=m[np.ix_(cy,cx)]
 anchors=[];errors=[]
 for x in range(w):
  a=np.where(actual[:,x])[0];r=np.where(rm[:,x])[0]
  if not len(a) or not len(r):continue
  for av,rv in [(a[0],r[0]),(a[-1],r[-1])]:
   error=abs(int(av)-int(rv));errors.append(error)
   anchors.append(dict(pixel=[x,int(av)],native=[x,int(rv)],origin=[0,0],scale=1))
 mismatch=int(np.count_nonzero(actual!=rm));iou=float(np.count_nonzero(actual&rm)/np.count_nonzero(actual|rm))
 # Nonzero CHR occupancy includes dark material gaps, so it is diagnostic
 # only. The four visible light-concrete top landmarks are independent of it.
 measured_feet=foot_edges(im,box);valid_anchors=[]
 for x,actual_y,expected_y in zip([12,60,76,124],measured_feet,expected_feet):
    if actual_y is not None and expected_y is not None:valid_anchors.append(dict(pixel=[x,actual_y],native=[x,expected_y],origin=[0,0],scale=1))
 measured_full=full_landmarks(im,box)
 if full:
    for actual_point,expected_point in zip(measured_full,reference_full):
        if actual_point is None or expected_point is None:valid_anchors=[];break
        valid_anchors.append(dict(pixel=actual_point,native=expected_point,origin=[0,0],scale=1))
 assets.append(dict(id=e['id'],image=e['image'],nativeSize=[w,h],nativeAspectTolerance=.1,transparent=True,toneRange=[40,190],requiresAnchors=True,**(dict(anchors=valid_anchors) if len(valid_anchors)==(12 if full else 4) else {})))
 measurements.append(dict(id=e['id'],alphaCrop=box,referenceCrop=rbox,origin=[2144+rbox[0],432+rbox[1]],nativeSize=[w,h],maxColumnContourErrorDiagnostic=max(errors),mismatchedNativeCellsDiagnostic=mismatch,intersectionOverUnionDiagnostic=iou,feetTopNative=measured_feet,referenceFeetTopNative=expected_feet,fullLandmarks=measured_full,referenceFullLandmarks=reference_full,scope='Raw CHR occupancy is diagnostic only, not a solid-object silhouette. Gate uses declared material landmarks, never collision inference. Four concrete top edges plus optional full footX/red-cross-centroid/base2..98percentile checks in fixed native windows; RGB thresholds only label art materials.'))
(root/('full-gate-spec.json' if full else 'gate-spec.json')).write_text(json.dumps(dict(assets=assets),indent=2),encoding='utf8')
suffix=('-round-2' if root.name=='round-2' else '')+('-full' if full else '')
Path(f'verification/hd-kit/stage-1-supports-landmarks{suffix}.json').write_text(json.dumps(dict(status='候选',measurements=measurements),indent=2),encoding='utf8')
print([(m['id'],m['feetTopNative'],m['referenceFeetTopNative']) for m in measurements])
