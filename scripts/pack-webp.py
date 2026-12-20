# py scripts/pack-webp.py <base dist> <new dist> : every PNG of the base becomes a lossless WebP in the new folder.
# Each result is decoded again and must match the source pixel for pixel (hidden RGB under alpha 0 included).
import os,sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageChops
Image.MAX_IMAGE_PIXELS=None
base,out=sys.argv[1:3];jobs=[]
# Images read before the menu stay PNG: they decode faster, and the start took 40% longer without this.
keep=set(open('scripts/pc-boot-images.txt').read().split())
for d,_,fs in os.walk(base):
    for f in fs:
        if f.lower().endswith('.png') and '/'+os.path.relpath(os.path.join(d,f),base).replace(os.sep,'/') not in keep:jobs.append(os.path.relpath(os.path.join(d,f),base))
def work(name):
    im=Image.open(os.path.join(base,name));assert im.mode in('1','L','LA','P','RGB','RGBA'),(name,im.mode)
    if abs(im.info.get('gamma',.45455)-.45455)>.002 and 'srgb' not in im.info:raise ValueError(name+' gamma')
    icc=im.info.get('icc_profile');im=im.convert('RGBA' if 'transparency' in im.info or im.mode in('LA','RGBA') else 'RGB')
    p=os.path.join(out,name[:-4]+'.webp');assert not os.path.exists(p),p
    os.makedirs(os.path.dirname(p),exist_ok=True)
    im.save(p,'WEBP',lossless=True,quality=40,method=3,exact=True,**({'icc_profile':icc} if icc else {}))
    back=Image.open(p).convert(im.mode)
    assert back.size==im.size and back.tobytes()==im.tobytes(),name
    return os.path.getsize(os.path.join(base,name)),os.path.getsize(p)
with ThreadPoolExecutor(10) as e:r=list(e.map(work,jobs))
print(len(r),'images identical',sum(a for a,_ in r)//10**6,'->',sum(b for _,b in r)//10**6,'MB')
