"""Mirror NativeHdRenderer's alpha>=96 runtime crop; no asset mutations."""
import hashlib
import json
import math
import sys
from pathlib import Path
from PIL import Image

root = Path(sys.argv[1] if len(sys.argv) > 1 else 'output/production-7/resolution')
root.mkdir(parents=True, exist_ok=True)
manifest_path = Path('public/hdpack/actors/manifest.json')
manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
cache = {}
frames = []
for page_index, page in enumerate(manifest['pages']):
    path = Path('public' + page['image'])
    if path not in cache:
        data = path.read_bytes()
        cache[path] = (Image.open(path).convert('RGBA'), hashlib.sha256(data).hexdigest())
    image, sha = cache[path]
    cw, ch = image.width / page['columns'], image.height / page['rows']
    for frame in page['frames']:
        ox = math.floor(frame['cell'] % page['columns'] * cw + .5)
        oy = math.floor(frame['cell'] // page['columns'] * ch + .5)
        cell = image.crop((ox, oy, ox + math.floor(cw), oy + math.floor(ch)))
        box = cell.getchannel('A').point(lambda a: 255 if a >= 96 else 0).getbbox()
        bounds = frame['nativeBounds']
        w, h = (box[2] - box[0], box[3] - box[1]) if box else (0, 0)
        density = min(w / bounds['width'], h / bounds['height'])
        frames.append(dict(page=page_index, kind=page['kind'], player=page.get('player'), palette=page.get('palette'),
                           code=frame['code'], cell=frame['cell'], image=page['image'], sha256=sha,
                           imagePixels=[image.width, image.height], alphaCrop=box, cropPixels=[w, h],
                           nativeBounds=bounds, minimumDensity=density, meets1080=density >= 4.5,
                           meets1440=density >= 6, meets2160=density >= 9,
                           runtimeLaserOverride=page['kind'] == 'shared' and page.get('palette') == 2 and
                           bool(frame.get('chrPattern')) and 21 <= frame['code'] <= 24))
groups = {}
for f in frames:
    key = f['kind'] + (str(f['player'] + 1) if f['kind'] == 'player' else '')
    g = groups.setdefault(key, dict(frames=0, below1080=0, below1440=0, empty=0, minimum=None))
    g['frames'] += 1
    g['below1080'] += not f['meets1080']
    g['below1440'] += not f['meets1440']
    g['empty'] += f['alphaCrop'] is None
    g['minimum'] = min(g['minimum'] if g['minimum'] is not None else math.inf, f['minimumDensity'])
report = dict(scope='All declared actor atlas bindings, not observed action coverage. Mirrors runtime cell rounding and alpha>=96 crop. Uses effective crop pixels per native bounds; not total atlas size. Does not certify alpha quality, silhouette, image-generation provenance, genuine source detail or art acceptance. Analytic laser override is separately marked and its runtime resolution is not certified by atlas measurements.',
              manifestSha256=hashlib.sha256(manifest_path.read_bytes()).hexdigest(), images=len(cache), groups=groups, frames=frames)
(root / 'actor-density.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(dict(images=len(cache), groups=groups), ensure_ascii=False, indent=2))
