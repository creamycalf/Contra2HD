"""Restore backdrop opacity only where the original export coverage proves observation."""
from pathlib import Path
from PIL import Image
import numpy as np,json,sys
stage=int(sys.argv[1]); root=Path(f'assets/candidates/rom-foreground/stage-{stage}')
coverage=np.array(Image.open(f'output/whole-level-maps/physical-solo/stage-{stage}-coverage.png').convert('RGBA'))
for p in sorted(root.glob('screen-???.json')):
 m=json.loads(p.read_text(encoding='utf-8'));r=m['rect'];a=np.array(Image.open(m['original']).convert('RGBA'))
 c=np.zeros(a.shape,dtype='uint8');cw=min(r['w'],max(0,coverage.shape[1]-r['x']));ch=min(r['h'],max(0,coverage.shape[0]-r['y']))
 if cw and ch:c[:ch,:cw]=coverage[r['y']:r['y']+ch,r['x']:r['x']+cw]
 observed=(c[:,:,3]>0)&((c[:,:,1]>c[:,:,0])|(c[:,:,0]>100))
 a[:,:,3][observed]=255
 Image.fromarray(a).save(m['original']);m['coverage']=float(np.mean(observed));m['coverageSource']=f'output/whole-level-maps/physical-solo/stage-{stage}-coverage.png'
 # Alpha=0 in observed.png also represents CHR palette index zero. Coverage, not alpha, distinguishes unknown space.
 p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(p.stem,round(m['coverage'],4))
