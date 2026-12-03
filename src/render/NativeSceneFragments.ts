import type {NativeBackgroundObserver,NativeBackgroundRow} from '../emu/NativeBackgroundObserver';
import type {SceneModuleSource} from './NativeSceneModules';
import {nativeTileKey,nativePaletteMatches} from './NativeTileIdentity';

export interface SceneFragment {
 x:number;y:number;width:number;height:number;sx:number;sy:number;
 candidates:{id:number;sourceY:number}[];
}
interface Block {x:number;y:number;left:number;right:number;top:number;bottom:number;rows:NativeBackgroundRow[]}
const indexes=new WeakMap<SceneModuleSource[],Map<string,SceneModuleSource[]>[]>();
const tileKey=nativeTileKey;
/** Hardware nametable coordinates define the 32-pixel grid. At the 30-row
 * nametable wrap a block can contain only two tile rows. The ROM backs up
 * half-supertiles there; both possible halves are checked against actual CHR.
 * No camera integration, RGB matching or guessed world origin is involved. */
export function resolveNativeSceneFragments(background:NativeBackgroundObserver,sources:SceneModuleSource[],includeUnmatched=false):SceneFragment[]{
 let index=indexes.get(sources);
 if(!index){index=Array.from({length:16},()=>new Map());for(const source of sources)for(let i=0;i<16;i++){const key=tileKey(source.signatures[i],source.palettes[i]),list=index[i].get(key)||[];list.push(source);index[i].set(key,list);}indexes.set(sources,index);}
 const blocks=new Map<string,Block>();
 for(const row of background.rows){
  if(!row||row.coarseX===undefined||row.coarseY===undefined)continue;
  const y=row.y-row.fineY-(row.coarseY%4)*8;
  for(let col=0;col<32;){
   const local=(row.coarseX+col)%4,x=col*8-row.fineX-local*8;
   const key=`${x}:${y}`;let block=blocks.get(key);
   if(!block){block={x,y,left:Math.max(0,x),right:Math.min(256-row.fineX,x+32),top:row.y,bottom:row.y+1,rows:[]};blocks.set(key,block);}
   block.top=Math.min(block.top,row.y);block.bottom=Math.max(block.bottom,row.y+1);block.rows.push(row);col+=4-local;
  }
 }
 const result:SceneFragment[]=[];
 for(const block of blocks.values()){
  const {x,y,left,right,top,bottom,rows}=block;
  // The renderer's boundary pass never draws an all-transparent CHR block.
  // Avoid resolving hundreds of equivalent empty source definitions there.
  if(includeUnmatched&&!rows.some(row=>{
   const from=Math.max(0,Math.floor((left+row.fineX)/8)),to=Math.min(32,Math.ceil((right+row.fineX)/8));
   for(let col=from;col<to;col++)if(/[123]/.test(background.tiles[row.tiles[col]]?.signature||''))return true;return false;
  }))continue;
  const localTop=top-y,localBottom=bottom-y;
  const candidates:SceneFragment['candidates']=[];
  // Only boundary fragments may select the alternative half of a supertile.
  const offsets=[0];if(localBottom<=16)offsets.push(16);if(localTop>=16)offsets.push(-16);
  const first=rows[0],firstCol=Math.max(0,Math.floor((left+first.fineX)/8));
  const signature=background.tiles[first.tiles[firstCol]]?.signature;
  if(signature===undefined)continue;
  const key=tileKey(signature,first.palettes[firstCol]);
  for(const sourceY of offsets){
   const firstIndex=Math.floor((first.y-y+sourceY)/8)*4+Math.floor((firstCol*8-first.fineX-x)/8);
   let pool=index[firstIndex]?.get(key)||[];
   // A blank corner is common. A distinctive visible tile later in the
   // same source block often narrows this set to one without relaxing any
   // of the complete scanline checks below.
   for(const row of rows){if(row!==first&&row.fineY!==0)continue;const dy=row.y-y+sourceY;if(dy<0||dy>=32){pool=[];break;}
    const from=Math.max(0,Math.floor((left+row.fineX)/8)),to=Math.min(32,Math.ceil((right+row.fineX)/8));
    for(let col=from;col<to;col++){const s=background.tiles[row.tiles[col]]?.signature;if(!s){pool=[];break;}const i=Math.floor(dy/8)*4+Math.floor((col*8-row.fineX-x)/8),list=index[i]?.get(tileKey(s,row.palettes[col]))||[];if(list.length<pool.length)pool=list;}if(!pool.length)break;
   }
   for(const source of pool){
   let match=true;
   for(const row of rows){
    const dy=row.y-y+sourceY;if(dy<0||dy>=32){match=false;break;}
    const from=Math.max(0,Math.floor((left+row.fineX)/8)),to=Math.min(32,Math.ceil((right+row.fineX)/8));
    for(let col=from;col<to;col++){
     const dx=col*8-row.fineX-x,index=Math.floor(dy/8)*4+Math.floor(dx/8);
     if(background.tiles[row.tiles[col]]?.signature!==source.signatures[index]||!nativePaletteMatches(source.signatures[index],row.palettes[col],source.palettes[index])){match=false;break;}
    }
    if(!match)break;
   }
   if(match)candidates.push({id:source.id,sourceY});
   }
  }
  // Only use neighboring nametable evidence when the displayed portion
  // is ambiguous; unknown or overwritten neighbors retain native graphics.
  if(candidates.length>1&&rows.some(row=>row.edges?.length)){
   const resolved=candidates.filter(candidate=>{const source=sources.find(s=>s.id===candidate.id)!;
    return rows.every(row=>(row.edges||[]).every(edge=>{const dx=edge.col*8-row.fineX-x,dy=row.y-y+candidate.sourceY;
     if(dx<0||dx>=32||dy<0||dy>=32)return true;const i=Math.floor(dy/8)*4+Math.floor(dx/8);
     return edge.signature===source.signatures[i]&&nativePaletteMatches(edge.signature,edge.palette,source.palettes[i]);
    }));});
   candidates.splice(0,candidates.length,...resolved);
  }
  // The first block after a 30-row wrap can combine two different source
  // supertiles. Expose its bounds only to callers verifying authored halves.
  if(candidates.length||includeUnmatched)result.push({x:left,y:top,width:right-left,height:bottom-top,sx:left-x,sy:top-y,candidates});
 }
 return result;
}
