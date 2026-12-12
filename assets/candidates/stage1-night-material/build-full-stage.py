from pathlib import Path
import json, shutil, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
Image.MAX_IMAGE_PIXELS=None
ROOT=Path('assets/candidates/stage1-night-material')
R=ROOT/'full-stage'
P=Path('public/hdpack/scenes/stage-1-material-remaster')
P.mkdir(parents=True,exist_ok=True)
OLD=Path('public/hdpack/scenes/stage-1-preview-b/manifest.json')
original=OLD.with_name('manifest.before-material-remaster.json')
old=json.loads((original if original.exists() else OLD).read_text(encoding='utf-8-sig'))
S=5
old['screens'].append({'id':'screen-018','rect':{'x':3290,'y':232,'w':240,'h':224},'sourceFrame':12000})
old['screens'].append({'id':'screen-019','rect':{'x':3334,'y':232,'w':240,'h':224},'sourceFrame':12120})
area=dict(old['seamAtlas']['coverage']);area['w']=3694
ox,oy=int(area['x']),int(area['y'])
W,H=int(area['w']),int(area['h'])
size=(W*S,H*S)
base_path=Path(old['seamAtlas']['source'].replace('\\','/'))
base=Image.open(base_path).convert('RGBA')
base=base.crop((0,0,*size))
factory=Image.open(ROOT/'001-far-factory-source.png').convert('RGBA').resize((1200,1120),Image.Resampling.LANCZOS)
far=Image.new('RGBA',size)
for yy in range(0,size[1],1120):
 for xx in range(0,size[0],1200):far.paste(factory,(xx,yy))
# Preserve existing architecture in the narrow unobserved corners, whilst
# replacing the old orange sky there with the same independent factory layer.
native=Image.open('output/whole-level-maps/physical-solo/stage-1-observed.png').convert('RGB').crop((ox,oy,ox+W,oy+H))
v=np.asarray(native).astype(np.int16);red,green,blue=v[:,:,0],v[:,:,1],v[:,:,2]
structural=((v.max(axis=2)-v.min(axis=2)<30)&(v.max(axis=2)>40))|((red>80)&(green<50)&(blue<50))|((blue>80)&(red<60)&(green<80))
base_mask=Image.fromarray((structural*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).resize(size,Image.Resampling.NEAREST)
# Unsampled corners use the clean generated factory plate; old source contains annotation trails.
base_source=str(base_path)
near=Image.new('RGBA',size)
full=far.copy()
coverage=np.zeros((H,W),bool)
screens=[]
ground_tail=np.zeros((H,W),bool)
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

for n,item in enumerate(old['screens']):
 num=f'{n:03}'
 im=Image.open(R/f'{num}-full.png').convert('RGBA')
 if n==17:
  im=Image.open(ROOT/'boss-arena-source.png').convert('RGBA').resize((1200,1120),Image.Resampling.LANCZOS)
  im=im.transform((1200,1120),Image.Transform.AFFINE,(1,0,0,0,1/.928,-118/.928),Image.Resampling.BICUBIC,fillcolor=(18,5,27,255))
 if n==18:im=Image.open(ROOT/'exit-source.png').convert('RGBA').resize((1200,1120),Image.Resampling.LANCZOS)
 if n==19:im=Image.open(ROOT/'exit-last-source.png').convert('RGBA').resize((1200,1120),Image.Resampling.LANCZOS)
 assert im.size==(1200,1120)
 rect=item['rect'];x,y=rect['x']-ox,rect['y']-oy
 box=(x*S,y*S,(x+240)*S,(y+224)*S)
 alpha=Image.new('L',im.size) if n==0 else Image.open(ROOT/'exit-last-foreground.png' if n==19 else ROOT/'exit-foreground.png' if n==18 else Path(f'assets/candidates/rom-foreground/stage-1/screen-{num}-foreground.png')).convert('RGBA').getchannel('A').resize(im.size,Image.Resampling.LANCZOS)
 bottom=np.asarray(alpha.resize((240,224),Image.Resampling.NEAREST))[-1]>192
 if n>0:ground_tail[y+224:,x:x+240]|=bottom[None,:]
 ng=im.copy();ng.putalpha(alpha)
 bg=im.copy()
 # Paint the concealed background behind fully opaque ground with the independent factory plate.
 factory=Image.open(ROOT/'001-far-factory-source.png').convert('RGBA').resize(im.size,Image.Resampling.LANCZOS)
 hidden=alpha.point(lambda v:255 if v==255 else 0)
 bg.paste(factory,(0,0),hidden)
 check=bg.copy();check.alpha_composite(ng)
 assert ImageChops.difference(check.convert("RGB"),im.convert("RGB")).getbbox() is None
 owner=choose_mask(full.crop(box).convert('RGB'),im.convert('RGB'),coverage[y:y+224,x:x+240]).resize(im.size,Image.Resampling.NEAREST)
 if n in (17,18):
  span=64 if n==17 else 21
  ramp=np.minimum(255,np.arange(1200)*255/(span*S)).astype('uint8')
  owner=Image.fromarray(np.tile(ramp,(1120,1)))
 if n==19:
  ramp=np.clip((np.arange(1200)-132*S)*255/(64*S),0,255).astype('uint8')
  owner=Image.fromarray(np.tile(ramp,(1120,1)))
 far.paste(bg,box[:2],owner);near.paste(ng,box[:2],owner);full.paste(im,box[:2],owner);coverage[y:y+224,x:x+240]=True
 screens.append({'id':item['id'],'rect':rect,'far':f'/hdpack/scenes/stage-1-material-remaster/screen-{num}-far.png','near':f'/hdpack/scenes/stage-1-material-remaster/screen-{num}-near.png','sourceFrame':item['sourceFrame'],'mandatoryChecksPassed':False,'animationReady':False})
 print('joined',num,flush=True)
# Retain the existing HD underside only below a screen whose native foreground
# actually reaches its bottom; never restore old sky, guides or decorative trails.
underside=Image.fromarray(((~coverage)&ground_tail).astype('uint8')*255).resize(size,Image.Resampling.NEAREST)
far.paste(base,(0,0),underside)
# Local painted joins are kept in world coordinates and use the same ground ownership.
for spec in json.loads((ROOT/'seams/spec.json').read_text()):
 patch_path=ROOT/'seams'/f"{spec['id']:03}-repair.png"
 if not patch_path.exists() or spec['id']==17:continue
 box=((spec['x']-ox)*S,(spec['y']-oy)*S,(spec['x']-ox+spec['w'])*S,(spec['y']-oy+spec['h'])*S)
 patch=Image.open(patch_path).convert('RGBA');assert patch.size==(spec['w']*S,spec['h']*S)
 if spec.get('farOnly'):
  guide=np.asarray(native.crop((spec['x']-ox,spec['y']-oy,spec['x']-ox+spec['w'],spec['y']-oy+spec['h']))).astype(np.int16)
  rr,gg,bb=guide[:,:,0],guide[:,:,1],guide[:,:,2]
  rows=np.arange(spec['y'],spec['y']+spec['h'])[:,None]
  architecture=((guide.max(axis=2)-guide.min(axis=2)<30)&(guide.max(axis=2)>40))|((bb>80)&(rr<60)&(gg<80))|((rr>80)&(gg<50)&(bb<50)&(rows>=432))
  protect=Image.fromarray((architecture*255).astype('uint8')).resize(patch.size,Image.Resampling.NEAREST)
  permission=ImageChops.invert(protect)
  permission=ImageChops.multiply(permission,ImageChops.invert(near.crop(box).getchannel('A')))
  existing=far.crop(box);existing.paste(patch,(0,0),permission);far.paste(existing,box[:2])
  continue
 alpha=near.crop(box).getchannel('A');ng=patch.copy();ng.putalpha(alpha);bg=patch.copy();hidden=alpha.point(lambda a:255 if a==255 else 0);bg.paste(factory.resize(patch.size),(0,0),hidden)
 feather=Image.new('L',patch.size,255);fa=np.full((patch.height,patch.width),255,np.uint8)
 # Only tiny source-pixel borders blend; the painted structural join stays sharp.
 for j in range(8):
  value=round(j/8*255);fa[:,j]=value;fa[:,-j-1]=value;fa[j,:]=value;fa[-j-1,:]=value
 # Clouds and distant silhouettes receive a wider material transition.
 # Bright pale architecture and scarlet beams retain their sharp ownership.
 rgb=np.asarray(patch)[:,:,:3].astype(np.float32)
 sky=(rgb[:,:,2]>rgb[:,:,0]*.55)&(rgb[:,:,2]>rgb[:,:,1]*.9)&(rgb.mean(axis=2)<115)&(np.asarray(alpha)==0)
 yy,xx=np.indices(fa.shape)
 distance=np.minimum.reduce([xx,yy,patch.width-1-xx,patch.height-1-yy])
 distant_alpha=np.minimum(255,distance*255/96).astype(np.uint8)
 fa=np.where(sky,distant_alpha,fa).astype(np.uint8)
 feather=Image.new('L',patch.size,255) if spec.get('cleanup') else Image.fromarray(fa)
 far.paste(bg,box[:2],feather);near.paste(ng,box[:2],feather)
# The canonical full composite is always reconstructed from its two published layers.
full=far.copy();full.alpha_composite(near)
joined=far.copy();joined.alpha_composite(near)
assert ImageChops.difference(joined.convert("RGB"),full.convert("RGB")).getbbox() is None
for n,sc in enumerate(screens):
 r=sc['rect'];box=((r['x']-ox)*S,(r['y']-oy)*S,(r['x']-ox+240)*S,(r['y']-oy+224)*S)
 for label,im in [('far',far),('near',near)]:im.crop(box).save(P/f'screen-{n:03}-{label}.png')
 full.crop(box).save(R/f'{n:03}-registered.png')
world=P/'world';world.mkdir(exist_ok=True)
tiles=[]
for ty in range(0,H*S,2048):
 for tx in range(0,W*S,2048):
  x0,y0=max(0,tx-2),max(0,ty-2);x1,y1=min(W*S,tx+2050),min(H*S,ty+2050)
  name=f'tile-{tx}-{ty}.png';full.crop((x0,y0,x1,y1)).convert('RGB').save(world/name)
  tiles.append({'image':'/hdpack/scenes/stage-1-material-remaster/world/'+name,'rect':{'x':ox+x0/S,'y':oy+y0/S,'w':(x1-x0)/S,'h':(y1-y0)/S}})
m={'stage':1,'audit':26,'enabled':True,'coordinateSpace':'native-camera','parallaxRatio':0,'maxParallaxNativePixels':0,'styleReview':{'status':'candidate'},'baseSource':base_source,'trialReview':{'status':'playable-trial','exactGeometryAcceptance':False},'screens':screens,'seamAtlas':{'density':5,'tiles':tiles,'coverage':area},'bossArena':{'far':'/hdpack/scenes/stage-1-material-remaster/boss-far.png','camera':{'x':3072,'y':224}}}
(P/'manifest.json').write_text(json.dumps(m,indent=2),encoding='utf-8')
contact=Image.new('RGB',(900,7*304),(5,12,20));d=ImageDraw.Draw(contact)
for n in range(20):
 im=Image.open(R/f'{n:03}-registered.png').convert('RGB').resize((300,280));x=n%3*300;y=n//3*304;contact.paste(im,(x,y+24));d.text((x+5,y+6),f'screen {n:03}',fill='white')
contact.save(ROOT/'full-stage-contact.jpg')
print('Prepared 20 screens including both exit cameras. Activation pending visual review.',flush=True)
