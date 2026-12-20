import type {NativeBackgroundObserver} from '../emu/NativeBackgroundObserver';
import {nativeFortressGroundStart} from '../emu/NativeFortressScanlines';
export interface BossPattern {columns:number;rows:number;signatures:string[]}
export interface BossRegion {x:number;y:number;width:number;height:number;kind:string;slot?:number}
export interface BossPlacement {x:number;y:number;matches:number}
const occupied=(s:string)=>/[123]/.test(s)&&new Set(s).size>1;
// Patterns and their moving regions come from the shipped packs and never
// change, so each lookup is built once instead of on every displayed frame.
const lookups=new WeakMap<string[],Map<string,Map<string,number[]>>>();
function lookup(pattern:BossPattern,ignored:BossRegion[]):Map<string,number[]>{
 const id=pattern.columns+'|'+ignored.map(r=>[r.x,r.y,r.width,r.height].join()).join('|');
 let known=lookups.get(pattern.signatures);if(!known)lookups.set(pattern.signatures,known=new Map());
 const ready=known.get(id);if(ready)return ready;
 const indices=new Map<string,number[]>();
 for(let i=0;i<pattern.signatures.length;i++){
  const x=i%pattern.columns*8,y=Math.floor(i/pattern.columns)*8,s=pattern.signatures[i];
  if(!occupied(s)||ignored.some(r=>x>=r.x&&x<r.x+r.width&&y>=r.y&&y<r.y+r.height))continue;
  const list=indices.get(s)||[];list.push(i);indices.set(s,list);
 }
 known.set(id,indices);return indices;
}
/** Locate a complete background boss by native CHR geometry. No palette/RGB
 * inference and no assumptions about its AI's next animation frame. */
export function locateNativeBoss(observer:NativeBackgroundObserver,pattern:BossPattern,ignored:BossRegion[],minimumMatches=16,unique=false):BossPlacement|null {
 const indices=lookup(pattern,ignored);
 const votes=new Map<string,BossPlacement>();
 for(const row of observer.rows){if(!row||row.fineY!==0)continue;
  for(let col=0;col<row.tiles.length;col++){
   const s=observer.tiles[row.tiles[col]]?.signature;if(!s)continue;
   for(const i of indices.get(s)||[]){const x=col*8-row.fineX-i%pattern.columns*8,y=row.y-Math.floor(i/pattern.columns)*8,key=x+':'+y,v=votes.get(key)||{x,y,matches:0};v.matches++;votes.set(key,v);}
  }
 }
 const ranked=[...votes.values()].sort((a,b)=>b.matches-a.matches),best=ranked[0];
 return best&&best.matches>=minimumMatches&&(!unique||ranked[1]?.matches!==best.matches)?best:null;
}
/** Check every displayed scanline, including a bank change within the frame. */
export function nativeBossTileMatches(observer:NativeBackgroundObserver,signature:string,x:number,y:number):boolean {
 let seen=0;
 for(let dy=0;dy<8;dy++){
  const yy=y+dy;if(yy<8||yy>=232)continue;const row=observer.rows[yy];if(!row||row.fineY!==dy)return false;
  const col=(x+row.fineX)/8;if(!Number.isInteger(col))return false;if(col<0||col>=32)continue;
  if(observer.tiles[row.tiles[col]]?.signature!==signature)return false;seen++;
 }
 return seen>0;
}
export function matchNativeBossRegion(observer:NativeBackgroundObserver,pattern:BossPattern,x:number,y:number,clipBottom=232,clipTop=8):boolean {
 let seen=0;const anchor=observer.rows[Math.max(8,y)];if(!anchor)return false;
 for(let i=0;i<pattern.signatures.length;i++){
  const xx=x+i%pattern.columns*8,yy=y+Math.floor(i/pattern.columns)*8;
  if(xx<8||xx+8>248||yy<8||yy+8>232||yy>=clipBottom)continue;
  for(let dy=0;dy<8;dy++){const row=observer.rows[yy+dy],col=(xx+anchor.fineX)/8;
    if(yy+dy>=clipBottom||yy+dy<clipTop)continue;
    if(!row||row.fineY!==dy||!Number.isInteger(col)||observer.tiles[row.tiles[col]]?.signature!==pattern.signatures[i])return false;
    seen++;
   }
 }
 return seen>0;
}
/** Palette permissions use the same visible scanlines as CHR permissions.
 * Rows hidden by the native border may already use an unrelated IRQ bank. */
export function matchNativeBossPalette(observer:NativeBackgroundObserver,pattern:BossPattern,palettes:number[][],x:number,y:number,clipBottom=232,clipTop=8):boolean {
 const anchor=observer.rows[Math.max(8,y)];if(!anchor)return false;
 for(let i=0;i<pattern.signatures.length;i++){
  const xx=x+i%pattern.columns*8,yy=y+Math.floor(i/pattern.columns)*8;
  if(xx<8||xx+8>248||yy<8||yy+8>232||yy>=clipBottom)continue;
  for(let dy=0;dy<8;dy++){
    const screenY=yy+dy;if(screenY<clipTop||screenY<8||screenY>=232||screenY>=clipBottom)continue;
   const row=observer.rows[screenY];if(!row)return false;
   const col=(xx+anchor.fineX)/8,actual=row.palettes[col];if(!actual)return false;
   if(palettes[i]?.some((value,index)=>index!==0&&pattern.signatures[i].includes(String(index))&&actual[index]!==value))return false;
  }
 }
 return true;
}

/** Original fortress IRQ handler writes PPUADDR $2280 (ground row20).
 * Locate the actual discontinuous fetch, including its fine-Y latency. Only
 * this native stage/IRQ permits clipping; ordinary pattern mismatches do not. */
export function nativeFortressPartBottom(observer:NativeBackgroundObserver,ram:ArrayLike<number>):number{
 return nativeFortressGroundStart(observer.rows,ram);
}
