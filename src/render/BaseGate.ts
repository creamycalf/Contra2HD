import {cutShards,drawBlast,drawShards,rehearse} from './Blast';
type Plate={rect:{x:number;y:number;w:number;h:number};farImage:CanvasImageSource&{width:number;height:number};nearImage:CanvasImageSource&{width:number;height:number}};
// Opening registered from the native tiles: 64 wide, lintel to door sill.
const LEFT=96,RIGHT=160,TOP=484,BOTTOM=561,MID=128;
const jag=(n:number)=>{const v=Math.sin(n*91.7)*9371.13;return (v-Math.floor(v))*2-1;};
/** The two-leaf bulkhead before the stage-2 boss. The leaves stay whole while
 * the ROM plays its chain of explosions; its own state decides the breach. */
export class BaseGate {
 private hurt=-1;private breached=-1;private open=false;private last=-1;
 private shards:HTMLCanvasElement[];private stairs:HTMLCanvasElement;
 private hole=new Path2D();private rims:Path2D[]=[];
 constructor(private pieces:Plate[]){
  // Everything the breach needs is cut while the stage loads.
  this.shards=cutShards(this.crop(LEFT-4,TOP,RIGHT-LEFT+8,BOTTOM-TOP),8,7);this.stairs=this.crop(99,600,63,32);
  // Ragged edges step by eight lines, like the broken native tiles.
  const left:number[][]=[],right:number[][]=[];
  for(const [line,x0,seed] of [[left,LEFT,0],[right,RIGHT,40]] as [number[][],number,number][])
   for(let y=TOP-2,i=0;y<=BOTTOM;i++,y+=2.2+2.6*Math.abs(jag(i+seed+7)))
    line.push([x0+jag(i+seed)*(i%4?1.7:4.6)+2.4*Math.sin(y*.11+seed),y]);
  [...left,...right.slice().reverse()].forEach(([x,y],i)=>i?this.hole.lineTo(x,y):this.hole.moveTo(x,y));this.hole.closePath();
  for(const side of [left,right]){const p=new Path2D();side.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));this.rims.push(p);}
 }
 /** Run the whole breach off screen, then forget it. */
 prepare(widthScale:number){
  rehearse(c=>{for(let t=0;t<60;t+=15)this.draw(c,0,462,t,5,widthScale);for(let t=60;t<150;t+=t<90?1:6)this.draw(c,0,462,t,8,widthScale);});
  this.open=false;this.hurt=this.breached=this.last=-1;
 }
 /** Copy a world rectangle out of the existing painting. */
 private crop(x:number,y:number,w:number,h:number){
  const a=document.createElement('canvas');a.width=w*5;a.height=h*5;const c=a.getContext('2d')!;c.scale(5,5);c.translate(-x,-y);
  for(const p of this.pieces)if(p.rect.y<y+h&&p.rect.y+p.rect.h>y&&p.rect.y>=300&&p.rect.y<600){
   c.drawImage(p.farImage,p.rect.x,p.rect.y,p.rect.w,p.rect.h);c.drawImage(p.nearImage,p.rect.x,p.rect.y,p.rect.w,p.rect.h);
  }
  return a;
 }
 draw(c:CanvasRenderingContext2D,cx:number,cy:number,clock:number,state:number|undefined,widthScale:number):void{
  if(cy>720||cy<200){if(cy>720){this.open=false;this.hurt=this.breached=-1;}return;}
  // A restart or a loaded state never replays an old blast.
  const jumped=this.last>=0&&(clock<this.last||clock-this.last>30);this.last=clock;
  if(state!==undefined&&state<5){this.open=false;this.hurt=this.breached=-1;}
  else if(state!==undefined&&state<8){if(this.hurt<0)this.hurt=clock;this.open=false;}
  else if(state!==undefined){if(!this.open&&this.hurt>=0&&!jumped)this.breached=clock;this.open=true;}
  else if(cy<440)this.open=true;
  if(jumped)this.breached=-1;
  if(cy>BOTTOM||cy+232<TOP)return;
  const unit=1/widthScale;
  c.save();c.translate(-cx,-cy);
  if(!this.open){if(this.hurt>=0)this.damage(c,clock-this.hurt);c.restore();return;}
  const age=this.breached<0?9999:clock-this.breached;
  // Soot spreads over both leaves and the floor in front of the breach.
  c.save();c.translate(MID,524);c.scale(1,.95);
  const soot=c.createRadialGradient(0,0,24,0,0,64);soot.addColorStop(0,'rgba(5,5,6,.78)');soot.addColorStop(.6,'rgba(8,8,8,.42)');soot.addColorStop(1,'rgba(8,8,8,0)');
  c.fillStyle=soot;c.fillRect(-64,-64,128,128);c.restore();
  // The fallen leaves bridge the recess in front of the sill.
  c.save();c.beginPath();c.rect(99,BOTTOM-2,63,36);c.clip();
  for(let y=600-32*2;y<BOTTOM+34;y+=32)c.drawImage(this.stairs,99,y,63,32);
  const sill=c.createLinearGradient(0,BOTTOM-2,0,BOTTOM+34);sill.addColorStop(0,'rgba(5,10,9,.3)');sill.addColorStop(1,'rgba(5,10,9,0)');c.fillStyle=sill;c.fillRect(99,BOTTOM-2,63,36);c.restore();
  c.save();c.clip(this.hole);
  for(let y=600-32*4;y<BOTTOM;y+=32)c.drawImage(this.stairs,LEFT-6,y,RIGHT-LEFT+12,32);
  const depth=c.createLinearGradient(0,TOP,0,BOTTOM);
  depth.addColorStop(0,'rgba(3,6,8,.86)');depth.addColorStop(.55,'rgba(4,9,9,.55)');depth.addColorStop(1,'rgba(5,10,9,.28)');
  c.fillStyle=depth;c.fillRect(LEFT-10,TOP-4,84,90);
  // Thickness of the torn plating, shading the passage beneath it.
  for(const rim of this.rims){c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=13;c.stroke(rim);c.strokeStyle='#0a0f0d';c.lineWidth=6;c.stroke(rim);}
  c.restore();
  this.rims.forEach((rim,i)=>{
   // Curled plate lip: dark fold, dull steel, then one thin broken glint.
   c.lineJoin='round';c.save();c.translate(i?1.1:-1.1,0);c.strokeStyle='rgba(5,9,7,.8)';c.lineWidth=3.6;c.stroke(rim);c.restore();
   c.strokeStyle='#2c3829';c.lineWidth=1.9;c.stroke(rim);
   c.save();c.translate(i?.5:-.5,-.3);c.strokeStyle='rgba(150,156,118,.55)';c.lineWidth=.4;c.setLineDash([5,3,2,4]);c.stroke(rim);c.restore();
   // Freshly cut steel cools from orange to nothing in under two seconds.
   const heat=Math.max(0,1-age/110);
   if(heat>0){c.save();c.globalCompositeOperation='lighter';
    for(const [w,a] of [[7,.12],[3,.16],[.7,.26]]){c.strokeStyle=`rgba(255,${Math.round(62+82*heat)},${Math.round(8+30*heat)},${a*heat})`;c.lineWidth=w;c.stroke(rim);}
    c.restore();}
  });
  if(age<90){
   c.save();c.translate(MID,524);
   drawShards(c,age,this.shards,LEFT-4-MID,TOP-524,RIGHT-LEFT+8,BOTTOM-TOP,8,1/unit);
   c.scale(1/unit,1);
   drawBlast(c,age,62,3);
   for(const [u,v,d] of [[-24,-18,3],[26,-10,6],[-12,24,9],[20,22,12]]){c.save();c.translate(u,v);drawBlast(c,age-d,30,71+d*9,.5);c.restore();}c.restore();
  }
  c.restore();
 }
 private damage(c:CanvasRenderingContext2D,age:number){
  const u=Math.min(1,age/44),flick=.78+.22*Math.sin(age*.9);
  const seam=new Path2D();seam.moveTo(MID,TOP+8);
  for(let i=1;i<=9;i++)seam.lineTo(MID+jag(i+80)*2.6*u,TOP+8+i*7.6);
  const cracks=new Path2D();
  for(let i=0;i<10;i++){
   if(i/10>u)break;
   let x=MID+(i%2?1:-1)*2,y=TOP+14+i*6;cracks.moveTo(x,y);
   for(let j=0;j<4;j++){x+=(i%2?1:-1)*(3+3*Math.abs(jag(i*7+j)))*u;y+=jag(i*5+j*3)*4;cracks.lineTo(x,y);}
  }
  c.save();c.lineJoin='round';
  c.strokeStyle='rgba(3,4,4,.85)';c.lineWidth=1.8;c.stroke(cracks);c.lineWidth=2+2.5*u;c.stroke(seam);
  c.globalCompositeOperation='lighter';
  const glow=c.createLinearGradient(MID-30,0,MID+30,0);
  glow.addColorStop(0,'rgba(255,110,20,0)');glow.addColorStop(.5,`rgba(255,120,30,${.34*u*flick})`);glow.addColorStop(1,'rgba(255,110,20,0)');
  c.fillStyle=glow;c.fillRect(MID-30,TOP+8,60,68);
  c.strokeStyle=`rgba(255,170,70,${.75*u*flick})`;c.lineWidth=.7;c.stroke(cracks);
  c.strokeStyle=`rgba(255,214,130,${u*flick})`;c.lineWidth=.6+1.7*u;c.stroke(seam);
  c.restore();
 }
}
