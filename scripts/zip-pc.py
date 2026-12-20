# py scripts/zip-pc.py P9 : zip the PC folder with portable paths, then read it back and check every hash.
import sys,os,json,hashlib,zipfile
name='SuperC-HD-PC-'+sys.argv[1];root='output/releases/'+name;out=root+'.zip'
if os.path.exists(out):sys.exit('压缩包已存在，不覆盖')
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=1) as z:
    for d,_,fs in os.walk(root):
        for f in sorted(fs):
            p=os.path.join(d,f);stored=f.endswith(('.png','.jpg','.webp','.ogg','.mp3','.m4a'))
            z.write(p,name+'/'+os.path.relpath(p,root).replace(os.sep,'/'),zipfile.ZIP_STORED if stored else None)
with zipfile.ZipFile(out) as z:
    items=json.load(open(root+'/FILES-SHA256.json',encoding='utf8'))
    assert len(z.namelist())==len(items)+1,'file count'
    assert not any('\\' in i.orig_filename for i in z.infolist())
    for i in items:assert hashlib.sha256(z.read(name+'/'+i['path'])).hexdigest()==i['sha256'],i['path']
print('verified',len(items),os.path.getsize(out))
