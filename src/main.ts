import {thunderAt} from './render/StageStorm';
import './style.css';
import { NesCore, type NesButtonName } from './emu/NesCore';
import { NATIVE_ROM_SHA256 } from './emu/NativeSceneReader';
import { NativeMenuDriver } from './emu/NativeMenuDriver';
import { TrialAssist } from './emu/TrialAssist';
import { NativeHdRenderer, type RenderMode } from './render/NativeHdRenderer';
import { nativeRenderResolution } from './render/NativeRenderResolution';
const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=$<HTMLCanvasElement>('game-canvas'),overlay=$('start-overlay'),start=$<HTMLButtonElement>('btn-start-game'),start2=$<HTMLButtonElement>('btn-start-2p');
const status=$('asset-status'),pause=$<HTMLButtonElement>('btn-pause'),audio=$<HTMLButtonElement>('btn-audio'),debug=$('debug-panel'),debugOutput=$('debug-output');
const nativeCanvas=document.createElement('canvas');nativeCanvas.width=1024;nativeCanvas.height=960;
const nes=new NesCore(),renderer=new NativeHdRenderer(nativeCanvas,nes);
let displayAspect=16/9;
const aspectLabel=document.createElement('label');aspectLabel.className='icon-btn';aspectLabel.textContent='画面比例 ';
const aspectSelect=document.createElement('select');aspectSelect.id='display-aspect';aspectSelect.setAttribute('aria-label','画面比例');
aspectSelect.innerHTML='<option value="16:9">16:9</option><option value="16:10">16:10</option>';aspectLabel.append(aspectSelect);
document.querySelector('.actions')!.prepend(aspectLabel);
let stage3WideFill=false;
const wideEffect=document.createElement('button');wideEffect.id='btn-stage3-wide';wideEffect.className='icon-btn';wideEffect.textContent='第3关宽屏：关';wideEffect.setAttribute('aria-pressed','false');wideEffect.title='第3关场景铺满画面、人物保持等比；不增加可玩范围';aspectLabel.after(wideEffect);
wideEffect.onclick=()=>{stage3WideFill=!stage3WideFill;wideEffect.textContent=stage3WideFill?'第3关宽屏：开':'第3关宽屏：关';wideEffect.setAttribute('aria-pressed',String(stage3WideFill));present();};
const viewport=document.querySelector<HTMLElement>('.viewport-frame')!;
function fitViewport(){const parent=viewport.parentElement!,bounds=parent.getBoundingClientRect();const availableW=Math.max(1,bounds.width-32),availableH=Math.max(1,bounds.height-24);const width=Math.min(availableW,availableH*displayAspect);viewport.style.width=width+'px';viewport.style.height=width/displayAspect+'px';viewport.style.aspectRatio=String(displayAspect);}
aspectSelect.onchange=()=>{displayAspect=aspectSelect.value==='16:10'?16/10:16/9;fitViewport();render();};
function present(){
 const bounds=canvas.getBoundingClientRect(),density=Math.min(2,window.devicePixelRatio||1),height=Math.max(480,Math.round(bounds.height*density)),width=Math.round(height*displayAspect);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 const size=nativeRenderResolution(height*256/240,height,1);if(nativeCanvas.width!==size.width||nativeCanvas.height!==size.height){nativeCanvas.width=size.width;nativeCanvas.height=size.height;}
 const active=nes.nativeScene.scene;const overlay=![0,2].includes(active?.stage??-1)&&renderer.artPreviewEnabled&&renderer.mode==='hd'&&!!active&&active.gameRoutine===4&&[3,4].includes(active.levelRoutine)&&active.stage!==4;
 const wideFill=stage3WideFill&&active?.stage===2&&renderer.mode==='hd'&&active.gameRoutine===4&&[3,4].includes(active.levelRoutine);
 renderer.stage3ActorWidthScale=wideFill?(height*240/224)/width:1;
 renderer.render(overlay);const c=canvas.getContext('2d')!;c.fillStyle='#07141c';c.fillRect(0,0,width,height);
 const p=renderer.previewForStage((nes.nativeScene.scene?.stage??0)+1);
 if(![0,2].includes(nes.nativeScene.scene?.stage??-1)&&renderer.mode!=='classic'&&p?.enabled&&p.ready&&nes.nativeScene.scene?.gameRoutine===4)p.renderWideBackdrop(c,nes,width,height);
 const centralWidth=wideFill?width:height*240/224;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(nes.nativeScene.scene?.gameRoutine===4&&[3,4].includes(nes.nativeScene.scene.levelRoutine))c.drawImage(nativeCanvas,nativeCanvas.width*8/256,nativeCanvas.height*8/240,nativeCanvas.width*240/256,nativeCanvas.height*224/240,(width-centralWidth)/2,0,centralWidth,height);
 else c.drawImage(nativeCanvas,(width-height*256/240)/2,0,height*256/240,height);
 canvas.dataset.wideEffect=wideFill?'fill':'native';canvas.dataset.aspect=aspectSelect.value;canvas.dataset.newArt=String(!!(renderer.artPreviewEnabled&&p?.ready));
}
const sceneButton=$<HTMLButtonElement>('btn-scenes');
const artPreviewButton=document.createElement('button');
artPreviewButton.textContent='新版美术预览：关';
artPreviewButton.id='btn-art-preview';sceneButton.after(artPreviewButton);
artPreviewButton.onclick=async()=>{
 artPreviewButton.disabled=true;
 try{
  await renderer.setArtPreview(!renderer.artPreviewEnabled);
  artPreviewButton.textContent=renderer.artPreviewEnabled?'新图：已开启（八关）':'新图：已关闭';
  present();
 }catch(error){status.textContent=String(error);artPreviewButton.textContent='新版美术预览：本关暂用旧图';}
 finally{artPreviewButton.disabled=false;}
};
const ambientPreviewButton=document.createElement('button');
ambientPreviewButton.id='btn-art-ambient';artPreviewButton.after(ambientPreviewButton);
function setAtmosphere(enabled:boolean){
 for(const stage of [1,3,4,5,7,8])renderer.previewForStage(stage)!.animationEnabled=enabled;
 ambientPreviewButton.setAttribute('aria-pressed',String(enabled));
 ambientPreviewButton.textContent='侧视关卡环境动态：'+(enabled?'开':'关');
}
setAtmosphere(!matchMedia('(prefers-reduced-motion: reduce)').matches);
ambientPreviewButton.onclick=()=>{setAtmosphere(!renderer.stage3Preview.animationEnabled);present();};
const stageSelect=$<HTMLSelectElement>('trial-stage'),stageEnter=$<HTMLButtonElement>('btn-stage-enter');
const brightness=$<HTMLInputElement>('scene-brightness');
brightness.value='100';$('scene-brightness-value').textContent='100%';
function applyBrightness(){canvas.style.filter=renderer.mode==='hd'?`brightness(${Number(brightness.value)/100})`:'none';$('scene-brightness-value').textContent=brightness.value+'%';}
brightness.oninput=applyBrightness;
stageEnter.onclick=()=>{if(ready&&!booting)void boot(players);};
sceneButton.hidden=true;
let ready=false,running=false,paused=false,booting=false,players:1|2=1,frame=0,acc=0,last=0;
let rom:ArrayBuffer,verified=false;
const sources=new Map<string,{player:1|2;button:NesButtonName}>();
const p1:Record<string,NesButtonName>={KeyW:'UP',ArrowUp:'UP',KeyS:'DOWN',ArrowDown:'DOWN',KeyA:'LEFT',ArrowLeft:'LEFT',KeyD:'RIGHT',ArrowRight:'RIGHT',KeyJ:'B',KeyZ:'B',KeyK:'A',KeyX:'A',Enter:'START',ShiftLeft:'SELECT'};
const p2:Record<string,NesButtonName>={KeyT:'UP',KeyG:'DOWN',KeyF:'LEFT',KeyH:'RIGHT',KeyN:'B',KeyM:'A',KeyR:'START',ShiftRight:'SELECT'};
function input(source:string,player:1|2,button:NesButtonName,down:boolean){
 if(down){if(!running||booting||paused)return;sources.set(source,{player,button});nes.buttonDown(player,button);}
 else {sources.delete(source);if(![...sources.values()].some(v=>v.player===player&&v.button===button))nes.buttonUp(player,button);}
}
function release(){for(const {player,button}of sources.values())nes.buttonUp(player,button);sources.clear();document.querySelectorAll('.t-btn.pressed').forEach(e=>e.classList.remove('pressed'));}
function mode(value:RenderMode){renderer.mode=value;applyBrightness();document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===value));present();}
document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach(b=>b.onclick=()=>mode(b.dataset.mode as RenderMode));
mode('hd');
window.addEventListener('keydown',e=>{
 if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
 if(e.code==='Digit1')mode('hd');if(e.code==='Digit2')mode('split');if(e.code==='Digit3')mode('classic');
 const button=p1[e.code]||p2[e.code];if(button){e.preventDefault();input(e.code,p1[e.code]?1:2,button,true);}
});
window.addEventListener('keyup',e=>{const button=p1[e.code]||p2[e.code];if(button){e.preventDefault();input(e.code,p1[e.code]?1:2,button,false);}});
window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden){release();acc=0;}});
for(const el of document.querySelectorAll<HTMLButtonElement>('.t-btn')){
 const button=el.dataset.key as NesButtonName;if(!button)continue;
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('pressed');input('touch:'+e.pointerId,1,button,true);};
 const up=(e:PointerEvent)=>{e.preventDefault();el.classList.remove('pressed');input('touch:'+e.pointerId,1,button,false);};
 el.onpointerup=up;el.onpointercancel=up;
}
$('btn-touch-toggle').onclick=()=>$('touch-controls').classList.toggle('hidden');
if(matchMedia('(pointer:coarse)').matches)$('touch-controls').classList.remove('hidden');
$('btn-debug').onclick=()=>debug.classList.toggle('hidden');$('btn-close-debug').onclick=()=>debug.classList.add('hidden');
audio.onclick=()=>{nes.initAudio();audio.textContent=nes.toggleMute()?'🔇 静音':'🔊 声音';};
pause.onclick=()=>{paused=!paused;release();acc=0;pause.textContent=paused?'▶ 继续':'⏸ 暂停';};
$('btn-reset').onclick=()=>{if(ready&&!booting)void boot(players);};
async function load(buffer:ArrayBuffer){
 rom=buffer;const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(x=>x.toString(16).padStart(2,'0')).join('');
 verified=hash===NATIVE_ROM_SHA256;nes.loadRomBuffer(buffer);nes.nativeScene.verified=verified;
}
// This trial explicitly offers the user's requested stage/life RAM aids.
async function boot(count:1|2){
 if(!ready||booting)return;booting=true;players=count;running=false;paused=false;release();start.disabled=start2.disabled=true;
 const muted=nes.muted;nes.muted=true;nes.loadRomBuffer(rom);nes.nativeScene.verified=verified;stageEnter.disabled=true;
 try{
  const menu=new NativeMenuDriver(count,Number(stageSelect.value)===1),assist=new TrialAssist(Number(stageSelect.value));let frames=0;
  for(let i=0;i<(verified?2000:45);i++){
   if(verified){assist.beforeFrame(nes.getRam());const next=menu.next(nes.getRam());nes.buttonUp(1,'START');nes.buttonUp(1,'SELECT');if(next.done){assist.finish(nes.getRam(),count);if(Number(stageSelect.value)===1){nes.stepFrame();frames++;}break;}if(next.button)nes.buttonDown(1,next.button);}
   nes.stepFrame();
   frames++;
   if(i%130===0){status.textContent='正在进入'+(count===2?'双人':'单人')+'游戏…';await new Promise<void>(r=>requestAnimationFrame(()=>r()));}
  }
  if(verified){const scene=nes.nativeScene.scene;if(scene?.gameRoutine!==4||scene.levelRoutine!==3||scene.playerCount!==count)throw Error('原版菜单未进入预期模式');}
  if(renderer.artPreviewEnabled)await renderer.previewForStage((nes.nativeScene.scene?.stage??0)+1)?.ensureReady();
  frame=frames;acc=0;last=performance.now();running=true;overlay.classList.add('hidden');pause.textContent='⏸ 暂停';render();
 }catch(error){status.textContent=String(error);overlay.classList.remove('hidden');}
 finally{nes.muted=muted;booting=false;start.disabled=start2.disabled=false;stageEnter.disabled=false;}
}
start.onclick=()=>{nes.initAudio();void boot(1);};start2.onclick=()=>{nes.initAudio();void boot(2);};
$<HTMLInputElement>('rom-input').onchange=async e=>{const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;release();running=false;await load(await file.arrayBuffer());overlay.classList.remove('hidden');status.textContent=verified?renderer.status:'此 ROM 使用原版显示；尚未建立高清映射';};
let stormSample=0;
nes.mixAmbience=(left,right)=>{
 const scene=nes.nativeScene.scene;
 if(!running||paused||booting||document.hidden||!verified||!renderer.artPreviewEnabled||
    renderer.mode!=='hd'||!renderer.previewForStage(1)?.animationEnabled||scene?.stage!==0||
    scene.gameRoutine!==4||![3,4].includes(scene.levelRoutine))return;
 const target=nes.nativeScene.atmosphereFrame*735;
 if(Math.abs(stormSample-target)>2940)stormSample=target;
 if(stormSample>=target+1470)return;
 for(let i=0;i<left.length;){
  const offset=stormSample%735,chunk=thunderAt(Math.floor(stormSample/735));
  const count=Math.min(735-offset,left.length-i);
  if(chunk)for(let j=0;j<count;j++){
   left[i+j]+=chunk[offset+j];right[i+j]+=chunk[offset+j];
  }
  i+=count;stormSample+=count;
 }
};
function render(){
 present();const s=nes.nativeScene.scene;
 status.textContent=verified?(renderer.artPreviewEnabled?'八关新图试玩 · '+aspectSelect.value+' · 新图已开启':renderer.status):'当前 ROM 使用原版显示';
 canvas.dataset.p1Jump=String(nes.getRam()[0xae]);canvas.dataset.p1State=String(s?.players[0].state??0);
 const ram=nes.getRam(),life=(p:number)=>ram[0xca+p]?0:ram[0x53+p]+(s?.stage===0&&ram[0xa0+p]===6&&ram[0x53+p]===99?0:1);
 canvas.dataset.p1Lives=String(life(0));canvas.dataset.p2Lives=String(life(1));
 $('trial-lives').textContent=running?`1P ${life(0)} 命${players===2?' · 2P '+life(1)+' 命':''}`:'99命 · 八关全开';
 canvas.dataset.cameraX=String(s?s.camera.screenX*256+s.camera.x:0);canvas.dataset.frame=String(frame);canvas.dataset.replaced=String(renderer.replacedCount);canvas.dataset.stage=String((s?.stage??0)+1);
 canvas.dataset.players=String(s?.playerCount??0);canvas.dataset.p1Code=String(s?.players[0].code??0);canvas.dataset.p1X=String(s?.players[0].x??0);canvas.dataset.p1Y=String(s?.players[0].y??0);
 if(!debug.classList.contains('hidden'))debugOutput.textContent=JSON.stringify({frame,mode:renderer.mode,romVerified:verified,stage:s?s.stage+1:null,view:s?.overhead?'overhead':'side',nativeRoutine:s?.levelRoutine,replaced:renderer.replacedCount,players:s?.players,enemies:s?.enemies.filter(e=>e.visible)},null,2);
}
function tick(now:number){const delta=Math.min(50,now-last);last=now;if(running&&!paused&&!booting&&!document.hidden){acc+=delta;let stepped=false;while(acc>=1000/60){nes.stepFrame();frame++;acc-=1000/60;stepped=true;}if(stepped)render();}requestAnimationFrame(tick);}
new ResizeObserver(()=>{if(ready)render();}).observe(canvas);
window.addEventListener('resize',()=>{fitViewport();if(ready)render();});
start.disabled=start2.disabled=true;
void(async()=>{try{const response=await fetch('/roms/superc.nes');if(!response.ok)throw Error('ROM 加载失败');await load(await response.arrayBuffer());await renderer.assetsReady;await renderer.worldScenes.load(nes,true);await renderer.setArtPreview(true);artPreviewButton.textContent='新图：已开启（八关）';fitViewport();present();sceneButton.disabled=false;stageEnter.disabled=false;ready=true;start.disabled=start2.disabled=false;status.textContent=renderer.status;requestAnimationFrame(tick);}catch(error){status.textContent=String(error);}})();


