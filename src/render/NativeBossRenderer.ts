import {AltarPoses} from './AltarPoses';
import type {NesCore} from '../emu/NesCore';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
import type {NativeWorldSceneRenderer} from './NativeWorldSceneRenderer';
import {locateNativeBoss,nativeBossTileMatches,nativeFortressPartBottom,matchNativeBossRegion,matchNativeBossPalette,type BossPattern,type BossRegion} from './NativeBossFrames';
import {Helicopter} from './Helicopter';
interface Overlay {image:string;sx:number;sy:number;sw:number;sh:number;x:number;y:number;width:number;height:number}
interface Frame extends BossPattern {frame:number;image?:string;cell?:number;atlasColumns?:number;atlasRows?:number;palettes?:number[][];overlays?:Overlay[]}
interface Part extends Frame {kind:string;cell:number;palettes?:number[][];useBody?:boolean}
interface PartSheet {columns:number;rows:number;image:string;parts:Part[]}
interface Pack {stationaryRailSignature?:string;stage:number;enemyType:number;activeMinState?:number;activeStates?:number[];alternateActivation?:{enemyType:number;states:number[];frames:number[]};anchorMinMatches?:number;uniqueAnchor?:boolean;exactBodyPalette?:boolean;frames:Frame[];wholeFrames?:boolean;repeatBottomRows?:number;residualFrames?:number[];sceneryFrames?:number[];partUnderlay?:"body";dynamicRegions:BossRegion[];rotorRegions?:BossRegion[];floor?:{signature:string;colorIndex:number;palette?:number[];image?:string};floorHalo?:{right:number;bottom:number;samples:{x:number;y:number;signature:string;palette:number[]}[]};parts:PartSheet;extraPartSheets?:PartSheet[]}
interface ImageCrop {image:HTMLImageElement;sx:number;sy:number;sw:number;sh:number}
export class NativeBossRenderer {
 public matchedTiles=0;public partsDrawn=0;public ready=false;
 get helicopterPivot(){return this.bodies[1].helicopterPivot}
 private bodies=[new NativeBossBodyRenderer(6,'stage-6-face'),...Array.from({length:8},(_,i)=>new NativeBossBodyRenderer(i+1)),new NativeBossBodyRenderer(3,'stage-3-spider'),new NativeBossBodyRenderer(6,'stage-6-entrance'),new NativeBossBodyRenderer(1,'stage-1-intro'),new NativeBossBodyRenderer(1,'stage-1-intro-storm')];
 async load(core:NesCore,trial=false):Promise<void>{await Promise.all(this.bodies.map(b=>b.load(core,trial)));this.ready=this.bodies.some(b=>b.ready);}
 render(ctx:CanvasRenderingContext2D,core:NesCore,depth:NativeDepthRenderer,width:number,height:number,world?:NativeWorldSceneRenderer,widthScale=1):void {
  this.matchedTiles=0;this.partsDrawn=0;for(const b of this.bodies){b.render(ctx,core,depth,width,height,world,widthScale);this.matchedTiles+=b.matchedTiles;this.partsDrawn+=b.partsDrawn;}
 }
}
/** Screen line of the parapet the gunship goes down behind. */
const ROOF=169;
const extents=new WeakMap<Part,{x:number;y:number;w:number;h:number}>();
function drawnBounds(p:Part){
 const known=extents.get(p);if(known)return known;
 let x1=p.columns*8,y1=p.rows*8,x2=-1,y2=-1;
 p.signatures.forEach((s,i)=>{for(let k=0;k<64;k++)if(s[k]!=='0'){const x=i%p.columns*8+k%8,y=Math.floor(i/p.columns)*8+(k>>3);x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);}});
 const b={x:x1,y:y1,w:x2-x1+1,h:y2-y1+1};extents.set(p,b);return b;
}
/** Whole native background bosses with independently observed moving parts.
 * Source signatures are checked on the displayed frame, never predicted from AI. */
class NativeBossBodyRenderer {
 public ready=false;public matchedTiles=0;public partsDrawn=0;
 private introRopeOnly=false;
 helicopterPivot?:number;
 private pack?:Pack;private images=new Map<number,HTMLImageElement|HTMLCanvasElement>();private parts=new Map<Part,ImageCrop>();
 private altar?:AltarPoses;
 private overlays=new Map<Overlay,HTMLImageElement>();
 private floorImage?:HTMLImageElement;
 private skull=false;
 private helicopter?:Helicopter;private poses=new Map<BossRegion,Part>();
 private arch=false;
 private layer=document.createElement('canvas');private mask=document.createElement('canvas');private maskCtx:CanvasRenderingContext2D;private pixels:ImageData;
 constructor(private stage:number,private directory=`stage-${stage}`){this.mask.width=256;this.mask.height=240;this.maskCtx=this.mask.getContext('2d')!;this.pixels=this.maskCtx.createImageData(256,240);}
 async load(core:NesCore,trial=false):Promise<void>{
  this.introRopeOnly=trial&&this.directory==='stage-1-intro-storm';
  const override=trial&&[3,6].includes(this.stage)&&this.directory===`stage-${this.stage}`;
  this.skull=trial&&(this.directory==='stage-6'||this.directory==='stage-6-entrance');
  this.arch=trial&&this.directory==='stage-6-face';
  const spiderOverride=trial&&this.stage===3&&this.directory==='stage-3-spider';
  const response=await fetch(spiderOverride?'/hdpack/scenes/stage-3-night-reference/spider-feet/manifest.json':override?`/hdpack/scenes/stage-${this.stage}-preview-b/boss-${this.directory}.json`:`/hdpack/bosses/${this.directory}/manifest.json`);if(!response.ok||!response.headers.get('content-type')?.includes('json'))return;this.pack=await response.json();
  await Promise.all(this.pack!.frames.filter(f=>f.image).map(async f=>{const image=new Image();image.src=this.skull?'/hdpack/bosses/stage-6/skull-f.png':f.image!;await image.decode();
   if(f.cell!==undefined&&f.atlasColumns&&f.atlasRows){const crop=document.createElement('canvas'),cw=image.width/f.atlasColumns,ch=image.height/f.atlasRows;crop.width=Math.round(cw);crop.height=Math.round(ch);crop.getContext('2d')!.drawImage(image,f.cell%f.atlasColumns*cw,Math.floor(f.cell/f.atlasColumns)*ch,cw,ch,0,0,crop.width,crop.height);this.images.set(f.frame,crop);}else this.images.set(f.frame,image);
  }));
  await Promise.all(this.pack!.frames.flatMap(f=>f.overlays||[]).map(async o=>{const image=new Image();image.src=o.image;await image.decode();this.overlays.set(o,image);}));
  if(this.pack!.floor?.image){const image=new Image();image.src=this.pack!.floor!.image!;await image.decode();this.floorImage=image;}
  const pack=this.pack!;
  for(const sheet of [pack.parts,...(pack.extraPartSheets||[])]){
  if(!sheet.image)continue;const image=new Image();image.src=sheet.image;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0);const pixels=c.getImageData(0,0,image.width,image.height).data,cw=image.width/sheet.columns,ch=image.height/sheet.rows;
  for(const part of sheet.parts){const ox=Math.round(part.cell%sheet.columns*cw),oy=Math.round(Math.floor(part.cell/sheet.columns)*ch);let x1=Math.ceil(cw),y1=Math.ceil(ch),x2=-1,y2=-1;
   for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(pixels[((oy+y)*image.width+ox+x)*4+3]>=96){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);}
   if(x2>=0)this.parts.set(part,{image,sx:ox+x1,sy:oy+y1,sw:x2-x1+1,sh:y2-y1+1});
  }
  }
  pack.parts.parts.push(...(pack.extraPartSheets||[]).flatMap(s=>s.parts));
  if(this.directory==='stage-7'&&this.images.has(0)){const sheet=this.parts.get(pack.parts.parts.find(p=>p.kind==='head'&&p.frame===0)!);if(sheet)this.altar=new AltarPoses(this.images.get(0)!,sheet.image);}
  if(trial&&this.directory==='stage-1'&&this.images.has(5)&&this.images.has(0))this.helicopter=new Helicopter(this.images.get(5)!,this.images.get(0)!);
  this.ready=this.images.size>0;core.nativeBackground.enabled=true;
 }
 render(ctx:CanvasRenderingContext2D,core:NesCore,depth:NativeDepthRenderer,width:number,height:number,world?:NativeWorldSceneRenderer,widthScale=1):void {
  this.helicopterPivot=undefined;this.matchedTiles=0;this.partsDrawn=0;const pack=this.pack,scene=core.nativeScene.scene;
  if(!this.ready||!pack||!scene||scene.stage+1!==pack.stage)return;
  const primary=scene.enemies.some(e=>e.type===pack.enemyType&&(pack.activeStates?pack.activeStates.includes(e.state):e.state>=(pack.activeMinState??3)));
  const alternate=pack.alternateActivation&&scene.enemies.some(e=>e.type===pack.alternateActivation!.enemyType&&pack.alternateActivation!.states.includes(e.state));
  const active=primary||alternate,frames=primary?pack.frames:alternate?pack.frames.filter(f=>pack.alternateActivation!.frames.includes(f.frame)):pack.frames.filter(f=>pack.residualFrames?.includes(f.frame)||pack.sceneryFrames?.includes(f.frame));if(!frames.length)return;
  const observer=core.nativeBackground,anchors=(pack.wholeFrames?frames:[frames[0]]).map(f=>locateNativeBoss(observer,f,[...pack.dynamicRegions,...(pack.rotorRegions||[])],pack.anchorMinMatches,pack.uniqueAnchor)).filter(p=>p!==null).sort((a,b)=>b!.matches-a!.matches),origin=anchors[0];if(!origin)return;
  // The previous face leaves a permanent 20-column socket. Its middle
  // tiles are replaced by the descending skull, but its rim stays visible.
  if(this.arch&&!primary&&this.images.has(3)&&(alternate||scene.enemies.some(e=>e.type===101&&e.state>=7))){
   ctx.save();ctx.scale(width/256,height/240);
   ctx.drawImage(this.images.get(3)!,origin.x,origin.y,160,64);
   ctx.restore();this.matchedTiles=origin.matches;return;
  }
  if(this.skull){
   // Keep the entire crest and jaw together even during palette flashes.
   const im=this.images.get(0)!;
   ctx.save();ctx.scale(width/256,height/240);
   // The skull is part of the doorway's nametable. Register all 14
   // columns, including both eye sockets, against the same terrain.
   ctx.translate(origin.x+56,origin.y+48);
   const open=frames[1]&&frames[1].signatures.some((sig,i)=>i>=126&&sig!==frames[0].signatures[i]&&nativeBossTileMatches(observer,sig,origin.x+i%14*8,origin.y+Math.floor(i/14)*8));
   ctx.drawImage(im,0,0,im.width,im.height*.63,-56,-56,112,74.5);
   ctx.drawImage(im,0,im.height*.63,im.width,im.height*.37,-56,18,112,open?44:39);
   // Round irises inside the fixed sockets even with a stretched corridor.
   if(widthScale<1){
    for(const side of [-1,1]){
     const x=side*13.5;
     ctx.fillStyle='#100608';ctx.beginPath();ctx.ellipse(x,3,5.7,5,0,0,Math.PI*2);ctx.fill();
     ctx.drawImage(im,(.5+side*.12-.043)*im.width,.456*im.height,.086*im.width,.086*im.height,
      x-5*widthScale,-2,10*widthScale,10);
    }
   }
   for(const region of pack.dynamicRegions){
    if(!region.kind.endsWith('-eye'))continue;
    const part=pack.parts.parts.find(p=>p.kind===region.kind&&matchNativeBossRegion(observer,p,origin.x+region.x,origin.y+region.y));
    if(part&&part.cell>=4){
     ctx.fillStyle='#16090b';ctx.beginPath();ctx.ellipse(region.x-48,3,7,6,0,0,7);ctx.fill();
    }
   }
   ctx.restore();this.matchedTiles=origin.matches;return;
  }
  if(this.helicopter&&widthScale<1){
   // Doors and guns keep the last pose the ROM showed: its own tiles are
   // wiped from below while the wreck sinks behind the roof.
   for(const region of pack.dynamicRegions){
    const found=pack.parts.parts.filter(p=>p.kind===region.kind&&matchNativeBossRegion(observer,p,origin.x+region.x,origin.y+region.y));
    if(found.length===1)this.poses.set(region,found[0]);
   }
   const dying=scene.enemies.some(e=>e.type===pack.enemyType&&e.state>=7),pivot=origin.x+frames[0].columns*4;this.helicopterPivot=pivot;
   ctx.save();ctx.scale(width/256,height/240);ctx.beginPath();ctx.rect(0,0,256,ROOF);ctx.clip();
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
   ctx.translate(pivot*(1-widthScale),0);ctx.scale(widthScale,1);
   this.helicopter.draw(ctx,origin.x,origin.y,core.nativeScene.atmosphereFrame,dying,c=>{
    for(const region of pack.dynamicRegions){
     const p=this.poses.get(region)??(region.kind==='bay'?pack.parts.parts.find(q=>q.kind==='bay'):undefined),art=p&&this.parts.get(p);if(!p||!art)continue;
     const b=drawnBounds(p);c.drawImage(art.image,art.sx,art.sy,art.sw,art.sh,region.x+b.x,region.y+b.y,b.w,b.h);this.partsDrawn++;
    }
   },1);
   ctx.restore();this.matchedTiles=origin.matches;return;
  }
  const scored=frames.filter(f=>this.images.has(f.frame)).map(f=>({f,matches:f.signatures.reduce((n,s,i)=>{
   const x=origin.x+i%f.columns*8,y=origin.y+Math.floor(i/f.columns)*8,row=observer.rows[Math.max(8,y)],col=row?(x+row.fineX)/8:-1;
   const paletteMatches=!pack.exactBodyPalette||!f.palettes?.[i]?.some((v,p)=>p!==0&&s.includes(String(p))&&row?.palettes[col]?.[p]!==v);
   return n+Number(paletteMatches&&nativeBossTileMatches(observer,s,x,y));
  },0)})).sort((a,b)=>b.matches-a.matches);
  const frame=scored[0]?.f;if(!frame)return;
  // Before the carriage arrives its blank tiles match the empty hall. Wait
  // for one displayed hull tile below the fixed ceiling rail.
  if(pack.stage===4&&!frame.signatures.some((s,i)=>i>=2*frame.columns&&/[123]/.test(s)&&nativeBossTileMatches(observer,s,origin.x+i%frame.columns*8,origin.y+Math.floor(i/frame.columns)*8)))return;
  // Zero-pattern holes do not establish a palette-bound body on their own.
  // Require at least one occupied tile whose displayed palette also agrees.
  if(pack.exactBodyPalette&&!frame.signatures.some((signature,i)=>{
   if(!/[123]/.test(signature))return false;const x=origin.x+i%frame.columns*8,y=origin.y+Math.floor(i/frame.columns)*8,row=observer.rows[Math.max(8,y)],col=row?(x+row.fineX)/8:-1;
   return nativeBossTileMatches(observer,signature,x,y)&&!frame.palettes?.[i]?.some((v,p)=>p!==0&&signature.includes(String(p))&&row?.palettes[col]?.[p]!==v);
  }))return;
  // Residual scenery has no live entity anchor: require every visible tile.
  if(!active&&frame.signatures.some((signature,i)=>{
   const localX=i%frame.columns*8,localY=Math.floor(i/frame.columns)*8;
   // Authored scenery can be visible before activation and after defeat.
   // Its changing regions retain their independent exact-pattern permission.
   if(pack.sceneryFrames?.includes(frame.frame)&&pack.dynamicRegions.some(r=>localX>=r.x&&localX<r.x+r.width&&localY>=r.y&&localY<r.y+r.height))return false;
   const x=origin.x+localX,y=origin.y+localY;
   // A partially clipped edge tile may straddle the native HUD/scene IRQ.
   // Complete interior tiles establish scenery identity; the drawing pass
   // still verifies every individual edge scanline before allowing its mask.
   return x>=8&&x+8<=248&&y>=8&&y+8<=232&&!nativeBossTileMatches(observer,signature,x,y);
  }))return;
  if(this.layer.width!==width||this.layer.height!==height){this.layer.width=width;this.layer.height=height;}
  const c=this.layer.getContext('2d')!,mask=this.pixels.data;mask.fill(0);c.clearRect(0,0,width,height);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  // The preview already owns the clean floor. Scaling a second copy with
  // the body would put a moving rectangular patch around the silhouette.
  const transparent=widthScale!==1&&world?.enabled&&'allowUnreviewedForAudit' in world;
  const backdrop=()=>{
   if(transparent){c.clearRect(0,0,width,height);return;}
   if(world&&'allowUnreviewedForAudit' in world&&world.enabled&&world.renderKnownObjectBackdrop(c,core,width,height,{x:origin.x,y:origin.y,w:frame.columns*8,h:frame.rows*8},depth))return;
   // Whole continuous floor owns this approach. The independently matched
   // native boss footprint can recover its floor under the transparent hull;
   // copying the existing canvas elsewhere avoids a second floor scale.
   if(pack.stage===2&&world?.enabled){c.drawImage(ctx.canvas,0,0,width,height);if(world.renderKnownObjectBackdrop(c,core,width,height,{x:origin.x,y:origin.y,w:frame.columns*8+(pack.floorHalo?.right||0),h:frame.rows*8+(pack.floorHalo?.bottom||0)}))return;}
   if(pack.stage===6&&world?.enabled&&world.renderKnownObjectBackdrop(c,core,width,height,{x:origin.x,y:origin.y,w:frame.columns*8,h:frame.rows*8},depth))return;
   if(this.floorImage){c.drawImage(this.floorImage,0,0,width,height);return;}
   if(pack.floor){for(const row of observer.rows){if(!row)continue;const i=row.tiles.findIndex(id=>observer.tiles[id]?.signature===pack.floor!.signature);if(i<0)continue;const value=row.palettes[i][pack.floor.colorIndex];c.fillStyle=`rgb(${value&255},${value>>8&255},${value>>16&255})`;c.fillRect(0,0,width,height);return;}}
   c.fillStyle='#080c14';c.fillRect(0,0,width,height);depth.renderBackdrop(c,core,width,height);
  };backdrop();
  c.save();c.scale(width/256,height/240);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';if(!this.introRopeOnly)c.drawImage(this.images.get(pack.wholeFrames?frame.frame:0)!,origin.x,origin.y,frame.columns*8,frame.rows*8);
  for(const overlay of frame.overlays||[]){const image=this.overlays.get(overlay);if(image)c.drawImage(image,overlay.sx*image.width,overlay.sy*image.height,overlay.sw*image.width,overlay.sh*image.height,origin.x+overlay.x,origin.y+overlay.y,overlay.width,overlay.height);}
  // The stage-three fortress repeats its final native row up to the IRQ
  // boundary. Extend only that authored edge; actual scanline CHR below
  // independently permits or rejects it, including the transition to ground.
  const repeatRows=pack.repeatBottomRows||0,bodyImage=this.images.get(pack.wholeFrames?frame.frame:0)!;
  for(let row=0;row<repeatRows;row++)c.drawImage(bodyImage,0,bodyImage.height*(frame.rows-1)/frame.rows,bodyImage.width,bodyImage.height/frame.rows,origin.x,origin.y+(frame.rows+row)*8,frame.columns*8,8);
  // The hull is constant; only the authored rotor regions switch frames.
  if(pack.rotorRegions?.length){c.save();c.beginPath();for(const r of pack.rotorRegions)c.rect(origin.x+r.x,origin.y+r.y,r.width,r.height);c.clip();c.setTransform(1,0,0,1,0,0);if(pack.stage===1||pack.stage===6)backdrop();else{c.fillStyle='#080c14';c.fillRect(0,0,width,height);depth.renderBackdrop(c,core,width,height);}c.scale(width/256,height/240);c.drawImage(this.images.get(frame.frame)!,origin.x,origin.y,frame.columns*8,frame.rows*8);c.restore();}
  const mark=(x:number,y:number)=>{for(let yy=Math.max(8,y);yy<Math.min(232,y+8);yy++)for(let xx=Math.max(8,x);xx<Math.min(248,x+8);xx++){const i=yy*256+xx;if(!core.presentation.spriteVisible[i])mask[i*4+3]=255;}this.matchedTiles++;};
  // Floor permission comes from each displayed scanline's CHR and palette.
  // The finite arena plane never masks players, projectiles or unknown terrain.
  if(this.floorImage&&pack.floor){for(let y=8;y<232;y++){const row=observer.rows[y];if(!row)continue;for(let col=0;col<row.tiles.length;col++){
   if(observer.tiles[row.tiles[col]]?.signature!==pack.floor.signature||pack.floor.palette?.some((v,i)=>row.palettes[col][i]!==v))continue;
   const x=col*8-row.fineX;for(let xx=Math.max(8,x);xx<Math.min(248,x+8);xx++){const i=y*256+xx;if(!core.presentation.spriteVisible[i])mask[i*4+3]=255;}
  }}}
  // Original blank shadow tiles extend beyond the tank hull rectangle. Their
  // exact displayed perimeter belongs to the already located complete boss,
  // not the far industrial void. Unknown perimeter patterns stay untouched.
  if(world?.enabled&&pack.floorHalo){for(const s of pack.floorHalo.samples){const x=origin.x+s.x,y=origin.y+s.y;for(let dy=0;dy<8;dy++){
   const row=observer.rows[y+dy];if(!row||row.y<8||row.y>=232||row.fineY!==dy)continue;const col=(x+row.fineX)/8;if(!Number.isInteger(col)||observer.tiles[row.tiles[col]]?.signature!==s.signature||s.palette.some((v,i)=>i!==0&&s.signature.includes(String(i))&&row.palettes[col]?.[i]!==v))continue;
   for(let xx=Math.max(8,x);xx<Math.min(248,x+8);xx++){const i=row.y*256+xx;if(!core.presentation.spriteVisible[i])mask[i*4+3]=255;}
  }}}
  for(let i=0;i<frame.signatures.length+repeatRows*frame.columns;i++){const x=i%frame.columns*8,y=Math.floor(i/frame.columns)*8,signature=frame.signatures[i<frame.signatures.length?i:frame.signatures.length-frame.columns+i%frame.columns];
   if(world?.enabled&&y===0&&signature===pack.stationaryRailSignature)continue;
   if(pack.dynamicRegions.some(r=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height))continue;
   // IRQ splits may cut through a tile during destruction shake. Authorize
   // each actually displayed scanline independently, retaining unknown rows.
   const xx=origin.x+x,yy=origin.y+y;let visible=false;
   for(let dy=0;dy<8;dy++){
    const row=observer.rows[yy+dy];if(!row||row.y<8||row.y>=232||row.fineY!==dy)continue;
    const col=(xx+row.fineX)/8;if(!Number.isInteger(col)||observer.tiles[row.tiles[col]]?.signature!==signature)continue;
    if(pack.exactBodyPalette&&frame.palettes?.[i]?.some((value,index)=>index!==0&&signature.includes(String(index))&&row.palettes[col]?.[index]!==value))continue;
    for(let px=Math.max(8,xx);px<Math.min(248,xx+8);px++){const index=row.y*256+px;if(transparent||!core.presentation.spriteVisible[index])mask[index*4+3]=255;}
    visible=true;
   }if(visible)this.matchedTiles++;
  }
  // The walking spider is an authored whole pose. Partial nametable uploads
  // must not cut its limbs into independently disappearing rectangles.
  if(pack.stage===3&&pack.enemyType===0x4e&&primary&&scored[0].matches>0){
   for(let y=Math.max(8,origin.y);y<Math.min(232,origin.y+frame.rows*8);y++)for(let x=Math.max(8,origin.x);x<Math.min(248,origin.x+frame.columns*8);x++){const i=y*256+x;if(!core.presentation.spriteVisible[i]||(core.presentation.nativeSpriteSamples[i]&32))mask[i*4+3]=255;}
  }
  const partBottom=pack.stage===3&&pack.enemyType===0x4b?nativeFortressPartBottom(observer,core.nativeScene.ram):232;
  for(const region of pack.dynamicRegions){
   const candidates=pack.parts.parts.filter(p=>p.kind===region.kind&&matchNativeBossRegion(observer,p,origin.x+region.x,origin.y+region.y,partBottom)&&(!p.palettes||matchNativeBossPalette(observer,p,p.palettes,origin.x+region.x,origin.y+region.y,partBottom)));if(candidates.length!==1)continue;
   const p=candidates[0],art=this.parts.get(p);if(!art)continue;const x=origin.x+region.x,y=origin.y+region.y;
   const referenceFineX=observer.rows[Math.max(8,y)]?.fineX??0;
   // The painted alien already owns a complete socket with a closed lid.
   // Keep it, and seat only the moving eyeball inside its round rim.
   const lairEye=pack.stage===8&&p.kind==='eye';
   if(lairEye){if(p.frame!==0){
    const cw=art.image.width/pack.parts.columns,ex=origin.x+89.45,ey=origin.y+23;
    c.save();c.beginPath();c.ellipse(ex,ey,5.6,4.05,0,0,Math.PI*2);c.clip();
    c.drawImage(art.image,p.cell*cw+139,166,242,218,ex-5.75,ey-4.2,11.5,8.4);
    const rim=c.createRadialGradient(ex,ey,2.6,ex,ey,5.8);rim.addColorStop(0,'rgba(20,10,14,0)');rim.addColorStop(1,'rgba(20,10,14,.75)');c.fillStyle=rim;c.fillRect(ex-6,ey-5,12,10);c.restore();
   }}else{
   // Restore the backdrop beneath the changing door before drawing its new pose.
   c.save();c.beginPath();c.rect(x,y,region.width,region.height);c.clip();c.setTransform(1,0,0,1,0,0);if(pack.partUnderlay==="body")c.drawImage(this.images.get(0)!,origin.x/256*width,origin.y/240*height,frame.columns*8/256*width,frame.rows*8/240*height);else backdrop();c.restore();
   let x1=p.columns*8,y1=p.rows*8,x2=-1,y2=-1;
   p.signatures.forEach((s,i)=>{for(let yy=0;yy<8;yy++)for(let xx=0;xx<8;xx++)if(s[yy*8+xx]!=='0'){const px=i%p.columns*8+xx,py=Math.floor(i/p.columns)*8+yy;x1=Math.min(x1,px);y1=Math.min(y1,py);x2=Math.max(x2,px);y2=Math.max(y2,py);}});
   // The original IRQ may change fine X during a moving/quake frame.
   // Preserve that actual per-scanline displacement for the authored part.
   for(let line=Math.max(8,y);line<Math.min(partBottom,y+region.height);line++){
    const row=observer.rows[line];if(!row)continue;const shift=referenceFineX-row.fineX,first=line;
    // One clip per run of equal lines: a clip per line leaves hairlines.
    while(line+1<Math.min(partBottom,y+region.height)&&observer.rows[line+1]?.fineX===row.fineX)line++;
    c.save();c.beginPath();c.rect(x+shift,first,region.width,line-first+1);c.clip();if(this.altar?.draw(c,p.kind,p.frame,origin.x+shift,origin.y)){}else if(p.useBody)c.drawImage(this.images.get(pack.wholeFrames?frame.frame:0)!,origin.x+shift,origin.y,frame.columns*8,frame.rows*8);else c.drawImage(art.image,art.sx,art.sy,art.sw,art.sh,x+x1+shift,y+y1,x2-x1+1,y2-y1+1);c.restore();
   }
   }
   // Complete visible tiles identify a part. A clipped IRQ boundary tile
   // can differ; authorize its actual matching scanlines independently.
   for(let i=0;i<p.signatures.length;i++){
    const xx=x+i%p.columns*8,yy=y+Math.floor(i/p.columns)*8,signature=p.signatures[i];let visible=false;
    for(let dy=0;dy<8;dy++){
     const row=observer.rows[yy+dy];if(!row||row.y<8||row.y>=partBottom||row.fineY!==dy)continue;
     const col=(xx+referenceFineX)/8;if(!Number.isInteger(col)||observer.tiles[row.tiles[col]]?.signature!==signature)continue;
     if(p.palettes?.[i]?.some((value,index)=>index!==0&&signature.includes(String(index))&&row.palettes[col]?.[index]!==value))continue;
     const displayedX=col*8-row.fineX;for(let px=Math.max(8,displayedX);px<Math.min(248,displayedX+8);px++){const index=row.y*256+px;if(!core.presentation.spriteVisible[index])mask[index*4+3]=255;}visible=true;
    }if(visible)this.matchedTiles++;
   }this.partsDrawn++;
  }
  c.restore();this.maskCtx.putImageData(this.pixels,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,width,height);c.globalCompositeOperation='source-over';
  // Fixed sockets on the fortress wall must stay under their OAM targets.
  // Keep the core round and distribute the extra width over the masonry.
  const middle=origin.x+frame.columns*4;
  if(this.directory==='stage-3'&&widthScale!==1){
   const x=middle*width/256,r=26*width/256;
   const slice=(a:number,b:number,u:number,v:number)=>{
    if(b>a&&v>u)ctx.drawImage(this.layer,a,0,b-a,height,u,0,v-u,height);
   };
   slice(0,x-r,0,x-r*widthScale);
   slice(x-r,x+r,x-r*widthScale,x+r*widthScale);
   slice(x+r,width,x+r*widthScale,width);
  }else{
   // The overhead rail spans nine independently registered effect columns.
   // Hulls that block or carry the player keep the full stretched width:
   // the ROM footprint stretches with the map, so a narrowed body would
   // leave invisible solid space beside it.
   const solid=pack.stage===2||pack.stage===8||this.directory==='stage-3-spider';
   const scale=pack.stage===4||this.arch||solid?1:widthScale;
   // Pin clipped silhouettes to the edge without a jump on entry.
   const half=frame.columns*4;
   const pivot=this.directory.startsWith('stage-1-intro')?117:pack.stage===8?middle+half:half>=120||pack.stage!==1?middle:
    Math.max(8,Math.min(248,128+(middle-128)*120/(120-half)));
   if(this.directory==="stage-1")this.helicopterPivot=pivot;
   if((this.directory==="stage-1"||this.directory==="stage-3-spider")&&scale<1){
    // Continue the two clipped ends from the same rotor phase before
    // compensating the width. The viewport clips AFTER scaling.
    ctx.save();ctx.scale(width/256,height/240);ctx.translate(pivot*(1-scale),0);ctx.scale(scale,1);
    ctx.beginPath();ctx.rect(origin.x,origin.y,half*2,frame.rows*8);
    ctx.rect(Math.max(8,origin.x),origin.y,Math.max(0,Math.min(248,origin.x+half*2)-Math.max(8,origin.x)),frame.rows*8);
    ctx.clip('evenodd');ctx.drawImage(this.images.get(frame.frame)!,origin.x,origin.y,half*2,frame.rows*8);ctx.restore();
   }
   if(pack.stage===8&&scale<1){
    // The front claw is walkable. Continue the row of teeth back to the
    // scaled head, using the live masked frame so it sinks with the boss.
    const k=width/256,l=height/240;
    const span=48*scale,extra=(pivot-origin.x)*(1-scale);
    const count=Math.ceil(extra/(span*.86));
    for(let i=0;i<count;i++){
     const start=origin.x+extra*i/count;
     ctx.drawImage(this.layer,origin.x*k,(origin.y+86)*l,48*k,42*l,
      start*k,(origin.y+86)*l,span*k,42*l);
    }
   }
   ctx.save();ctx.translate(pivot*width/256*(1-scale),this.directory==="stage-1-intro"?3*height/240:0);ctx.scale(scale,1);
   ctx.drawImage(this.layer,0,0);ctx.restore();
  }
 }
}

