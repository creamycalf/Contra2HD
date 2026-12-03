import type {NativeBackgroundRow} from './NativeBackgroundObserver';
/** bank-f fortress IRQ writes PPUADDR $2280, resuming the original ground
 * at CHR row20. The observer records the actual fine-Y latency of that write. */
export function nativeFortressGroundStart(rows:(NativeBackgroundRow|null)[],ram:ArrayLike<number>):number{
 if(ram[0x50]!==2||ram[0x61]!==2||![7,8].includes(ram[0x27]))return 232;
 for(let y=9;y<232;y++){
  const row=rows[y],previous=rows[y-1];
  if(row&&previous&&row.coarseY===20&&row.coarseY*8+row.fineY!==(previous.coarseY*8+previous.fineY+1)%240)return y;
 }
 return 232;
}
