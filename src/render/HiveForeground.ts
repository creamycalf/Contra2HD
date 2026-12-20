import {tonedPainting} from './TerrainTone';
import type {NesCore} from '../emu/NesCore';
import {drawNestFracture} from './NativeNestFracture';

const rails=[
   [0,896,384,0,58],[384,896,96,-.5,58],[480,848,160,0,58],[640,848,128,.5,58],
   [768,816,128,0,24],[768,864,128,0,24],[768,912,128,0,56],
   [896,912,96,-.5,55],[1040,840,80,-.5,52],[1152,784,32,-.5,48],[1216,752,160,-.5,56],
   [1376,672,176,0,54],[1344,560,128,.5,56],[1408,544,336,0,56],
   [1536,416,160,.5,56],[1568,400,192,-.5,55],[1792,336,128,.5,56],
   [1968,432,336,0,54],
   [0,688,704,0,60],[0,752,224,0,42],[0,784,128,0,46],
   [608,774,352,0,21],[688,736,272,0,22]
  ];
const ramps=[[512,0,0],[656,1,0],[800,0,0],[976,1,1],[1024,0,0],[1168,1,0],[1312,0,0]];
export const ledges=[[64,2226,96],[128,2290,120],[8,2354,152],[128,2434,120],
   [8,2498,184],[32,2594,216],[8,2706,184],[64,2802,184]];

// Match only nearby surface art. A different deck must never pull a
// sprite across a gap or change the position used by the simulation.
export function paintedTop(stage:number,x:number,foot:number){
 let best=foot,limit=8;
 const check=(left:number,top:number,w:number,slope=0)=>{
  if(x<left-3||x>left+w+3)return;
  const y=top+(x-left)*slope,d=Math.abs(y-foot);
  if(d<limit){limit=d;best=y;}
 };
 if(stage===7){
  for(const [top,right,flat] of ramps){
   if(flat)check(96,top,152);
   else if(right)check(64,top+92,184,-.5);
   else check(8,top,184,.5);
  }
  for(const [left,top,w] of ledges)check(left,top,w);
  check(32,1872,32);check(64,1872,32,1);
  check(128,1904,32,-1);check(160,1872,32);
  check(0,3328,256);
 }else if(stage===8){
  for(const [left,top,w,slope] of rails)check(left,top,w,slope);
  check(3264,672,600);
 }
 return best;
}

// Foreground registration only. The observed nametable owns all hits and
// destruction. No timers or inferred enemy positions survive between frames.
export class HiveForeground {
 readonly strata=new Image();
 unit=1;
 private plates=document.createElement('canvas');
 private atlas!:HTMLCanvasElement;
 private boneTexture=document.createElement('canvas');
 constructor(private stage:number){}
 async load(){
  const im=new Image();im.src='/hdpack/scenes/stage-7-preview-b/hive-f.png';
  this.strata.src='/hdpack/scenes/stage-7-preview-b/strata-h.png';
  await Promise.all([im.decode(),this.strata.decode()]);
  this.plates.width=1254;this.plates.height=267;
  const g=this.plates.getContext('2d')!;
  g.filter='saturate(65%) brightness(109%)';
  g.drawImage(this.strata,0,660,1254,267,0,0,1254,267);
  const pix=g.getImageData(0,0,1254,267);
  for(let i=0;i<pix.data.length;i+=4)if(i>1254*4*104)pix.data[i+3]=Math.min(255,pix.data[i]*15);
  g.putImageData(pix,0,0);this.atlas=tonedPainting(im,this.stage);
  this.boneTexture.width=616;this.boneTexture.height=150;
  this.boneTexture.getContext('2d')!.drawImage(this.atlas,3,642,616,150,0,0,616,150);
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
     const sx=634+((wx+x)%96)*6;
     const top=start===0?y-48:start;
     c.save();c.beginPath();c.rect(x,start,1.04,y-start);c.clip();
     for(let v=top;v<y;v+=48)
      c.drawImage(this.atlas,sx,pipe?828:630,7,196,x,v,1.08,48.1);
     c.restore();
    }
   }
  }
  c.restore();
 }
 beam(c:CanvasRenderingContext2D,x:number,y:number,w:number){
  c.save();c.globalAlpha=.91;
  c.drawImage(this.atlas,633,8,610,370,x,y,w,31);
  for(let u=0;u<w;u+=80){const n=Math.min(80,w-u);c.drawImage(this.strata,4,42,612*n/80,92,x+u,y,n+.1,16);}c.restore();
 }
 rail(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,offset:number,ceiling=false){
  c.save();c.translate(x,y);
  if(ceiling){c.translate(0,h);c.scale(1,-1);}
  for(let u=0;u<w;){
   const start=(offset+u)%192,n=Math.min(w-u,192-start);
   c.drawImage(this.plates,start*6.5,0,n*6.5,267,u,0,n+.12,h);u+=n;
  }
  c.restore();
 }
 // Opaque masonry behind the open ornament of a solid wall.
 masonry(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number){
  c.drawImage(this.plates,20,15,1100,110,x,y,w+.1,h+.1);
  c.fillStyle='#1b0c1c99';c.fillRect(x,y,w+.1,h+.1);
 }
 // Each rail follows the native floor, including disconnected ramps.
 reactor(c:CanvasRenderingContext2D,x:number,y:number,time:number){
  c.save();c.translate(-x,-y);
  for(const [left,top,width,slope,height] of rails){
   if(left+width<x||left>x+256||top+height+Math.max(0,width*slope)<y||top+Math.min(0,width*slope)>y+240)continue;
   c.save();c.translate(left,top);c.transform(1,slope,0,1,0,0);
   c.beginPath();c.rect(0,0,width+.1,height);c.clip();
   if(left===1968)this.rail(c,0,0,width,54,left);
   else if(height>=46){
    c.drawImage(this.plates,20,15,1100,110,0,2,width,height-12);
    c.fillStyle='#240e2488';c.fillRect(0,8,width,height-21);
    this.rail(c,0,0,width,34,left);
    this.rail(c,0,height-23,width,24,left+16);
   }else this.rail(c,0,0,width,height,left);
   if(time>=0){
    for(let u=5;u<width;u+=40){
     const phase=Math.sin(time*3+(left+u)*.06);
     const pulse=c.createRadialGradient(u,7,0,u,7,12);
     pulse.addColorStop(0,'rgba(255,145,117,'+(.22+.17*phase)+')');
     pulse.addColorStop(1,'#c5347400');c.fillStyle=pulse;c.fillRect(u-12,0,24,19);
    }
   }
   c.restore();
  }
  // Solid ceiling cavities and permanent sockets remain when live mouths retract.
  for(const [u,v,w,h] of [[688,748,272,33],[608,750,96,31]]){
   if(u>x+256||u+w<x||v>y+240||v+h<y)continue;
   c.drawImage(this.plates,24,14,1100,122,u,v,w,h);
  }
  for(const [u,v] of [[304,928],[400,920],[592,880],[720,768],[816,768],[912,768],[1072,856],[1264,760],[1392,616],[1872,408]]){
   if(Math.abs(u-x-128)>152||Math.abs(v-y-120)>146)continue;
   c.save();c.translate(u,v);c.scale(this.unit,1);
   c.fillStyle='#0b0711';c.beginPath();c.ellipse(0,0,14,16,0,0,Math.PI*2);c.fill();
   for(const [radius,color] of [[17,'#251126'],[15,'#864671'],[13,'#381b42'],[11,'#61315b']] as const){
    c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.ellipse(0,0,radius*.84,radius,0,0,Math.PI*2);c.stroke();
   }
   c.restore();
  }
  c.restore();
 }
 private slopes(c:CanvasRenderingContext2D,y:number){
  for(const [top,right,flat] of ramps){
   if(top>y+232||top+155<y)continue;
   const length=flat?152:184,drop=flat?0:92;
   c.save();c.translate(right?248:8,top);if(right)c.scale(-1,1);
   c.beginPath();c.moveTo(0,0);c.lineTo(length,drop);c.lineTo(length,drop+18);
   c.lineTo(0,flat?68:144);c.closePath();c.clip();
   c.transform(1,flat?0:.5,0,1,0,0);
   c.drawImage(this.strata,2,43,1250,268,0,0,length,66);
   c.drawImage(this.strata,2,148,1250,163,0,65,length,81);
   c.fillStyle='#1b071c55';c.fillRect(0,0,length,146);c.restore();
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
    const path=new Path2D(flip?'M-30 1512 L32 1536 V1832 Q32 1868 75 1870 Q128 1870 128 1904 V2176 L24 2224 H-30Z':'M-30 1512 L32 1536 V1855 Q32 1871 53 1871 Q96 1871 96 1904 V2176 L8 2198 H-30Z');
    c.clip(path);
    for(let v=1504;v<2224;v+=120){
     c.save();c.translate(0,v);
     if((v-1504)%240){c.translate(0,120);c.scale(1,-1);}
     c.drawImage(this.strata,4,147,600,161,0,0,132,120.2);c.restore();
    }
    c.lineJoin='round';
    for(const [size,color] of [[32,'#300c19'],[27,'#74321f'],[21,'#b5713a'],[18,'#562118'],[12,'#8f4627'],[6,'#dda85f']] as const){
     c.lineWidth=size;c.strokeStyle=color;c.stroke(path);
    }
    const bone=c.createPattern(this.boneTexture,'repeat')!;
    bone.setTransform(new DOMMatrix().translate(0,1504).scale(.085,.08));
    c.save();c.globalAlpha=.46;c.lineWidth=24;c.strokeStyle=bone;c.stroke(path);c.restore();
    c.lineWidth=11;c.setLineDash([.8,8]);c.strokeStyle='#451526';c.stroke(path);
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

    if(v>=1536&&v<2184&&x%16===0){
     const lower=v%16===8;
     const state=lower?(id===108?2:id===112?3:[209,213,216,218,221,224,227].includes(id)?1:0):
      (id===106?2:id===110?3:id>=69&&id<=76?1:0);
     const top=lower?v-8:v,key=top*256+x;
     if(!state||seen.has(key))continue;seen.add(key);
     c.save();c.globalAlpha=state===3?.72:1;
     // Shared membrane spans the full native cell in either layout.
     const u=Math.floor(x/16)%3,rowIndex=Math.floor(top/16)%3;
     c.beginPath();c.roundRect(x-.15,top-.15,16.3,16.3,state===1?1:3);c.clip();
     c.drawImage(this.atlas,4+u*205,3+rowIndex*171,206,172,x-.2,top-.2,16.4,16.4);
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
      seen.add(top*256+left);
      c.save();c.translate(left+16,top+26);c.scale(unit,1);
      const pulse=Math.sin(core.nativeScene.atmosphereFrame*.105+left*.09+top);
      c.scale(1-.04*pulse,1+.095*pulse);
      // Splayed feet stay on the ledge as the abdomen rises.
      for(const side of [-1,1]){
       c.save();c.scale(side,1);
       for(let i=0;i<3;i++){
        const leg=new Path2D();leg.moveTo(3,-8);leg.lineTo(6+i*2+pulse,-5-i+pulse);leg.lineTo(8+i*3,1);leg.lineTo(10+i*3,1);
        c.lineJoin='round';c.strokeStyle='#180f27';c.lineWidth=3.5;c.stroke(leg);
        c.strokeStyle='#a16eb1';c.lineWidth=1.3;c.stroke(leg);
       }
       c.restore();
      }
      const shell=c.createRadialGradient(-4,-17,0,0,-12,12);
      shell.addColorStop(0,'#dbb3ec');shell.addColorStop(.36,'#865091');shell.addColorStop(.83,'#351636');shell.addColorStop(1,'#130b1a');
      c.fillStyle=shell;c.beginPath();c.ellipse(0,-12,10.5,11,0,0,Math.PI*2);c.fill();
      c.lineWidth=1.6;c.strokeStyle='#22102d';c.stroke();
      for(let i=0;i<3;i++){
       c.beginPath();c.moveTo(-9,-14+i*3);c.quadraticCurveTo(0,-7+i*3,9,-14+i*3);c.stroke();
      }
      c.fillStyle='#291630';c.beginPath();c.ellipse(0,-4,6,4,0,0,Math.PI*2);c.fill();
      c.fillStyle=pulse>.92?'#cd5233':'#ffcc75';for(const side of [-1,1])c.fillRect(side*3-1,-5,2,1.4);
      c.restore();
     }
    }
   }
  }
  c.restore();
 }
}
