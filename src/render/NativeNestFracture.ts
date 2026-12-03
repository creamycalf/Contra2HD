import type {NativeBackgroundObserver} from '../emu/NativeBackgroundObserver';
import {matchNativeBossRegion,matchNativeBossPalette,type BossPattern} from './NativeBossFrames';
export interface NestDamagePattern extends BossPattern {state:number;indices:number[];palettes:number[][]}
export interface NestFracture {x:number;y:number;state:number}
/** Only complete recorded damaged-shell patterns qualify. No palette-only or
 * nearest-color classification; a destroyed zero tile never grants a draw. */
export function nestFractures(bg:NativeBackgroundObserver,patterns:NestDamagePattern[]):NestFracture[]{
 const result:NestFracture[]=[];
 for(const row of bg.rows){if(!row||row.y<8||row.y>216||row.fineY!==0)continue;
  for(let col=1;col<30;col++)for(const p of patterns){
   if(row.indices[col]!==p.indices[0]||bg.tiles[row.tiles[col]]?.signature!==p.signatures[0])continue;
   const x=col*8-row.fineX,y=row.y;
   if(x<8||x+16>248||result.some(f=>f.x===x&&f.y===y))continue;
   if(matchNativeBossRegion(bg,p,x,y)&&matchNativeBossPalette(bg,p,p.palettes,x,y))result.push({x,y,state:p.state});
  }
 }
 return result;
}
/** Angular fracture facets confined to the ROM's existing 16x16 damage cell.
 * The second native hit exposes a larger notch; disappearance remains native. */
export function drawNestFracture(c:CanvasRenderingContext2D,f:NestFracture,w:number,h:number):void{
 if(f.state===1)return;
 c.save();c.scale(w/256,h/240);c.translate(f.x,f.y);
 c.beginPath();c.rect(0,0,16,16);c.clip();
 c.fillStyle='#191e18';c.beginPath();c.moveTo(4,0);c.lineTo(6,5);c.lineTo(3,8);c.lineTo(8,10);c.lineTo(9,16);c.lineTo(11,16);c.lineTo(10,9);c.lineTo(6,7);c.lineTo(8,4);c.lineTo(6,0);c.closePath();c.fill();
 c.strokeStyle='#9b9870';c.lineWidth=.5;c.beginPath();c.moveTo(4,0);c.lineTo(6,5);c.lineTo(3,8);c.lineTo(8,10);c.lineTo(9,16);c.stroke();
 if(f.state===3){c.fillStyle='#111a19';c.beginPath();c.moveTo(0,3);c.lineTo(6,3);c.lineTo(6,7);c.lineTo(11,7);c.lineTo(11,12);c.lineTo(16,12);c.lineTo(16,16);c.lineTo(0,16);c.closePath();c.fill();}
 c.restore();
}
