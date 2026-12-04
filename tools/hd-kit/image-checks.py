"""Image measurements for art-gate. No image mutation or upscaling."""
import json, math, sys, hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

def run(spec):
    path=Path(spec['image']); im=Image.open(path).convert('RGBA')
    if 'crop' in spec: im=im.crop(tuple(spec['crop']))
    a=np.array(im); opaque=a[:,:,3]>=96
    box=im.getchannel('A').point(lambda v:255 if v>=96 else 0).getbbox()
    checks={}
    def result(name, ok, **details): checks[name]=dict(status='pass' if ok else 'fail',**details)
    def pending(name, reason): checks[name]=dict(status='needs-evidence',reason=reason)
    bounds=spec.get('nativeSize')
    density=min((box[2]-box[0])/bounds[0],(box[3]-box[1])/bounds[1]) if box and bounds and min(bounds)>0 else None
    if spec.get('localDensity') is not None: density=min(density if density is not None else math.inf,spec['localDensity'])
    minimum=2 if spec.get('sceneLayer') in ('middle','far') else 4.5
    if density is None: pending('density','native display bounds missing')
    else: result('density',density>=minimum,value=density,minimum=minimum,alphaCrop=box)
    if 'nativeAspectTolerance' in spec:
        tolerance=spec['nativeAspectTolerance']
        if not isinstance(tolerance,(int,float)) or not math.isfinite(tolerance) or tolerance<0:
            raise ValueError('nativeAspectTolerance must be finite and nonnegative')
        if not box or not bounds or min(bounds)<=0: pending('shape','native bounds and alpha crop required')
        else:
            aspect=(box[2]-box[0])/(box[3]-box[1]); target=bounds[0]/bounds[1]
            deviation=abs(aspect/target-1)
            result('shape',deviation<=tolerance,aspect=aspect,nativeAspect=target,relativeError=deviation,maximum=tolerance)
    if spec.get('transparent'):
        border=np.concatenate([a[0,:,3],a[-1,:,3],a[:,0,3],a[:,-1,3]])
        result('alpha',box is not None and bool((a[:,:,3]==0).any()) and float((border>=96).mean())<=.01,
               opaqueBorderFraction=float((border>=96).mean()),scope='Transparent margin/empty image check; baked internal checkerboard requires visual review')
    else: result('alpha',box is not None,scope='Opaque asset allowed; no alpha-cleanliness claim')
    if spec.get('tileable'):
        rgb=a.astype(float)
        axes=spec.get('tilingAxes','xy')
        if not axes or any(axis not in 'xy' for axis in axes): raise ValueError('tilingAxes must be x, y or xy')
        edges=[]
        if 'x' in axes: edges.append(float(np.sqrt(np.mean((rgb[:,0]-rgb[:,-1])**2))))
        if 'y' in axes: edges.append(float(np.sqrt(np.mean((rgb[0]-rgb[-1])**2))))
        result('tiling',max(edges)<=spec.get('seamTolerance',12),edgeRms=edges,maximum=spec.get('seamTolerance',12))
    else: checks['tiling']=dict(status='not-applicable')
    if 'toneRange' in spec:
        rgb=a[:,:,:3][opaque].astype(float); lum=rgb @ np.array([.2126,.7152,.0722]) if len(rgb) else np.array([0])
        lo,hi=spec['toneRange']; value=float(np.mean(lum));result('tone',lo<=value<=hi,meanLuminance=value,range=[lo,hi])
    else: pending('tone','stage palette/brightness range has not been approved')
    if 'footMask' in spec:
        mask=np.array(Image.open(spec['footMask']).convert('RGBA'))[:,:,3]>=96
        if mask.shape!=opaque.shape: result('foot',False,reason='mask and image dimensions differ')
        else:
            columns=np.any(mask,axis=0); actual=np.any(opaque,axis=0)
            scale=spec.get('pixelsPerNative',6)
            if not isinstance(scale,(int,float)) or not math.isfinite(scale) or scale<=0: raise ValueError('pixelsPerNative must be positive')
            deltas=np.abs(np.argmax(mask[:,columns],axis=0)-np.argmax(opaque[:,columns],axis=0))/scale
            dev=float(deltas.max()) if len(deltas) else math.inf
            result('foot',bool(np.array_equal(columns,actual)) and dev<=1,deviationNative=dev)
    elif spec.get('requiresFoot'): pending('foot','independent collision mask and visible surface segmentation required')
    else: checks['foot']=dict(status='not-applicable')
    if spec.get('anchors'):
        errors=[]
        for anchor in spec['anchors']:
            # Compare independent measured image landmark with native metadata.
            if not all(k in anchor for k in ['pixel','native','scale','origin']): errors.append('incomplete anchor evidence');continue
            if not isinstance(anchor['scale'],(int,float)) or not math.isfinite(anchor['scale']) or anchor['scale']<=0:
                errors.append('invalid anchor scale');continue
            if not all(math.isfinite(v) for k in ['pixel','native','origin'] for v in anchor[k]):
                errors.append('invalid anchor coordinates');continue
            projected=[anchor['origin'][i]+anchor['pixel'][i]/anchor['scale'] for i in [0,1]]
            if max(abs(projected[i]-anchor['native'][i]) for i in [0,1])>1: errors.append('anchor deviates more than one native pixel')
        result('anchors',not errors,errors=errors)
    elif spec.get('requiresAnchors'): pending('anchors','measured foot/muzzle/anchor landmarks missing')
    else: checks['anchors']=dict(status='not-applicable')
    states=[c['status'] for c in checks.values()]
    return dict(id=spec.get('id',str(path)),image=str(path),sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
        status='fail' if 'fail' in states else 'needs-evidence' if 'needs-evidence' in states else 'pass',checks=checks)

config=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig')); output=Path(sys.argv[2]); output.mkdir(parents=True,exist_ok=True)
results=[]
for spec in config['assets']:
    try: results.append(run(spec))
    except Exception as e: results.append(dict(id=spec.get('id'),image=spec.get('image'),status='fail',error=str(e)))
(output/'image-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
# Contact sheet is for review; image data used above is never resized for measurement.
thumb=Image.new('RGB',(960,math.ceil(min(len(results),96)/4)*150),'#17212a');draw=ImageDraw.Draw(thumb)
for i,(spec,res) in enumerate(zip(config['assets'][:96],results[:96])):
    try:
        im=Image.open(spec['image']).convert('RGBA')
        if 'crop' in spec: im=im.crop(tuple(spec['crop']))
        im.thumbnail((230,115)); x=(i%4)*240;y=(i//4)*150;thumb.paste(im,(x,y),im)
        draw.text((x,y+116),str(res['id'])[:32],fill='white');draw.text((x,y+132),res['status'],fill='#ffbf70')
    except Exception: pass
thumb.save(output/'comparison.png')
