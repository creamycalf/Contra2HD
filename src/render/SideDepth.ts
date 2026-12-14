import {fans} from './SideAtmosphere';
import {TurbineHall} from './TurbineHall';

// Registration masks come from each native plate, not the lighting of the
// generated vista. Opaque platforms and terrain stay in world space.
export class SideDepth {
 private atlas=new Image();
 private matte=new Image();
 private hall?:TurbineHall;
 private cache=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
 constructor(private stage:number){}
 async load(){
  const base='/hdpack/scenes/side-depth-j/';
  this.matte.src=base+'matte-'+this.stage+'.png';
  if(this.stage===4)this.hall=new TurbineHall();
  else this.atlas.src=base+'horizons.png';
  await Promise.all([this.matte.decode(),this.hall?this.hall.load():this.atlas.decode()]);
 }
 draw(c:CanvasRenderingContext2D,x:number,y:number,t:number,animated:boolean,margin=0){
  if(this.hall)return this.hall.draw(c,x,y,t,animated);
  const mountain=this.stage===5,nest=this.stage===7;
  const row=mountain?0:nest?1:2;
  const height=mountain?375:nest?422:326,width=height*2.85;
  // Reserve space for both wings throughout the horizontal core route.
  const dx=mountain?320+x*.18:nest?135+y*.16:100+x*.128;
  const dy=mountain?y*.078:nest?y*.046:y*.09;
  c.drawImage(this.atlas,2,row*418+3,1250,412,-(animated?dx:(width-256)/2),-10-(animated?dy:42),width,height);
  c.fillStyle=mountain?'rgba(3,8,31,.34)':nest?'rgba(1,11,16,.40)':'rgba(9,3,24,.54)';
  c.fillRect(-margin,0,256+2*margin,240);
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
    else if(hints[i]&&rgb[i+1]>65&&rgb[i+1]>rgb[i]*1.55&&rgb[i+1]>b*1.5)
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
   for(const [x,y,hub] of fans[id]??[]){
    const radius=hub===7?24:hub===4?17:8;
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
