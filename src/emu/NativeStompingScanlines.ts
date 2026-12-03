import type {NativeBackgroundRow} from './NativeBackgroundObserver';
/** Bank-f IRQ06 writes PPUADDR $22e0/$2ee0: coarse Y23, fine Y2.
 * Its post-IRQ floor has its own displayed phase. Require the original enemy
 * and a coherent tail of actual fetch addresses; a lone bad row cannot opt in. */
export function stompingGroundRows(stage:number,ram:ArrayLike<number>,rows:(NativeBackgroundRow|null)[]):Map<number,number>{
 const result=new Map<number,number>();
 if(stage!==8||ram[0x27]!==6||ram[0x61]!==0||ram[0xfa]!==ram[0xfd]||!Array.from({length:14},(_,i)=>i).some(i=>ram[0x6d8+i]===0x49&&ram[0x668+i]>=2))return result;
 for(let start=150;start<=200;start++){
  const first=rows[start],previous=rows[start-1];if(!first||first.coarseY!==23||first.fineY!==2||!previous||previous.coarseY*8+previous.fineY===185)continue;
  const candidate=new Map<number,number>();let valid=true;
  for(let y=start;y<232;y++){const row=rows[y],localY=186+y-start;if(!row||row.coarseX!==(ram[0xfa]>>3)||row.fineX!==(ram[0xfa]&7)||row.coarseY!==Math.floor(localY%240/8)||row.fineY!==(localY&7)){valid=false;break;}candidate.set(y,localY);}
  if(valid&&candidate.size>=32)return candidate;
 }
 return result;
}
