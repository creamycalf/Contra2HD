// node tools/trailer/cap.mjs <lab.js> <states> <clips> <jobs.json> [only] : deterministic 1080p60 capture of the recorded clear.
// job {name,from,to,native?} writes name/NNNNN.jpg, name_n/NNNNN.png (original picture) and name/pcm.f32 (sound effects only, 48 kHz stereo).
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import {createRequire} from 'node:module';
const {chromium}=createRequire('C:/Users/lxx/.codex/tmp/contrahd-check/package.json')('playwright');
const DIST=process.env.DIST||'output/releases/SuperC-HD-PC-v1.0.0/dist';
const M={'.js':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const frames=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(s=>s.startsWith('|')).map(l=>[...l.split('|')[2]].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0));
export async function open(LAB,ST,W,H){
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(new URL(q.url,'http://x').pathname);if(u==='/lab.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end('<body><script src="/lab.js"></script>')}let f=u==='/lab.js'?LAB:u.startsWith('/st/')?ST+u.slice(3):DIST+u;if(!fs.existsSync(f)&&f.endsWith('.png'))f=f.slice(0,-4)+'.webp';if(!fs.existsSync(f)||!fs.statSync(f).isFile()){if(u!=='/favicon.ico')console.log('404',u);r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-renderer-backgrounding']});
 const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(`http://127.0.0.1:${srv.address().port}/lab.html`);
 const starts=fs.readdirSync(ST).map(n=>+n.slice(1,-5)).sort((a,b)=>a-b);
 await p.evaluate(async({frames,W,H})=>{const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;
  core.music.musicGain=0;await core.music.ready;window.PCM=[];core.onMixedFrame=(l,r,n)=>{if(window.REC)for(let i=0;i<n;i++)PCM.push(l[i],r[i])};
  const nc=document.createElement('canvas');nc.width=1200;nc.height=1120;const r=new NativeHdRenderer(nc,core);await r.assetsReady;await r.worldScenes.load(core,true);const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const b64=u=>{let s='';for(let z=0;z<u.length;z+=8192)s+=String.fromCharCode(...u.subarray(z,z+8192));return btoa(s)};
  const raw=document.createElement('canvas');raw.width=256;raw.height=240;
  window.L={core,r,nc,cv,frames,raw,b64,ready:new Set(),
   step(f,draw){for(let b=0;b<8;b++)core.nes[(frames[f]||0)&(1<<b)?'buttonDown':'buttonUp'](1,b);core.stepFrame();if(draw)presentViewport(cv,nc,r,core,true)}}},{frames,W,H});
 const stage=async n=>p.evaluate(async n=>{const {r}=L;if(!L.ready.has(n)){const v=r.previewForStage(n);await v.ensureReady();v.enabled=v.animationEnabled=true;await r.setArtPreview(true);r.artPreviewEnabled=true;L.ready.add(n)}await Promise.all([40,43,42,41,44,45,46,47,48,49,50].map(c=>L.core.music.prepare(c)))},n);
 return {p,before:f=>{const s=starts.filter(x=>x<=f).pop();return s===undefined?null:{f:s}},
  async load(s){const j=JSON.parse(fs.readFileSync(`${ST}/f${s.f}.json`));await stage(j.stage);await p.evaluate(async n=>{L.core.nes.fromJSON((await(await fetch('/st/f'+n+'.json')).json()).state)},s.f);},
  run:(a,b,warm=90)=>p.evaluate(({a,b,warm})=>{for(let f=a;f<b;f++)L.step(f,f>=b-Math.max(warm,12))},{a,b,warm}),
  still:async q=>Buffer.from(await p.evaluate(q=>L.cv.toDataURL('image/jpeg',q).split(',')[1],q),'base64'),
  close:async()=>{await b.close();srv.close()}};
}
if(process.argv[1].endsWith('cap.mjs')){
 const [,,LAB,ST,OUT,JOBS,only]=process.argv;const jobs=JSON.parse(fs.readFileSync(JOBS)).filter(j=>!only||only.split(',').includes(j.name));
 const g=await open(LAB,ST,1920,1080);try{for(const j of jobs){const s=g.before(j.from-100),d=`${OUT}/${j.name}`;fs.mkdirSync(d,{recursive:true});if(j.native)fs.mkdirSync(d+'_n',{recursive:true});
  await g.load(s);await g.run(s.f,j.from,120);const pcm=[],count=[];await g.p.evaluate(async song=>{const m=L.core.music;m.enabled=!song;m.musicGain=song?1:0;if(m.code)await m.prepare(m.code);window.REC=true},!!j.song);
  for(let a=j.from;a<j.to;a+=6){const r=await g.p.evaluate(({a,b,native,mute})=>{const out=[];for(let f=a;f<b;f++){PCM.length=0;L.step(f,!mute);let n='';if(native){L.raw.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(L.core.frameBuffer.buffer.slice(0)),256,240),0,0);n=L.raw.toDataURL('image/png').split(',')[1]}
    out.push({f,im:L.cv.toDataURL('image/jpeg',.95).split(',')[1],n,a:L.b64(new Uint8Array(new Float32Array(PCM).buffer))})}return out},{a,b:Math.min(a+6,j.to),native:!!j.native,mute:!!j.mute});
   for(const x of r){const n=String(x.f).padStart(5,'0');if(!j.mute)fs.writeFileSync(`${d}/${n}.jpg`,Buffer.from(x.im,'base64'));if(x.n)fs.writeFileSync(`${d}_n/${n}.png`,Buffer.from(x.n,'base64'));const u=Buffer.from(x.a,'base64');pcm.push(u);count.push(u.length/8)}}
  await g.p.evaluate(()=>{window.REC=false});fs.writeFileSync(d+'/pcm.f32',Buffer.concat(pcm));fs.writeFileSync(d+'/meta.json',JSON.stringify({from:j.from,count}));console.log(j.name,j.to-j.from,count[0]);
 }}finally{await g.close()}
}
