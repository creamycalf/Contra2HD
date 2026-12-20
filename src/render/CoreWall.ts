import type {NesCore} from '../emu/NesCore';
import {cutShards,drawDust,noise} from './Blast';
// Painted column beside the last boss: world left edge, top and floor.
const LEFT=3806,TOP=500,FLOOR=674,W=62,SX=178,COLS=3,ROWS=12;
/** The wall hiding the last boss. The ROM eats it from the ceiling down; the
 * height still standing is read from its own nametable every frame. */
export class CoreWall {
 private wall=document.createElement('canvas');private shards:HTMLCanvasElement[];
 private cut=0;private gone=false;private fallen:number[]=Array(ROWS).fill(-1);private last=-1;
 constructor(art:CanvasImageSource&{width:number;height:number},private unit:number){
  const k=art.width/240,l=art.height/224,a=this.wall;a.width=Math.round(W*k);a.height=Math.round((FLOOR-TOP)*l);
  const c=a.getContext('2d',{willReadFrequently:true})!;c.drawImage(art,SX*k,40*l,W*k,(FLOOR-TOP)*l,0,0,a.width,a.height);
  // Cut the thorny outline free of the cave painted behind it: everything
  // dark or blue that the left border can reach.
  const im=c.getImageData(0,0,a.width,a.height),d=im.data,w=a.width,h=a.height,seen=new Uint8Array(w*h),stack:number[]=[];
  const open=(i:number)=>{const r=d[i*4],g=d[i*4+1],b=d[i*4+2];return r<74||b>r*1.25&&r<96||g>r*.93;};
  const limit=w*.42;
  for(let y=0;y<h;y++)stack.push(y*w);
  while(stack.length){const i=stack.pop()!;if(seen[i]||!open(i))continue;seen[i]=1;const x=i%w;if(x>0)stack.push(i-1);if(x<limit)stack.push(i+1);if(i>=w)stack.push(i-w);if(i<w*(h-1))stack.push(i+w);}
  for(let i=0;i<w*h;i++)if(seen[i])d[i*4+3]=0;
  c.putImageData(im,0,0);this.shards=cutShards(a,COLS,ROWS,false);
 }
 /** Lowest line still missing, measured from the floor upward. The ceiling
  * also occupies these columns, so a scan from the top never moves. */
 private measure(core:NesCore):number{
  let top=FLOOR-480,gap=0;
  for(let y=FLOOR-480-3;y>=34&&gap<18;y--){
   const row=core.nativeBackground.rows[y];let solid=false;
   if(row)for(let x=232;x<248&&!solid;x++){const col=(x+row.fineX)>>3,tile=core.nativeBackground.tiles[row.tiles[col]],v=tile?.pixels[row.fineY*8+((x+row.fineX)&7)];solid=!!v&&((row.palettes[col][v]??0)&0xffffff)!==0;}
   if(solid){top=y;gap=0;}else gap++;
  }
  return Math.max(0,top+480-TOP);
 }
 /** Let the GPU see every piece while the stage is still loading. */
 prepare(c:CanvasRenderingContext2D){
  c.drawImage(this.wall,100,20,W,FLOOR-TOP);
  for(const [i,piece] of this.shards.entries()){c.save();c.translate(40+i*4,100);c.scale(1/this.unit,1);c.rotate(i*.3);c.globalAlpha=.6;c.drawImage(piece,-8,-8,16,16);drawDust(c,(i+1)/40,8);c.restore();}
 }
 draw(c:CanvasRenderingContext2D,core:NesCore,cx:number,cy:number,phase:number|undefined):void{
  const clock=core.nativeScene.atmosphereFrame,height=FLOOR-TOP,jumped=this.last<0||clock<this.last||clock-this.last>30;
  const step=jumped?0:clock-this.last;this.last=clock;
  if(cx<3300||phase!==undefined&&phase<4){this.cut=0;this.gone=false;this.fallen.fill(-1);}
  else if(phase===undefined||phase===4){
   // The screen shakes by a line or two while the wall comes down.
   const goal=Math.abs(cx-3584)<=4&&(phase===4||jumped||this.cut>0)?this.measure(core):0;
   // Glide between the eight-line steps of the ROM.
   this.cut=jumped?goal:Math.max(this.cut,Math.min(goal,this.cut+step*1.2));
   if(this.cut>=height-8&&phase===undefined)this.gone=true;
  }else if(!this.gone){this.cut=jumped?height:Math.min(height,this.cut+step*4);if(this.cut>=height)this.gone=true;}
  if(cx+300<LEFT)return;
  c.save();c.translate(LEFT-cx,TOP-cy);
  if(!this.gone&&this.cut<height){
   c.save();
   if(this.cut>0){
    // The standing part ends in a broken edge, not in a ruled line.
    c.beginPath();c.moveTo(-6,height);
    for(let u=-6;u<=W+6;u+=2.6){const n=Math.floor((u+6)/2.6)+Math.floor(this.cut/10)*31;c.lineTo(u,this.cut+3+9*noise(n)+Math.max(0,10-u)*.9);}
    c.lineTo(W+6,height);c.closePath();c.clip();
   }
   c.drawImage(this.wall,0,0,W,height);c.restore();
  }
  const bh=height/ROWS,bw=W/COLS;
  for(let j=0;j<ROWS;j++){
   if(this.fallen[j]<0&&this.cut>(j+.45)*bh)this.fallen[j]=jumped?Infinity:clock;
   if(this.fallen[j]<0)continue;const age=clock-this.fallen[j];if(age<0||age>80)continue;
   for(let i=0;i<COLS;i++)for(let half=0;half<2;half++){
    const n=j*17+i*5+half*3,t=age-noise(n)*10;if(t<0)continue;
    const x=(i+.3+.4*half)*bw-t*(.12+.5*noise(n+1)),y=(j+.5)*bh+t*t*(.034+.018*noise(n+2))-t*.5*noise(n+3);
    if(y>height-2)continue;
    const r=bh*(.34+.34*noise(n+4));
    c.save();c.translate(x,y);c.scale(1/this.unit,1);c.rotate((noise(n+5)-.5)*.24*t);c.globalAlpha=Math.min(1,(80-age)/12);c.drawImage(this.shards[j*COLS+i%2],-r,-r,r*2,r*2);c.restore();
   }
  }
  if(this.cut>0&&this.cut<height)for(let i=0;i<9;i++){
   const age=(clock+i*11)%46;c.save();c.translate(6+W*.8*noise(i),this.cut+6+age*.35);c.scale(1/this.unit,1);drawDust(c,age/46,7+6*noise(i+20));c.restore();
  }
  // Rubble dust rolls along the floor while pieces land.
  if(this.cut>8&&!this.gone)for(let i=0;i<5;i++){const age=(clock+i*13)%60;c.save();c.translate(16-age*.35+W*.5*noise(i+40),height-4);c.scale(1/this.unit,1);drawDust(c,age/60,8);c.restore();}
  c.restore();
 }
}
