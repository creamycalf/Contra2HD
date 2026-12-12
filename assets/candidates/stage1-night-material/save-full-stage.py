from pathlib import Path
from PIL import Image
import json,shutil,sys
r=Path('assets/candidates/stage1-night-material/full-stage');r.mkdir(parents=True,exist_ok=True)
if len(sys.argv)>2:
 n=int(sys.argv[1]);src=Path(sys.argv[2]);im=Image.open(src).convert('RGB');density=min(im.width/240,im.height/224)
 if density<4.5:raise ValueError(f'Insufficient source density {density}')
 shutil.copy2(src,r/f'{n:03}-source.png');im.resize((1200,1120),Image.Resampling.LANCZOS).save(r/f'{n:03}-full.png');im.resize((600,560)).save(r/f'{n:03}-thumb.jpg');im.crop((im.width-round(im.width*64/240),0,im.width,im.height)).save(r/f'{n:03}-right64.png');(r/f'{n:03}-provenance.json').write_text(json.dumps({'screen':n,'source':str(src),'density':density,'tool':'built-in imagegen'},indent=2),encoding='utf-8');print(n,density)
