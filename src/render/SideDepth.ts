import {fans} from './SideAtmosphere';
import {TurbineHall} from './TurbineHall';

// Registration masks come from each native plate, not the lighting of the
// generated vista. Opaque platforms and terrain stay in world space.
export class SideDepth {
 private atlas=new Image();
 private matte=new Image();
 private hall?:TurbineHall;
 private ossuary?:HTMLImageElement;
 private fog?:HTMLCanvasElement;
 private rail?:HTMLCanvasElement;
 private ledges?:HTMLCanvasElement;
 // In this shaft the individual plates disagree on both position and
 // length. Cache only their organic lips, excluding the old eggs and sky.
 nestPlatforms(c:CanvasRenderingContext2D,im:HTMLImageElement,x:number,y:number){
  if(y+232<2224||y>2836)return;
  if(!this.ledges){
   const layer=document.createElement('canvas');
   layer.width=im.width;layer.height=Math.round(128*im.height/224);
   const b=layer.getContext('2d')!;b.drawImage(im,0,0);
   const pixels=b.getImageData(0,0,layer.width,layer.height),d=pixels.data;
   for(let j=0;j<layer.height;j++)for(let i=0;i<layer.width;i++){
    const k=(j*layer.width+i)*4;
    const v=j*224/im.height,u=i*240/im.width;
    const left=v<50;
    const inside=left?u<176:u>=53;
    const body=left?v-4:v-82;
    const red=d[k]-Math.max(d[k+1],d[k+2]);
    const core=body>9&&body<21&&(left?u<169:u>60);
    d[k+3]=inside&&body>=0&&body<35?core?255:255*Math.min(1,Math.max(0,(red+6)/28)):0;
   }
   b.putImageData(pixels,0,0);this.ledges=layer;
  }
  const k=im.width/240,l=im.height/224;
  // Screen Y wraps every 240 lines. These are displayed coordinates,
  // including the single 96-pixel island and the alternating wall ledges.
  for(const [left,top,w] of [[64,2226,96],[128,2290,120],[8,2354,152],[128,2434,120],
   [8,2498,184],[32,2594,216],[8,2706,184],[64,2802,184]]){
   if(top-y>232||top+32-y<8)continue;
   const a=left===8;
   c.save();c.beginPath();c.roundRect(left-x,top-y,w,32,[5,5,2,2]);c.clip();
   c.drawImage(this.ledges,(a?18:53)*k,(a?4:82)*l,(a?158:187)*k,35*l,left-x,top-y-3,w,35);
   c.restore();
  }
 }
 coreRail(im:HTMLImageElement){
  if(this.rail)return this.rail;
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(im.width*96/240);canvas.height=Math.round(im.height*64/224);
  const c=canvas.getContext('2d')!;
  c.drawImage(im,32*im.width/240,144*im.height/224,96*im.width/240,64*im.height/224,0,0,canvas.width,canvas.height);
  // Fade the blue backing below the rib while keeping its pink barbs.
  const pixels=c.getImageData(0,0,canvas.width,canvas.height),d=pixels.data;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
   const i=4*(y*canvas.width+x),v=64*y/canvas.height;
   if(v>44)d[i+3]*=Math.min(1,(64-v)/4,Math.max((48-v)/4,(d[i]-d[i+1]-7)/20,0));
  }
  c.putImageData(pixels,0,0);this.rail=canvas;return canvas;
 }
 private cache=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
 constructor(private stage:number){}
 async load(){
  const base='/hdpack/scenes/side-depth-j/';
  this.matte.src=base+'matte-'+this.stage+'.png';
  if(this.stage===4)this.hall=new TurbineHall();
  else this.atlas.src=base+'horizons.png';
  await Promise.all([this.matte.decode(),this.hall?this.hall.load():this.atlas.decode()]);
  if(this.stage===7){
   const skulls=new Image();skulls.src='/hdpack/bosses/stage-7/body-0-v2.png';
   try{await skulls.decode();this.ossuary=skulls;}catch{/* Keep the normal arena. */}
  }
 }
 draw(c:CanvasRenderingContext2D,x:number,y:number,t:number,animated:boolean,margin=0,bodyScale=1){
  if(this.hall)return this.hall.draw(c,x,y,t,animated);
  const mountain=this.stage===5,nest=this.stage===7;
  const row=mountain?0:nest?1:2;
  const height=mountain?375:nest?422:326,width=height*2.85;
  // Reserve space for both wings throughout the horizontal core route.
  const dx=mountain?320+x*.18:nest?135+y*.16:100+x*.128;
  const dy=mountain?y*.078:nest?y*.046:y*.09;
  c.drawImage(this.atlas,2,row*418+3,1250,412,-(animated?dx:(width-256)/2),-10-(animated?dy:42),width,height);
  if(animated){
   c.save();
   if(mountain){
    this.valleyFog(c,t,x,y,margin);
    this.flight(c,t,dx,dy);
   }
   else this.tendrils(c,t,dx,dy,nest);
   c.restore();
  }
  c.fillStyle=mountain?'rgba(3,8,31,.34)':nest?'rgba(1,11,16,.40)':'rgba(9,3,24,.54)';
  c.fillRect(-margin,0,256+2*margin,240);
  if(this.ossuary&&y>2950){
   c.save();c.translate(128*(1-bodyScale),0);c.scale(bodyScale,1);
   this.nestEdges(c,this.ossuary,y,(120+margin)/bodyScale-120);
   c.restore();
  }
 }
 // Continue the buried bones into the dark side recesses. Keep the
 // changing boss, eyes and destructible centre entirely in the actor pass.
 private nestEdges(c:CanvasRenderingContext2D,im:HTMLImageElement,y:number,margin:number){
  const k=im.width/240,l=im.height/208;
  // The displayed body ends eight lines above the viewport bottom.
  c.save();c.globalAlpha=.74;
  c.drawImage(im,0,196*l,240*k,12*l,8,3326-y,240,12);
  c.restore();
  if(margin<=0)return;
  for(const side of [-1,1]){
   c.save();c.translate(side===1?248:8,3120-y);c.scale(side,1);
   c.beginPath();c.rect(0,0,margin,216);c.clip();
   // Give the outer beam a continuous taper. The pile below follows
   // the natural transparent silhouette of the uncut outer skulls.
   c.save();c.translate(0,72);c.transform(1,-.075,0,1,0,0);
   for(let i=0;i<margin;i+=48){
    c.globalAlpha=.7*Math.exp(-i/61);
    c.drawImage(im,0,63*l,48*k,18*l,i,-9,48.2,18);
   }
   c.restore();
   c.translate(0,206);c.scale(-1,1);c.globalAlpha=.78;
   c.beginPath();
   for(let i=0;i<margin+14;i+=13){
    const top=-12+3*Math.sin(i*.7)+i*.1;
    c.moveTo(10-i,top+10);c.ellipse(-i,top+10,10,17,0,0,2*Math.PI);
   }
   c.clip();c.drawImage(im,0,176*l,margin*k,32*l,-margin,-22,margin,32);
   c.restore();
  }
 }
 // Cache one seamless strip of overlapping wisps. It travels faster
 // than the mountain plate and stays below the flight path.
 private valleyFog(c:CanvasRenderingContext2D,t:number,x:number,y:number,margin:number){
  if(!this.fog){
   const layer=document.createElement('canvas');layer.width=1024;layer.height=144;
   const b=layer.getContext('2d')!;
   const g=b.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba(127,180,235,.24)');g.addColorStop(1,'rgba(78,132,215,0)');
   b.fillStyle=g;
   for(let i=0;i<82;i++){
    const px=i*317%1024,py=72+24*Math.sin(px*Math.PI/128)+11*Math.cos(i*27);
    for(const shift of [-1024,0,1024]){
     if(px+shift< -92||px+shift>1116)continue;
     b.save();b.translate(px+shift,py);b.scale(58+32*Math.cos(i*11),15+9*Math.sin(i*7));
     b.fillRect(-1,-1,2,2);b.restore();
    }
   }
   this.fog=layer;
  }
  const start=(t*13-x*.29)%512,top=141-y*.083+3*Math.sin(t*.44);
  for(let u=start-1024;u<256+margin;u+=512)
   if(u+512> -margin)c.drawImage(this.fog,u,top,512,72);
 }
 private flight(c:CanvasRenderingContext2D,t:number,dx:number,dy:number){
  // Wind carries the flock across the ridgeline. Stagger the wingbeats
  // and insert short glides so the birds don't flap in lockstep.
  c.translate(-dx,-dy);
  for(let lead=1120-t*32%390+390;lead>dx-180;lead-=390){
   if(lead>dx+450)continue;
   for(const [i,offset] of [0,-1,1,-2,2,-3,3].entries()){
    const x=lead+Math.abs(offset)*16+i%3*2;
    const y=117+Math.sin(x*.029)*9+offset*6+Math.sin(t*2+i)*2;
    const size=offset===0?1.15:1-i*.045;
    const beat=t*12+i*2.4,wing=1.5+Math.sin(beat)*4*Math.min(1,1+Math.sin(t*2+i));
    c.save();c.translate(x,y);c.scale(size,size);
    c.beginPath();c.moveTo(-2,0);c.quadraticCurveTo(-5,-wing,-9,-wing*.7);
    c.quadraticCurveTo(-5,1-wing*.35,-1,2);c.lineTo(3,1);
    c.quadraticCurveTo(5,-wing*.7,9,-wing-1);
    c.quadraticCurveTo(4,-wing-1,0,0);c.closePath();
    c.fillStyle='#060e23';c.fill();
    c.strokeStyle='rgba(146,183,218,.58)';c.lineWidth=.55;
    c.beginPath();c.moveTo(.5,0);c.quadraticCurveTo(4,-wing-1,9,-wing-1);c.stroke();
    c.restore();
   }
  }
 }
 private tendrils(c:CanvasRenderingContext2D,t:number,dx:number,dy:number,nest:boolean){
  // Suspend the roots behind the playable terrain. Successive luminous
  // segments follow the same bending centreline as their dark sheath.
  c.translate(-dx,-dy);
  c.lineCap='round';
  for(let i=0;i<12;i++){
   const x=48+i*93;
   if(x<dx-150||x>dx+410)continue;
   const length=140+(i*71)%132,phase=t*1.35+i*2.7;
   const point=(u:number)=>x+u*21*Math.cos(i*7+u*4)+u*u*23*Math.sin(phase+u*5);
   const width=(u:number)=>(1-u)*5+.45+Math.sin(42*u)*.35;
   const path=new Path2D(),rim=new Path2D();
   for(let j=0;j<=40;j++){
    const u=j/40;
    path.lineTo(point(u)-width(u),length*u);
    rim.lineTo(point(u)-width(u)*.63,length*u);
   }
   for(let j=40;j>=0;j--)path.lineTo(point(j/40)+width(j/40),length*j/40);
   c.fillStyle=nest?'#061f24db':'#160e29de';c.fill(path);
   c.lineWidth=.8;c.strokeStyle=nest?'#35615d':'#583760';c.stroke(rim);
   for(let j=1;j<=24;j++){
    const u=j/24,light=Math.pow(.5+.5*Math.cos(15*u-t*4+i),4);
    const px=point(u),py=u*length;
    if(light>.35){
     const glow=c.createRadialGradient(px,py,0,px,py,11);
     glow.addColorStop(0,nest?'#82ef9b99':'#ef68c48a');
     glow.addColorStop(1,'transparent');c.fillStyle=glow;c.globalAlpha=light;
     c.fillRect(px-11,py-11,22,22);
    }
    c.fillStyle=nest?'#a7ee89':'#fc99cb';
    c.globalAlpha=.15+.8*light;
    c.beginPath();c.ellipse(px,py,1+light,2.4+light,0,0,Math.PI*2);c.fill();
    c.globalAlpha=1;
   }
  }
 }
 plate(im:HTMLImageElement,id:string){
  const old=this.cache.get(im);if(old)return old;
  const n=Number(id.slice(-3));
  const mask=document.createElement('canvas');mask.width=240;mask.height=224;
  const m=mask.getContext('2d')!;
  m.drawImage(this.matte,n%5*240,Math.floor(n/5)*224,240,224,0,0,240,224);
  // Boss silhouettes in the reference are rendered separately by the game.
  if(this.stage===7&&n>=16)m.clearRect(0,0,240,224);
  if(this.stage===4){
   // Hand-painted cables drift a few pixels from the ROM markers. Trace
   // the actual cobalt lines, excluding disconnected wall highlights.
   const hints=m.getImageData(0,0,240,224).data;
   m.drawImage(im,0,0,240,224);
   const rgb=m.getImageData(0,0,240,224).data;
   m.fillStyle='black';m.fillRect(0,0,240,224);m.fillStyle='white';
   for(let y=0;y<224;y++)for(let x=0;x<240;x++){
    const i=4*(y*240+x),b=rgb[i+2];
    if(b>52&&b>rgb[i]*1.7&&b>rgb[i+1]*1.36)
     m.fillRect(x-2,y-2,5,5);
    else if(n<12&&hints[i]&&rgb[i+1]>65&&rgb[i+1]>rgb[i]*1.55&&rgb[i+1]>b*1.5)
     m.fillRect(x-1,y-1,3,3);
   }
   if(n===4){
    // Stop the pipes at the floor and platform sockets. The painting also
    // has isolated blue brush marks inside the open shaft.
    m.fillStyle='black';
    m.fillRect(0,166,240,58);
    m.fillRect(89,70,70,64);
    m.fillRect(89,150,70,16);
    m.fillRect(30,140,26,26);
    m.fillRect(0,0,240,22);
    m.fillStyle='white';
   }
   // Top chamber plates also include fragments of the photographed lift.
   // Its floor and the overhead carriage are both separate live objects.
   if(n>=18)m.clearRect(0,0,240,224);
   for(const [x,y,hub,rim] of fans[id]??[]){
    const radius=hub===7?24:hub===4?17:hub===5?16:hub===3?rim+2:8;
    m.beginPath();m.arc(x,y,radius,0,Math.PI*2);m.fill();
   }
  }
  const px=m.getImageData(0,0,240,224);
  for(let i=0;i<px.data.length;i+=4)px.data[i+3]=px.data[i];
  m.putImageData(px,0,0);
  const plate=document.createElement('canvas');plate.width=im.width;plate.height=im.height;
  const c=plate.getContext('2d')!;
  c.drawImage(im,0,0);c.globalCompositeOperation='destination-in';
  c.filter='blur('+im.width/240*(this.stage===4 ? .65:1.65)+'px)';
  c.drawImage(mask,0,0,plate.width,plate.height);
  this.cache.set(im,plate);return plate;
 }
}
