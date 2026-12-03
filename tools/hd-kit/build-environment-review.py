"""Review sheets only; source assets and full-size captures remain unchanged."""
import json,sys
from pathlib import Path
from PIL import Image,ImageDraw

stage=int(sys.argv[1]); root=Path(sys.argv[2] if len(sys.argv)>2 else f'output/stage-{stage}-environment')
report=json.loads(Path(f'verification/hd-kit/stage-{stage}-environment.json').read_text(encoding='utf-8'))
for route in report['reports']:
    mode=route['mode']; samples=route['samples']; sheet=Image.new('RGB',(1024,len(samples)*510),'#17212a');d=ImageDraw.Draw(sheet)
    for row,s in enumerate(samples):
        y=row*510
        for col,kind in enumerate(['native','hd']):
            p=root/f"{mode}-{s['frame']}-{kind}.png"
            im=Image.open(p).convert('RGB');im.thumbnail((512,480));sheet.paste(im,(col*512,y+24))
            d.text((col*512+8,y+5),f"{mode} / frame {s['frame']} / {kind}",fill='white')
    sheet.save(root/f'{mode}-review.png')
    print(root/f'{mode}-review.png')
