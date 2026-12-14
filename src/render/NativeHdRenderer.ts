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
 public readonly stage3Preview=new NativeStage3ArtPreview();
 public readonly stage5Preview=new NativeStage3ArtPreview(5);
 private readonly otherPreviews=new Map([1,2,4,6,7,8].map(stage=>[stage,new NativeStage3ArtPreview(stage)]));
 public artPreviewEnabled=false;
 private previewLoading=new Set<number>();
 public previewForStage(stage:number){return stage===3?this.stage3Preview:stage===5?this.stage5Preview:this.otherPreviews.get(stage);}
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
 private selected=new WeakMap<NativeActor,LoadedArt>();
 constructor(private canvas:HTMLCanvasElement,private core:NesCore){
  this.hud=new NativeHudRenderer(core);
  this.ctx=canvas.getContext('2d')!;this.raw.width=256;this.raw.height=240;this.rawCtx=this.raw.getContext('2d')!;this.pixels=this.rawCtx.createImageData(256,240);
  core.presentation.canReplace=actor=>{const art=this.findArt(actor);if(art)this.selected.set(actor,art);return!!art;};
  this.assetsReady=Promise.all([this.load(),this.worldProps.load().catch(error=>console.error(error)),this.worldScenes.load(core).catch(error=>console.error(error)),this.arenaBands.load().catch(error=>console.error(error)),this.ending.load().catch(error=>console.error(error)),this.menu.load().catch(error=>console.error(error)),this.depth.load().catch(error=>console.error(error)),this.scenes.load(core).catch(error=>console.error(error)),this.bosses.load(core).catch(error=>console.error(error)),this.backgroundEffects.load(core).catch(error=>console.error(error)),this.hud.load().catch(error=>console.error(error))]).then(()=>{
   if(this.depth.readyStages.length!==8)this.status+=' · 远景加载不完整';
   return this.terrain.load(core);
  });
 }
 private key(actor:NativeActor):string{return actor.kind==='enemy'?`enemy:${actor.attr&3}:${actor.code}`:`${actor.kind}:${actor.slot}:${actor.code}`;}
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
    const img=new Image();img.src=page.image;await img.decode();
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
     crop.getContext('2d')!.putImageData(ctx.getImageData(ox+minX,oy+minY,crop.width,crop.height),0,0);
     const art:LoadedArt={image:crop,sx:0,sy:0,sw:crop.width,sh:crop.height,bounds:frame.nativeBounds,pattern:frame.chrPattern,recoil:frame.recoil};
     if(page.kind==='player'||page.image.includes('/soldiers-')){
      const lit=document.createElement('canvas');lit.width=crop.width;lit.height=crop.height;
      const pixels=ctx.getImageData(ox+minX,oy+minY,crop.width,crop.height);lightCombatPixels(pixels.data);lit.getContext('2d')!.putImageData(pixels,0,0);art.readableImage=lit;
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
   this.status=`高清角色与场景远景接入版 · 前景、异形和 Boss 美术制作中`;
  }catch(error){this.status=`人物素材未加载：${String(error)}`;console.error(error);}
 }
 private base(frame:Uint32Array):void{new Uint32Array(this.pixels.data.buffer).set(frame);this.rawCtx.putImageData(this.pixels,0,0);this.ctx.imageSmoothingEnabled=false;this.ctx.drawImage(this.raw,0,0,this.canvas.width,this.canvas.height);}
 public render(overlayOnly=false):void{
  const c=this.ctx,w=this.canvas.width,h=this.canvas.height,s=this.core.nativeScene.scene;
  this.replacedCount=0;if(overlayOnly)c.clearRect(0,0,w,h);else this.base(this.core.frameBuffer);
  if(this.mode!=='classic'){c.save();if(this.mode==='split'){c.beginPath();c.rect(w/2,0,w/2,h);c.clip();}const menu=this.ending.render(c,this.core,w,h)||this.menu.render(c,this.core,w,h);c.restore();if(menu)return;}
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
   if(!overlayOnly){
    this.depth.render(c,this.core,w,h);
    this.scenes.render(c,this.core,this.depth,w,h);
    this.worldScenes.render(c,this.core,this.depth,w,h);
    this.terrain.render(c,this.core,w,h);
   }
   if(preview){preview.actorWidthScale=this.actorWidthScale;preview.actorsOnly=overlayOnly;preview.render(c,this.core,this.depth,w,h);preview.actorsOnly=false;}
   const activeWorld=preview||this.worldScenes;
   (preview&&this.trialBossesReady?this.trialBosses:this.bosses).render(c,this.core,this.depth,w,h,activeWorld,this.actorWidthScale);
   if(!preview)this.arenaBands.render(c,this.core,this.depth,w,h);
   if(!(preview&&s.stage===0))this.backgroundEffects.render(c,this.core,w,h,this.depth,preview?this.actorWidthScale:1);
   this.worldProps.imageTransform=preview?(image,x,y,nativeHeight)=>preview.enemyImage(image,{x,y},nativeHeight):undefined;
   this.worldProps.render(c,this.core,activeWorld,w,h,this.depth,this.actorWidthScale);
   if(this.mode==='hd')this.fade.capture(this.canvas,this.core);
  }
  c.scale(w/256,h/240);c.beginPath();c.rect(8,8,240,224);c.clip();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  const actorPreview=this.previewForStage(s.stage+1);
  for(const actor of this.core.presentation.replaced){const art=this.selected.get(actor);if(!art)continue;let b=art.bounds;
   if(s.stage===0&&this.artPreviewEnabled&&this.previewForStage(1)?.ready&&actor.kind==='player'&&actor.surface!==0&&actor.surface!==4&&this.core.nativeScene.ram[0xae+actor.slot]===0)b={...b,y:20-b.height};
   // Only the matched whole spider already contains this priority marker.
   if(s.stage===2&&actorPreview?.enabled&&actorPreview.ready&&this.trialBosses.matchedTiles>0&&
      actor.kind==='enemy'&&actor.type===0x4e&&actor.code===6&&(actor.attr&32))continue;
   const compact=actor.kind!=='player'&&this.compactCodes.has(actor.code);
   c.save();
   if([0,2].includes(s.stage)&&actorPreview?.enabled&&actorPreview.ready){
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
   const surviving=this.core.presentation.partialTiles.get(actor);
   if(surviving){c.beginPath();for(const tile of surviving)c.rect(tile.x,tile.y+1,8,16);c.clip();}
   const native=actor.kind!=='player'&&!compact?this.nativeSprites.get(actor.code):undefined;
   if(native){const tiles=actorTiles(actor,native);if(tiles.length<native.tiles.length){c.beginPath();for(const tile of tiles)c.rect(tile.x,tile.y+1,8,16);c.clip();}}
   c.translate(actor.x-(compact&&actor.y<8?1:0),actor.y);if(this.actorWidthScale!==1)c.scale(this.actorWidthScale,1);if(actor.attr&64&&!compact)c.scale(-1,1);
   // Native player vertical flips are encoded in the metasprite frame itself.
   let image=this.plasmaEnabled&&art.electricImage?art.electricImage:this.combatReadability?((actor.kind==='projectile'?art.laserImage:undefined)||art.readableImage||art.image):art.image;
   const specialEffect=image===art.laserImage||image===art.electricImage;
   if(actor.kind==='enemy'&&[0,2].includes(s.stage)&&actorPreview?.enabled&&actorPreview.ready)image=actorPreview.enemyImage(specialEffect?image:art.image,actor,b.height);
   // Separate overhead silhouettes from the high-contrast bone and steel tiles.
   if(s.overhead&&(actor.kind==='player'||actor.kind==='enemy')&&actorPreview?.enabled){
    c.shadowColor='rgba(4,3,12,.90)';c.shadowBlur=h/150;c.shadowOffsetY=h/200;
   }
   const recoil=art.recoil||(specialEffect&&native?.tiles.some(t=>t.recoil));
   c.drawImage(image,0,0,image.width,image.height,b.x,b.y+(recoil&&actor.attr&4?1:0),b.width,b.height);c.restore();this.replacedCount++;
   if(s.stage===2&&actorPreview?.enabled&&actorPreview.ready&&actor.kind==='enemy'&&actor.type===9&&(actor.attr&32))
    actorPreview.coverTreeShooter(c,this.core,actor);
  }
  this.hud.render(c,this.actorWidthScale);c.restore();if(fading)this.fade.finish(c,w,h);
 }
}
