import type {NesCore} from '../emu/NesCore';
import {alignPaintingBand,alignFloorBand} from './NativeLocalAlignment';
import {NativeSceneRefinement} from './NativeSceneRefinement';
import {nestFractures,drawNestFracture,type NestDamagePattern} from './NativeNestFracture';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
import {NativeWorldMapResolver,type WorldMapRow} from '../emu/NativeWorldMapResolver';
import {registerSceneImage,type SceneRegistrationMesh} from './NativeSceneRegistration';
import {NativeWorldAmbientRenderer,type WorldSteamEmitter} from './NativeWorldAmbientRenderer';
import {NativeWorldArenaRenderer} from './NativeWorldArenaRenderer';
import {drawWorldSceneBitmap,type SceneWind} from './NativeSceneWind';
import {drawWorldSceneWater,type SceneWater} from './NativeSceneWater';
import {NativeJungleQuakeRenderer} from './NativeJungleQuakeRenderer';
import {NativeElevatorRenderer} from './NativeElevatorRenderer';
import {NativeChandelierArena} from './NativeChandelierArena';
import {NativeCliffArena} from './NativeCliffArena';
import {NativeNestArena} from './NativeNestArena';
import {displayedVerticalScroll} from '../emu/NativeDisplayedScroll';
interface Rect {x:number;y:number;w:number;h:number}
interface Region {id:string;stage:number;image:string;source:string;clip:Rect;registration:Rect;coordinateSpace?:'native-camera';mesh?:SceneRegistrationMesh;wind?:SceneWind;water?:SceneWater[];blendBottom?:number;blendLeft?:number;blendRight?:number;restoreEmptyBackdrop?:boolean;effects?:WorldSteamEmitter[];preserveModules?:number[];preserveRects?:Rect[];preserveFloor?:{signature:string;palette:number[]};moduleOverrides?:Record<number,number>;requiredRam?:{address:number;value:number}}
interface LoadedRegion extends Region {bitmap:HTMLImageElement|HTMLCanvasElement;sources:Set<string>;damagePatterns?:NestDamagePattern[];blendTop?:number;nativeBackdropBelowThreshold?:boolean;backgroundSources?:Set<string>;mouthFloorSources?:Set<string>}
function regionOrder(r:Region):number{return r.moduleOverrides?2:r.blendBottom||r.blendLeft?1:0;}
function regionAlpha(r:Region&{blendTop?:number},x:number,y:number):number{return Math.round(255*Math.max(0,Math.min(1,r.blendBottom?(r.clip.y+r.clip.h-y)/r.blendBottom:1,r.blendLeft?(x-r.clip.x)/r.blendLeft:1,r.blendRight?(r.clip.x+r.clip.w-x)/r.blendRight:1,r.blendTop?(y-r.clip.y)/r.blendTop:1)));}

/** Continuous artwork addressed in ROM logical-map coordinates. This replaces
 * the visual region as a whole; original source rows authorize its placement.
 * The manifest stays disabled until geometry and rolling seams are accepted. */
export class NativeWorldSceneRenderer {
 public enabled=false;public replacedPixels=0;public resolvedRows=0;
 public readonly refinement=new NativeSceneRefinement();
 public supportsPreviewEnabled=new URLSearchParams(location.search).get('supports')==='v2';
 public supportsPreviewPixels=0;
 public alignmentEnabled=new URLSearchParams(location.search).get('alignment')==='v2';
 private aligned=new Map<string,LoadedRegion>();
 public slopePreviewEnabled=new URLSearchParams(location.search).get('slope')==='v2';
 private slopePatch:{image:HTMLImageElement;registration:Rect}|null=null;
 private supportsPreview:LoadedRegion|null=null;
 public rejectedSources:{key:string;expected:string[];y:number;col:number}[]=[];
 private regions:LoadedRegion[]=[];private resolver:NativeWorldMapResolver|null=null;
 private layer=document.createElement('canvas');private mask=document.createElement('canvas');
 private pixels:ImageData;private maskCtx:CanvasRenderingContext2D;
 private covered=new Uint8Array(256*240);
 private ambient=new NativeWorldAmbientRenderer();
 private arena=new NativeWorldArenaRenderer();
 private quake=new NativeJungleQuakeRenderer();
 private elevator=new NativeElevatorRenderer();
 private chandelier=new NativeChandelierArena();
 private cliffArena=new NativeCliffArena();
 private nestArena=new NativeNestArena();
 private drawPainting(c:CanvasRenderingContext2D,r:LoadedRegion,cx:number,cy:number,w:number,h:number,frame:number):void{
  this.refinement.render(c,r.id,cx,cy,w,h,()=>this.drawLocalPainting(c,r,cx,cy,w,h,frame));
 }
 private drawLocalPainting(c:CanvasRenderingContext2D,r:LoadedRegion,cx:number,cy:number,w:number,h:number,frame:number):void{
  if(!this.slopePreviewEnabled||!this.slopePatch||r.id!=='stage-1-upper-continuous'){this.drawBasePainting(c,r,cx,cy,w,h,frame);return;}
  const band=new Path2D();band.moveTo((1920-cx)*w/256,(584-cy)*h/240);band.lineTo((2080-cx)*w/256,(504-cy)*h/240);band.lineTo((2080-cx)*w/256,(536-cy)*h/240);band.lineTo((1920-cx)*w/256,(616-cy)*h/240);band.closePath();
  const outside=new Path2D();outside.rect(-10000,-10000,20000,20000);outside.addPath(band);
  c.save();c.clip(outside,'evenodd');this.drawBasePainting(c,r,cx,cy,w,h,frame);c.restore();
  c.save();c.clip(band);drawWorldSceneBitmap(c,this.slopePatch.image,this.slopePatch.registration,cx,cy,w,h,frame);c.restore();
 }
 private drawBasePainting(c:CanvasRenderingContext2D,r:LoadedRegion,cx:number,cy:number,w:number,h:number,frame:number):void{
  const original=this.alignmentEnabled&&r.id.includes('tower-')&&this.aligned.get(r.id)===r?this.regions.find(v=>v.id===r.id):undefined;
  // A single affine scale keeps brace lines straight and fixes both ends:
  // top432 and feet512. Clipping back to the old raster below456 bends them.
  if(original&&r.id==='stage-1-tower-supports-v5'){drawWorldSceneBitmap(c,r.bitmap,r.registration,cx,cy,w,h,frame,r.wind);return;}
  if(!original){drawWorldSceneBitmap(c,r.bitmap,r.registration,cx,cy,w,h,frame,r.wind);return;}
  const top=(408-cy)*h/240,bottom=(456-cy)*h/240;
  c.save();c.beginPath();c.rect(0,-10000,w,top+10000);c.rect(0,bottom,w,10000);c.clip();
  drawWorldSceneBitmap(c,original.bitmap,original.registration,cx,cy,w,h,frame,original.wind);c.restore();
  c.save();c.beginPath();c.rect(0,top,w,bottom-top);c.clip();drawWorldSceneBitmap(c,r.bitmap,r.registration,cx,cy,w,h,frame,r.wind);c.restore();
 }
 constructor(){this.mask.width=256;this.mask.height=240;this.maskCtx=this.mask.getContext('2d')!;this.pixels=this.maskCtx.createImageData(256,240);}
 async load(core:NesCore,internalPreview=false):Promise<void>{
  const response=await fetch('/hdpack/scenes/world/manifest.json');if(!response.ok)return;
  const manifest:{enabled:boolean;regions:Region[]}=await response.json();this.enabled=manifest.enabled||internalPreview;if(!this.enabled)return;
  const levels=await(await fetch('/hdpack/native/levels.json')).json();this.resolver=new NativeWorldMapResolver(levels.levels);
  await this.arena.load();
  await this.quake.load();
  await this.elevator.load();
  await this.chandelier.load();
  await this.cliffArena.load();
  await this.nestArena.load();
  await this.refinement.load();
  if(manifest.regions.some(r=>r.effects?.length))await this.ambient.load();
  this.regions=await Promise.all(manifest.regions.map(async r=>{const image=new Image();image.src=r.image;const [data]=await Promise.all([(await fetch(r.source)).json(),image.decode()]);const sources=new Set<string>(data.sources.map((v:any)=>`${v.sourceMode==='native-fortress-ground'?'fortress':v.sourceMode==='native-stomping-ground'?'stomp':'static'}/${v.cell}/${v.chrIndex}/${v.paletteSlot}/${v.signature}/${v.palette.join(',')}`));const backgroundSources=new Set<string>(data.sources.map((v:any)=>`${v.chrIndex}/${v.paletteSlot}/${v.signature}/${v.palette.join(',')}`));const mouthFloorSources=new Set<string>((data.mouthFloorSources||[]).map((v:any)=>`static/${v.cell}/${v.chrIndex}/${v.paletteSlot}/${v.signature}/${v.palette.join(',')}`));const bitmap=r.mesh?registerSceneImage(image,r.mesh,r.registration.w,r.registration.h):image;return {...r,bitmap,sources,backgroundSources,mouthFloorSources};}));core.nativeBackground.enabled=true;
  for(const r of this.regions){
   if(r.id==='stage-1-ascent-a')this.aligned.set(r.id,{...r,bitmap:alignFloorBand(r.bitmap,r.registration,[[768,872],[800,872],[1056,744],[1312,744],[1536,632],[1792,632]],[[768,880],[816,880],[1072,752],[1328,752],[1552,640],[1792,640]])});
   if(r.id==='stage-1-upper-continuous')this.aligned.set(r.id,{...r,bitmap:alignFloorBand(r.bitmap,r.registration,[[1728,632],[1824,632],[2080,512],[2320,512]],[[1728,640],[1840,640],[2096,512],[2320,512]])});
   if(r.id==='stage-1-tower-storey-v5')this.aligned.set(r.id,{...r,bitmap:alignPaintingBand(r.bitmap,152,80,[[0,0],[56,56],[64,72],[72,80]]),registration:{...r.registration,h:72},clip:{...r.clip,h:80}});
   if(r.id==='stage-1-tower-supports-v5')this.aligned.set(r.id,{...r,bitmap:alignPaintingBand(r.bitmap,144,72,[[0,0],[80,72]]),registration:{...r.registration,y:432,h:80},clip:{...r.clip,y:432,h:80}});
  }
  if(this.slopePreviewEnabled){
   const spec=await(await fetch('/hdpack/candidates/alignment/manifest.json')).json();
   if(spec.measuredColumnsAccepted&&spec.previewEligible!==false){const image=new Image();image.src=spec.image;await image.decode();this.slopePatch={image,registration:spec.registration};}
  }
  if(this.supportsPreviewEnabled){
   const original=this.regions.find(r=>r.id==='stage-1-tower-supports-v5');
   if(!original)throw Error('Support preview requires the installed source guard');
   const spec:{image:string;crop:number[];registration:Rect;fullGeometryAccepted?:boolean}=await(await fetch('/hdpack/candidates/supports/manifest.json')).json();
   if(spec.fullGeometryAccepted!==true)return;
   const image=new Image();image.src=spec.image;await image.decode();const [x,y,right,bottom]=spec.crop;
   if(x<0||y<0||right>image.width||bottom>image.height||right<=x||bottom<=y)throw Error('Invalid support crop');
   const source=document.createElement('canvas');source.width=image.width;source.height=image.height;const c=source.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0);
   const bitmap=document.createElement('canvas');bitmap.width=right-x;bitmap.height=bottom-y;bitmap.getContext('2d')!.putImageData(c.getImageData(x,y,bitmap.width,bitmap.height),0,0);
   // Keep the installed source guard and clip, including its upper boundary.
   // The preview does not authorize clearing the historical storey's8px band.
   this.supportsPreview={...original,id:'stage-1-supports-preview',image:spec.image,mesh:undefined,bitmap,registration:spec.registration};
  }
 }
 /** Only for an independently matched complete native object footprint. Its
  * full CHR/palette pattern supplies permission when dynamic writes replaced
  * floor tiles. Caller must retain sprite and native border protection. */
 renderKnownObjectBackdrop(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number,rect:Rect,depth?:NativeDepthRenderer):boolean{
  const scene=core.nativeScene.scene,ram=core.nativeScene.ram;if(!this.enabled||!scene)return false;
  if(this.nestArena.active(core))return this.nestArena.renderBackdrop(ctx,core,w,h,rect,depth);
  if(ram[0x61]>1)return this.arena.renderBackdrop(ctx,core,w,h,rect);
  const cameraX=ram[0x63]*256+ram[0xfd],cameraY=ram[0x82]*240+ram[0xfc],wx=rect.x+cameraX,wy=rect.y+cameraY;
  const regions=this.regions.map(r=>this.alignmentEnabled?(this.aligned.get(r.id)||r):r).filter(r=>r.stage===scene.stage+1&&r.coordinateSpace==='native-camera'&&!r.moduleOverrides&&(!r.requiredRam||ram[r.requiredRam.address]===r.requiredRam.value)).sort((a,b)=>regionOrder(a)-regionOrder(b));
  if(!regions.some(r=>wx>=r.clip.x+(r.blendLeft||0)&&wy>=r.clip.y&&wx+rect.w<=r.clip.x+r.clip.w&&wy+rect.h<=r.clip.y+r.clip.h-(r.blendBottom||0)))return false;
  if(depth){ctx.save();ctx.beginPath();ctx.rect(rect.x*w/256,rect.y*h/240,rect.w*w/256,rect.h*h/240);ctx.clip();depth.renderBackdrop(ctx,core,w,h);ctx.restore();}
  if(this.layer.width!==w||this.layer.height!==h){this.layer.width=w;this.layer.height=h;}const c=this.layer.getContext('2d')!;
  for(const r of regions){const mask=this.pixels.data;mask.fill(0);let count=0;for(let y=Math.max(8,rect.y);y<Math.min(232,rect.y+rect.h);y++)for(let x=Math.max(8,rect.x);x<Math.min(248,rect.x+rect.w);x++){
   const xx=x+cameraX,yy=y+cameraY;if(xx<r.clip.x||xx>=r.clip.x+r.clip.w||yy<r.clip.y||yy>=r.clip.y+r.clip.h)continue;
   mask[(y*256+x)*4+3]=regionAlpha(r,xx,yy);count++;
  }if(!count)continue;this.maskCtx.putImageData(this.pixels,0,0);c.clearRect(0,0,w,h);c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=true;const a=r.registration;this.drawPainting(c,r,cameraX,cameraY,w,h,core.nativeScene.atmosphereFrame);drawWorldSceneWater(c,r.bitmap,a,cameraX,cameraY,w,h,core.nativeScene.atmosphereFrame,r.water);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,w,h);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);}
  return true;
 }
 render(ctx:CanvasRenderingContext2D,core:NesCore,depth:NativeDepthRenderer,w:number,h:number):void{
  this.replacedPixels=0;this.resolvedRows=0;this.supportsPreviewPixels=0;this.refinement.drawn=0;this.rejectedSources=[];this.covered.fill(0);const s=core.nativeScene.scene;
  if(!this.enabled||!this.resolver||!s?.supported||s.gameRoutine!==4||![3,4].includes(s.levelRoutine))return;
  if(this.nestArena.active(core)){this.nestArena.render(ctx,core,depth,w,h);this.replacedPixels=this.nestArena.replacedPixels;return;}
  if(this.chandelier.active(core)){this.chandelier.render(ctx,core,depth,w,h);this.replacedPixels=this.chandelier.replacedPixels;return;}
  if(this.cliffArena.active(core)){this.cliffArena.render(ctx,core,depth,w,h);this.replacedPixels=this.cliffArena.replacedPixels;return;}
  if(this.arena.active(core)){this.arena.render(ctx,core,w,h);this.replacedPixels=this.arena.replacedPixels;return;}
  if(s.levelRoutine!==3)return;
  const regions=this.regions.map(r=>this.alignmentEnabled?(this.aligned.get(r.id)||r):r).filter(r=>r.stage===s.stage+1).map(r=>this.supportsPreviewEnabled&&this.supportsPreview&&r.id==='stage-1-tower-supports-v5'?this.supportsPreview:r).sort((a,b)=>regionOrder(a)-regionOrder(b));if(!regions.length)return;
  const bg=core.nativeBackground,rows=this.resolver.resolve(s.stage+1,core.nativeScene.ram,bg.rows);this.resolvedRows=rows.length;
  if(this.layer.width!==w||this.layer.height!==h){this.layer.width=w;this.layer.height=h;}
  const c=this.layer.getContext('2d')!,ram=core.nativeScene.ram,displayScroll=displayedVerticalScroll(s.stage+1,ram,bg.rows);
  for(const region of regions){
   if(region.requiredRam&&ram[region.requiredRam.address]!==region.requiredRam.value)continue;
   const regionRows:WorldMapRow[]=region.moduleOverrides?this.resolver.resolve(s.stage+1,ram,bg.rows,region.moduleOverrides):rows;
   // Source-layout coordinates prove tile identity. They cannot position the
   // artwork: original Y_SCROLL wraps at 240 while a stored map cell has 256
   // rows. Horizontal/vertical writers may alias its final 16 source rows.
   const physical=region.coordinateSpace==='native-camera',fortress=rows.some(r=>r.sourceMode==='native-fortress-ground');if(physical&&ram[0x61]>1&&!fortress)continue;
   const translations=physical&&!fortress?[`${ram[0x63]*256+ram[0xfd]}:${ram[0x82]*240+displayScroll}`]:[...new Set(rows.map(r=>`${r.worldX}:${r.worldY-r.y}`))];
   for(const translation of translations){
   const [cameraX,cameraY]=translation.split(':').map(Number),data=this.pixels.data;data.fill(0);let count=0;const backdropRuns:{x:number;y:number;w:number}[]=[];
   for(const r of regionRows){if(r.worldX!==cameraX||(!physical||fortress)&&r.worldY-r.y!==cameraY||r.y<8||r.y>=232)continue;const row=bg.rows[r.y]!;if(physical&&row.fineY!==((r.displayedWorldY??(fortress?r.worldY:displayScroll+r.y))&7))continue;const artY=r.displayedWorldY??(physical?cameraY+r.y:r.worldY);
    for(let col=0;col<32;col++){
     const tile=bg.tiles[row.tiles[col]],worldTileX=cameraX+col*8-row.fineX;if(!tile)continue;
     // The nest's native zero tile is written after shell destruction.
     // Exact observed pattern/palette evidence remains mandatory; this never
     // authorizes foreground material.
     const nativeBackdrop=s.stage===6&&r.columns?.[col]===false&&region.nativeBackdropBelowThreshold&&row.indices[col]===0&&row.indices[col]<ram[0x3d0]&&region.backgroundSources?.has(`${row.indices[col]}/${row.paletteSlots?.[col]}/${tile.signature}/${row.palettes[col].join(',')}`);
     const cell=`${Math.floor(worldTileX/256)},${Math.floor(r.worldY/256)}`,sourceScope=r.sourceMode==='native-fortress-ground'?'fortress':r.sourceMode==='native-stomping-ground'?'stomp':'static',key=`${sourceScope}/${cell}/${row.indices[col]}/${row.paletteSlots?.[col]}/${tile.signature}/${row.palettes[col].join(',')}`;
     // Mouth-pit closure writes floor over the static map. Only independently
     // observed floor tuples in the same source cell may restore this artwork.
     const mouthFloor=s.stage===5&&sourceScope==='static'&&region.mouthFloorSources?.has(key);
     if(r.columns?.[col]===false&&!nativeBackdrop&&!mouthFloor&&r.sourceMode!=='native-stomping-ground')continue;
     // Native background guns can equal their initial static map image. Keep
     // their complete original module footprint under independent ownership,
     // even before their first CHR change or after native destruction.
     const verifiedFloor=region.preserveFloor&&tile.signature===region.preserveFloor.signature&&region.preserveFloor.palette.every((v,i)=>i===0||!tile.signature.includes(String(i))||row.palettes[col][i]===v);
     if(region.preserveModules?.includes(this.resolver.moduleAt(s.stage+1,worldTileX,r.worldY)??-1)&&!verifiedFloor)continue;
     if(worldTileX+8<=region.clip.x||worldTileX>=region.clip.x+region.clip.w||artY<region.clip.y||artY>=region.clip.y+region.clip.h)continue;
     if(region.preserveRects?.some(rect=>worldTileX>=rect.x&&worldTileX+8<=rect.x+rect.w&&artY>=rect.y&&artY<rect.y+rect.h))continue;
     if(!region.sources.has(key)&&!nativeBackdrop&&!mouthFloor){if(this.rejectedSources.length<16&&!this.rejectedSources.some(v=>v.key===key))this.rejectedSources.push({key,expected:[...region.sources].filter(k=>k.startsWith(`${sourceScope}/${cell}/${row.indices[col]}/`)),y:r.y,col});continue;}
     if(nativeBackdrop||region.restoreEmptyBackdrop)backdropRuns.push({x:col*8-row.fineX,y:r.y,w:8});
     for(let dx=0;dx<8;dx++){const x=col*8-row.fineX+dx,wx=cameraX+x,wy=artY;if(x<8||x>=248||wx<region.clip.x||wx>=region.clip.x+region.clip.w||wy<region.clip.y||wy>=region.clip.y+region.clip.h)continue;const i=r.y*256+x;if(core.presentation.spriteVisible[i]||region.restoreEmptyBackdrop&&!core.presentation.backgroundEmpty[i])continue;const alpha=regionAlpha(region,wx,wy);data[i*4+3]=alpha;count++;if(alpha&&!this.covered[i]){this.covered[i]=1;this.replacedPixels++;}}
    }
   }
   const fractures=s.stage===6&&region.damagePatterns?nestFractures(bg,region.damagePatterns).filter(f=>f.x+cameraX>=region.clip.x&&f.x+cameraX+16<=region.clip.x+region.clip.w&&f.y+cameraY>=region.clip.y&&f.y+cameraY+16<=region.clip.y+region.clip.h):[];
   for(const f of fractures)for(let y=f.y;y<f.y+16;y++)for(let x=f.x;x<f.x+16;x++){const i=y*256+x;if(core.presentation.spriteVisible[i])continue;data[i*4+3]=255;count++;if(!this.covered[i]){this.covered[i]=1;this.replacedPixels++;}}
   if(!count)continue;if(region===this.supportsPreview)this.supportsPreviewPixels+=count;this.maskCtx.putImageData(this.pixels,0,0);c.clearRect(0,0,w,h);c.globalCompositeOperation='source-over';depth.renderBackdrop(c,core,w,h);
   const a=region.registration;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';this.drawPainting(c,region,cameraX,cameraY,w,h,core.nativeScene.atmosphereFrame);drawWorldSceneWater(c,region.bitmap,a,cameraX,cameraY,w,h,core.nativeScene.atmosphereFrame,region.water);
   for(const delta of new Set(regionRows.filter(r=>r.displayedWorldY!==undefined).map(r=>r.displayedWorldY!-cameraY-r.y))){c.save();c.beginPath();for(const row of regionRows)if(row.displayedWorldY!==undefined&&row.displayedWorldY-cameraY-row.y===delta)c.rect(0,row.y*h/240,w,h/240);c.clip();this.drawPainting(c,region,cameraX,cameraY+delta,w,h,core.nativeScene.atmosphereFrame);c.restore();}
   if(backdropRuns.length){c.save();c.beginPath();for(const run of backdropRuns)c.rect(run.x*w/256,run.y*h/240,run.w*w/256,h/240);c.clip();depth.renderBackdrop(c,core,w,h);c.restore();}
   for(const f of fractures)drawNestFracture(c,f,w,h);
   if(physical&&region.effects?.length)this.ambient.render(c,region.effects,core.nativeScene.atmosphereFrame,cameraX,cameraY,w,h);
   c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,w,h);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);
   }
  }
  this.quake.render(ctx,core,depth,this.regions,w,h);for(let i=0;i<this.covered.length;i++)if(this.quake.coverage[i]&&!this.covered[i]){this.covered[i]=1;this.replacedPixels++;}
  this.elevator.render(ctx,core,depth,w,h,this);for(let i=0;i<this.covered.length;i++)if(this.elevator.coverage[i]&&!this.covered[i]){this.covered[i]=1;this.replacedPixels++;}
 }
}
