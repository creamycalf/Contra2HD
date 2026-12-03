"""Enumerate every image binding reachable through installed manifest JSONs."""
import json, math
from pathlib import Path
from PIL import Image
assets=[]; manifests=[]; visited=set()
def read_manifest(p):
    p=Path(p)
    if str(p) in visited: return
    visited.add(str(p)); manifests.append(str(p))
    visit(json.loads(p.read_text(encoding='utf-8')),str(p),'$')
def image_path(image):
    return 'public'+image if image.startswith('/hdpack/') else image.lstrip('/')
def visit(obj, owner, loc):
    if isinstance(obj,str) and obj.startswith('/hdpack/') and obj.endswith('.json'):
        read_manifest(image_path(obj))
    elif isinstance(obj,list):
        for i,v in enumerate(obj): visit(v,owner,f'{loc}[{i}]')
    elif isinstance(obj,dict):
        if isinstance(obj.get('image'),str) and obj['image'].startswith('/hdpack/'):
            p=image_path(obj['image']); identity=f'{owner}:{loc}'
            if 'registration' in obj:
                reg=obj['registration'];assets.append(dict(id=obj.get('id',identity),image=p,nativeSize=[reg['w'],reg['h']],mesh=obj.get('mesh'),requiresFoot=True))
            elif obj.get('frames') and 'columns' in obj and 'rows' in obj and all('nativeBounds' in f and 'cell' in f for f in obj['frames']):
                im=Image.open(p);cw=im.width/obj['columns'];ch=im.height/obj['rows']
                for f in obj['frames']:
                    x=math.floor(f['cell']%obj['columns']*cw+.5);y=math.floor(f['cell']//obj['columns']*ch+.5);b=f['nativeBounds']
                    assets.append(dict(id=f'{identity}/code{f["code"]}/cell{f["cell"]}',image=p,crop=[x,y,x+math.floor(cw),y+math.floor(ch)],nativeSize=[b['width'],b['height']],transparent=True,requiresAnchors=True))
            else:
                spec=dict(id=identity,image=p)
                if 'tiles' in obj and 'columns' in obj and 'rows' in obj: spec['nativeSize']=[obj['columns']*8,obj['rows']*8]
                if 'view' in obj and 'stage' in obj: spec['nativeSize']=[256,240]
                assets.append(spec)
        for k,v in obj.items(): visit(v,owner,f'{loc}.{k}')
for p in sorted(Path('public/hdpack').rglob('manifest.json')):
    read_manifest(p)
root=Path('output/art-gate/installed');root.mkdir(parents=True,exist_ok=True)
(root/'inventory.json').write_text(json.dumps(dict(manifests=manifests,assets=assets),ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(dict(manifests=len(manifests),bindings=len(assets),images=len(set(a['image'] for a in assets)))))
