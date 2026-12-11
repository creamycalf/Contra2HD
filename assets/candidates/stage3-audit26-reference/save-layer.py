from pathlib import Path
from PIL import Image
import sys,shutil,json
root=Path('assets/candidates/stage3-audit26-reference');n=sys.argv[1];layer=sys.argv[2];src=Path(sys.argv[3]);shutil.copy2(src,root/f'{n}-{layer}-source.png');im=Image.open(src).convert('RGBA');im.resize((1200,1120),Image.Resampling.LANCZOS).save(root/f'{n}-{layer}.png');print(n,layer,im.size)
if all((root/f'{n}-{l}.png').exists() for l in ['background','near','foliage']):
 full=Image.open(root/f'{n}-background.png').convert('RGBA');full.alpha_composite(Image.open(root/f'{n}-near.png'));full.alpha_composite(Image.open(root/f'{n}-foliage.png'));full.save(root/f'{n}-full.png');full.resize((600,560)).save(root/f'{n}-thumb.png');full.crop((880,0,1200,1120)).save(root/f'{n}-right64-input.png')
