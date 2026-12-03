import type {NativeBackgroundRow} from './NativeBackgroundObserver';
/** DMA can precede the original scroll update by one pixel. A coherent screen
 * of actual PPU addresses, not elapsed motion, identifies the displayed phase.
 * An isolated wrong scanline never votes itself into permission. */
export function displayedVerticalScroll(stage:number,ram:ArrayLike<number>,rows:(NativeBackgroundRow|null)[]):number{
 // IRQ0e/0f switch CHR around the stage6 doors, not scroll coordinates.
 const scroll=ram[0xfc];if(ram[0x61]!==1||!(stage===6&&[0,14,15].includes(ram[0x27])||stage===7&&ram[0x27]===0))return scroll;
 // Stage7 descending player-follow scroll advances up to3 pixels. At65505
 // the DMA snapshot lags a complete224-row PPU fetch by3; adjacent frames
 // agree at0. Never extend this stage-specific bound to doors or Boss IRQs.
 const offsets=stage===7?[-3,-2,-1,0,1,2,3]:[-1,0,1];
 const scores=offsets.map(delta=>({delta,count:rows.reduce((n,r)=>{if(!r||r.y<8||r.y>=232)return n;const y=scroll+delta+r.y,coarse=Math.floor(((y%240+240)%240)/8);return n+Number(r.fineX===(ram[0xfd]&7)&&r.coarseX===(ram[0xfd]>>3)&&r.fineY===(y&7)&&r.coarseY===coarse);},0)})).sort((a,b)=>b.count-a.count);
 return scores[0].count>=200&&scores[0].count-scores[1].count>=160?scroll+scores[0].delta:scroll;
}
