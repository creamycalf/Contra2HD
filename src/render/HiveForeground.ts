import type {NesCore} from '../emu/NesCore';
import {drawNestFracture} from './NativeNestFracture';

// Foreground registration only. The observed nametable owns all hits and
// destruction. No timers or inferred enemy positions survive between frames.
export class HiveForeground {
 private atlas=new Image();
 private pod=document.createElement('canvas');
 private shell=document.createElement('canvas');
 constructor(private stage:number){}
 async load(){
  this.atlas.src='/hdpack/scenes/stage-'+this.stage+'-preview-b/'+(this.stage===7?'nest':'reactor')+'-v3.png';
  await this.atlas.decode();
  if(this.stage!==7)return;
  for(const cv of [this.shell,this.pod]){
   cv.width=cv.height=160;
   const c=cv.getContext('2d')!;
   c.beginPath();c.arc(80,80,79,0,Math.PI*2);c.clip();
   if(cv===this.pod)c.filter='hue-rotate(167deg) saturate(150%) brightness(125%)';
   c.drawImage(this.atlas,630,630,621,621,0,0,160,160);
  }
 }
 // Reuse registered silhouettes, including the sloped walking surface.
 paint(c:CanvasRenderingContext2D,mask:ImageData,wx:number){
  const a=mask.data;
  c.save();c.scale(c.canvas.width/240,c.canvas.height/224);
  c.globalCompositeOperation='source-atop';
  {
   // Curve the repeating reactor fascia over each individual platform.
   c.globalAlpha=.94;
   for(let x=0;x<240;x++){
    let y=0;
    while(y<224){
     if(a[4*(y*240+x)]<84){y++;continue;}
     const start=y;while(y<224&&a[4*(y*240+x)]>=84)y++;
     const pipe=wx+x>=1744||start===0;
     const sx=pipe?126+((wx+x)%86)*5:225+((wx+x)%108)*5;
     const top=start===0?y-48:start;
     c.save();c.beginPath();c.rect(x,start,1.04,y-start);c.clip();
     for(let v=top;v<y;v+=48)
      c.drawImage(this.atlas,sx,pipe?509:71,6,pipe?459:432,x,v,1.08,48.1);
     c.restore();
    }
   }
  }
  c.restore();
 }
 beam(c:CanvasRenderingContext2D,x:number,y:number,w:number){
  c.save();c.globalAlpha=.91;
  c.drawImage(this.atlas,631,30,610,441,x,y,w,27);
  c.drawImage(this.atlas,4,689,612,104,x,y,w,6);c.restore();
 }
 rail(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,offset:number,ceiling=false){
  c.save();c.translate(x,y);
  if(ceiling){c.translate(0,h);c.scale(1,-1);}
  for(let u=0;u<w;){
   const start=(offset+u)%86,n=Math.min(w-u,86-start);
   c.drawImage(this.atlas,126+start*5,509,n*5,450,u,0,n+.05,h);u+=n;
  }
  c.restore();
 }
 // Each rail follows the native floor, including disconnected ramps.
 reactor(c:CanvasRenderingContext2D,x:number,y:number){
  c.save();c.translate(-x,-y);
  for(const [left,top,width,slope,height] of [
   [0,896,384,0,58],[384,896,96,-.5,58],[480,848,160,0,58],[640,848,128,.5,58],
   [768,816,112,0,24],[768,864,112,0,24],[768,912,128,0,56],
   [896,912,96,-.5,55],[1040,840,80,-.5,52],[1152,784,32,-.5,48],[1216,752,160,-.5,56],
   [1376,672,176,0,54],[1344,560,128,.5,56],[1408,544,336,0,56],
   [1536,416,160,.5,56],[1568,400,192,-.5,55],[1792,336,128,.5,56],
   [1968,432,336,0,52],
   [0,688,704,0,60],[0,752,224,0,24],[0,784,128,0,38],[768,696,192,0,60],[768,768,112,0,24]
  ]){
   if(left+width<x||left>x+256||top+height+Math.max(0,width*slope)<y||top+Math.min(0,width*slope)>y+240)continue;
   c.save();c.translate(left,top);c.transform(1,slope,0,1,0,0);
   c.beginPath();c.roundRect(0,0,width,height,3);c.clip();
   for(let u=0;u<width;u+=96){
    c.drawImage(this.atlas,220,71,540,436,u,0,96.15,Math.max(48,height));
   }
   c.fillStyle='#10062085';c.fillRect(0,4,width,height);
   c.restore();
  }
  c.restore();
 }
 private slopes(c:CanvasRenderingContext2D,y:number){
  for(const [top,right,flat] of [[512,0,0],[656,1,0],[800,0,0],[976,1,1],[1024,0,0],[1168,1,0],[1312,0,0]]){
   if(top>y+232||top+155<y)continue;
   const length=flat?152:184,drop=flat?0:92;
   c.save();c.translate(right?248:8,top);if(right)c.scale(-1,1);
   c.beginPath();c.moveTo(0,0);c.lineTo(length,drop);c.lineTo(length,drop+18);
   c.lineTo(0,flat?68:144);c.closePath();c.clip();
   c.drawImage(this.atlas,632,4,615,615,0,0,length,145);
   c.fillStyle='#1e051c66';c.fillRect(0,0,length,145);
   c.transform(1,flat?0:.5,0,1,0,0);
   c.drawImage(this.atlas,3,670,616,278,0,0,length,29);
   c.fillStyle='#ffcd79';c.fillRect(0,0,length,1.2);c.restore();
  }
 }
 tower(c:CanvasRenderingContext2D,core:NesCore,y:number,unit:number){
  const rows=core.nativeBackground.rows;
  c.save();c.translate(0,-y);
  this.slopes(c,y);
  // The central funnel is empty behind the live cells, even after scrolling back.
  if(y<2190&&y+232>1504){
   for(const flip of [false,true]){
    c.save();if(flip){c.translate(256,0);c.scale(-1,1);}
    const path=new Path2D(flip?'M-30 1512 L32 1536 L32 1808 L104 1904 L104 2176 L24 2224 L-30 2224 Z':'M-30 1512 L32 1536 L32 1872 L96 1904 L96 2176 L8 2198 L-30 2198 Z');
    c.clip(path);
    for(let v=1504;v<2224;v+=120)c.drawImage(this.atlas,636,6,610,610,0,v,120,120);
    const pat=c.createPattern(this.atlas,'no-repeat')!;
    c.lineJoin='round';c.lineWidth=43;c.strokeStyle='#45152a';c.stroke(path);
    for(let v=1512;v<2224;v+=96){
     c.save();c.beginPath();c.rect(0,v,128,96);c.clip();
     pat.setTransform(new DOMMatrix().translate(0,v-100).scale(.2,.16));
     c.lineWidth=40;c.strokeStyle=pat;c.stroke(path);c.restore();
    }
    c.restore();
   }
  }
  // Use the visible portion of a 16px cell even when its top is clipped.
  const seen=new Set<number>();
  for(let j=8;j<232;j++){
   const row=rows[j];if(!row||j!==8&&row.fineY!==0)continue;
   const v=y+j-row.fineY;
   for(let col=1;col<=30;col++){
    const id=row.indices[col],x=col*8-row.fineX;
    if(v>=128&&v<512&&id&&id!==12&&id!==13&&(id<181||id>186)){
     c.drawImage(this.atlas,5+(x%96)*6,5+(v%96)*6,49,49,x,v,8.08,8.08);
    }
    if(v>=1536&&v<2184&&x%16===0){
     const lower=v%16===8;
     const state=lower?(id===108?2:id===112?3:[209,213,216,218,221,224,227].includes(id)?1:0):
      (id===106?2:id===110?3:id>=69&&id<=76?1:0);
     const top=lower?v-8:v,key=top*256+x;
     if(!state||seen.has(key))continue;seen.add(key);
     c.save();c.globalAlpha=state===3?.72:1;
     const width=16*unit;
     c.translate(x+8,top);c.scale(width/16,1);c.translate(-x-8,-top);
     c.beginPath();c.arc(x+8,top+8,8,0,Math.PI*2);c.clip();
     c.drawImage(this.shell,x,top,16,16);
     if(state>1)drawNestFracture(c,{x,y:top,state},256,240);
     c.restore();
    }
    if(v>=2208&&v<3000){
     const raised=id===66&&row.indices[col+1]===67||id===29&&row.indices[col+1]===59;
     const middle=id===68&&row.indices[col+1]===91||id===5&&row.indices[col+1]===60;
     const base=id===94&&row.indices[col+1]===95||id===62&&row.indices[col+1]===63;
     const top=raised?v:middle?v-8:base?v-16:-1;
     const left=raised?x-8:x;
     if(top>=0&&!seen.has(top*256+left)){
      seen.add(top*256+left);c.drawImage(this.pod,left+16-15*unit,top,30*unit,25);
     }
    }
   }
  }
  c.restore();
 }
}
