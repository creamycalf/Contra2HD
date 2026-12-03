import {NesCore, NesButtonName} from './emu/NesCore';
import {PROFILE_SHA256,readBoundPlayer} from './emu/BoundPlayerReader';
async function main(){
const native=document.querySelector<HTMLCanvasElement>('#native')!,hd=document.querySelector<HTMLCanvasElement>('#hd')!;
const nc=native.getContext('2d')!,hc=hd.getContext('2d')!,raw=document.createElement('canvas');raw.width=256;raw.height=240;const rc=raw.getContext('2d')!,pixels=rc.createImageData(256,240);
const status=document.querySelector('#status')!,reset=document.querySelector<HTMLButtonElement>('#reset')!,pause=document.querySelector<HTMLButtonElement>('#pause')!;
const nes=new NesCore();let displayedRam:number[]=[];let verified=false,ready=false,paused=false,frame=0,acc=0,last=0,rom:ArrayBuffer;
const keys:Record<string,NesButtonName>={ArrowLeft:'LEFT',ArrowRight:'RIGHT',ArrowUp:'UP',ArrowDown:'DOWN',KeyA:'LEFT',KeyD:'RIGHT',KeyW:'UP',KeyS:'DOWN',KeyJ:'B',KeyK:'A',KeyZ:'B',KeyX:'A'};
const held=new Set<NesButtonName>();
window.addEventListener('keydown',e=>{if(ready&&keys[e.code]){e.preventDefault();held.add(keys[e.code]);nes.buttonDown(1,keys[e.code]);}});
window.addEventListener('keyup',e=>{if(keys[e.code]){e.preventDefault();held.delete(keys[e.code]);nes.buttonUp(1,keys[e.code]);}});
window.addEventListener('blur',()=>{for(const key of held)nes.buttonUp(1,key);held.clear();});
const load=async(name:string)=>{const i=new Image();i.src='/art-direction/v2/production/'+name;await i.decode();return i;};
const [run,poses]=await Promise.all([load('p1-run.png'),load('p1-poses.png')]);
function boot(){nes.loadRomBuffer(rom);held.clear();for(let i=0;i<1300;i++){if(i===600||i===790)nes.buttonDown(1,'START');if(i===610||i===800)nes.buttonUp(1,'START');displayedRam=nes.getRam().slice(0,256);nes.stepFrame();}frame=1300;acc=0;paused=false;pause.textContent='暂停';render();}
reset.onclick=boot;pause.onclick=()=>{paused=!paused;pause.textContent=paused?'继续':'暂停';};
function render(){
 new Uint32Array(pixels.data.buffer).set(nes.frameBuffer);rc.putImageData(pixels,0,0);nc.imageSmoothingEnabled=false;nc.drawImage(raw,0,0,native.width,native.height);
 const s=readBoundPlayer(displayedRam,verified),w=hd.width,h=hd.height;
 hc.fillStyle='#17222d';hc.fillRect(0,0,w,h);hc.strokeStyle='#293b49';hc.lineWidth=1;
 for(let x=0;x<=256;x+=16){hc.beginPath();hc.moveTo(x*w/256,0);hc.lineTo(x*w/256,h);hc.stroke();}for(let y=0;y<=240;y+=16){hc.beginPath();hc.moveTo(0,y*h/240);hc.lineTo(w,y*h/240);hc.stroke();}
 hc.imageSmoothingEnabled=true;hc.imageSmoothingQuality='high';
 if(s.active&&s.pose!=='unsupported'){
   const isRun=s.pose==='run',img=isRun?run:poses,cols=isRun?4:2,rows=2,idx=isRun?s.frame:s.pose==='prone'?1:s.pose==='jump'?2:s.pose==='up'?3:0;
   const cw=img.width/cols,ch=img.height/rows,dh=36*h/240,dw=dh*cw/ch;
   const anchorX=isRun?.49:s.pose==='prone'?.55:s.pose==='jump'?.55:.48,anchorY=isRun?.935:s.pose==='jump'?.50:.92;
   hc.save();hc.translate(s.x*w/256,(s.y+(s.pose==='jump'?0:16))*h/240);if(s.facingLeft)hc.scale(-1,1);if(s.pose==='jump')hc.rotate(s.frame*Math.PI/2);
   hc.drawImage(img,(idx%cols)*cw,Math.floor(idx/cols)*ch,cw,ch,-anchorX*dw,-anchorY*dh,dw,dh);hc.restore();
 }
 hc.fillStyle='#f1bb74';hc.beginPath();hc.arc(s.x*w/256,s.y*h/240,3,0,Math.PI*2);hc.fill();
 status.textContent=`模拟帧 ${frame} · 坐标 ${s.x}, ${s.y} · 镜头 ${s.camera} · ${s.pose} · ${s.facingLeft?'向左':'向右'}${s.pose==='unsupported'?' · 当前状态未验证，停止高清人物显示':''}`;
 hd.dataset.pose=s.pose;hd.dataset.x=String(s.x);hd.dataset.y=String(s.y);hd.dataset.camera=String(s.camera);hd.dataset.frame=String(frame);
}
try{const res=await fetch('/roms/superc.nes');if(!res.ok)throw Error('ROM 加载失败');rom=await res.arrayBuffer();const digest=await crypto.subtle.digest('SHA-256',rom);const hash=[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');verified=hash===PROFILE_SHA256;if(!verified)throw Error('ROM 指纹不匹配，禁止使用当前地址适配');boot();ready=true;reset.disabled=pause.disabled=false;}catch(e){status.textContent=String(e);}
function tick(now:number){const delta=Math.min(50,now-last);last=now;if(ready&&!paused){acc+=delta;let stepped=false;while(acc>=1000/60){displayedRam=nes.getRam().slice(0,256);nes.stepFrame();frame++;acc-=1000/60;stepped=true;}if(stepped)render();}requestAnimationFrame(tick);}requestAnimationFrame(tick);

}
void main().catch(e=>{document.querySelector('#status')!.textContent=String(e);});


