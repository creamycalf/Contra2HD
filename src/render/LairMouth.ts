import {noise} from './Blast';
// World rectangle holding the hive at the end of the freight deck.
const X=1628,Y=540,W=160,H=130,K=6;
export const DECK_END=1668;
type P=[number,number];
/** Entrance to the alien lair. Its outline follows the native nametable; the
 * passage goes behind the player and the living shell in front. The flesh is
 * the painting already used for the walls of the lair itself. */
export class LairMouth {
 private back=document.createElement('canvas');private shell=document.createElement('canvas');private flesh!:HTMLImageElement;
 async load(){
  const im=this.flesh=new Image();im.src='/hdpack/scenes/stage-8-preview-b/screen-021-far.png';await im.decode();
  for(const a of [this.back,this.shell]){a.width=W*K;a.height=H*K;}
  const b=this.begin(this.back);
  const throat=new Path2D('M1668 672 V626 L1655 622 L1660 604 Q1670 580 1692 570 L1800 570 V672Z');
  b.fillStyle='#06040b';b.fill(throat);b.save();b.clip(throat);
  b.globalAlpha=.34;this.paint(b,1650,566,140,110,96);b.globalAlpha=1;
  const dark=b.createLinearGradient(1656,0,1704,0);dark.addColorStop(0,'rgba(5,3,10,.5)');dark.addColorStop(.45,'rgba(5,3,10,.88)');dark.addColorStop(1,'rgba(4,2,8,1)');b.fillStyle=dark;b.fillRect(X,Y,W,H);
  const glow=b.createRadialGradient(1690,618,1,1690,618,30);glow.addColorStop(0,'rgba(190,72,120,.12)');glow.addColorStop(1,'rgba(90,20,70,0)');b.fillStyle=glow;b.fillRect(X,Y,W,H);b.restore();
  // The overhanging lip curls from the crown down to the deck.
  const outer:P[]=[[1702,559],[1690,561],[1680,567],[1671,576],[1663,585],[1656,594],[1650,604],[1643,613],[1640,621]];
  const inner:P[]=[[1645,624],[1652,620],[1658,611],[1663,601],[1669,593],[1677,584],[1686,577],[1696,573],[1704,574]];
  this.mass(b,this.thorns([...outer,...inner],3,11),1640,556,70,70,.94,34);
  const s=this.begin(this.shell);
  const wall:P[]=[[1796,554],[1780,556],[1764,555],[1748,557],[1732,555],[1716,557],[1700,559],[1694,564],[1697,574],[1696,586],[1698,598],[1692,610],[1688,620],[1684,632],[1678,644],[1671,656],[1666,674],[1796,674]];
  this.mass(s,this.thorns(wall,4.2,77),1666,552,134,124,1,0);
 }
 private begin(a:HTMLCanvasElement){const c=a.getContext('2d')!;c.scale(K,K);c.translate(-X,-Y);c.imageSmoothingQuality='high';return c;}
 /** Painted flesh, sampled at one density so nothing is stretched. */
 private paint(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,shift:number){
  const im=this.flesh,k=im.width/240,l=im.height/224;
  // The mass fills the right part of the plate: 84 native units of it.
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  const tw=78*1.2,th=118*1.2;
  for(let j=0,v=y-shift%th;v<y+h;v+=th,j++)for(let i=0,u=x;u<x+w;u+=tw,i++){
   c.save();c.translate(u,v);if(i%2){c.translate(tw,0);c.scale(-1,1);}if(j%2){c.translate(0,th);c.scale(1,-1);}
   c.drawImage(im,160*k,14*l,78*k,118*l,0,0,tw+.2,th+.2);c.restore();
  }
  c.restore();
 }
 /** Closed outline with short, irregular spikes pointing away from the body. */
 private thorns(points:P[],size:number,seed:number):Path2D{
  let mx=0,my=0;for(const p of points){mx+=p[0]/points.length;my+=p[1]/points.length;}
  const path=new Path2D();let n=seed,first=true;
  points.forEach((a,i)=>{const b=points[(i+1)%points.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.round(length/2.6)),nx=(b[1]-a[1])/length,ny=-(b[0]-a[0])/length;
   const sign=((a[0]+b[0])/2-mx)*nx+((a[1]+b[1])/2-my)*ny<0?-1:1;
   for(let j=0;j<steps;j++){n++;const u=j/steps,spike=(n%2?noise(n)*.35:noise(n)**2+.12)*size*sign;
    const x=a[0]+(b[0]-a[0])*u+nx*spike,y=a[1]+(b[1]-a[1])*u+ny*spike;if(first){path.moveTo(x,y);first=false;}else path.lineTo(x,y);}
  });path.closePath();return path;
 }
 private mass(c:CanvasRenderingContext2D,path:Path2D,x:number,y:number,w:number,h:number,light:number,shift:number){
  c.save();c.shadowColor='rgba(4,2,10,.8)';c.shadowBlur=14;c.fillStyle='#1a0b24';c.fill(path);c.restore();
  c.save();c.clip(path);this.paint(c,x-4,y-4,w+8,h+8,shift);
  // Match the cool night of this stage and round the body off at its rim.
  c.fillStyle='rgba(18,14,44,.26)';c.fillRect(X,Y,W,H);
  c.lineJoin='round';
  for(const [width,a] of [[16,.17],[9,.2],[4,.28]]){c.strokeStyle=`rgba(8,4,20,${a*light})`;c.lineWidth=width;c.stroke(path);}
  const deep=c.createLinearGradient(0,y,0,y+h);deep.addColorStop(0,'rgba(190,170,255,.10)');deep.addColorStop(.25,'rgba(0,0,0,0)');deep.addColorStop(1,'rgba(6,4,18,.5)');c.fillStyle=deep;c.fillRect(X,Y,W,H);
  c.restore();
  c.lineJoin='round';c.strokeStyle='rgba(196,140,190,.3)';c.lineWidth=.5;c.stroke(path);
 }
 private lay(c:CanvasRenderingContext2D,a:HTMLCanvasElement,cx:number,cy:number){
  if(X-cx>290)return;c.save();c.imageSmoothingQuality='medium';c.drawImage(a,X-cx,Y-cy,W,H);c.restore();
 }
 /** Drawn with the scenery. */
 behind(c:CanvasRenderingContext2D,cx:number,cy:number){this.lay(c,this.back,cx,cy);}
 /** Drawn over the players, who walk into the hive. */
 front(c:CanvasRenderingContext2D,cx:number,cy:number){this.lay(c,this.shell,cx,cy);}
}
