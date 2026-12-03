"""Prepare only four existing player bindings; preserve generated source bytes."""
import copy
import hashlib
import json
import math
from pathlib import Path
from PIL import Image

root = Path('output/production-8/prone')
root.mkdir(parents=True, exist_ok=True)
original = Path('public/hdpack/actors/manifest.json').read_bytes()
manifest = json.loads(original)
source = Path('output/production-7/prone/prone-four-v2.png')
image = Image.open(source).convert('RGBA')
records = []
pages = []
for player in range(2):
    frames = []
    for page in manifest['pages']:
        if page['kind'] != 'player' or page['player'] != player:
            continue
        for frame in list(page['frames']):
            if frame['code'] not in (22, 23):
                continue
            page['frames'].remove(frame)
            replacement = copy.deepcopy(frame)
            replacement['cell'] = player * 2 + frame['code'] - 22
            frames.append(replacement)
            cw, ch = image.width / 2, image.height / 2
            cell = replacement['cell']
            x, y = math.floor(cell % 2 * cw + .5), math.floor(cell // 2 * ch + .5)
            crop = image.crop((x, y, x + math.floor(cw), y + math.floor(ch)))
            box = crop.getchannel('A').point(lambda a: 255 if a >= 96 else 0).getbbox()
            assert box
            density = min((box[2]-box[0])/frame['nativeBounds']['width'], (box[3]-box[1])/frame['nativeBounds']['height'])
            assert density >= 6, (player, frame['code'], density)
            records.append(dict(player=player, code=frame['code'], cell=cell, alphaCrop=box, minimumDensity=density))
    assert len(frames) == 2
    pages.append(dict(kind='player', player=player, image='/output/production-7/prone/prone-four-v2.png', columns=2, rows=2, frames=frames))
manifest['pages'].extend(pages)
def identities(m):
    return {(p['kind'], p.get('player'), p.get('palette'), f['code'], json.dumps(f.get('chrPattern'))): {k:v for k,v in f.items() if k != 'cell'} for p in m['pages'] for f in p['frames']}
assert identities(json.loads(original)) == identities(manifest)
(root/'manifest-before.json').write_bytes(original) if not (root/'manifest-before.json').exists() else None
(root/'candidate.json').write_text(json.dumps(manifest, indent=2)+'\n', encoding='utf-8')
report = dict(status='DENSITY-PASS-CANDIDATE-NOT-INSTALLED', sourceSha256=hashlib.sha256(source.read_bytes()).hexdigest(), manifestBeforeSha256=hashlib.sha256(original).hexdigest(), sourcePixels=image.size, metadataPreserved=True, frames=records, scope='Four declared alpha crops only; actual visibility, silhouette and gameplay acceptance require runtime review. No resampling.')
(root/'preparation.json').write_text(json.dumps(report, indent=2)+'\n', encoding='utf-8')
print(json.dumps(report, indent=2))
