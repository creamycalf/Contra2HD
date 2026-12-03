import type {NesCore} from '../emu/NesCore';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
import type {SceneModuleSource} from './NativeSceneModules';
import {resolveNativeSceneFragments} from './NativeSceneFragments';
import {nativeTileKey,nativePaletteMatches} from './NativeTileIdentity';
interface AtlasPage {image:string;source:string}
interface SceneArt {image:HTMLImageElement|HTMLCanvasElement;x:number;y:number;sizeX:number;sizeY:number;identity:string}
interface StagePack {sources:SceneModuleSource[];art:Map<number,SceneArt>}
interface MaterialFragment {stage:number;columns?:number;signatures:string[];palettes:number[][];art:SceneArt}
/** Complete authored environment modules. The native PPU defines both placement
 * and the visible source fragment, including scrolling and half-supertiles. */
export class NativeSceneRenderer {
 public readyStages:number[]=[];
 public drawnFragments=0;
 public replacedPixels=0;
 private stages=new Map<number,StagePack>();
 private fragments:MaterialFragment[]=[];
 private fragmentIndexes=new WeakMap<MaterialFragment[],Map<string,MaterialFragment[]>>();
 private layer=document.createElement('canvas');
 private mask=document.createElement('canvas');
 private maskCtx:CanvasRenderingContext2D;
 private maskPixels:ImageData;
 constructor(){this.mask.width=256;this.mask.height=240;this.maskCtx=this.mask.getContext('2d')!;this.maskPixels=this.maskCtx.createImageData(256,240);}
 public async load(core:NesCore):Promise<void>{
  const response=await fetch('/hdpack/scenes/manifest.json');if(!response.ok)throw Error('场景清单不可用');
  const manifest:{stages:{stage:number;source:string;pages:AtlasPage[]}[];fragmentPages?:AtlasPage[]}=await response.json();
  await Promise.all(manifest.stages.filter(stage=>stage.pages.length).map(async stage=>{
   const sourceResponse=await fetch(stage.source);if(!sourceResponse.ok)throw Error(`场景 ${stage.stage} 原版定义不可用`);
   const {modules:sources}=await sourceResponse.json();const art=new Map<number,SceneArt>();
   const pages=await Promise.all(stage.pages.map(async page=>{
    const image=new Image();image.src=page.image;await image.decode();
    const response=await fetch(page.source);if(!response.ok)throw Error('场景图集定义不可用');
    const atlas:{columns:number;rows:number;frames:{id:number;cell:number;aliases:number[];identity:string}[]}=await response.json();
    const sizeX=image.width/atlas.columns,sizeY=image.height/atlas.rows;
    return {image,atlas,sizeX,sizeY};
   }));
   // Apply revisions in manifest order, independent of image decode timing.
   for(const {image,atlas,sizeX,sizeY} of pages){
    const sheet=document.createElement('canvas');sheet.width=image.width;sheet.height=image.height;const c=sheet.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0);
    for(const frame of atlas.frames){
     // A cropped drawImage still filters neighboring atlas pixels. Isolate
     // each authored module once so transparent sky never acquires the rim
     // of the next concrete panel while scaling a boundary crop.
     const col=frame.cell%atlas.columns,row=Math.floor(frame.cell/atlas.columns),x=Math.round(col*sizeX),y=Math.round(row*sizeY),crop=document.createElement('canvas');crop.width=Math.round((col+1)*sizeX)-x;crop.height=Math.round((row+1)*sizeY)-y;crop.getContext('2d')!.putImageData(c.getImageData(x,y,crop.width,crop.height),0,0);
     const entry={image:crop,x:0,y:0,sizeX:crop.width,sizeY:crop.height,identity:frame.identity};for(const id of frame.aliases)art.set(id,entry);
    }
   }
   // Definitions differing only in unused palette entries describe the same
   // visible material. Reconcile their authored image before resolving crops.
   const materials=new Map<string,SceneArt>();
   const materialKey=(s:SceneModuleSource)=>s.signatures.map((v,i)=>nativeTileKey(v,s.palettes[i])).join('|');
   for(const s of sources){const entry=art.get(s.id);if(entry)materials.set(materialKey(s),entry);}
   for(const s of sources){const entry=materials.get(materialKey(s));if(entry)art.set(s.id,entry);}
   this.stages.set(stage.stage,{sources,art});
  }));
  const fragmentResponse=await fetch('/hdpack/scenes/boundary-fragments.json');
  if(fragmentResponse.ok){const definitions=await fragmentResponse.json(),image=new Image();image.src='/hdpack/scenes/boundary-fragments-v1.png';await image.decode();const cell=image.width/2;
   this.fragments=definitions.map((d:{stage:number;signatures:string[];palettes:number[][]},i:number)=>({...d,art:{image,x:i%2*cell,y:Math.floor(i/2)*image.height/2+image.height/8,sizeX:cell,sizeY:image.height/2,identity:'authored-boundary-'+i}}));}
  // Authored half-panel crops for the observed olive stage-two floor.
  // These two full modules are the canonical material for cropped repeats.
  // Observed stage-six floor/bone pages also author the canonical crop at
  // the native 30-row nametable wrap. Every displayed CHR row still matches.
  const halfKeys=new Set<string>();
  for(const [stageNumber,ids] of [[1,Array.from({length:37},(_,i)=>20000+i)],[2,[10000,10001,...Array.from({length:81},(_,i)=>20000+i)]],[3,Array.from({length:39},(_,i)=>20000+i)],[4,Array.from({length:81},(_,i)=>20000+i)],[5,Array.from({length:60},(_,i)=>20000+i)],[6,Array.from({length:101},(_,i)=>20000+i)],[7,Array.from({length:115},(_,i)=>20000+i)],[8,Array.from({length:73},(_,i)=>20000+i)]] as [number,number[]][]){
   const panelStage=this.stages.get(stageNumber);
   // Prefer the latest observed material, then cover boundary-only crops of
   // earlier authored modules that never appeared as a complete residual block.
   const authoredIds=[...new Set([...ids,...(panelStage?.sources.map(s=>s.id)||[])])];
   for(const id of authoredIds){const source=panelStage?.sources.find(s=>s.id===id),art=panelStage?.art.get(id);if(!source||!art)continue;
   for(const length of [8,4])for(let offset=0;offset<16;offset+=length){const signatures=source.signatures.slice(offset,offset+length),palettes=source.palettes.slice(offset,offset+length),key=stageNumber+':'+signatures.map((s,i)=>nativeTileKey(s,palettes[i])).join('|');if(halfKeys.has(key))continue;halfKeys.add(key);
    this.fragments.push({stage:stageNumber,signatures,palettes,art:{...art,y:art.y+offset/16*art.sizeY,identity:'canonical-crop-'+stageNumber+'-'+id+'-'+offset+'-'+length}});
   }
   // Some native boundary rows begin at the opposite horizontal half of a
   // supertile. Reuse an authored 16-pixel crop only after its full CHR and
   // used palette match; never stitch materials based on rendered colors.
   for(const columns of [2,1])for(const rows of [2,1])for(let ty=0;ty<=4-rows;ty+=rows)for(let tx=0;tx<4;tx+=columns){
    const indices=Array.from({length:rows*columns},(_,i)=>(ty+Math.floor(i/columns))*4+tx+i%columns),signatures=indices.map(i=>source.signatures[i]),palettes=indices.map(i=>source.palettes[i]);
    const key=stageNumber+':half-x:'+columns+':'+rows+':'+signatures.map((s,i)=>nativeTileKey(s,palettes[i])).join('|');if(halfKeys.has(key))continue;halfKeys.add(key);
    this.fragments.push({stage:stageNumber,columns,signatures,palettes,art:{...art,x:art.x+tx/4*art.sizeX,y:art.y+ty/4*art.sizeY,identity:'canonical-half-x-'+stageNumber+'-'+id+'-'+tx+'-'+ty+'-'+columns+'-'+rows}});
   }
   }
  }
  // Authored edge materials use the same exact CHR/palette verification as
  // complete panels. They supplement only absent canonical source strips.
  const edgeKeys=new Set(this.fragments.map(d=>d.stage+':'+(d.columns||4)+':'+d.signatures.map((s,i)=>nativeTileKey(s,d.palettes[i])).join('|')));
  for(const page of manifest.fragmentPages||[]){
   const image=new Image();image.src=page.image;await image.decode();const atlas=await(await fetch(page.source)).json(),cw=image.width/atlas.columns,ch=image.height/atlas.rows;
   for(const f of atlas.frames){const key=f.stage+':'+f.columns+':'+f.signatures.map((s:string,i:number)=>nativeTileKey(s,f.palettes[i])).join('|');if(edgeKeys.has(key))continue;edgeKeys.add(key);
    let art:SceneArt={image,x:f.cell%atlas.columns*cw,y:Math.floor(f.cell/atlas.columns)*ch,sizeX:cw*4/f.columns,sizeY:ch*4/f.rows,identity:f.identity};
    if(f.trimPadding){
     // Explicitly authored edge tiles whose native occupied bounds span the
     // whole tile may discard the generator's external transparent padding.
     // Internal holes and the original generated texture remain untouched.
     const sheet=document.createElement('canvas');sheet.width=image.width;sheet.height=image.height;const sc=sheet.getContext('2d',{willReadFrequently:true})!;sc.drawImage(image,0,0);const ox=Math.round(art.x),oy=Math.round(art.y),w=Math.round((f.cell%atlas.columns+1)*cw)-ox,h=Math.round((Math.floor(f.cell/atlas.columns)+1)*ch)-oy,p=sc.getImageData(ox,oy,w,h).data;let x1=w,y1=h,x2=-1,y2=-1;
     for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>=96){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);}
     if(x2<0)throw Error('Empty authored edge material');const crop=document.createElement('canvas');crop.width=x2-x1+1;crop.height=y2-y1+1;crop.getContext('2d')!.putImageData(sc.getImageData(ox+x1,oy+y1,crop.width,crop.height),0,0);
     art={image:crop,x:0,y:0,sizeX:crop.width*4/f.columns,sizeY:crop.height*4/f.rows,identity:f.identity};
    }
    this.fragments.push({stage:f.stage,columns:f.columns,signatures:f.signatures,palettes:f.palettes,art});
   }
  }
  this.readyStages=[...this.stages.keys()].sort();core.nativeBackground.enabled=this.readyStages.length>0;
 }
 public render(ctx:CanvasRenderingContext2D,core:NesCore,depth:NativeDepthRenderer,width:number,height:number):void{
  this.drawnFragments=0;this.replacedPixels=0;const scene=core.nativeScene.scene;
  if(!scene?.supported||scene.gameRoutine!==4||![3,4].includes(scene.levelRoutine))return;
  const stage=this.stages.get(scene.stage+1);if(!stage)return;
  let materialIndex=this.fragmentIndexes.get(this.fragments);
  if(!materialIndex){
   materialIndex=new Map();
   for(const d of this.fragments){const columns=d.columns||4,rows=d.signatures.length/columns;
    for(let i=0;i<d.signatures.length;i++){const key=d.stage+':'+columns+':'+rows+':'+i+':'+nativeTileKey(d.signatures[i],d.palettes[i]),list=materialIndex.get(key)||[];list.push(d);materialIndex.set(key,list);}
   }
   this.fragmentIndexes.set(this.fragments,materialIndex);
  }
  const fragments=resolveNativeSceneFragments(core.nativeBackground,stage.sources,true).flatMap(f=>{
   const choices=f.candidates.map(c=>({art:stage.art.get(c.id),offset:c.sourceY})),first=choices[0];
   if(f.height<=16||first?.art&&choices.every(c=>c.art?.identity===first.art!.identity&&c.offset===first.offset))return[f];
   // A clipped 24-row panel can cross two authored half materials. Verify
   // each native half independently instead of discarding the whole panel.
   const parts=[];for(let dy=0;dy<f.height;){const height=Math.min(f.height-dy,16-(f.sy+dy)%16);parts.push({...f,y:f.y+dy,sy:f.sy+dy,height});dy+=height;}return parts;
  }),selected=[];
  const selectAuthored=(fragment:typeof fragments[number],nativeWidth=32):void=>{
    const nativeHeight=fragment.height>8?16:8;
    // Use the rarest visible tile to narrow candidates. The complete displayed
    // scanlines below still decide authorization, including IRQ bank changes.
    const firstRow=core.nativeBackground.rows[fragment.y];let pool:MaterialFragment[]=[];
    if(firstRow){let smallest=Infinity;
     for(let dx=0;dx<fragment.width;){const col=Math.floor((fragment.x+dx+firstRow.fineX)/8),signature=core.nativeBackground.tiles[firstRow.tiles[col]]?.signature;
      if(signature){const index=Math.floor((fragment.sy%nativeHeight)/8)*(nativeWidth/8)+Math.floor((fragment.sx%nativeWidth+dx)/8),key=(scene.stage+1)+':'+nativeWidth/8+':'+nativeHeight/8+':'+index+':'+nativeTileKey(signature,firstRow.palettes[col]),list=materialIndex!.get(key)||[];if(list.length<smallest){pool=list;smallest=list.length;}if(!smallest)break;}
      dx+=Math.min(fragment.width-dx,8-(fragment.sx+dx)%8);
     }
    }
    const candidates=pool.filter(d=>Array.from({length:fragment.height},(_,dy)=>dy).every(dy=>{
     const row=core.nativeBackground.rows[fragment.y+dy];if(!row)return false;
     const localY=(fragment.sy+dy)%nativeHeight;
     if(row.fineY!==localY%8)return false;
     for(let dx=0;dx<fragment.width;dx++){
      const col=Math.floor((fragment.x+dx+row.fineX)/8),index=Math.floor(localY/8)*(nativeWidth/8)+Math.floor((fragment.sx%nativeWidth+dx)/8);
      if(core.nativeBackground.tiles[row.tiles[col]]?.signature!==d.signatures[index]||!nativePaletteMatches(d.signatures[index],d.palettes[index],row.palettes[col]))return false;
     }return true;
    }));
    if(candidates.length===1){selected.push({fragment,art:candidates[0].art,offset:-(fragment.sy-fragment.sy%nativeHeight),offsetX:-(fragment.sx-fragment.sx%nativeWidth)});return;}
    if(fragment.height>8){for(let dy=0;dy<fragment.height;){const height=Math.min(fragment.height-dy,8-(fragment.sy+dy)%8);selectAuthored({...fragment,y:fragment.y+dy,sy:fragment.sy+dy,height},nativeWidth);dy+=height;}return;}
    if(fragment.height>1){
     // The native game can change CHR/nametable data inside an eight-line
     // tile at an IRQ. Verify each observed run against the authored source.
     const runs:{start:number;height:number;key:string}[]=[];
     for(let dy=0;dy<fragment.height;dy++){
      const row=core.nativeBackground.rows[fragment.y+dy];
      const from=row?Math.floor((fragment.x+row.fineX)/8):0,to=row?Math.ceil((fragment.x+fragment.width+row.fineX)/8):0;
      const key=row?Array.from({length:to-from},(_,i)=>{const col=from+i,s=core.nativeBackground.tiles[row.tiles[col]]?.signature;return s?nativeTileKey(s,row.palettes[col]):'?';}).join('|'):'?';
      const last=runs[runs.length-1];if(last?.key===key)last.height++;else runs.push({start:dy,height:1,key});
     }
     if(runs.length>1){for(const r of runs)selectAuthored({...fragment,y:fragment.y+r.start,sy:fragment.sy+r.start,height:r.height},nativeWidth);return;}
    }
    if(nativeWidth>8){const nextWidth=nativeWidth/2;for(let dx=0;dx<fragment.width;){const width=Math.min(fragment.width-dx,nextWidth-(fragment.sx+dx)%nextWidth);selectAuthored({...fragment,x:fragment.x+dx,sx:fragment.sx+dx,width},nextWidth);dx+=width;}}
  };
  for(const fragment of fragments){
   const choices=fragment.candidates.map(c=>({art:stage.art.get(c.id),offset:c.sourceY})),first=choices[0];
   // Identical native fragments can belong to different larger modules. Until
   // their authored crops are explicitly reconciled, do not select arbitrarily.
   if(!first?.art||choices.some(c=>!c.art||c.art.identity!==first.art!.identity||c.offset!==first.offset)){
    if(fragment.height>16)continue;
    selectAuthored(fragment);
    continue;
   }
   selected.push({fragment,art:first.art,offset:first.offset,offsetX:0});
  }
  if(!selected.length)return;
  if(this.layer.width!==width||this.layer.height!==height){this.layer.width=width;this.layer.height=height;}
  const c=this.layer.getContext('2d')!;c.clearRect(0,0,width,height);c.globalCompositeOperation='source-over';
  c.fillStyle='#080c14';c.fillRect(0,0,width,height);depth.renderBackdrop(c,core,width,height);
  const mask=this.maskPixels.data;mask.fill(0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  for(const {fragment:f,art,offset,offsetX}of selected){
   // Empty native fragments already expose the common depth plane. Drawing
   // an atlas's empty crop can sample the adjacent occupied row at its edge,
   // creating thin rectangular seams across the sky.
   let occupied=false;
   for(let y=Math.max(8,f.y);y<Math.min(232,f.y+f.height)&&!occupied;y++){
    const row=core.nativeBackground.rows[y];if(!row)continue;
    for(let x=Math.max(8,f.x);x<Math.min(248,f.x+f.width);x++){
     const col=Math.floor((x+row.fineX)/8),signature=core.nativeBackground.tiles[row.tiles[col]]?.signature;
     if(signature&&signature[row.fineY*8+(x+row.fineX)%8]!=='0'){occupied=true;break;}
    }
   }
   if(!occupied)continue;
   c.drawImage(art.image,art.x+(f.sx+offsetX)/32*art.sizeX,art.y+(f.sy+offset)/32*art.sizeY,f.width/32*art.sizeX,f.height/32*art.sizeY,f.x/256*width,f.y/240*height,f.width/256*width,f.height/240*height);
   for(let y=Math.max(8,f.y);y<Math.min(232,f.y+f.height);y++)for(let x=Math.max(8,f.x);x<Math.min(248,f.x+f.width);x++){
    // The complete module has already been verified against native CHR and
    // palette data. Its authored silhouette owns the whole fragment, including
    // transparent gaps filled by the depth plane. Masking to the old opaque
    // pixels cuts detailed curves back into disconnected pixel-shaped pieces.
    const i=y*256+x;if(!core.presentation.spriteVisible[i]){mask[i*4+3]=255;this.replacedPixels++;}
   }this.drawnFragments++;
  }
  this.maskCtx.putImageData(this.maskPixels,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,width,height);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);
 }
}
