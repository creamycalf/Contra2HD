"""Restore backdrop opacity only where the original export coverage proves observation."""
from pathlib import Path
from PIL import Image
import numpy as np,json,sys
stage=int(sys.argv[1]); root=Path(f'assets/candidates/rom-foreground/stage-{stage}')
layout=np.array(Image.open(f'output/whole-level-maps/stage-{stage}-native-layout.png').convert('RGBA'))
coverage=np.array(Image.open(f'output/whole-level-maps/physical-solo/stage-{stage}-coverage.png').convert('RGBA'))
for p in sorted(root.glob('screen-???.json')):
 m=json.loads(p.read_text(encoding='utf-8'));r=m['rect'];a=np.array(Image.open(m['original']).convert('RGBA'))
 c=coverage[r['y']:r['y']+r['h'],r['x']:r['x']+r['w']]
 observed=(c[:,:,3]>0)&((c[:,:,1]>c[:,:,0])|(c[:,:,0]>100))
 a[:,:,3][observed]=255
 Image.fromarray(a).save(m['original']);m['coverage']=float(np.mean(observed));m['coverageSource']=f'output/whole-level-maps/physical-solo/stage-{stage}-coverage.png'
 ys=np.arange(r['y'],r['y']+r['h']);ys=ys//240*256+ys%240
 if ys.min()<0 or ys.max()>=layout.shape[0] or r['x']+r['w']>layout.shape[1]:continue
 b=layout[ys,r['x']:r['x']+r['w']];v=a[:,:,3]>0
 agreement=float(np.mean(np.all(a[:,:,:3]==b[:,:,:3],axis=2)[v])) if v.any() else 0
 m['layoutAgreement']=agreement
 # Alpha=0 in observed.png also represents CHR palette index zero. Coverage, not alpha, distinguishes unknown space.
 p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(p.stem,round(agreement,4),round(m['coverage'],4))
