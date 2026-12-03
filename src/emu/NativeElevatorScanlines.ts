import type {NativeBackgroundObserver,NativeBackgroundRow} from './NativeBackgroundObserver';
export interface NativeElevatorBand {originY:number;start:number;end:number}
/** bank-a elevator_scroll and bank-f IRQ2 redirect the floor to $2280.
 * Actual PPU fetches choose the band. No velocity integration or RAM writes. */
export function nativeElevatorBand(ram:ArrayLike<number>,rows:(NativeBackgroundRow|null)[]):NativeElevatorBand|null{
 if(ram[0x50]!==3||ram[0x61]!==1||ram[0x27]!==2)return null;
 const active=Array.from({length:14},(_,i)=>i).some(i=>ram[0x6d8+i]===0x39&&ram[0x668+i]>0);
 // routine06 removes the enemy after the final displayed IRQ frame. Retain
 // that captured frame's exact source band during its stopped-scroll handoff.
 if(!active&&!(ram[0xfc]===0&&ram[0x46]===31&&ram[0x47]===0))return null;
 for(let start=Math.max(8,ram[0x45]);start<Math.min(232,ram[0x45]+5);start++){
  const first=rows[start];if(!first||first.coarseY!==20||first.coarseX!==0||first.fineX!==0)continue;
  const originY=start-first.fineY;if(Math.abs(originY-ram[0x45])>2)continue;let end=start;
  // The two IRQ differences total31; the captured fetch pipeline restores
  // ordinary scenery after at most33 source rows, including the blank band.
  while(end<Math.min(232,originY+33)){const r=rows[end];if(!r||r.coarseX!==0||r.fineX!==0||r.coarseY*8+r.fineY!==160+end-originY)break;end++;}
  if(end-start>=16)return {originY,start,end};
 }return null;
}
/** IRQ2 restores the source address before restoring CHR. A gun may begin in
 * this wholly blank bank, then become visible mid-tile. Clip only the exact
 * zero-CHR prefix; ordinary visible rows must still match the complete pose. */
export function nativeElevatorGunTop(ram:ArrayLike<number>,bg:NativeBackgroundObserver,x:number,y:number):number{
 const band=nativeElevatorBand(ram,bg.rows);if(!band||y<band.end||y>=band.end+16)return 8;
 let top=y;for(;top<Math.min(232,y+32);top++){
  const r=bg.rows[top];if(!r||r.fineY!==(top-y)%8)break;const col=(x+r.fineX)/8;if(!Number.isInteger(col)||col<1||col+4>31)break;
  if(!r.tiles.slice(col,col+4).every(i=>/^0{64}$/.test(bg.tiles[i]?.signature||'')))break;
 }return Math.max(8,top);
}
