import type { NativeBackgroundRow } from './NativeBackgroundObserver';
import {nativeFortressGroundStart} from './NativeFortressScanlines';
import {displayedVerticalScroll} from './NativeDisplayedScroll';
import {stompingGroundRows} from './NativeStompingScanlines';

interface LevelMap {
 stage:number;width:number;height:number;layout:number[];
 screens:{id:number;tiles:number[]|null}[];modules:{chrTiles:number[]}[];
}
export interface WorldMapRow { y:number;worldX:number;worldY:number;anchorRows:number;columns?:boolean[];displayedWorldY?:number;sourceMode?:'native-vertical-address'|'native-horizontal-address'|'native-fortress-ground'|'native-stomping-ground' }

/** Locate displayed rows in the original ROM map, never by RGB or elapsed motion.
 * Three distinct, complete CHR-index rows must agree on the same translation.
 * Repeated templates are constrained by the original map counters. Ambiguous
 * translations and modified boss/door rows are left unresolved.
 * A logical map row is 256 pixels; PPU nametable wraps are independently matched.
 */
export class NativeWorldMapResolver {
 private maps:{level:LevelMap;rows:number[][];index:Map<string,{x:number;y:number}[]>}[];
 constructor(levels:LevelMap[]) {
  this.maps=levels.map(level=>{
   const w=level.width*32,h=level.height*32,rows=Array.from({length:h},()=>Array(w).fill(-1));
   for(let gy=0;gy<level.height;gy++)for(let gx=0;gx<level.width;gx++){
    const screen=level.screens.find(s=>s.id===level.layout[gy*level.width+gx]);if(!screen?.tiles)continue;
    for(let my=0;my<8;my++)for(let mx=0;mx<8;mx++){
     const m=level.modules[screen.tiles[my*8+mx]];
     for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++)rows[gy*32+my*4+ty][gx*32+mx*4+tx]=m.chrTiles[ty*4+tx];
    }
   }
   const index=new Map<string,{x:number;y:number}[]>();
   for(let y=0;y<h;y++)for(let x=0;x<=w-32;x++){
    const row=rows[y].slice(x,x+32);if(row.includes(-1)||new Set(row).size<3)continue;
    const key=row.join(',');let candidates=index.get(key);if(!candidates)index.set(key,candidates=[]);candidates.push({x,y});
   }
   return {level,rows,index};
  });
 }
 /** Original logical-layout module ownership; not a collision interpretation. */
 moduleAt(stage:number,worldX:number,worldY:number):number|null{
  const level=this.maps[stage-1]?.level;if(!level||worldX<0||worldY<0)return null;
  const gx=Math.floor(worldX/256),gy=Math.floor(worldY/256);if(gx>=level.width||gy>=level.height)return null;
  const screen=level.screens.find(s=>s.id===level.layout[gy*level.width+gx]);
  return screen?.tiles?.[Math.floor(worldY%256/32)*8+Math.floor(worldX%256/32)]??null;
 }
 resolve(stage:number,ram:ArrayLike<number>,display:(NativeBackgroundRow|null)[],moduleOverrides?:Record<number,number>):WorldMapRow[]{
  const map=this.maps[stage-1];if(!map)return [];
  // Cliff Boss IRQ scrolls only the upper creature, while its floor fetch
  // jumps independently. The ordinary world camera cannot own either layer.
  if(stage===5&&ram[0x27]===11)return [];
  if(stage===3&&ram[0x61]===2&&[7,8].includes(ram[0x27])&&!moduleOverrides){
   const start=nativeFortressGroundStart(display,ram),first=display[start],result:WorldMapRow[]=[];if(!first||start===232)return result;
   // IRQ_X_SCROLL is copied after DMA into SPLIT_X_SCROLL. The actual fetch
   // must agree; the moving fortress's pre-IRQ Y_SCROLL is not this ground.
   const sx=ram[0x63]*32+(ram[0xfa]>>3);
   for(let y=start;y<232;y++){const r=display[y],wy=160+first.fineY+y-start;if(!r||wy>=240||r.coarseY!==(wy>>3)||r.fineY!==(wy&7)||r.coarseX!==(ram[0xfa]>>3)||r.fineX!==(ram[0xfa]&7))continue;
    const source=map.rows[wy>>3];if(!source)continue;const columns=r.indices.map((index,i)=>source[sx+i]>=0&&source[sx+i]===index);
    if(columns.some(Boolean))result.push({y,worldX:sx*8+r.fineX,worldY:wy,anchorRows:0,columns,sourceMode:'native-fortress-ground'});
   }return result;
  }
  // Jungle shake is the original enemy3f's 0/2-pixel Y scroll; the spider
  // locks screen14 with mode1. Actual row fetches and original indices still
  // authorize every column, so collapsed terrain and background bosses do not
  // become permission to paint their old static floor back into the scene.
  const jungleQuake=stage===3&&Array.from({length:14},(_,i)=>i).some(i=>ram[0x6d8+i]===0x3f&&ram[0x668+i]>0);
  const jungleCamera=ram[0x61]===0||ram[0x61]===1&&ram[0x63]===14&&ram[0x27]===0;
  if(stage===3&&jungleCamera&&ram[0x82]===0&&(ram[0xfc]===0||ram[0xfc]===2&&jungleQuake)&&!moduleOverrides){
   const result:WorldMapRow[]=[],sx=ram[0x63]*32+(ram[0xfd]>>3);
   for(const r of display){if(!r||r.y<8)continue;const localY=r.y+ram[0xfc];if(localY>=240||r.fineX!==(ram[0xfd]&7)||r.coarseX!==(ram[0xfd]>>3)||r.fineY!==(localY&7)||r.coarseY!==(localY>>3))continue;
    const source=map.rows[localY>>3];if(!source)continue;const columns=r.indices.map((index,i)=>source[sx+i]>=0&&source[sx+i]===index);if(columns.some(Boolean))result.push({y:r.y,worldX:sx*8+r.fineX,worldY:localY,anchorRows:0,columns,sourceMode:'native-horizontal-address'});
   }return result;
  }
  // Overhead maps, the Inner Base shaft and Cliff ascent use bank-f write_y_lvl_tiles. bank-0
  // handle_y_scroll wraps at 30 CHR rows and advances Y_SCREEN. These
  // native addresses disambiguate long uniform floors without inventing a
  // camera or requiring three different decorative row patterns. A dynamic
  // overwrite invalidates only its own columns; it cannot authorize art.
  // Stage 8 horizontal passages use the same native row counters. Match
  // columns independently so a changing organism does not reject its whole row.
  // Stage 7's descending nest uses these same displayed nametable counters.
  // Its destructible eggs alter individual columns; requiring a complete row
  // incorrectly drops unchanged side walls whenever any egg is damaged.
  if((stage===2||stage===4||stage===5||stage===6||stage===7)&&ram[0x61]===1||(stage===5||stage===8)&&ram[0x61]===0){
   const displayedScroll=displayedVerticalScroll(stage,ram,display);
   const stomp=stompingGroundRows(stage,ram,display);
   const result:WorldMapRow[]=[],sx=ram[0x63]*32+(ram[0xfd]>>3);
   for(const r of display){if(!r||r.y<8)continue;
    const localY=stomp.get(r.y)??displayedScroll+r.y,coarseY=Math.floor((localY%240)/8);
    if(r.fineX!==(ram[0xfd]&7)||r.coarseX!==(ram[0xfd]>>3)||r.fineY!==(localY&7)||r.coarseY!==coarseY)continue;
    const sy=(ram[0x82]+Math.floor(localY/240))*32+coarseY,source=map.rows[sy];if(!source)continue;
    const columns=r.indices.map((index,i)=>{
     if(!moduleOverrides)return source[sx+i]>=0&&source[sx+i]===index;
     const original=this.moduleAt(stage,(sx+i)*8,sy*8),replacement=original===null?undefined:moduleOverrides[original];if(replacement===undefined)return false;
     const pattern=map.level.modules[replacement]?.chrTiles;return !!pattern&&pattern[sy%4*4+(sx+i)%4]===index;
    });if(!columns.some(Boolean))continue;
    result.push({y:r.y,worldX:sx*8+r.fineX,worldY:sy*8+r.fineY,anchorRows:0,columns,displayedWorldY:stomp.has(r.y)?ram[0x82]*240+localY:undefined,sourceMode:stomp.has(r.y)?'native-stomping-ground':ram[0x61]===0?'native-horizontal-address':'native-vertical-address'});
   }
   return result;
  }
  const votes=new Map<string,{x:number;y:number;rows:Set<string>}>();
  const seen=new Set<string>();
  for(const r of display){
   if(!r||r.y<8)continue;
   const rowY=r.y-r.fineY,key=r.indices.join(','),unique=`${rowY}:${key}`;
   if(seen.has(unique))continue;seen.add(unique);
   const candidates=map.index.get(key)||[];
   for(const c of candidates){
    // Counters narrow the search, but never grant a match by themselves.
    const nativeColumn=ram[0x63]*32+(ram[0xfd]>>3);
    if((ram[0x61]<=1?c.x!==nativeColumn:c.x<ram[0x63]*32-32||c.x>ram[0x63]*32+64)||Math.abs(c.y-ram[0x74]*32)>64)continue;
    const x=c.x*8+r.fineX,y=c.y*8-rowY,k=`${x}:${y}`;
    let vote=votes.get(k);if(!vote)votes.set(k,vote={x,y,rows:new Set()});vote.rows.add(key);
   }
  }
  const translations=[...votes.values()].filter(v=>v.rows.size>=3);
  const result:WorldMapRow[]=[];
  for(const r of display){
   if(!r||r.y<8)continue;
   const matching=translations.filter(v=>{
    const sx=(v.x-r.fineX)/8,sy=(v.y+r.y-r.fineY)/8;
    return Number.isInteger(sx)&&Number.isInteger(sy)&&sx>=0&&sy>=0&&sy<map.rows.length&&r.indices.every((t,i)=>map.rows[sy][sx+i]===t);
   });
   // Do not silently pick a repeated screen or average conflicting offsets.
   if(matching.length!==1)continue;
   const v=matching[0];result.push({y:r.y,worldX:v.x,worldY:v.y+r.y,anchorRows:v.rows.size});
  }
  return result;
 }
}
