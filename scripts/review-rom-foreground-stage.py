"""Offline per-stage contact sheet, world thumbnail and three-way comparisons."""
from pathlib import Path
from PIL import Image,ImageDraw
import json,sys
stage=int(sys.argv[1]);root=Path(f'assets/candidates/rom-foreground/stage-{stage}');items=[json.loads(p.read_text(encoding='utf-8')) for p in sorted(root.glob('screen-???.json'))];done=[m for m in items if m.get('selected')]
sheet=Image.new('RGB',(960,((len(done)+3)//4)*248),(12,18,26));d=ImageDraw.Draw(sheet)
for i,m in enumerate(done):
 x=i%4*240;y=i//4*248;im=Image.open(m['selected']).convert('RGB').resize((240,224),Image.Resampling.LANCZOS);sheet.paste(im,(x,y+24));d.text((x+5,y+6),m['id'],fill='white')
sheet.save(root/'contact-sheet.png')
for m in done:
 canvas=Image.new('RGB',(1080,360),(15,20,30));draw=ImageDraw.Draw(canvas)
 for k,(label,impath) in enumerate([('ROM',m['original']),('CURRENT',m['current']),('NEW CANDIDATE',m['selected'])]):
  canvas.paste(Image.open(impath).convert('RGB').resize((360,336),Image.Resampling.LANCZOS),(k*360,24));draw.text((k*360+8,6),label,fill='white')
 canvas.save(root/f"{m['id']}-comparison.png")
if done:
 x0=min(m['rect']['x'] for m in done);y0=min(m['rect']['y'] for m in done);x1=max(m['rect']['x']+m['rect']['w'] for m in done);y1=max(m['rect']['y']+m['rect']['h'] for m in done)
 world=Image.new('RGBA',((x1-x0)*2,(y1-y0)*2))
 for m in reversed(done):
  r=m['rect'];im=Image.open(m['selected']).convert('RGBA').resize((r['w']*2,r['h']*2),Image.Resampling.LANCZOS);world.alpha_composite(im,((r['x']-x0)*2,(r['y']-y0)*2))
 world.save(root/'world-thumbnail.png')
report={'stage':stage,'screensPrepared':len(items),'screensProcessed':len(done),'candidates':sum(m['status']=='候选' for m in done),'defaultEnabled':False,'scope':'Observed route screen candidates only, direct native-camera coordinates. World thumbnail is review assembly, not seam/color/density acceptance or whole-map coverage certification. Material edge artifacts and stage color unification deferred to final pass. No gameplay tests run.'};(root/'review.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(report)
