from pathlib import Path
from PIL import Image,ImageChops,ImageFilter
import json,shutil,numpy as np
r=Path('assets/candidates/stage3-audit26-reference');p=Path('assets/candidates/rom-foreground/stage-3');wm=Image.new('L',(5200,430));rects={}
for n in range(9,14):
 m=json.loads((p/f'screen-{n:03}.json').read_text(encoding='utf-8-sig'));q=m['rect'].copy();q['x']-=1;rects[n]=q;mask=Image.open(p/f'screen-{n:03}-water-native-mask.png').convert('L');box=(q['x'],q['y'],q['x']+240,q['y']+224);wm.paste(ImageChops.lighter(wm.crop(box),mask),box[:2])
a=np.asarray(wm);columns=np.any(a>0,axis=0);runs=[];start=None
for x,on in enumerate(np.append(columns,False)):
 if on and start is None:start=x
 if not on and start is not None:runs.append((start,x));start=None
surface=Image.open(r/'water-surface-source.png').convert('RGBA');water=Image.new('RGBA',(26000,2150))
for left,right in runs:
 ys=np.where(a[:,left:right]>0)[0];top=int(ys.min());bottom=int(ys.max())+1;tile=surface.resize(((right-left)*5,(bottom-top)*5),Image.Resampling.LANCZOS);mask=wm.crop((left,top,right,bottom)).resize(tile.size,Image.Resampling.LANCZOS);tile.putalpha(mask);water.alpha_composite(tile,(left*5,top*5))
for n,q in rects.items():
 num=f'{n:03}';src=f'{n-8:03}';box=(q['x']*5,q['y']*5,(q['x']+240)*5,(q['y']+224)*5);bg=Image.open(r/f'{src}-background.png').convert('RGBA');bg.alpha_composite(water.crop(box));bg.save(r/f'{num}-background.png');shutil.copy2(r/f'{src}-foliage.png',r/f'{num}-foliage.png');mask=Image.open(p/f'screen-{num}-water-native-mask.png').convert('L').resize((1200,1120),Image.Resampling.LANCZOS);mask.save(r/f'{num}-water-mask.png')
 if not (r/f'{num}-near.png').exists():continue
 near=Image.open(r/f'{num}-near.png').convert('RGBA');land=ImageChops.invert(mask);near.putalpha(ImageChops.multiply(near.getchannel('A'),land));floor=Image.open(r/'000-near.png').convert('RGBA');floor.putalpha(ImageChops.multiply(floor.getchannel('A'),land));floor.alpha_composite(near);floor.save(r/f'{num}-near.png');full=bg.copy();full.alpha_composite(floor);full.alpha_composite(Image.open(r/f'{num}-foliage.png'));full.save(r/f'{num}-full.png');full.resize((600,560)).save(r/f'{num}-thumb.png');full.crop((880,0,1200,1120)).save(r/f'{num}-right64-input.png');print(num,'composed; original water bounds preserved')
print('water pools',runs)
