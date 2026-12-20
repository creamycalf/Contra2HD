import {tonedPainting} from './TerrainTone';
import {DECK_END} from './LairMouth';
type Painting={id:string;farImage:HTMLImageElement};

// The route descends faster than the 224-line plates overlap. Keep one
// uninterrupted backing and restore the painted walkways in world space.
export class CliffPass {
 private sky=Object.assign(document.createElement('canvas'),{width:768,height:720});
 private works=document.createElement('canvas');
 private art:{farImage:HTMLCanvasElement|HTMLImageElement}[];
 constructor(art:Painting[]){
  this.art=art.map(({farImage},i)=>({farImage:i>=7&&i<=15?tonedPainting(farImage,5):farImage}));
  const a=this.works;a.width=960;a.height=552;
  const c=a.getContext('2d')!,im=this.art[9].farImage;
  c.drawImage(im,0,0,im.width,im.height*138/224,0,0,a.width,a.height);
  c.globalCompositeOperation='destination-in';
  c.translate(480,276);c.scale(480,276);
  const fade=c.createRadialGradient(0,0,.36,0,0,1);
  fade.addColorStop(0,'#fff');fade.addColorStop(1,'transparent');
  c.fillStyle=fade;c.fillRect(-1,-1,2,2);
 }
 draw(c:CanvasRenderingContext2D,x:number,y:number,moving:boolean,clouds?:HTMLCanvasElement,hasVista=false,margin=0){
  if(y>714||(x<8&&y>=256))return;
  c.save();c.translate(-x,-y);
  const sky=this.sky.getContext('2d')!;
  sky.setTransform(3,0,0,3,0,0);sky.clearRect(0,0,256,240);
  const dx=moving?Math.max(0,x-170)*.18:0,dy=moving?y*.18:0;
  if(!hasVista)sky.drawImage(this.art[17].farImage,-6-dx,-6-dy,520,386);
  if(!hasVista){sky.fillStyle='rgba(4,10,33,.23)';sky.fillRect(0,0,256,240);}
  const shift=moving?(x-448)*.38:0;
  sky.drawImage(this.works,368+shift-x,8-y,320,184);
  if(clouds)sky.drawImage(clouds,0,0,256,240);
  if(x<248){
   const fade=sky.createLinearGradient(0,187-y,0,228-y);
   fade.addColorStop(0,'#fff');fade.addColorStop(1,'transparent');
   sky.save();sky.beginPath();sky.rect(0,0,248-x,240);sky.clip();
   sky.globalCompositeOperation='destination-in';sky.fillStyle=fade;
   sky.fillRect(0,0,248-x,240);sky.restore();
  }
  c.drawImage(this.sky,x,y,256,240);
  const strip=(idx:number,sx:number,sy:number,w:number,h:number,left:number,top:number,width=w,height=h)=>{
   if(left>x+249+margin||left+width<x+7-margin||top>y+233||top+height<y+7)return;
   const im=this.art[idx].farImage,k=im.width/240,l=im.height/224;
   c.drawImage(im,sx*k,sy*l,w*k,h*l,left,top,width,height);
  };
  // Carry the grassy slope over the uncovered corner at the camera turn.
  if(x<249&&y<256){
   const bank=this.art[7].farImage;
   c.save();c.beginPath();c.moveTo(128,222);c.lineTo(256,157);c.lineTo(256,274);
   for(let i=128;i>=0;i-=3)c.lineTo(128+i,265+3*Math.sin(i*.38)+2*Math.cos(i*.8));
   c.closePath();c.clip();
   // Keep the turf on the slope while continuing the rock down to the lip.
   for(let i=0;i<128;i++){
    const u=i/128,sy=37-37*u,top=224-64*u;
    c.drawImage(bank,(120+120*u)*bank.width/240,(sy-5)*bank.height/224,
     bank.width/256,Math.min(53,68-sy)*bank.height/224,128+i,top-5,1.1,278-top);
   }
   c.restore();
  }
  strip(8,45,159,195,65,255,176,195,168);
  strip(9,32,138,126,86,450,176);

  strip(9,32,160,126,64,450,262,126,108);
  // The drop between plates 9 and 10 includes a short landing.
  strip(10,0,51,55,173,576,256,96,173);
  strip(10,0,74,55,134,576,429,96,96);
  strip(10,55,147,128,77,672,352);
  strip(10,55,169,128,55,672,429,128,132);
  strip(12,0,137,126,87,800,448,160,87);
  strip(12,0,157,126,67,800,535,160,105);
  strip(13,85,141,82,83,960,528);
  strip(13,85,166,82,55,960,611,82,106);
  strip(14,0,131,114,93,1042,528,110,93);
  strip(14,0,152,114,68,1042,621,110,96);
  strip(15,0,134,98,90,1152,624);
  strip(15,0,134,240,90,1250,624);
  // Carry the same steel deck through the right edge and the arena.
  strip(15,0,134,DECK_END-1490,90,1490,624);
  if(x+249+margin>DECK_END){
   // The freight deck stops at the mouth of the hive.
   for(let v=641;v<705;v+=24)strip(10,45,78,10,Math.min(24,705-v),DECK_END-11,v,11,Math.min(24,705-v));
   strip(14,102,132,12,21,DECK_END-12,625,12,16);
  }
  // Continue the exposed side down to the lower deck without a second lip.
  for(const [edge,top,bottom] of [[576,193,257],[672,273,353],[800,369,449],[960,465,529],[1152,545,625]]){
   for(let v=top;v<bottom;v+=24){
    const h=Math.min(24,bottom-v);
    strip(10,45,78,10,h,edge-11,v,11,h);
   }
  }
  // Recover the pale deck lips at the same heights as the native steps.
  // Each lip is a single sample so panel seams never cross the walking line.
  for(const [left,top,width] of [[255,177,321],[576,257,96],[672,353,128],[800,449,160],[960,529,192]]){
   const sections=Math.ceil(width/112);
   for(let i=0;i<sections;i++){
    const a=Math.round(i*width/sections),b=Math.round((i+1)*width/sections);
    strip(14,0,132,102,21,left+a,top,b-a,16);
   }
   const edge=left+width;
   strip(14,102,132,12,21,edge-12,top,12,16);
  }
  c.restore();
 }
}
