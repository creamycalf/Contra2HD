from pathlib import Path
from collections import deque
import json, shutil, sys
import numpy as np
from PIL import Image, ImageChops, ImageFilter, ImageDraw

R=Path('assets/candidates/stage3-audit26-reference'); N=Path('assets/candidates/rom-foreground/stage-3')
P=Path('public/hdpack/scenes/stage-3-night-reference'); P.mkdir(parents=True,exist_ok=True)
ACTIVE=Path('public/hdpack/scenes/stage-3-preview-b/manifest.json')
if '--activate-only' in sys.argv:
 m=json.loads((P/'manifest.json').read_text(encoding='utf-8')); assert len(m['screens'])==26
 m['styleReview']={'status':'passed','scope':'Offline layered whole-map contact visually reviewed; runtime review recorded separately.'}
 (P/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2),encoding='utf-8')
 backup=ACTIVE.with_name('manifest.before-night-reference.json')
 if not backup.exists():shutil.copy2(ACTIVE,backup)
 shutil.copy2(P/'manifest.json',ACTIVE);print('Activated stage3 only; previous manifest copied and old artwork retained.');sys.exit()
S=5; W=5120; H=432; SIZE=(1200,1120)
meta=[json.loads((N/f'screen-{n:03}.json').read_text(encoding='utf-8-sig')) for n in range(26)]
rects=[{**m['rect'],'x':m['rect']['x']-1} for m in meta]

def seam(cost):
 h,w=cost.shape; d=cost[0].copy(); parent=np.zeros((h,w),np.int8)
 for y in range(1,h):
  options=np.stack([np.r_[np.inf,d[:-1]]+.5,d,np.r_[d[1:],np.inf]+.5])
  choices=options.argmin(axis=0);parent[y]=choices-1;d=cost[y]+options[choices,np.arange(w)]
 x=int(d.argmin());p=np.empty(h,np.int32)
 for y in range(h-1,-1,-1):p[y]=x;x+=int(parent[y,x])
 return p

def choose_mask(a,b,covered):
 h,w=covered.shape; mask=np.ones((h,w),np.uint8)*255
 yy,xx=np.where(covered)
 if not len(xx):return Image.fromarray(mask)
 x0,x1=xx.min(),xx.max()+1;y0,y1=yy.min(),yy.max()+1
 aa=np.asarray(a.resize((w,h),Image.Resampling.BILINEAR),dtype=np.float32)
 bb=np.asarray(b.resize((w,h),Image.Resampling.BILINEAR),dtype=np.float32)
 cost=np.abs(aa-bb).mean(axis=2)[y0:y1,x0:x1]
 if x1-x0<=y1-y0:
  cost+=.02*np.abs(np.arange(x1-x0)-(x1-x0-1)/2)[None,:];cut=seam(cost)
  for y,c in enumerate(cut):mask[y+y0,x0:x0+c]=0
 else:
  cut=seam(cost.T)
  for x,c in enumerate(cut):mask[y0:y0+c,x+x0]=0
 mask[~covered]=255
 return Image.fromarray(mask)

def solid_silhouette(n):
 # Art registration only. ROM collision and gameplay are never changed.
 a=np.asarray(Image.open(N/f'screen-{n:03}-rom.png').convert('RGB'));v=np.max(a,axis=2)>12
 yy,xx=np.indices(v.shape)
 if n==24:v&=yy<60
 elif n==16:v&=((xx<126)&(yy>=152))|((xx>=126)&(yy>=160))
 else:v&=yy>=140
 im=Image.fromarray(v.astype('uint8')*255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
 pad=Image.new('L',(242,226));pad.paste(im,(1,1));ImageDraw.floodfill(pad,(0,0),128)
 arr=np.asarray(pad.crop((1,1,241,225)));return Image.fromarray(np.where(arr==128,0,255).astype('uint8'))

def register_near(n):
 path=R/f'{n:03}-near.png'; im=Image.open(path).convert('RGBA'); data=np.array(im); expected=solid_silhouette(n).resize(SIZE,Image.Resampling.LANCZOS)
 low=np.asarray(im.getchannel('A').resize((240,224),Image.Resampling.BOX))>120
 # Multi-source nearest edge fill supplies only a narrow missing registration band.
 ny,nx=np.indices(low.shape);seen=low.copy();q=deque(zip(*np.where(low)))
 while q:
  y,x=q.popleft()
  for dy,dx in ((-1,0),(1,0),(0,-1),(0,1)):
   ay,ax=y+dy,x+dx
   if 0<=ay<224 and 0<=ax<240 and not seen[ay,ax]:seen[ay,ax]=True;ny[ay,ax]=ny[y,x];nx[ay,ax]=nx[y,x];q.append((ay,ax))
 exp=np.asarray(expected);missing=(exp>0)&(data[:,:,3]<100)
 py,px=np.where(missing);sy=np.minimum(1119,ny[py//5,px//5]*5+2);sx=np.minimum(1199,nx[py//5,px//5]*5+2)
 data[py,px,:3]=data[sy,sx,:3];data[:,:,3]=exp;Image.fromarray(data).save(path)

for n in list(range(16,24)):
 register_near(n)
# The final arena is a world-aligned continuation of the original repeated rock pair.
a=Image.open(R/'023-near.png').convert('RGBA');b=Image.open(R/'020-near.png').convert('RGBA')
span=Image.new('RGBA',(2240,1120));span.paste(a,(0,0));old=Image.new('RGBA',SIZE);old.paste(a.crop((1040,0,1200,1120)),(0,0))
covered=np.zeros((224,240),bool);covered[:,:32]=True
m=choose_mask(old.convert('RGB'),b.convert('RGB'),covered).resize(SIZE,Image.Resampling.NEAREST);span.paste(b,(1040,0),m)
span.crop((430,0,1630,1120)).save(R/'025-near.png');register_near(25)
near=Image.new('RGBA',SIZE);near.paste(Image.open(R/'025-near.png').crop((0,930,1200,1120)),(0,0));near.save(R/'024-near.png');register_near(24)

far=Image.new('RGBA',(W*S,H*S),(2,10,21,255));ground=Image.new('RGBA',far.size);leaves=Image.new('RGBA',far.size)
composite=far.convert('RGB');coverage=np.zeros((H,W),bool);screens=[]
for n in list(range(24))+[25,24]:
 num=f'{n:03}';r=rects[n];x,y,w,h=[r[k] for k in ['x','y','w','h']];box=(x*S,y*S,(x+w)*S,(y+h)*S)
 bg=Image.open(R/f'{num}-background.png').convert('RGBA');ng=Image.open(R/f'{num}-near.png').convert('RGBA');fg=Image.open(R/f'{num}-foliage.png').convert('RGBA');assert bg.size==ng.size==fg.size==SIZE
 full=bg.copy();full.alpha_composite(ng);full.alpha_composite(fg);full.save(R/f'{num}-full.png');full.resize((600,560)).save(R/f'{num}-thumb.png')
 owner=choose_mask(composite.crop(box),full.convert('RGB'),coverage[y:y+h,x:x+w]).resize(SIZE,Image.Resampling.NEAREST)
 far.paste(bg,(x*S,y*S),owner);ground.paste(ng,(x*S,y*S),owner);leaves.paste(fg,(x*S,y*S),owner);composite.paste(full.convert('RGB'),(x*S,y*S),owner);coverage[y:y+h,x:x+w]=True
 for layer,img in [('far',bg),('near-ground',ng),('foliage',fg)]:img.save(P/f'screen-{num}-{layer}.png')
 fixed=ng.copy();fixed.alpha_composite(fg);fixed.save(P/f'screen-{num}-near.png')
 wm=R/f'{num}-water-mask.png'
 if not wm.exists():Image.new('L',SIZE).save(wm)
 shutil.copy2(wm,P/f'screen-{num}-water-mask.png')
 pivots=[]
 if fg.getchannel('A').getbbox():
  rgb=np.asarray(bg.resize((240,224)))[:,:,:3].astype(float);bark=(rgb[:,:,0]>.95*rgb[:,:,1])&(rgb[:,:,0]>1.4*rgb[:,:,2])&(rgb[:,:,0]>18)
  columns=(bark[85:145].sum(axis=0)>=25);starts=np.where(np.diff(np.r_[False,columns,False].astype(int))==1)[0];ends=np.where(np.diff(np.r_[False,columns,False].astype(int))==-1)[0]
  for l,rr in zip(starts,ends):
   cx=(l+rr-1)//2;ys=np.where(bark[:145,max(0,cx-1):min(240,cx+2)].any(axis=1))[0]
   if len(ys):pivots.append({'x':int(cx),'y':int(ys[0])})
 anchor={'id':f'screen-{num}','nativeRect':r,'scale':5,'foliagePivotsNative':pivots,'layers':{'background':f'screen-{num}-far.png','nearGround':f'screen-{num}-near-ground.png','foliage':f'screen-{num}-foliage.png','waterMask':f'screen-{num}-water-mask.png'},'inputContextNativePixels':64,'animationEnabled':False,'nativeGameplayChanged':False}
 (R/f'{num}-layers.json').write_text(json.dumps(anchor,ensure_ascii=False,indent=2),encoding='utf-8');(P/f'screen-{num}-layers.json').write_text(json.dumps(anchor,ensure_ascii=False,indent=2),encoding='utf-8')
 screens.append({'id':f'screen-{num}','rect':r,'far':f'/hdpack/scenes/stage-3-night-reference/screen-{num}-far.png','near':f'/hdpack/scenes/stage-3-night-reference/screen-{num}-near.png','waterMask':f'/hdpack/scenes/stage-3-night-reference/screen-{num}-water-mask.png','sourceFrame':meta[n]['frame'],'mandatoryChecksPassed':False,'layerReconstructionPassed':True,'animationReady':False,'layers':anchor['layers']})
 print('registered/stiched',num,flush=True)
# Feather only the distant landscape in the true overlapping input region.
# Ground and foliage keep their registered ownership masks and sharp geometry.
for n in range(17,24):
 r=rects[n];x=r['x']*S;y=r['y']*S;im=Image.open(R/f'{n:03}-background.png').convert('RGBA');old=far.crop((x,y,x+1200,y+1120));overlap=32*S
 ramp=np.ones((1120,1200),np.uint8)*255;ramp[:,:overlap]=np.linspace(0,255,overlap).astype(np.uint8)[None,:]
 old.paste(im,(0,0),Image.fromarray(ramp));far.paste(old,(x,y))
repair=R/'terminal-far-repair.png'
if repair.exists():
 box=(4807*S,8*S,5111*S,232*S);old=far.crop(box);new=Image.open(repair).convert('RGBA');ramp=np.ones((1120,1520),np.uint8)*255;ramp[:,:64*S]=np.linspace(0,255,64*S).astype(np.uint8)[None,:]
 old.paste(new,(0,0),Image.fromarray(ramp));far.paste(old,box[:2])
composite=far.copy();composite.alpha_composite(ground);composite.alpha_composite(leaves);composite=composite.convert('RGB')
full=far.copy();full.alpha_composite(ground);full.alpha_composite(leaves)
for name,im in [('world-far',far),('world-near-ground',ground),('world-foliage',leaves),('world-full',full)]:im.save(R/f'{name}.png');print('saved',name,flush=True)
# Publish every screen as a crop of the same canonical layered world.
for n,r in enumerate(rects):
 num=f'{n:03}';box=(r['x']*S,r['y']*S,(r['x']+240)*S,(r['y']+224)*S)
 bg=far.crop(box);ng=ground.crop(box);fg=leaves.crop(box)
 for layer,im in [('far',bg),('near-ground',ng),('foliage',fg)]:im.save(P/f'screen-{num}-{layer}.png')
 fixed=ng.copy();fixed.alpha_composite(fg);fixed.save(P/f'screen-{num}-near.png')
 check=Image.open(P/f'screen-{num}-far.png').convert('RGBA');check.alpha_composite(Image.open(P/f'screen-{num}-near-ground.png'));check.alpha_composite(Image.open(P/f'screen-{num}-foliage.png'))
 assert ImageChops.difference(check,full.crop(box)).getbbox() is None
 check.save(R/f'{num}-full-registered.png')

world=P/'world';world.mkdir(exist_ok=True);tiles=[]
for ty in range(0,H*S,2048):
 for tx in range(0,W*S,2048):
  x0=max(0,tx-2);y0=max(0,ty-2);x1=min(W*S,tx+2050);y1=min(H*S,ty+2050);box=(x0,y0,x1,y1);tile=full.crop(box).convert('RGB')
  assert ImageChops.difference(tile,composite.crop(box)).getbbox() is None,'Layer reconstruction mismatch'
  name=f'tile-{tx}-{ty}.png';tile.save(world/name);tiles.append({'image':f'/hdpack/scenes/stage-3-night-reference/world/{name}','rect':{'x':x0/S,'y':y0/S,'w':(x1-x0)/S,'h':(y1-y0)/S}})
manifest={'stage':3,'audit':26,'enabled':False,'artDirection':'stage3-night-reference','maskEncoding':'luminance','coordinateSpace':'native-camera','parallaxRatio':0,'maxParallaxNativePixels':0,'styleReview':{'status':'candidate','scope':'Awaiting offline whole-map visual review'},'trialReview':{'status':'playable-trial','exactGeometryAcceptance':False},'screens':sorted(screens,key=lambda v:v['id']),'seamAtlas':{'density':5,'tiles':tiles,'coverage':{'x':0,'y':0,'w':W,'h':H},'source':'Independent generated layers, ROM silhouette registration, hard foreground seams, feathered distant landscape overlaps; no mesh warp.'}}
(P/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
contact=Image.new('RGB',(768,6*190),(2,10,21));draw=ImageDraw.Draw(contact)
for i,start in enumerate(range(0,5120,1024)):
 im=full.crop((start*S,8*S,min(5120,start+1024)*S,232*S)).convert('RGB');im.thumbnail((768,168));contact.paste(im,(0,i*190+20));draw.text((4,i*190+4),f'world {start}..{min(5120,start+1024)}',fill='white')
small=full.crop((4871*S,194*S,5111*S,418*S)).convert('RGB').resize((180,168));contact.paste(small,(0,5*190+20));draw.text((4,5*190+4),'lower view',fill='white');contact.save(R/'world-review.jpg')
print('26 layered screens prepared; recomposition exact; active game manifest unchanged until --activate-only.',flush=True)
