from pathlib import Path
from PIL import Image
import sys,json,shutil
r=Path('assets/candidates/stage1-night-material/seams');n=int(sys.argv[1]);src=Path(sys.argv[2]);spec=next(s for s in json.loads((r/'spec.json').read_text()) if s['id']==n);im=Image.open(src).convert('RGB');density=min(im.width/spec['w'],im.height/spec['h']);assert density>=spec.get("minimumDensity",4.5),(n,density);shutil.copy2(src,r/f'{n:03}-source.png');im.resize((spec['w']*5,spec['h']*5),Image.Resampling.LANCZOS).save(r/f'{n:03}-repair.png');print(n,density)
