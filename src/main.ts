import {frameBudget,STEP_MS} from './FrameClock';
import {bindControls} from './Controls';
import {StoryAssist} from './emu/StoryAssist';
import {PcPads} from './PcPads';
import {TouchPad} from './TouchPad';
import {installMobileDecode} from './render/MobileDecode';
import {presentViewport} from './render/SideViewport';
import {thunderAt,stormSamplesPerFrame} from './render/StageStorm';
import './style.css';
import './front.css';
import { NesCore, type NesButtonName } from './emu/NesCore';
import { NATIVE_ROM_SHA256 } from './emu/NativeSceneReader';
import { NativeMenuDriver } from './emu/NativeMenuDriver';
import { TrialAssist } from './emu/TrialAssist';
import { NativeHdRenderer, type RenderMode } from './render/NativeHdRenderer';
import { nativeRenderResolution } from './render/NativeRenderResolution';
const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=$<HTMLCanvasElement>('game-canvas'),overlay=$('start-overlay'),start=$<HTMLButtonElement>('btn-start-game'),start2=$<HTMLButtonElement>('btn-start-2p');
const status=$('asset-status'),pause=$<HTMLButtonElement>('btn-pause'),audio=$<HTMLButtonElement>('btn-audio'),debug=$('debug-panel'),debugOutput=$('debug-output');
const mobile=new URLSearchParams(location.search).has('mobile');
document.body.classList.toggle('mobile-game',mobile);
if(mobile)installMobileDecode();
const nativeCanvas=document.createElement('canvas');nativeCanvas.width=1024;nativeCanvas.height=960;
const loading=$('loading'),retry=$('retry');
function meter(value:number,label:string){
 loading.hidden=false;retry.hidden=true;
 $('load-label').textContent=label;$('percent').textContent=Math.floor(value)+'%';
 loading.querySelector('progress')!.value=Math.floor(value);
}
function failed(error:unknown,again:()=>void){
 loading.hidden=false;$('load-label').textContent=String(error);
 retry.hidden=false;retry.onclick=again;retry.focus();
}
const paint=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
const nes=new NesCore(),renderer=new NativeHdRenderer(nativeCanvas,nes,n=>meter(n*70,'载入角色和场景'));
let preparing=0;
const cardMeter=$('card-load'),cardBar=cardMeter.querySelector('i')!;
let kit=new StoryAssist(3,false);
const originalAspect=240/224;
const aspectLabel=document.createElement('label');aspectLabel.className='icon-btn';aspectLabel.textContent='画面比例 ';
const aspectSelect=document.createElement('select');aspectSelect.id='display-aspect';aspectSelect.setAttribute('aria-label','画面比例');
aspectSelect.innerHTML='<option value="native">原比例</option><option value="fill" selected>宽屏拉伸</option>';aspectLabel.append(aspectSelect);

const viewport=document.querySelector<HTMLElement>('.viewport-frame')!;
function fitViewport(){
 const parent=viewport.parentElement!,style=getComputedStyle(parent);
 const availableW=Math.max(1,parent.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight));
 const availableH=Math.max(1,parent.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom));
 const ratio=aspectSelect.value==='fill'?Math.max(originalAspect,availableW/availableH):originalAspect;
 const width=Math.min(availableW,availableH*ratio);
 viewport.style.width=width+'px';
 viewport.style.height=width/ratio+'px';
 viewport.style.aspectRatio=String(ratio);
}
aspectSelect.onchange=()=>{fitViewport();render();};
function present(){
 const bounds=canvas.getBoundingClientRect(),density=window.devicePixelRatio||1,height=Math.max(480,Math.min(mobile?720:Infinity,Math.ceil(bounds.height*density))),width=Math.ceil(height*(bounds.height?bounds.width/bounds.height:originalAspect));
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 const size=nativeRenderResolution(0,Math.min(height*240/224,mobile?720:1200),1);if(nativeCanvas.width!==size.width||nativeCanvas.height!==size.height){nativeCanvas.width=size.width;nativeCanvas.height=size.height;}
 presentViewport(canvas,nativeCanvas,renderer,nes,aspectSelect.value==='fill');canvas.dataset.aspect=aspectSelect.value;
}
const sceneButton=$<HTMLButtonElement>('btn-scenes');
const artPreviewButton=document.createElement('button');
artPreviewButton.textContent='高清场景：关';
artPreviewButton.id='btn-art-preview';sceneButton.after(artPreviewButton);
artPreviewButton.onclick=async()=>{
 artPreviewButton.disabled=true;
 try{
  await renderer.setArtPreview(!renderer.artPreviewEnabled);
  localStorage.setItem('superc.art',String(renderer.artPreviewEnabled));
  artPreviewButton.textContent=renderer.artPreviewEnabled?'高清场景：开':'高清场景：关';
  present();
 }catch(error){status.textContent=String(error);artPreviewButton.textContent='高清场景：本关暂用旧图';}
 finally{artPreviewButton.disabled=false;}
};
const ambientPreviewButton=document.createElement('button');
ambientPreviewButton.id='btn-art-ambient';artPreviewButton.after(ambientPreviewButton);
function setAtmosphere(enabled:boolean){
 for(const stage of [1,2,3,4,5,6,7,8])renderer.previewForStage(stage)!.animationEnabled=enabled;
 ambientPreviewButton.setAttribute('aria-pressed',String(enabled));
 ambientPreviewButton.textContent='环境动态：'+(enabled?'开':'关');
}
setAtmosphere(!matchMedia('(prefers-reduced-motion: reduce)').matches);
ambientPreviewButton.onclick=()=>{setAtmosphere(!renderer.stage3Preview.animationEnabled);present();};
const stageSelect=$<HTMLSelectElement>('trial-stage'),stageEnter=$<HTMLButtonElement>('btn-stage-enter');
const brightness=$<HTMLInputElement>('scene-brightness');
brightness.value='100';$('scene-brightness-value').textContent='100%';
function applyBrightness(){canvas.style.filter=renderer.mode==='hd'&&Number(brightness.value)!==100?`brightness(${Number(brightness.value)/100})`:'none';$('scene-brightness-value').textContent=brightness.value+'%';}
brightness.oninput=applyBrightness;
stageEnter.onclick=()=>{if(ready&&!booting&&!activeChallenge){home();choose(false);stageSelect.value=String(checkpoint);refreshStage();stageChoice.click()}};
sceneButton.hidden=true;
let challenge=false,activeChallenge=false,ready=false,running=false,paused=false,booting=false,players:1|2=1,frame=0,acc=0,last=0;
let rom:ArrayBuffer,verified=false;
const sources=new Map<string,{player:1|2;button:NesButtonName}>();
const p1:Record<string,NesButtonName>={KeyW:'UP',ArrowUp:'UP',KeyS:'DOWN',ArrowDown:'DOWN',KeyA:'LEFT',ArrowLeft:'LEFT',KeyD:'RIGHT',ArrowRight:'RIGHT',KeyJ:'B',KeyZ:'B',KeyK:'A',KeyX:'A',Space:'A',Enter:'START',ShiftLeft:'SELECT'};
const p2:Record<string,NesButtonName>={KeyT:'UP',KeyG:'DOWN',KeyF:'LEFT',KeyH:'RIGHT',KeyN:'B',KeyM:'A',KeyR:'START',ShiftRight:'SELECT'};
bindControls(p1,p2);
function input(source:string,player:1|2,button:NesButtonName,down:boolean){
 if(down){if(!running||booting||paused||options.open||!overlay.classList.contains('hidden'))return;sources.set(source,{player,button});nes.buttonDown(player,button);}
 else {sources.delete(source);if(![...sources.values()].some(v=>v.player===player&&v.button===button))nes.buttonUp(player,button);}
}
function release(){touchPad.reset();for(const {player,button}of sources.values())nes.buttonUp(player,button);sources.clear();document.querySelectorAll('.t-btn.pressed').forEach(e=>e.classList.remove('pressed'));}
function mode(value:RenderMode){renderer.mode=value;applyBrightness();present();}

renderer.hudInset=mobile?22:0;
mode('hd');
window.addEventListener('keydown',e=>{
 if(!loading.hidden){if(e.code==='Enter'&&!retry.hidden)retry.click();e.preventDefault();return}
 if(e.code==='Escape'){e.preventDefault();if(!e.repeat)home();return}
 if(options.open){
  if((e.code==='ArrowDown'||e.code==='ArrowUp')&&!(e.target instanceof HTMLSelectElement)){
   e.preventDefault();navigate(e.code==='ArrowDown'?'DOWN':'UP');
  }
  return;
 }
 if(!overlay.classList.contains('hidden')){
  const dir=({ArrowDown:'DOWN',ArrowRight:'RIGHT',ArrowUp:'UP',ArrowLeft:'LEFT'} as const)[e.code as 'ArrowDown'];
  if(dir||e.code==='Enter'){
   e.preventDefault();if(!e.repeat)navigate(dir||'A');
  }
  return;
 }
 if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
 if(e.code==='Digit1')mode('hd');if(e.code==='Digit2')mode('split');if(e.code==='Digit3')mode('classic');
 const button=p1[e.code]||p2[e.code];if(button){e.preventDefault();input(e.code,p1[e.code]?1:2,button,true);}
});
window.addEventListener('keyup',e=>{const button=p1[e.code]||p2[e.code];if(button){e.preventDefault();input(e.code,p1[e.code]?1:2,button,false);}});
window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden){release();acc=0;}});
const touchPad=new TouchPad((source,button,down)=>input(source,1,button,down));
for(const el of document.querySelectorAll<HTMLButtonElement>('#touch-meta .t-btn')){
 const button=el.dataset.key as NesButtonName;if(!button)continue;
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('pressed');input('touch:'+e.pointerId,1,button,true);};
 const up=(e:PointerEvent)=>{e.preventDefault();el.classList.remove('pressed');input('touch:'+e.pointerId,1,button,false);};
 el.onpointerup=up;el.onpointercancel=up;
}
$('btn-touch-toggle').onclick=()=>$('touch-controls').classList.toggle('hidden');
if(mobile||matchMedia('(pointer:coarse)').matches)$('touch-controls').classList.remove('hidden');
$('btn-debug').onclick=()=>debug.classList.toggle('hidden');$('btn-close-debug').onclick=()=>debug.classList.add('hidden');
const music=$<HTMLButtonElement>('btn-music');
nes.music.enabled=localStorage.getItem('superc.music')!=='native';
music.textContent=nes.music.enabled?'重制音乐':'原版音乐';
void nes.music.ready.then(ok=>{if(!ok){music.disabled=true;music.textContent='原版音乐';}});
music.onclick=()=>{
 nes.music.enabled=!nes.music.enabled;
 localStorage.setItem('superc.music',nes.music.enabled?'album':'native');
 music.textContent=nes.music.enabled?'重制音乐':'原版音乐';
};
audio.onclick=()=>{nes.initAudio();audio.textContent=nes.toggleMute()?'🔇 声音：关':'🔊 声音：开';showAudio();};
function showAudio(){$('audio-state').textContent='声音状态：'+nes.audioStatus();}
setInterval(()=>{if(document.hidden)return;if(running)nes.checkAudio();if(options.open)showAudio();},1000);
for(const type of ['pointerup','visibilitychange'])document.addEventListener(type,()=>{if(running&&!document.hidden)nes.checkAudio();});
const sheet=$('pause-sheet');
function showPause(){pause.textContent=paused?'▶ 继续':'⏸ 暂停';sheet.hidden=!mobile||!paused;}
pause.onclick=()=>{if(!running||!overlay.classList.contains('hidden'))return;paused=!paused;release();acc=0;showPause();};
$('sheet-resume').onclick=()=>pause.click();
$('sheet-options').onclick=()=>openSettings();
$('sheet-home').onclick=()=>home();
$('btn-reset').onclick=()=>{if(ready&&!booting){options.close();stageSelect.value=String(activeChallenge?1:checkpoint);void boot(players)}};
async function load(buffer:ArrayBuffer){
 rom=buffer;const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(x=>x.toString(16).padStart(2,'0')).join('');
 verified=hash===NATIVE_ROM_SHA256;nes.loadRomBuffer(buffer);nes.nativeScene.verified=verified;
}
// This trial explicitly offers the user's requested stage/life RAM aids.
async function boot(count:1|2,continuing=false){
 if(!ready||booting)return;activeChallenge=challenge;lastStage=0;preparing=0;cardMeter.hidden=true;
 const prior=localStorage.getItem(storeKey)?.split(',')||[];
 kit=challenge||!verified?new StoryAssist(3,false):continuing?new StoryAssist(Number(prior[2])||3,prior[3]==='1'):new StoryAssist(Number(lives.value),spread.value==='1');
 if(continuing)fighter=prior[4]==='1'?1:0;
 renderer.soloFighter=count===1?fighter:0;
 if(challenge)stageSelect.value='1';
 $('home').textContent='主菜单';pads.flush();booting=true;players=count;running=false;paused=false;release();start.disabled=start2.disabled=true;
 const muted=nes.muted;nes.muted=true;stageEnter.disabled=true;
 try{
  const label='正在进入第 '+stageSelect.value+' 关';
  meter(0,label);await paint();await paint();
  nes.loadRomBuffer(rom);nes.nativeScene.verified=verified;
  const menu=new NativeMenuDriver(count,Number(stageSelect.value)===1),assist=new TrialAssist(Number(stageSelect.value));let frames=0;
  for(let i=0;i<(verified?2000:45);i++){
   if(verified){assist.beforeFrame(nes.getRam());const next=menu.next(nes.getRam());nes.buttonUp(1,'START');nes.buttonUp(1,'SELECT');if(next.done){assist.finish(nes.getRam(),count,kit.lives);kit.frame(nes.getRam(),count);if(Number(stageSelect.value)===1){nes.stepFrame();frames++;}break;}if(next.button)nes.buttonDown(1,next.button);}
   nes.stepFrame();
   frames++;
   if(i%24===0){meter(5+Math.min(70,70*i/300),label);await paint();}
  }
  if(verified){const scene=nes.nativeScene.scene;if(scene?.stage!==Number(stageSelect.value)-1||scene?.gameRoutine!==4||scene.levelRoutine!==3||scene.playerCount!==count)throw Error('原版菜单未进入预期模式');}
  renderer.releaseOtherStages(Number(stageSelect.value),mobile);
  meter(80,label);await paint();
  if(renderer.artPreviewEnabled)await renderer.previewForStage((nes.nativeScene.scene?.stage??0)+1)?.ensureReady(n=>meter(80+n*17,label));
  meter(100,label);await paint();loading.hidden=true;frame=frames;acc=0;last=performance.now();running=true;overlay.classList.add('hidden');showPause();render();
 }catch(error){running=false;failed(error,()=>void boot(count,continuing));status.textContent=String(error);overlay.classList.remove('hidden');}
 finally{nes.muted=muted;booting=false;start.disabled=start2.disabled=false;stageEnter.disabled=challenge;}
}
let fighter:0|1=localStorage.getItem('superc.fighter')==='1'?1:0;
const fighters=$('fighters'),fighterCards=[...fighters.querySelectorAll<HTMLButtonElement>('.fighter')];
let parade=0;
function closeFighters(){fighters.hidden=true;clearInterval(parade);start.focus();}
function paintFighters(step:number){
 fighterCards.forEach((card,i)=>{
  const view=card.querySelector('canvas')!,c=view.getContext('2d')!;c.clearRect(0,0,240,240);
  const active=document.activeElement===card;
  renderer.drawFighter(c,i as 0|1,active?6+step%6:9,112,228,4.6);
 });
}
start.onclick=()=>{
 nes.initAudio();fighters.hidden=false;fighterCards[fighter].focus();
 let step=0;paintFighters(0);clearInterval(parade);parade=window.setInterval(()=>paintFighters(++step),110);
};
fighterCards.forEach((card,i)=>card.onclick=()=>{
 fighter=i as 0|1;localStorage.setItem('superc.fighter',String(i));
 fighters.hidden=true;clearInterval(parade);void boot(1);
});
$('cancel-fighter').onclick=closeFighters;
start2.onclick=()=>{nes.initAudio();void boot(2);};
$<HTMLInputElement>('rom-input').onchange=async e=>{const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;release();running=false;await load(await file.arrayBuffer());overlay.classList.remove('hidden');status.textContent=verified?renderer.status:'此 ROM 使用原版显示；尚未建立高清映射';};
let stormSample=0;
nes.mixAmbience=(left,right)=>{
 const scene=nes.nativeScene.scene;
 if(!running||paused||booting||document.hidden||!verified||!renderer.artPreviewEnabled||
    renderer.mode!=='hd'||!renderer.previewForStage(1)?.animationEnabled||scene?.stage!==0||
    scene.gameRoutine!==4||![3,4].includes(scene.levelRoutine))return;
 const target=nes.nativeScene.atmosphereFrame*stormSamplesPerFrame;
 if(Math.abs(stormSample-target)>4*stormSamplesPerFrame)stormSample=target;
 if(stormSample>=target+2*stormSamplesPerFrame)return;
 for(let i=0;i<left.length;){
  const offset=stormSample%stormSamplesPerFrame,chunk=thunderAt(Math.floor(stormSample/stormSamplesPerFrame));
  const count=Math.min(stormSamplesPerFrame-offset,left.length-i);
  if(chunk)for(let j=0;j<count;j++){
   left[i+j]+=chunk[offset+j]*nes.music.effectsGain;right[i+j]+=chunk[offset+j]*nes.music.effectsGain;
  }
  i+=count;stormSample+=count;
 }
};
function render(){
 present();const s=nes.nativeScene.scene;
 status.textContent=verified?(renderer.artPreviewEnabled?'八关高清版 · '+aspectSelect.selectedOptions[0].text+' · 高清场景已开启':renderer.status):'当前 ROM 使用原版显示';
 const r=nes.getRam();$('touch-controls').classList.toggle('cutscene',verified&&!(r[0x18]===4&&[3,4].includes(r[0x38])));$('touch-meta').hidden=verified&&r[0x18]>=4;
 // The finished credits wait for START, which a phone does not have.
 $('ending-done').hidden=!(verified&&running&&!booting&&r[0x18]===4&&r[0x38]===8&&r[0x51]===1&&r[0x61]>=4);
 canvas.dataset.p1Jump=String(nes.getRam()[0xae]);canvas.dataset.p1State=String(s?.players[0].state??0);
 const ram=nes.getRam(),life=(p:number)=>ram[0xca+p]?0:ram[0x53+p]+(s?.stage===0&&ram[0xa0+p]===6&&ram[0x53+p]===kit.lives?0:1);
 canvas.dataset.p1Lives=String(life(0));canvas.dataset.p2Lives=String(life(1));
 $('trial-lives').textContent=running?`1P ${life(0)} 命${players===2?' · 2P '+life(1)+' 命':''}`:'每人 3 命';
 canvas.dataset.cameraX=String(s?s.camera.screenX*256+s.camera.x:0);canvas.dataset.frame=String(frame);canvas.dataset.replaced=String(renderer.replacedCount);canvas.dataset.stage=String((s?.stage??0)+1);
 canvas.dataset.players=String(s?.playerCount??0);canvas.dataset.p1Code=String(s?.players[0].code??0);canvas.dataset.p1X=String(s?.players[0].x??0);canvas.dataset.p1Y=String(s?.players[0].y??0);
 if(!debug.classList.contains('hidden'))debugOutput.textContent=JSON.stringify({frame,mode:renderer.mode,romVerified:verified,stage:s?s.stage+1:null,view:s?.overhead?'overhead':'side',nativeRoutine:s?.levelRoutine,replaced:renderer.replacedCount,players:s?.players,enemies:s?.enemies.filter(e=>e.visible)},null,2);
}
// Artwork for the next stage is decoded while the ROM shows its own stage
// card, so both waits share one screen. The game keeps its native clock; only
// if the card ends first does it hold on that last picture until art is ready.
async function prepareTransition(stage:number){
 preparing=stage;
 const show=(n:number)=>{if(preparing===stage)cardBar.style.width=Math.round(n*100)+'%';};
 show(0);
 try{
  renderer.releaseOtherStages(stage,mobile);
  await renderer.previewForStage(stage)!.ensureReady(show);
 }catch(error){
  if(preparing!==stage)return;
  failed(error,()=>{loading.hidden=true;void prepareTransition(stage);});
  return;
 }
 // The player left for another stage meanwhile: do not keep both sets.
 if(preparing!==stage){renderer.releaseOtherStages((nes.nativeScene.scene?.stage??0)+1,mobile);return;}
 preparing=0;cardMeter.hidden=true;acc=0;
}
/** True while the stage card is over but its artwork is still decoding. */
function holdOnCard(){
 // Live RAM: the captured scene trails it by a frame, and by then the card
 // would already have been replaced by the ROM's blank screen.
 const r=nes.getRam(),routine=r[0x38],stage=r[0x50]+1;
 if(!verified||!renderer.artPreviewEnabled||r[0x18]!==4||routine>=3||stage>8)return false;
 const next=renderer.previewForStage(stage);
 if(!next||next.ready){cardMeter.hidden=true;return false;}
 if(preparing!==stage)void prepareTransition(stage);
 cardMeter.hidden=routine<1;
 return routine===2;
}
function tick(now:number){pads.poll(options.open||paused||booting||!running||!overlay.classList.contains('hidden'));const delta=Math.max(0,Math.min(50,now-last));last=now;if(running&&!paused&&!booting&&!document.hidden){acc+=delta;let stepped=false;let due=frameBudget(acc);while(due-->0){if(holdOnCard()){acc=0;break}nes.stepFrame();kit.frame(nes.getRam(),players);frame++;acc-=STEP_MS;progress();if(!running||paused)break;
 // Leave the finished card on screen: routine 2 itself draws nothing.
 if(holdOnCard()){acc=0;stepped=false;break}
 stepped=true;}if(stepped)render();}requestAnimationFrame(tick);}
new ResizeObserver(()=>{if(ready&&!booting)render();}).observe(canvas);
new ResizeObserver(fitViewport).observe(viewport.parentElement!);
window.addEventListener('resize',()=>{fitViewport();if(ready)render();});
start.disabled=start2.disabled=true;
void(async()=>{try{const response=await fetch('/roms/superc.nes');if(!response.ok)throw Error('ROM 加载失败');await load(await response.arrayBuffer());await renderer.assetsReady;meter(75,"载入地图");if(!mobile)await renderer.worldScenes.load(nes,true);meter(90,"准备高清场景");if((mobile||localStorage.getItem('superc.art')!=='false'))await renderer.previewForStage(1)?.ensureReady(n=>meter(90+n*8,'准备高清场景'));await renderer.setArtPreview((mobile||localStorage.getItem('superc.art')!=='false'));artPreviewButton.textContent=renderer.artPreviewEnabled?'高清场景：开':'高清场景：关';fitViewport();present();sceneButton.disabled=false;stageEnter.disabled=challenge;meter(100,"准备完成");await paint();loading.hidden=true;ready=true;title();start.disabled=start2.disabled=false;status.textContent=renderer.status;requestAnimationFrame(tick);}catch(error){failed(error,()=>location.reload());status.textContent=$('route-note').textContent=String(error);}})();



const options=$<HTMLDialogElement>('options'),resume=$<HTMLButtonElement>('resume-story');
const routes=[$('story'),$('challenge')];
const note=$('route-note');
const storeKey='superc.story.stage.v1';
const volume=$<HTMLInputElement>('volume');
let checkpoint=0,menuPaused=false,lastStage=0;
const pauseForMenu=()=>{
 menuPaused=running&&!paused;
 if(menuPaused)pause.click();
 release();pads.flush();
};
$('game-home').onclick=()=>{
 if(booting)return;
 if(options.open)options.close();
 if(!picker.hidden)closePicker();
 if(!fighters.hidden)closeFighters();
 if(overlay.classList.contains('hidden'))home();else title();
};
function home(){
 if(!picker.hidden){closePicker();return}
 if(!fighters.hidden){closeFighters();return}
 if(booting)return;
 if(options.open){options.close();return}
 if(!overlay.classList.contains('hidden')&&!$('launch').hidden){title();return}
 if(!overlay.classList.contains('hidden')){
  if(running){overlay.classList.add('hidden');if(menuPaused)pause.click();challenge=activeChallenge;stageSelect.disabled=stageEnter.disabled=challenge;$('home').textContent='主菜单'}
  return;
 }
 pauseForMenu();overlay.classList.remove('hidden');
 $('home').textContent='返回游戏';title();
}
const lives=$<HTMLSelectElement>('lives'),spread=$<HTMLSelectElement>('spread');
const graphics=$<HTMLSelectElement>('graphics'),soundtrack=$<HTMLSelectElement>('soundtrack');
const stageChoice=$('stage-choice'),picker=$('picker');
function closePicker(){picker.hidden=true;stageChoice.focus()}
function refreshStage(){stageChoice.textContent='选择关卡　‹ 第 '+stageSelect.value+' 关 ›'}
const cards=Array.from({length:8},(_,i)=>{
 const el=document.createElement('button'),n=i+1;
 el.innerHTML='<img alt="" src="/hdpack/ui/stages/'+n+'.jpg">第 '+n+' 关';
 el.onclick=()=>{stageSelect.value=String(n);refreshStage();closePicker();start.focus()};
 $('cards').append(el);return el;
});
stageChoice.onclick=()=>{picker.hidden=false;cards[Number(stageSelect.value)-1].focus()};
$('cancel-pick').onclick=closePicker;
function title(){
 $('routes').hidden=false;$('launch').hidden=true;
 $('return-play').hidden=!running;
 note.textContent=ready?mobile?'轻触选择模式　系统返回键返回':'方向键选择　 Enter 确认　 Esc 返回':'正在加载…';
 if(ready)(running?$('return-play'):routes[0]).focus();
}
$('back-title').onclick=title;
$('return-play').onclick=home;
function choose(hard:boolean){
 challenge=hard;
 $('routes').hidden=true;$('launch').hidden=false;
 $('mode-title').textContent=hard?'闯关模式':'剧情模式';
 note.textContent=hard?'每人 3 命 · 从第一关开始 · 金手指关闭':'每人 '+lives.value+' 命'+(spread.value==='1'?' · 默认散弹枪':'')+' · 自动记录关卡';
 stageSelect.disabled=hard;stageEnter.disabled=hard||!ready||booting;
 $('stage-choice').hidden=hard;
 stageSelect.value='1';refreshStage();
 resume.hidden=hard||!localStorage.getItem(storeKey);
 if(!resume.hidden)resume.textContent='继续剧情 · 第 '+checkpoint+' 关';
 (resume.hidden?start:resume).focus();
}
const saved=localStorage.getItem(storeKey)?.split(',').map(Number);
checkpoint=saved&&saved[0]>=1&&saved[0]<=8?saved[0]:1;
routes.forEach((b,i)=>b.onclick=()=>choose(i===1));
resume.onclick=()=>{stageSelect.value=String(checkpoint);nes.initAudio();void boot(localStorage.getItem(storeKey)?.split(',')[1]==='2'?2:1,true)};
$('home').onclick=()=>{if(options.open)options.close();home();menuPaused=resumeAfterOptions};
graphics.onchange=()=>{mode(graphics.value as RenderMode);localStorage.setItem('superc.graphics',graphics.value)};
const savedGraphics=localStorage.getItem('superc.graphics');
if(savedGraphics==='classic'||savedGraphics==='split')mode(savedGraphics);
soundtrack.onchange=()=>{if((soundtrack.value==='album')!==nes.music.enabled)music.click()};
function updateMusic(){soundtrack.value=nes.music.enabled&&!music.disabled?'album':'native';soundtrack.disabled=music.disabled;graphics.value=renderer.mode}
$('fit-slot').append(aspectLabel);
$('more-options').append(brightness.parentElement!,artPreviewButton,ambientPreviewButton,$('btn-touch-toggle'));
let resumeAfterOptions=false;
function openSettings(){
 if(booting||options.open)return;
 const resumeOnClose=resumeAfterOptions=running&&!paused;
 if(resumeOnClose)pause.click();
 pads.flush();release();
 options.onclose=()=>{
  if(overlay.classList.contains('hidden')){
   if(resumeOnClose&&paused)pause.click();
   canvas.focus();
  }else if(ready)title();
 };
 $('home').hidden=$('btn-reset').hidden=!running||!overlay.classList.contains('hidden');
 updateMusic();showAudio();options.showModal();
}
$('gear').onclick=$('open-options').onclick=openSettings;
$('close-options').onclick=()=>options.close();
$('fullscreen').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()};
// A phone has its own volume keys. Undo a slider dragged to zero by accident.
if(mobile&&!localStorage.getItem('superc.volume-restored')){
 for(const id of ['volume','music-level','effects-level'])if(localStorage.getItem('superc.pc.'+id)==='0')localStorage.removeItem('superc.pc.'+id);
 localStorage.setItem('superc.volume-restored','1');
}
function applyTouch(){
 const pad=$('touch-controls').style;
 pad.setProperty('--pad-scale',String(Number($<HTMLInputElement>('pad-size').value)/100));
 pad.setProperty('--pad-alpha',String(Number($<HTMLInputElement>('pad-alpha').value)/100));
 $('touch-act').classList.toggle('fire-right',$<HTMLSelectElement>('pad-order').value==='fire');
 touchPad.follow=$<HTMLSelectElement>('pad-follow').value==='follow';
}
for(const el of [aspectSelect,brightness,volume,lives,spread,$<HTMLInputElement>('music-level'),$<HTMLInputElement>('effects-level'),$<HTMLSelectElement>('assignment'),$<HTMLSelectElement>('layout'),$<HTMLInputElement>('pad-size'),$<HTMLInputElement>('pad-alpha'),$<HTMLSelectElement>('pad-follow'),$<HTMLSelectElement>('pad-order')]){
 const key='superc.pc.'+el.id,v=localStorage.getItem(key);
 if(v!==null)el.value=v;
 el.addEventListener('input',()=>{
  localStorage.setItem(key,el.value);
  if(el.id==='music-level')nes.music.musicGain=Number(el.value)/100;
  if(el.id==='effects-level')nes.music.effectsGain=Number(el.value)/100;
  applyTouch();
  if(el===volume){nes.volume=Number(el.value)/100;$('volume-label').textContent=el.value+'%'}
 });
}
for(const el of [volume,$('music-level'),$('effects-level')])el.dispatchEvent(new Event('input'));applyBrightness();applyTouch();
if(localStorage.getItem('superc.ambient')!==null)setAtmosphere(localStorage.getItem('superc.ambient')==='true');
ambientPreviewButton.addEventListener('click',()=>localStorage.setItem('superc.ambient',String(renderer.stage3Preview.animationEnabled)));
function navigate(b:NesButtonName){
 if(booting||!loading.hidden)return;
 if(b==='B'){home();return}
 if(overlay.classList.contains('hidden')&&!options.open){if(b==='START'||b==='A')pause.click();return}
 const panel=options.open?options:overlay;
 const buttons=Array.from(panel.querySelectorAll<HTMLElement>('button,select,input')).filter(e=>e.offsetWidth&&!e.matches(':disabled'));
 const current=document.activeElement as HTMLElement;
 const idx=buttons.indexOf(current);
 if(b==='START'||b==='A'){if(current instanceof HTMLSelectElement||current instanceof HTMLInputElement)return;(idx<0?buttons[0]:current).click();return}
 const dir=b==='LEFT'||b==='UP'?-1:1;
 if(!picker.hidden&&idx>=0&&idx<8){cards[(idx+8+dir*(b==='UP'||b==='DOWN'?4:1))%8].focus();return}
 if(options.open&&(b==='LEFT'||b==='RIGHT')){
  if(current instanceof HTMLSelectElement){current.selectedIndex=Math.max(0,Math.min(current.options.length-1,current.selectedIndex+dir))}
  else if(current instanceof HTMLInputElement)current.value=String(Number(current.value)+dir*5);
  else return;
  current.dispatchEvent(new Event('input'));current.dispatchEvent(new Event('change'));return;
 }
 buttons[idx<0?0:(idx+dir+buttons.length)%buttons.length]?.focus();
}
const pads=new PcPads(input,navigate,()=>options.open?options.close():openSettings());
title();
const endingDone=$<HTMLButtonElement>('ending-done');
endingDone.onclick=()=>{
 if(booting)return;
 endingDone.hidden=true;running=false;release();overlay.classList.remove('hidden');$('home').textContent='主菜单';
 title();note.textContent='恭喜通关';
};
function progress(){
 const s=nes.nativeScene.scene;
 if(!s||!verified||s.gameRoutine!==4)return;
 if(s.levelRoutine===7){
  if(activeChallenge){running=false;release();overlay.classList.remove('hidden');choose(true);note.textContent='挑战结束 · 从第一关再次出发';$('home').textContent='主菜单'}
  else if(!paused){running=false;release();overlay.classList.remove('hidden');choose(false);note.textContent='本轮结束 · 继续剧情可重试当前关'}
 }
 if(!activeChallenge&&s.levelRoutine===3&&lastStage!==s.stage+1){
  lastStage=checkpoint=s.stage+1;
  localStorage.setItem(storeKey,[checkpoint,players,kit.lives,Number(kit.spread),fighter].join(','));
 }
}

if(mobile){
 const autoPause=()=>{if(running&&!paused&&!booting&&!options.open)pause.click()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});
 Object.assign(window,{mobilePause:autoPause,mobileBack:()=>{
  if(booting)return true;
  // In play the system key opens the pause sheet; pressing it again resumes.
  if(running&&overlay.classList.contains('hidden')&&!options.open){pause.click();return true;}
  if(!running&&!options.open&&picker.hidden&&fighters.hidden&&$('launch').hidden)return false;
  home();return true;
 }});
}
