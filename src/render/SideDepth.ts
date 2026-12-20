import {terrainTone} from './TerrainTone';
import {HiveForeground,ledges} from './HiveForeground';
import {fans} from './SideAtmosphere';
import {TurbineHall} from './TurbineHall';

// Registration masks come from each native plate, not the lighting of the
// generated vista. Opaque platforms and terrain stay in world space.
/** Connected cobalt strokes of a 240x224 plate. The two upper shaft plates also
 * hold specks of a few pixels left from the old wall; widened with the cables
 * they would float in the open shaft as black blocks. */
function cobaltLines(rgb:Uint8ClampedArray,specks:boolean):Uint8Array{
 const w=240,h=224,state=new Uint8Array(w*h);
 for(let j=0;j<w*h;j++){const i=j*4,b=rgb[i+2];if(b>52&&b>rgb[i]*1.7&&b>rgb[i+1]*1.36)state[j]=1;}
 if(specks)for(let start=0;start<w*h;start++){
  if(state[start]!==1)continue;
  const group=[start];state[start]=2;let bright=0;
  for(let n=0;n<group.length;n++){
   const j=group[n],x=j%w,y=(j-x)/w;bright=Math.max(bright,rgb[j*4+2]);
   for(let v=Math.max(0,y-1);v<=Math.min(h-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(w-1,x+1);u++)
    if(state[v*w+u]===1){state[v*w+u]=2;group.push(v*w+u);}
  }
  if(group.length<5||group.length<16&&bright<125)for(const j of group)state[j]=0;
 }
 return state;
}
export class SideDepth {
 public hive?:HiveForeground;
 private atlas=new Image();
 private matte=new Image();
 private stone?:ImageData;
 prepareRock(source:HTMLImageElement){
  const sample=document.createElement('canvas');
  sample.width=192;sample.height=144;
  const c=sample.getContext('2d')!;
  c.drawImage(source,163*source.width/240,72*source.height/224,40*source.width/240,30*source.height/224,0,0,192,144);
  this.stone=c.getImageData(0,0,192,144);
 }
 // The old blue plate carries fragments of the low-resolution tiles.
 // Restore rock grain only inside its silhouette, leaving the moss intact.
 private restoreRock(c:CanvasRenderingContext2D){
  const tile=this.stone;if(!tile)return;
  const {width,height}=c.canvas;
  const pixels=c.getImageData(0,0,width,height),a=pixels.data;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=4*(y*width+x);
   if(!a[i+3]||a[i+1]>a[i+2])continue;
   const blue=a[i+2]-a[i],dark=24-a[i+1];
   const mix=Math.min(.88,Math.max(0,(blue-36)/40,dark/26))*a[i+3]/255;
   if(!mix)continue;
   const u=x%384,v=y%288;
   const j=4*((v<144?v:287-v)*192+(u<192?u:383-u));
   for(let k=0;k<3;k++)a[i+k]+=(tile.data[j+k]*.8-a[i+k])*mix;
  }
  c.putImageData(pixels,0,0);
 }
 private hall?:TurbineHall;
 private ossuary?:HTMLImageElement;
 private fog?:HTMLCanvasElement;

 private ledges?:HTMLCanvasElement;
 // In this shaft the individual plates disagree on both position and
 // length. Cache only their organic lips, excluding the old eggs and sky.
 prepareLedges(im:HTMLImageElement){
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
  return this.ledges;
 }
 nestPlatforms(c:CanvasRenderingContext2D,im:HTMLImageElement,x:number,y:number){
  if(y+232<2224||y>2836)return;
  const layer=this.prepareLedges(im);
  const k=im.width/240,l=im.height/224;
  // Screen Y wraps every 240 lines. These are displayed coordinates,
  // including the single 96-pixel island and the alternating wall ledges.
  for(const [left,top,w] of ledges){
   if(top-y>232||top+32-y<8)continue;
   const a=left===8;
   c.save();c.beginPath();c.roundRect(left-x,top-y,w,32,[5,5,2,2]);c.clip();
   c.drawImage(layer,(a?18:53)*k,(a?4:82)*l,(a?158:187)*k,35*l,left-x,top-y-3,w,35);
   this.hive?.beam(c,left-x,top-y,w);
   c.restore();
  }
 }
 private reactorSky?:HTMLCanvasElement;
 private cache=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
 constructor(private stage:number){}
 async load(){
  if(this.stage===7||this.stage===8){
   const hive=new HiveForeground(this.stage);await hive.load();this.hive=hive;
   if(this.stage===8){
    const sky=this.reactorSky=document.createElement('canvas');sky.width=1254;sky.height=310;
    const g=sky.getContext('2d')!;g.filter='brightness(175%) saturate(83%)';
    g.drawImage(hive.strata,0,943,1254,310,0,0,1254,310);
   }
  }
  const base='/hdpack/scenes/side-depth-j/';
  this.matte.src=base+'matte-'+this.stage+'.png';
  if(this.stage===4)this.hall=new TurbineHall();
  else this.atlas.src=this.stage===5?'/hdpack/scenes/stage-5-preview-b/ravine-e.png':base+'horizons.png';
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
  if(this.stage===8&&this.hive){
   c.save();
   c.drawImage(this.reactorSky!,-(animated?dx:330),-10-(animated?dy:42),1060,356);c.restore();
  }else if(mountain){
   const u=animated?Math.max(0,Math.min(1,x/1536)):.5;
   const v=animated?Math.max(0,Math.min(1,y/1440)):.5;
   c.drawImage(this.atlas,-64-u*156,-8-v*104,540,360);
  }else c.drawImage(this.atlas,2,row*418+3,1250,412,-(animated?dx:(width-256)/2),-10-(animated?dy:42),width,height);
  if(animated){
   c.save();
   if(mountain){
    const fx=241-156*Math.max(0,Math.min(1,x/1536)),fy=177-104*Math.max(0,Math.min(1,y/1440));
    c.save();c.fillStyle='#b3dcf0';
    for(let i=0;i<62;i++){
     const a=(t*(.48+i%4*.06)+i*.618)%1;
     c.globalAlpha=.44*Math.sin(Math.PI*a);
     c.fillRect(fx+(i%9-4)*(.46+a*.46)-a*a*3,fy+a*a*72,.43,1+a*5);
    }
    c.restore();
    this.valleyFog(c,t,x,y,margin);
    this.flight(c,t,dx,dy);
   }
   else if(nest)this.tendrils(c,t,dx,dy,true);
   else {
    for(let i=0;i<4;i++){
     const u=((i*137+t*9-dx+1600)%400)-72,v=72+i*37+Math.sin(t*.65+i)*14;
     const haze=c.createRadialGradient(u,v,0,u,v,56);
     haze.addColorStop(0,'#e7886536');haze.addColorStop(1,'#7a365000');
     c.fillStyle=haze;c.fillRect(u-56,v-56,112,112);
    }
    for(let i=0;i<64;i++){
    c.fillStyle='rgba(255,153,84,'+(.48+.34*Math.sin(i+2*t))+')';
    c.fillRect((i*131-dx*.6+1280)%320-32,250-(i*73+t*(3+i%6)+dy)%256,1,1.5);
   }}
   c.restore();
  }
  c.fillStyle=mountain?'rgba(4,15,25,.32)':nest?'rgba(6,12,15,.52)':'rgba(6,11,20,.18)';
  c.fillRect(-margin,0,256+2*margin,240);
  if(this.ossuary&&y>2950){
   c.save();c.translate(128*(1-bodyScale),0);c.scale(bodyScale,1);
   this.nestEdges(c,this.ossuary,y,(120+margin)/bodyScale-120);
   c.restore();
  }
 }
 // Continue the buried bones into the dark side recesses. Keep the
 // changing boss, eyes and destructible centre entirely in the actor pass.
 // Full strength where it meets the painted beam, then one smooth fade.
 private beam?:HTMLCanvasElement;
 private beamEnd(im:HTMLImageElement,margin:number){
  if(this.beam?.width===margin*8)return this.beam;
  const a=this.beam=document.createElement('canvas');a.width=margin*8;a.height=144;const c=a.getContext('2d')!;c.imageSmoothingQuality='high';
  for(let i=0;i<margin;i+=48)c.drawImage(im,0,63/208*im.height,.2*im.width,18/208*im.height,i*8,0,384,144);
  const fade=c.createLinearGradient(0,0,a.width,0);for(let s=0;s<=8;s++)fade.addColorStop(s/8,`rgba(0,0,0,${Math.exp(-s/8*margin/55)})`);
  c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,a.width,a.height);return a;
 }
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
   const beam=this.beamEnd(im,Math.ceil(margin));c.drawImage(beam,0,-9,beam.width/8,18);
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
     glow.addColorStop(1,'transparent');c.fillStyle=glow;c.globalAlpha=.45*light;
     c.fillRect(px-11,py-11,22,22);
    }
    c.fillStyle=nest?'#a7ee89':'#fc99cb';
    c.globalAlpha=.12+.48*light;
    c.beginPath();c.ellipse(px,py,1+light,2.4+light,0,0,Math.PI*2);c.fill();
    c.globalAlpha=1;
   }
  }
 }
 /** The shaft below the boss room is a solid machinery wall. */
 covers(x:number,y:number,margin:number){return !!this.hall&&margin===0&&x===768&&y+8>=408&&y+232<=2888;}
 private lampSpots=new Map<string,number[][]>();
 /** Indicator lamps painted on the wall breathe at their own pace. */
 lamps(c:CanvasRenderingContext2D,id:string,x:number,y:number,t:number){
  const spots=this.lampSpots.get(id);if(!spots)return;
  c.save();c.globalCompositeOperation='lighter';
  for(const [u,v,n] of spots){
   const k=Math.pow(.5+.5*Math.sin(t*(1.6+n%5*.35)+n*2.1),3);if(k<.08)continue;
   const g=c.createRadialGradient(x+u,y+v,0,x+u,y+v,7);
   g.addColorStop(0,`rgba(255,86,44,${.5*k})`);g.addColorStop(1,'rgba(255,60,20,0)');
   c.fillStyle=g;c.fillRect(x+u-7,y+v-7,14,14);
  }
  c.restore();
 }
 private findLamps(id:string,rgb:Uint8ClampedArray){
  const cells=new Map<number,number[]>();
  for(let y=12;y<212;y++)for(let x=10;x<230;x++){
   const i=(y*240+x)*4;if(rgb[i]<130||rgb[i+1]>rgb[i]*.5||rgb[i+2]>rgb[i]*.5)continue;
   const key=(y>>4)*16+(x>>4),s=cells.get(key)??[0,0,0];s[0]+=x;s[1]+=y;s[2]++;cells.set(key,s);
  }
  this.lampSpots.set(id,[...cells].filter(([,s])=>s[2]>2).slice(0,16).map(([key,s])=>[s[0]/s[2],s[1]/s[2],key]));
 }
 /** Steel grid in world coordinates, so it carries across plate joints. */
 private steel(c:CanvasRenderingContext2D,wx:number,wy:number){
  c.fillStyle='#0c151b';c.fillRect(0,0,240,224);
  for(let y=Math.floor(wy/48)*48;y<wy+224;y+=48)for(let x=Math.floor(wx/40)*40;x<wx+240;x+=40){
   const u=x-wx,v=y-wy,g=c.createLinearGradient(u,v,u+12,v+48),n=(x/40*7+y/48*13)%5;
   g.addColorStop(0,n<2?'#1b2a31':'#18252c');g.addColorStop(1,'#0e181e');c.fillStyle=g;c.fillRect(u+.5,v+.5,39,47);
   c.lineWidth=.6;c.strokeStyle='#2c3d43';c.beginPath();c.moveTo(u+1,v+47);c.lineTo(u+1,v+1);c.lineTo(u+39,v+1);c.stroke();
   c.strokeStyle='#05090c';c.lineWidth=1;c.strokeRect(u,v,40,48);
   c.fillStyle='#43545a';for(const [a,b] of [[3.5,3.5],[36.5,3.5],[3.5,44.5],[36.5,44.5]]){c.beginPath();c.arc(u+a,v+b,.8,0,7);c.fill();}
  }
 }
 private guns(wy:number){return [[816,2720],[944,2720],[912,2416],[848,2448],[912,2240],[848,1760],[944,1760]].map(([x,y])=>[x-776,y-wy]).filter(([,y])=>y>-20&&y<244);}
 /** Round gun bases painted into the near layer. The live mount replaces them. */
 withoutGuns<T extends HTMLImageElement>(im:T,wy:number):T{
  const a=document.createElement('canvas');a.width=im.width;a.height=im.height;const c=a.getContext('2d')!;c.drawImage(im,0,0);
  c.globalCompositeOperation='destination-out';c.scale(im.width/240,im.height/224);
  for(const [x,y] of this.guns(wy)){c.beginPath();const up=x===72?18:30;c.rect(x-15.8,y-up,31.6,up+18);c.fill();}
  return a as unknown as T;
 }
 /** Set the pipes back into the machinery they were painted on. */
 private embed(im:HTMLImageElement,pipes:HTMLCanvasElement,n:number,wx:number,wy:number){
  const a=document.createElement('canvas');a.width=im.width;a.height=im.height;
  const c=a.getContext('2d')!,k=im.width/240,l=im.height/224;
  const art=document.createElement('canvas');art.width=im.width;art.height=im.height;const g=art.getContext('2d')!;
  g.filter='saturate(42%) brightness(74%) contrast(88%)';g.drawImage(im,0,0);g.filter='none';
  g.scale(k,l);g.globalCompositeOperation='destination-in';
  // Neighbouring paintings differ. Both fade out before their shared joint.
  const fade=g.createLinearGradient(0,0,0,224);
  for(const [at,alpha] of [[0,0],[14,0],[34,1],[190,1],[210,0],[224,0]])fade.addColorStop(at/224,`rgba(0,0,0,${alpha})`);
  g.fillStyle=fade;g.fillRect(0,0,240,224);
  g.globalCompositeOperation='destination-out';
  for(const [x,y] of this.guns(wy)){
   const r=g.createRadialGradient(x,y-3,20,x,y-3,27);r.addColorStop(0,'#000');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(x-27,y-30,54,54);
  }
  c.save();c.scale(k,l);this.steel(c,wx,wy);c.restore();
  c.globalAlpha=.72;c.drawImage(art,0,0);c.globalAlpha=1;
  c.fillStyle='rgba(9,26,38,.30)';c.fillRect(0,0,a.width,a.height);
  // A dark channel and a cast shadow seat every pipe into the plating.
  c.save();c.shadowColor='rgba(0,0,0,.95)';
  for(const [blur,x,y] of [[2.6,0,0],[3.2,1.1,2.6]]){c.shadowBlur=blur*k;c.shadowOffsetX=x*k;c.shadowOffsetY=y*l;c.drawImage(pipes,0,0);}
  c.restore();c.drawImage(pipes,0,0);
  if(n===17){
   // Coping along the top of the wall, under the open boss hall.
   c.save();c.scale(k,l);const top=408-wy,beam=c.createLinearGradient(0,top,0,top+11);
   beam.addColorStop(0,'#55666a');beam.addColorStop(.2,'#2a3a40');beam.addColorStop(.75,'#131d22');beam.addColorStop(1,'#04080a');
   c.fillStyle=beam;c.fillRect(0,top,240,11);c.fillStyle='rgba(0,0,0,.45)';c.fillRect(0,top+11,240,4);
   c.fillStyle='#78878a';for(let x=8;x<240;x+=24){c.beginPath();c.arc(x,top+5.5,1.1,0,7);c.fill();}c.restore();
  }
  return a;
 }
 plate(im:HTMLImageElement,id:string,wx=0,wy=0){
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
   if(n>4&&n<18)this.findLamps(id,rgb);
   const cable=cobaltLines(rgb,n===16||n===17);
   m.fillStyle='black';m.fillRect(0,0,240,224);m.fillStyle='white';
   for(let y=0;y<224;y++)for(let x=0;x<240;x++){
    const i=4*(y*240+x),b=rgb[i+2];
    if(cable[y*240+x])
     m.fillRect(x-2,y-2,5,5);
    else if(n<12&&hints[i]&&rgb[i+1]>65&&rgb[i+1]>rgb[i]*1.55&&rgb[i+1]>b*1.5)
     m.fillRect(x-1,y-1,3,3);
   }
   m.fillStyle='black';if(n>4&&n<18)for(const [x,y] of this.guns(wy))m.fillRect(x-21,y-29,42,49);m.fillStyle='white';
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
  if(this.stage===5){
   // Remove isolated scanlines left by old sprite strips in the sky.
   const original=m.getImageData(0,0,240,224),alpha=original.data;
   m.drawImage(im,0,0,240,224);
   const color=m.getImageData(0,0,240,224).data;
   m.putImageData(original,0,0);
   m.fillStyle='black';
   for(let x=0;x<240;x++){
    for(let y=0;y<224;){
     if(alpha[4*(y*240+x)]<96){y++;continue;}
     const start=y;while(y<224&&alpha[4*(y*240+x)]>=96)y++;
     if(start===0)continue;
     // The coarse matte sometimes links two separate cliffs across
     // open air. Trace the grass lip before restoring the rock below.
     let grass=-1;
     for(let j=start;j<y;j++){
      const i=4*(j*240+x);
      if(color[i+1]>color[i]+12&&color[i+1]>color[i+2]+14){grass=j;break;}
     }
     if(grass>start+1)m.fillRect(x,start-1,1,grass-start);
     if(grass===-1&&y<224&&y-start<=18)m.fillRect(x,start-1,1,y-start+2);
    }
   }
  }
  const px=m.getImageData(0,0,240,224);
  for(let i=0;i<px.data.length;i+=4)px.data[i+3]=px.data[i];
  m.putImageData(px,0,0);
  const plate=document.createElement('canvas');plate.width=im.width;plate.height=im.height;
  const c=plate.getContext('2d',{willReadFrequently:true})!;
  c.drawImage(im,0,0);c.globalCompositeOperation='destination-in';
  c.filter='blur('+im.width/240*(this.stage===4 ? .65:1.65)+'px)';
  c.drawImage(mask,0,0,plate.width,plate.height);
  c.filter='none';
  if(this.stage===5){this.restoreRock(c);terrainTone(plate,5);}
  this.hive?.paint(c,px,wx);
  if(this.stage===4&&n>4&&n<18){const wall=this.embed(im,plate,n,wx,wy);this.cache.set(im,wall);return wall;}
  this.cache.set(im,plate);return plate;
 }
}
