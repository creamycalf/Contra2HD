"""py audio.py <trDir> <out.wav>  rock track on the beat + real game effects + synthesized transition hits"""
import sys,json,subprocess,os,numpy as np
T,O=sys.argv[1:3];here=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(os.path.dirname(here));SR=48000
e=json.loads(subprocess.run(['node','-e','const e=require(process.argv[1]);console.log(JSON.stringify(e))',here+'/edit.cjs'],capture_output=True,text=True,encoding='utf8',check=True).stdout)
N=e['TOTAL']*800;sc={s[0]:s for s in e['SC']};B=e['B']
load=lambda p:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
mus=np.zeros((N,2));fx=np.zeros((N,2));hit=np.zeros((N,2))
album=R+'/public/hdpack/music/album-v2/';rock=load(album+'28.ogg');ls,le=int(2.2*SR),int(56.6*SR)
a,b=sc['hd'][1]*B*800,sc['end'][1]*B*800;song=np.concatenate([rock[ls:le],rock[ls:le]])[:b-a].copy();song[-1200:]*=np.linspace(1,0,1200)[:,None]
g=np.ones(b-a)  # dip while the 30-lives question is on screen, and for the challenge status
q=sc['thirty'][1]*B*800-a;L=192*800;g[q:q+L]=.38;k=2400;g=np.convolve(np.pad(g,k,mode='edge'),np.ones(k)/k,'same')[k:-k]
mus[a:b]=song*g[:,None]
v=load(album+'33.ogg');n=min(len(v),N-b);mus[b:b+n]+=v[:n]*1.0
for clip,f0,fr,at,gain,sp in e['CUES']:
  meta=json.load(open(f'{T}/clips/{clip}/meta.json'));p=np.fromfile(f'{T}/clips/{clip}/pcm.f32',np.float32).reshape(-1,2);per=len(p)/len(meta['count']);i=int((f0-meta['from'])*per);s=p[i:i+int(fr*per)].astype(float)
  n=int(fr*800/sp);x=np.linspace(0,len(s)-1,n);s=np.stack([np.interp(x,np.arange(len(s)),s[:,c]) for c in (0,1)],1);s-=s.mean(0);r=min(480,n//4);s[:r]*=np.linspace(0,1,r)[:,None];s[-r:]*=np.linspace(1,0,r)[:,None];o=at*800;n=min(n,N-o);fx[o:o+n]+=s[:n]*gain
  print(clip,round(per,1),'peak',round(float(abs(s).max()),3))
rng=np.random.default_rng(149)
def lp(x,c):
  F=np.fft.rfft(x);w=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(F/(1+(w/c)**4),len(x))
for kind,f,gn in e['HITS']:
  if kind=='boom':t=np.arange(int(.9*SR))/SR;s=np.sin(2*np.pi*(38*t+26*(1-np.exp(-t*14))/1.4))*np.exp(-t*4.5)+lp(rng.normal(size=len(t)),1400)*np.exp(-t*11)*1.1
  elif kind=='rise':n=48*800;t=np.linspace(0,1,n);x=rng.normal(size=n);s=(lp(x,900)*(1-t)+(x-lp(x,2500))*.35*t)*t**2.2
  elif kind=='swish':n=int(.34*SR);t=np.linspace(0,1,n);x=rng.normal(size=n);s=(lp(x,5000)-lp(x,700))*np.sin(np.pi*t)**2*.6
  elif kind=='click':t=np.arange(int(.12*SR))/SR;s=(np.sin(2*np.pi*1250*t)+.6*np.sin(2*np.pi*1870*t))*np.exp(-t*55)*.5
  else:t=np.arange(int(.1*SR))/SR;s=np.sin(2*np.pi*1760*t)*np.exp(-t*50)*.4
  o=f*800;n=min(len(s),N-o);hit[o:o+n]+=s[:n,None]*gn
r=lambda x:float(np.sqrt((x[np.abs(x).sum(1)>1e-4]**2).mean()));print('rms',r(mus),r(fx),r(hit))
m=mus/r(mus)*.16+fx/r(fx)*.085+hit*.30
op=slice(0,a);m[op]=fx[op]/max(r(fx[op]),1e-6)*.11+hit[op]*.3
m=np.tanh(m*1.1)/1.1;m[-9600:]*=np.linspace(1,0,9600)[:,None]
raw=O+'.f32';m.astype(np.float32).tofile(raw)
src=['-f','f32le','-ar',str(SR),'-ac','2','-i',raw];ln='loudnorm=I=-14:TP=-1.5:LRA=11'
p=subprocess.run(['ffmpeg','-hide_banner',*src,'-af',ln+':print_format=json','-f','null','-'],capture_output=True,text=True).stderr;d=json.loads(p[p.rindex('{'):p.rindex('}')+1])
gain=-14-float(d['input_i'])  # plain gain keeps the quiet moment before the 30-lives reveal
subprocess.run(['ffmpeg','-v','error','-y',*src,'-af',f'volume={gain}dB,alimiter=limit=0.82:level=false','-ar','48000',O],check=True);os.remove(raw);print(d['input_i'],d['input_tp'])
