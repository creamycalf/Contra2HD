import {drawBlast} from './Blast';
import {loadArtImage} from './loadArtImage';
import {paintedTop} from './HiveForeground';
import { NativeMenuRenderer } from './NativeMenuRenderer';
import { NativeTerrainRenderer } from './NativeTerrainRenderer';
import { lightCombatPixels } from './NativeCombatLighting';
import { createLaserArt } from './NativeLaserArt';
import { createElectricArt } from './NativeElectricArt';
import { NativeWorldSceneRenderer } from './NativeWorldSceneRenderer';
import { NativeWorldPropRenderer } from './NativeWorldPropRenderer';
import { NativeFadeRenderer } from './NativeFadeRenderer';
import { NativeEndingRenderer } from './NativeEndingRenderer';
import { NativeArenaBandRenderer } from './NativeArenaBandRenderer';
import type { NesCore } from '../emu/NesCore';
import type { NativeActor } from '../emu/NativeSceneReader';
import {actorTiles,type NativeCatalog,type NativeSprite} from './NativeMetasprites';
import { NativeDepthRenderer } from './NativeDepthRenderer';
import { NativeSceneRenderer } from './NativeSceneRenderer';
import { NativeBossRenderer } from './NativeBossRenderer';
import { NativeHudRenderer } from './NativeHudRenderer';
import { NativeBackgroundEffectsRenderer } from './NativeBackgroundEffectsRenderer';
import { NativeStage3ArtPreview } from './NativeStage3ArtPreview';
export type RenderMode='hd'|'classic'|'split';
interface FrameArt {code:number;cell:number;nativeBounds:{x:number;y:number;width:number;height:number};chrPattern?:{tile:number;signature:string}[];recoil?:boolean}
interface Page {kind:'player'|'enemy'|'shared'|'native';image:string;columns:number;rows:number;player?:number;palette?:number;frames:FrameArt[]}
interface LoadedArt {image:HTMLCanvasElement;sx:number;sy:number;sw:number;sh:number;bounds:FrameArt['nativeBounds'];pattern?:FrameArt['chrPattern'];recoil?:boolean;readableImage?:HTMLCanvasElement;laserImage?:HTMLCanvasElement;electricImage?:HTMLCanvasElement}
/** Native sprite codes select art frames; there is no animation clock here. */
export class NativeHdRenderer {
 public mode:RenderMode='hd';
 public assetsReady:Promise<void>;
 public status='人物素材加载中';
 public replacedCount=0;
 /** Inverse horizontal display scaling for HD sprites. */
 public actorWidthScale=1;
 public combatReadability=true;
 public plasmaEnabled=new URLSearchParams(location.search).get('plasma')==='v2';
 public readonly menu=new NativeMenuRenderer();
 public readonly worldScenes=new NativeWorldSceneRenderer();
 public stage3Preview=new NativeStage3ArtPreview();
 public stage5Preview=new NativeStage3ArtPreview(5);
 private readonly otherPreviews=new Map([1,2,4,6,7,8].map(stage=>[stage,new NativeStage3ArtPreview(stage)]));
 public artPreviewEnabled=false;
 private previewLoading=new Set<number>();
 public previewForStage(stage:number){return stage===3?this.stage3Preview:stage===5?this.stage5Preview:this.otherPreviews.get(stage);}
 public releaseOtherStages(keep:number,all=true){
  for(let stage=1;stage<=8;stage++){
   const old=this.previewForStage(stage);
   if(!old?.ready||stage===keep||(!all&&stage!==1&&stage!==3))continue;
   old.disposeAtlas();
   const fresh=new NativeStage3ArtPreview(stage);
   fresh.enabled=old.enabled;fresh.animationEnabled=old.animationEnabled;
   fresh.enemyLightingEnabled=old.enemyLightingEnabled;fresh.occlusionEnabled=old.occlusionEnabled;
   if(stage===3)this.stage3Preview=fresh;
   else if(stage===5)this.stage5Preview=fresh;
   else this.otherPreviews.set(stage,fresh);
  }
 }
 public async setArtPreview(enabled:boolean){
  if(enabled){const stage=(this.core.nativeScene.scene?.stage??0)+1;await this.previewForStage(stage)?.ensureReady();await this.prepareTrialBosses();}
  this.artPreviewEnabled=enabled;
  for(let stage=1;stage<=8;stage++)this.previewForStage(stage)!.enabled=enabled;
 }
 public readonly terrain=new NativeTerrainRenderer();
 public readonly worldProps=new NativeWorldPropRenderer();
 public readonly fade=new NativeFadeRenderer();
 public readonly ending=new NativeEndingRenderer();
 public readonly arenaBands=new NativeArenaBandRenderer();
 public readonly depth=new NativeDepthRenderer();
 public readonly scenes=new NativeSceneRenderer();
 public readonly bosses=new NativeBossRenderer();
 public readonly trialBosses=new NativeBossRenderer();
 private trialBossesReady=false;
 public async prepareTrialBosses(){if(!this.trialBossesReady){await this.trialBosses.load(this.core,true);this.trialBossesReady=true;}}
 public readonly backgroundEffects=new NativeBackgroundEffectsRenderer();
 public readonly hud:NativeHudRenderer;
 private ctx:CanvasRenderingContext2D;
 private raw=document.createElement('canvas');
 private rawCtx:CanvasRenderingContext2D;
 private pixels:ImageData;
 private art=new Map<string,LoadedArt>();
 private variants=new Map<string,LoadedArt[]>();
 private compactCodes=new Set<number>();
 private nativeSprites=new Map<number,NativeSprite>();
 private wreck?:{x:number;y:number;time:number;stage:number};
 private lastPose=new Map<number,{actor:NativeActor;stage:number;time:number}>();
 private selected=new WeakMap<NativeActor,LoadedArt>();
 constructor(private canvas:HTMLCanvasElement,private core:NesCore,report?:(fraction:number)=>void){
  this.hud=new NativeHudRenderer(core);
  this.ctx=canvas.getContext('2d')!;this.raw.width=256;this.raw.height=240;this.rawCtx=this.raw.getContext('2d')!;this.pixels=this.rawCtx.createImageData(256,240);
  core.presentation.canReplace=actor=>{
   // Observe every emulated frame, including those skipped at 30 fps.
   if(actor.kind==='player'&&actor.state===2&&core.nativeScene.scene)
    this.lastPose.set(actor.slot,{actor,stage:core.nativeScene.scene.stage,time:core.nativeScene.atmosphereFrame});
   const art=this.findArt(actor);if(art)this.selected.set(actor,art);return!!art;};
  let completed=0;
  const mobile=new URLSearchParams(location.search).has("mobile");
  this.assetsReady=Promise.all([this.load(),this.worldProps.load().catch(error=>console.error(error)),this.worldScenes.load(core).catch(error=>console.error(error)),this.arenaBands.load().catch(error=>console.error(error)),this.ending.load().catch(error=>console.error(error)),this.menu.load().catch(error=>console.error(error)),this.depth.load().catch(error=>console.error(error)),mobile?Promise.resolve():this.scenes.load(core).catch(error=>console.error(error)),mobile?Promise.resolve():this.bosses.load(core).catch(error=>console.error(error)),this.backgroundEffects.load(core).catch(error=>console.error(error)),this.hud.load().catch(error=>console.error(error))].map((task,_,all)=>task.then(()=>report?.(++completed/all.length)))).then(()=>{
   if(this.depth.readyStages.length!==8)this.status+=' · 远景加载不完整';
   if(!mobile)return this.terrain.load(core);
  });
 }
 /** Who a single player plays: 0 Bill, 1 Lance. Drawing only. */
 /** Native pixels kept clear at the right edge for the phone's pause key. */
 hudInset=0;
 /** Stage cards and the ending, drawn for the whole screen. */
 renderWideScreen(c:CanvasRenderingContext2D,width:number,height:number):boolean{
  return this.mode==='hd'&&(this.ending.render(c,this.core,width,height,true)||this.menu.renderWide(c,this.core,width,height));
 }
 soloFighter:0|1=0;
 private key(actor:NativeActor):string{
  if(actor.kind==='enemy')return `enemy:${actor.attr&3}:${actor.code}`;
  const solo=actor.kind==='player'&&this.core.nativeScene.scene?.playerCount===1;
  return `${actor.kind}:${solo?this.soloFighter:actor.slot}:${actor.code}`;
 }
 /** Paint one pose on a menu card, feet on the given line. */
 drawFighter(c:CanvasRenderingContext2D,who:0|1,code:number,x:number,foot:number,scale:number):void{
  const art=this.art.get(`player:${who}:${code}`);if(!art)return;
  const b=art.bounds;
  c.drawImage(art.readableImage??art.image,x+b.x*scale,foot-b.height*scale,b.width*scale,b.height*scale);
 }
 private findArt(actor:NativeActor):LoadedArt|undefined {
  const direct=this.art.get(this.key(actor));if(direct&&(!direct.pattern||this.core.presentation.matchesChrPattern(direct.pattern)))return direct;
  if(actor.kind==='player'||(actor.attr&128&&!this.compactCodes.has(actor.code)))return undefined;
  // A palette-specific graphic may reuse a code from another CHR bank.
  // Rejecting its pattern must still allow the verified native-bank variant.
  for(const key of [`shared:${actor.attr&3}:${actor.code}`,`native:${actor.code}`]){
   const entries=this.variants.get(key)||[];
   for(let i=entries.length-1;i>=0;i--){const art=entries[i];if(art.pattern&&this.core.presentation.matchesChrPattern(art.pattern))return art;}
  }
  return undefined;
 }
 private async load():Promise<void>{
  try{
   const [catalogRes,manifestRes]=await Promise.all([fetch('/hdpack/native/catalog.json'),fetch('/hdpack/actors/manifest.json')]);
   if(!catalogRes.ok||!manifestRes.ok)throw Error('素材清单不可用');
   const catalog:NativeCatalog=await catalogRes.json(),manifest:{pages:Page[]}=await manifestRes.json();
   this.core.presentation.catalog=catalog;this.compactCodes=new Set(catalog.sprites.filter(s=>s.compact).map(s=>s.code));this.nativeSprites=new Map(catalog.sprites.map(s=>[s.code,s]));
   if(new URLSearchParams(location.search).get('effects')==='v2'){
    const candidate:{pages:Page[]}=await(await fetch('/hdpack/candidates/flash/manifest.json')).json();
    manifest.pages.push(...candidate.pages);
   }
   const entries=await Promise.all(manifest.pages.map(async page=>{
    const img=await loadArtImage(page.image);
    const work=document.createElement('canvas');work.width=img.width;work.height=img.height;const ctx=work.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(img,0,0);const data=ctx.getImageData(0,0,img.width,img.height).data;
    const cw=img.width/page.columns,ch=img.height/page.rows;
    return page.frames.map(frame=>{
     const ox=Math.round(frame.cell%page.columns*cw),oy=Math.round(Math.floor(frame.cell/page.columns)*ch);let minX=Math.ceil(cw),minY=Math.ceil(ch),maxX=-1,maxY=-1;
     // Runtime atlas crop only; original generated PNG and its alpha are preserved.
     for(let y=0;y<Math.floor(ch);y++)for(let x=0;x<Math.floor(cw);x++)if(data[((oy+y)*img.width+ox+x)*4+3]>=96){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
     if(maxX<0)throw Error(`空白人物帧 ${frame.code}`);
     // Isolate each alpha crop once. Reusing differently scaled atlas regions
     // can change Chromium's first-draw resampling for explosion frames.
     const crop=document.createElement('canvas');crop.width=maxX-minX+1;crop.height=maxY-minY+1;
     // Keep immutable sprite pixels in CPU-backed storage. A GPU reset
     // during a long session must not empty every cached actor at once.
     crop.getContext('2d',{willReadFrequently:true})!.putImageData(ctx.getImageData(ox+minX,oy+minY,crop.width,crop.height),0,0);
     const art:LoadedArt={image:crop,sx:0,sy:0,sw:crop.width,sh:crop.height,bounds:frame.nativeBounds,pattern:frame.chrPattern,recoil:frame.recoil};
     if(page.image.endsWith('/chandelier-laser-v2.png')){
      const beam=crop.getContext('2d')!,g=beam.createLinearGradient(0,0,crop.width,0);
      for(const [u,color] of [[0,'#153d3c'],[.16,'#16ac87'],[.38,'#7cf9ce'],[.5,'#ffffff'],[.62,'#7cf9ce'],[.84,'#16ac87'],[1,'#153d3c']] as const)g.addColorStop(u,color);
      beam.globalCompositeOperation='source-in';beam.fillStyle=g;beam.fillRect(0,0,crop.width,crop.height);
     }
     if(page.kind==='player'||page.image.includes('/soldiers-')){
      const lit=document.createElement('canvas');lit.width=crop.width;lit.height=crop.height;
      const pixels=ctx.getImageData(ox+minX,oy+minY,crop.width,crop.height);lightCombatPixels(pixels.data);lit.getContext('2d',{willReadFrequently:true})!.putImageData(pixels,0,0);art.readableImage=lit;
     }
     if(page.kind==='shared'&&page.palette===2&&frame.chrPattern&&frame.code>=21&&frame.code<=24)art.laserImage=createLaserArt(frame.code);
     if(frame.chrPattern){
      if(page.kind==='native'&&frame.code>=84&&frame.code<=88)art.electricImage=createElectricArt(this.nativeSprites.get(frame.code)!,frame.chrPattern,frame.nativeBounds);
      if(page.kind==='shared'&&page.palette===2&&frame.code>=21&&frame.code<=24)art.electricImage=createLaserArt(frame.code,true);
     }
     return [page.kind==='native'?`native:${frame.code}`:`${page.kind}:${page.kind==='player'?page.player:page.palette}:${frame.code}`,art] as const;
    });
   }));
   for(const rows of entries)for(const [key,value]of rows){this.art.set(key,value);const variants=this.variants.get(key)||[];variants.push(value);this.variants.set(key,variants);}
   this.status=`高清版 · 请选择模式与人数`;
  }catch(error){this.status=`人物素材未加载：${String(error)}`;console.error(error);}
 }
 private base(frame:Uint32Array):void{new Uint32Array(this.pixels.data.buffer).set(frame);this.rawCtx.putImageData(this.pixels,0,0);this.ctx.imageSmoothingEnabled=false;this.ctx.drawImage(this.raw,0,0,this.canvas.width,this.canvas.height);}
 public render(overlayOnly=false):void{
  const c=this.ctx,w=this.canvas.width,h=this.canvas.height,s=this.core.nativeScene.scene;
  this.replacedCount=0;if(overlayOnly)c.clearRect(0,0,w,h);else if(this.mode!=='hd'||!s?.supported||s.gameRoutine!==4||![3,4].includes(s.levelRoutine))this.base(this.core.frameBuffer);
  if(this.mode!=='classic'){c.save();if(this.mode==='split'){c.beginPath();c.rect(w/2,0,w/2,h);c.clip();}const menu=this.ending.render(c,this.core,w,h)||this.menu.render(c,this.core,w,h);c.restore();if(menu)return;}
  // Between a level and its card the ROM redraws its screen. Show black, not a
  // strip of half-drawn original tiles.
  // The scene record lags the ROM by a frame, so ask both: otherwise the old
  // level flashes back at full brightness after its fade-out.
  const ram=this.core.getRam();
  if(this.mode==='hd'&&s?.supported&&(s.gameRoutine===4||ram[0x18]===4)&&(![3,4].includes(s.levelRoutine)||![3,4].includes(ram[0x38])||ram[0x50]!==s.stage)){c.fillStyle='#000';c.fillRect(0,0,w,h);return;}
  if(this.mode==='classic'||!s?.supported||s.gameRoutine!==4||![3,4].includes(s.levelRoutine))return;
  c.save();if(this.mode==='split'){c.beginPath();c.rect(w/2,0,w/2,h);c.clip();}
  const fading=!overlayOnly&&this.mode==='hd'&&this.fade.render(c,this.core,w,h);
  if(!fading){
   if(!overlayOnly)this.base(this.core.presentation.pixels);
   const candidate=this.previewForStage(s.stage+1);
   if(this.artPreviewEnabled&&candidate&&!candidate.ready&&!this.previewLoading.has(s.stage)){
    this.previewLoading.add(s.stage);void candidate.ensureReady().catch(error=>{this.status=String(error);}).finally(()=>this.previewLoading.delete(s.stage));
   }
   const preview=candidate?.enabled&&candidate.ready&&candidate.supportsCamera(this.core)?candidate:undefined;
   if(!overlayOnly&&!preview){
    this.depth.render(c,this.core,w,h);
    this.scenes.render(c,this.core,this.depth,w,h);
    this.worldScenes.render(c,this.core,this.depth,w,h);
    this.terrain.render(c,this.core,w,h);
   }
   if(preview){preview.actorWidthScale=this.actorWidthScale;preview.actorsOnly=overlayOnly;preview.render(c,this.core,this.depth,w,h);preview.actorsOnly=false;}
   const activeWorld=preview||this.worldScenes;
   (preview&&this.trialBossesReady?this.trialBosses:this.bosses).render(c,this.core,this.depth,w,h,activeWorld,this.actorWidthScale);
   if(preview&&s.stage===6)preview.drawNestFloor(c,w,h);
   if(!preview)this.arenaBands.render(c,this.core,this.depth,w,h);
   if(!(preview&&s.stage===0))this.backgroundEffects.render(c,this.core,w,h,this.depth,preview?this.actorWidthScale:1);
   this.worldProps.imageTransform=preview?(image,x,y,nativeHeight)=>preview.enemyImage(image,{x,y},nativeHeight):undefined;
   this.worldProps.render(c,this.core,activeWorld,w,h,this.depth,this.actorWidthScale);
   if(this.mode==='hd')this.fade.capture(this.canvas,this.core);
  }
  c.scale(w/256,h/240);c.beginPath();c.rect(8,8,240,224);c.clip();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  const actorPreview=this.previewForStage(s.stage+1);
  const actors=[...this.core.presentation.replaced],dim=new Set<NativeActor>();
  if(this.artPreviewEnabled&&actorPreview?.ready){
   for(const a of s.players){
    if(a.state!==2){this.lastPose.delete(a.slot);continue;}

    if(actors.includes(a))continue;
    const previous=this.lastPose.get(a.slot);
    if(!previous||previous.stage!==s.stage||Math.abs(this.core.nativeScene.atmosphereFrame-previous.time)>5||
       Math.abs(previous.actor.x-a.x)>24||Math.abs(previous.actor.y-a.y)>24)continue;
    // Keep the native invulnerability pulse legible at low capture rates.
    const pose={...a,code:previous.actor.code,attr:previous.actor.attr};
    const art=this.findArt(pose);if(!art)continue;
    this.selected.set(pose,art);actors.push(pose);if(!a.visible)dim.add(pose);
   }
  }
  // The tank and the gunship simply vanish in the ROM; cover it with a blast.
  const clock=this.core.nativeScene.atmosphereFrame,heavy=s.stage===1?105:s.stage===0?33:-1;
  const machine=s.enemies.find(e=>e.type===heavy&&e.state),pilot=(this.trialBossesReady?this.trialBosses:this.bosses).helicopterPivot;
  if(machine&&machine.state>=7)this.wreck={x:s.stage===0?Math.max(24,Math.min(226,pilot??machine.x)):machine.x,y:s.stage===0?140:machine.y,time:clock,stage:s.stage};
  if(this.wreck){
   const {x,y,time,stage}=this.wreck,age=clock-time;
   if(s.stage!==stage||age<0||age>90)this.wreck=undefined;
   else if(!machine){
    c.save();c.translate(x,y);c.scale(this.actorWidthScale,1);
    drawBlast(c,age,52,17);
    const extra=stage===0?[[0,-34,6],[1,38,4],[2,62,14],[3,8,-18]]:[[0,-34,-6],[1,30,-14],[2,6,20]];
    for(const [i,u,v] of extra){c.save();c.translate(u,v);drawBlast(c,age-4-i*6,stage===0?36:30,40+i*23,.5);c.restore();}
    c.restore();
   }
  }
  // Draw the flexible spine under the individual live armour segments.
  if(s.stage===5&&actorPreview?.enabled){
   const parts=s.enemies.filter(e=>e.visible&&e.type===102&&e.code>=138&&e.code<=142);
   c.save();c.lineCap='round';
   for(let i=1;i<parts.length;i++){
    const a=parts[i-1],b=parts[i],dx=b.x-a.x,dy=b.y-a.y;
    if(Math.abs(a.slot-b.slot)!==1||Math.hypot(dx,dy)>28)continue;
    const angle=Math.atan2(dy,dx/this.actorWidthScale);
    c.save();c.translate(a.x,a.y);c.scale(this.actorWidthScale,1);c.rotate(angle);
    const length=Math.hypot(dx/this.actorWidthScale,dy);
    const skin=c.createLinearGradient(0,-8,0,8);
    skin.addColorStop(0,'#2a0e12');skin.addColorStop(.29,'#a76849');skin.addColorStop(.46,'#d6aa75');skin.addColorStop(.6,'#7c3325');skin.addColorStop(1,'#240e13');
    c.fillStyle=skin;c.fillRect(0,-7,length,14);
    for(let j=3;j<length;j+=4){
     c.beginPath();c.moveTo(j,-7);c.quadraticCurveTo(j-4,0,j,7);
     c.strokeStyle='#44171e';c.lineWidth=1.4;c.stroke();
     c.translate(.9,0);c.strokeStyle='#ecc799';c.lineWidth=.6;c.stroke();c.translate(-.9,0);
    }
    c.restore();
   }
   c.restore();
  }
  actors.sort((a,b)=>Number(a.kind==='projectile')-Number(b.kind==='projectile'));
  const launches=new Map<NativeActor,{x:number;y:number;distance:number;dx:number;dy:number}>();
  for(const actor of actors){
   let art=this.selected.get(actor);if(!art)continue;
   let pose=actor.code;
   if(actor.kind==='player'&&!s.overhead&&pose>=1&&pose<=5&&(actor.aim===2||actor.aim===10)){
    const sign=actor.aim===10?-1:1;
    if(s.projectiles.some(p=>p.visible&&p.code!==4&&(p.x-actor.x)*sign>=8&&(p.x-actor.x)*sign<=24&&Math.abs(p.y-actor.y+2)<=4)){
     const firing=this.findArt({...actor,code:pose+5});
     if(firing){art=firing;pose+=5;}
    }
   }
   let b=art.bounds;
   const grenade=s.stage===0&&actor.kind==='enemy'&&actor.type===6&&actor.code>=41&&actor.code<=48;
   if(grenade)b={x:-5,y:-5,width:10,height:10};
   if(s.stage===0&&actor.kind==='enemy'&&actor.type===33&&actor.code===167){
    const pivot=(actorPreview?.enabled&&this.trialBossesReady?this.trialBosses:this.bosses).helicopterPivot;
    if(pivot!==undefined){
     // The hull is aspect-corrected about its own centre. Follow the same socket.
     const offset=(pivot-actor.x)*(1-this.actorWidthScale)/this.actorWidthScale;
     b={x:offset-9,y:-11,width:18,height:18};
    }
   }
   if(s.stage===0&&this.artPreviewEnabled&&this.previewForStage(1)?.ready&&actor.kind==='player'&&actor.surface!==0&&actor.surface!==4&&this.core.nativeScene.ram[0xae+actor.slot]===0)b={...b,y:20-b.height};
   // Only the matched whole spider already contains this priority marker.
   if(s.stage===2&&actorPreview?.enabled&&actorPreview.ready&&this.trialBosses.matchedTiles>0&&
      actor.kind==='enemy'&&actor.type===0x4e&&actor.code===6&&(actor.attr&32))continue;
   if(s.stage===5&&actor.kind==='enemy'&&actor.type===102&&actor.code===142&&actorPreview?.enabled){
    c.save();
    const next=s.enemies.find(e=>e.type===102&&e.visible&&e.slot===actor.slot+1);
    const prior=s.enemies.find(e=>e.type===102&&e.visible&&e.slot===actor.slot-1);
    const a=prior??actor,z=next??actor;
    c.translate(actor.x,actor.y);c.scale(this.actorWidthScale,1);
    c.rotate(Math.atan2(z.y-a.y,(z.x-a.x)/this.actorWidthScale));
    const shell=c.createLinearGradient(0,-10,0,10);
    for(const [u,color] of [[0,'#391519'],[.2,'#9c5c43'],[.37,'#f3dfb6'],[.58,'#b28865'],[1,'#37131c']] as const)shell.addColorStop(u,color);
    for(let j=-1;j<=1;j++){
     c.save();c.translate(j*5,0);
     c.beginPath();c.moveTo(-5,-8);c.quadraticCurveTo(1,-11,5,-8);
     c.quadraticCurveTo(-1,0,5,8);c.quadraticCurveTo(1,11,-5,8);c.quadraticCurveTo(-10,0,-5,-8);
     c.fillStyle=shell;c.fill();c.lineWidth=.85;c.strokeStyle='#491e1b';c.stroke();c.restore();
    }
    c.restore();this.replacedCount++;continue;
   }
   const compact=actor.kind!=='player'&&this.compactCodes.has(actor.code);
   c.save();
   if(dim.has(actor)){
    c.globalAlpha=.78;c.shadowColor='#80dbff';c.shadowBlur=h/120;
   }
   if(!grenade&&[0,2].includes(s.stage)&&actorPreview?.enabled&&actorPreview.ready){
    const sprite=(actor.kind==='player'?this.core.presentation.catalog?.players:this.core.presentation.catalog?.sprites)?.find(v=>v.code===actor.code);
    if(sprite){const tiles=this.core.presentation.partialTiles.get(actor)||actorTiles(actor,sprite);
     // Align a background-priority body with its actual native tile footprint;
     // the old approximate art bounds can otherwise lower its head into leaves.
     if(actor.kind==='enemy'&&tiles.some(t=>t.attr&0x20)&&![55,56,57].includes(actor.code))b=sprite.bounds;
     if(actor.kind==='player'&&actor.surface===2&&this.core.nativeScene.ram[0xae+actor.slot]===0){
      const boot=s.stage===2&&this.artPreviewEnabled?actorPreview.quakeBootLine(actor):20;
      b={...b,y:boot-b.height};
     }
     // Hide tree shooters behind actual painted leaves, avoiding holes from unrelated CHR silhouettes.
     if(s.stage===2&&actor.kind==='enemy'&&actor.type===9&&tiles.some(t=>t.attr&32))b={...b,y:b.y-4};
     else actorPreview.clipBehindBackground(c,this.core,actor,tiles);
     // Water poses include native ripple tiles below the body origin.
     // Do not stretch a painted torso down into that ripple footprint.
     if(actor.kind==='player'&&actor.surface===4&&actor.code>=37&&actor.code<=43){c.beginPath();c.rect(8,8,240,Math.max(0,actor.y+3-8));c.clip();}
    }
   }
   if(actorPreview?.enabled&&actorPreview.ready&&[3,4,6,7].includes(s.stage)){
    const player=actor.kind==='player'&&actor.state===2&&actor.surface!==0&&actor.surface!==4&&this.core.nativeScene.ram[0xae+actor.slot]===0;
    const runner=actor.kind==='enemy'&&actor.state===2&&(
     actor.type===3&&((actor.code>=27&&actor.code<=31)||(actor.code>=49&&actor.code<=53))||
     actor.type===64&&actor.code>=102&&actor.code<=106);
    const guard=actor.kind==='enemy'&&actor.type===9&&[35,37].includes(actor.code)&&!(actor.attr&32);
    const stalk=s.stage===6&&actor.kind==='enemy'&&actor.type===59&&actor.code===145;
    if(player||runner||guard||stalk){
     const camera=actorPreview.camera,worldY=camera.y+actor.y;
     const foot=worldY+(player?12:runner?9:stalk?25:8);
     const lip=paintedTop(s.stage+1,camera.x+actor.x,foot);
     const inset=s.stage===4?3:2;
     b={...b,y:lip-worldY+inset-b.height};
    }
   }
   const surviving=this.core.presentation.partialTiles.get(actor);
   if(!grenade&&surviving&&actor.kind!=='player'&&!(actor.kind==='enemy'&&[3,64].includes(actor.type))){c.beginPath();for(const tile of surviving)c.rect(tile.x,tile.y+1,8,16);c.clip();}
   const native=actor.kind!=='player'&&!compact?this.nativeSprites.get(actor.code):undefined;
   if(!grenade&&native){const tiles=actorTiles(actor,native);if(tiles.length<native.tiles.length){c.beginPath();for(const tile of tiles)c.rect(tile.x,tile.y+1,8,16);c.clip();}}
   if(s.overhead&&actor.kind==='player'&&actor.code>=44&&actor.code<=58){
    const side=actor.code>=53&&actor.code<=55;
    const axial=actor.code<=46||actor.code>=56;
    const width=side?21:axial?13:16.5,height=side?26:29;
    b={x:b.x+(b.width-width)/2,y:15-height,width,height};
   }
   if(s.stage===1&&actor.kind==='player'&&actorPreview?.enabled){
    if(actorPreview.camera.y<=240){
     const lintel=153-actorPreview.camera.y;
     c.beginPath();c.rect(0,lintel,256,240);c.clip();
     if(actor.y<lintel+50)c.globalAlpha*=Math.max(.15,(actor.y-lintel+16)/66);
    }
   }
   // Locate the painted muzzle after foot registration and aspect correction.
   // Match by direction and distance so the nearer player owns a shared shot.
   if(actor.kind==='player'&&actor.state===2){
    const n=pose,sign=actor.aim>6?-1:1,dir=Math.min(actor.aim,12-actor.aim);
    const point=n>=6&&n<=11?[1,.36]:n>=12&&n<=16?[.97,.04]:n>=17&&n<=21?[.98,.55]:
     n===22||n===23?[1,.61]:n===24||n===25?[.88,0]:
     n>=44&&n<=46?[.44,.95]:n>=47&&n<=49?[.94,.76]:n>=50&&n<=52?[.98,.04]:
     n>=53&&n<=55?[1,.31]:n>=56&&n<=58?[.65,0]:
     n>=37&&n<=43?(dir===0?[.83,0]:dir===1?[1,.03]:[1,.42]):undefined;
    if(point){
     const x=actor.x+((actor.attr&64)?-1:1)*(b.x+(s.overhead&&n>=47&&n<=55?1-point[0]:point[0])*b.width)*this.actorWidthScale;
     const y=actor.y+b.y+b.height*point[1];
     const axis=n===24||n===25||n>=56&&n<=58||n>=44&&n<=46;
     const dx=axis?0:sign*this.actorWidthScale;
     const dy=n>=12&&n<=16||n>=50&&n<=52||n>=56&&n<=58||n===24||n===25?-1:
      n>=17&&n<=21||n>=44&&n<=49?1:n>=37&&n<=43&&dir<2?-1:0;
     for(const p of actors){
      if(p.kind!=='projectile'||p.code===4)continue;
      const u=p.x-x,v=p.y-y,distance=Math.hypot(u,v);
      if(distance>18||u*dx+v*dy< -5||Math.abs(u*dy-v*dx)>10||distance>=(launches.get(p)?.distance??19))continue;
      launches.set(p,{x,y,distance,dx,dy});
     }
    }
   }
   const muzzle=launches.get(actor);
   if(muzzle){
    const u=actor.x-muzzle.x,v=actor.y-muzzle.y;
    const {dx,dy}=muzzle;
    const along=Math.max(0,(u*dx+v*dy)/(dx*dx+dy*dy));
    const blend=Math.min(1,Math.max(0,(muzzle.distance-7)/11));
    const x=muzzle.x+along*dx*(1-blend)+u*blend,y=muzzle.y+along*dy*(1-blend)+v*blend;
    c.save();c.globalAlpha*=1-blend;
    c.beginPath();c.moveTo(muzzle.x,muzzle.y);c.lineTo(x,y);
    c.strokeStyle='#ff982b';c.lineWidth=1.8;c.stroke();
    c.strokeStyle='#fff5bc';c.lineWidth=.72;c.stroke();c.restore();
    c.translate(x-actor.x-(b.x+b.width/2)*this.actorWidthScale,y-actor.y-b.y-b.height/2);
   }
   c.translate(actor.x-(compact&&actor.y<8?1:0),actor.y);if(this.actorWidthScale!==1)c.scale(this.actorWidthScale,1);
   // Type 5 stores left as its default, opposite to the rifleman atlas.
   const throwing=actor.kind==='enemy'&&actor.type===5&&(actor.code===39||actor.code===40);
   if(!compact&&!!(actor.attr&64)!==throwing)c.scale(-1,1);
   // Native player vertical flips are encoded in the metasprite frame itself.
   let image=this.plasmaEnabled&&art.electricImage?art.electricImage:this.combatReadability?((actor.kind==='projectile'?art.laserImage:undefined)||art.readableImage||art.image):art.image;
   const specialEffect=image===art.laserImage||image===art.electricImage;
   if(actor.kind==='enemy'&&[0,2].includes(s.stage)&&actorPreview?.enabled&&actorPreview.ready)image=actorPreview.enemyImage(specialEffect?image:art.image,actor,b.height);
   // Separate overhead silhouettes from the high-contrast bone and steel tiles.
   if(s.overhead&&(actor.kind==='player'||actor.kind==='enemy')&&actorPreview?.enabled){
    c.shadowColor='rgba(4,3,12,.90)';c.shadowBlur=h/150;c.shadowOffsetY=h/200;
   }
   const pellet=(actor.kind==='projectile'||actor.kind==='enemy'&&[2,14].includes(actor.type))&&b.width<=10&&b.height<=10;
   if(pellet){c.shadowColor='#09040a';c.shadowBlur=h/340;c.shadowOffsetY=0;}
   const recoil=art.recoil||(specialEffect&&native?.tiles.some(t=>t.recoil));
   c.drawImage(image,0,0,image.width,image.height,b.x,b.y+(recoil&&actor.attr&4?1:0),b.width,b.height);if(pellet){c.fillStyle=actor.kind==="projectile"?"#fffde4":"#ffcc80";c.beginPath();c.arc(b.x+b.width/2,b.y+b.height/2,1.15,0,Math.PI*2);c.fill();}c.restore();this.replacedCount++;
   if(s.stage===2&&actorPreview?.enabled&&actorPreview.ready&&actor.kind==='enemy'&&actor.type===9&&(actor.attr&32))
    actorPreview.coverTreeShooter(c,this.core,actor);
  }
  if(actorPreview?.enabled)actorPreview.drawForeground(c,this.core);
  this.hud.render(c,this.actorWidthScale,s?.playerCount===1?this.soloFighter:0,this.hudInset);c.restore();if(fading)this.fade.finish(c,w,h);
 }
}
