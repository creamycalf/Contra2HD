import {ArtWindow} from './ArtWindow';
import {stormSky} from './StageStorm';
type SceneCrop={id:string;rect:{x:number;y:number;w:number;h:number};nearImage:HTMLImageElement;farImage:HTMLImageElement};
type Brush=CanvasRenderingContext2D;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const wrap=(v:number,n:number)=>v-n*Math.floor(v/n);

// All positions are native pixels. Only the decorative clock advances these layers.
export class StageAtmosphere {
 private soot?:HTMLCanvasElement;
 private warSmoke(c:Brush,t:number,dx:number,dy:number){
  if(!this.soot){
   const a=document.createElement('canvas');a.width=256;a.height=96;
   const b=a.getContext('2d')!;b.drawImage(this.vapor(),0,0);
   b.globalCompositeOperation='source-in';
   const shade=b.createLinearGradient(0,0,0,96);
   shade.addColorStop(0,'#b78a91');shade.addColorStop(.48,'#362640');shade.addColorStop(1,'#110d20');
   b.fillStyle=shade;b.fillRect(0,0,256,96);this.soot=a;
  }
  c.save();c.translate(-dx,-dy);
  for(const [x,y,h] of [[68,162,83],[197,153,102],[305,161,65],[351,112,91],[402,171,119],[536,147,104],[620,190,103],[758,179,76],[838,187,114]]){
   if(x<dx-25||x>dx+400)continue;
   for(let i=0;i<24;i++){
    const u=wrap(t*(.17+h*.0006)+i/24+x,1),phase=i*41+x+t*1.5;
    const r=(8+u*39)*(1+.17*Math.cos(phase));
    const px=x-u*u*h*.84+Math.sin(phase)*r*.18,py=y-h*u+Math.sin(i*31+t)*r*.12;
    c.globalAlpha=.58*clamp(u*16)*clamp((1-u)*3);
    c.drawImage(this.soot,px-r,py-r*.64,2*r,r*1.28);
    c.globalAlpha*=.31;
    c.drawImage(this.vapor(),px-r*1.35,py-r*.81,1.65*r,r*.9);
   }
   c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
   const pulse=.54+.16*Math.sin(x+3*t)+.13*Math.cos(12*t+x)+.08*Math.sin(21*t);
   const glow=c.createRadialGradient(0,0,0,0,0,22);
   glow.addColorStop(0,'#ff762f');glow.addColorStop(.32,'#b63719');glow.addColorStop(1,'rgba(107,30,14,0)');
   c.globalAlpha=pulse;c.fillStyle=glow;c.fillRect(-22,-22,44,44);
   for(let i=0;i<14;i++){
    const u=wrap(t*.61+i*.357,1);
    c.fillStyle='#ff913e';c.globalAlpha=(1-u)*pulse;
    c.fillRect(Math.cos(17*i)*5-u*u*12,-u*u*(19+9*Math.sin(i)),.6,1.3);
   }
   c.restore();
  }
  c.restore();
 }
 private faultAges:number[]=[];
 // Each scarp belongs to a specific terrain break, independent of camera shake.
 private scarps(c:Brush,x:number,y:number){
  if(!this.valley)return;
  for(const [index,bx,by,width] of [[0,322,95,21],[1,254,86,13],[3,397,106,11],[2,206,80,14],[6,445,54,20],[9,502,85,13],[12,563,94,18]]){
   const age=this.faultAges[index]-4;
   if(!(age>0)||bx+x< -60||bx+x>290)continue;
   const s=1-Math.pow(1-clamp(age/48),2),gap=s*width;
   c.save();c.translate(x+bx,y+by);
   c.transform(1,0,Math.cos(index*3+1)*.36*s,1-s*(.19+.14*Math.cos(index)),0,0);
   // Stable strata at three scales; the two faces share the same fault trace.
   const edge=(i:number)=>Math.sin(index*37+i*.91)*3.4+Math.cos(i*2.6+index)*1.55
    +.68*Math.sin(i*13.61+index*7)+.32*Math.cos(i*27+index)+i*(.45*Math.sin(index*19.4)-.28);
   const opening=(i:number)=>gap*(1-i/18)*(.83+.13*Math.sin(i*1.47+index)+.04*Math.cos(i*8));
   // A wedge of the original wooded ridge subsides into the ravine.
   const wedge=new Path2D();
   for(let i=0;i<=18;i+=.25)wedge.lineTo(edge(i),i*4);
   // Vary the intact shoulder with the strata, never with elapsed time.
   for(const [u,v] of [[33,37],[27,32],[36,16],[26,4],[19,7],[13,3],[8,5]]){
    wedge.lineTo(u*(.91+.15*Math.sin(index*13+v)),v+2*Math.cos(index*7+u));
   }
   wedge.closePath();
   c.save();c.clip(wedge);
   c.drawImage(this.valley,-bx-44*s,-by+21*s,720,240);
   c.save();c.translate(gap*.46,gap*.91);c.rotate(.09*s);
   c.clip(wedge);c.drawImage(this.valley,-bx,-by,720,240);c.restore();
   const cleft=new Path2D();
   for(let i=0;i<=18;i+=.25)cleft.lineTo(edge(i),i*4);
   for(let i=18;i>=0;i-=.25)cleft.lineTo(edge(i)+opening(i),i*4);
   c.clip(cleft);c.globalAlpha*=clamp(s*4);
   // Sample the shadowed waterfall wall for stratified rock inside the break.
   c.drawImage(this.valley,-bx,-by+18*s,720,240);
   // Open the crest onto the haze immediately behind it.
   c.save();c.globalAlpha*=s;
   c.beginPath();c.moveTo(-12,-6);c.lineTo(gap+6,-6);c.lineTo(gap,6);
   c.lineTo(gap*.67,12);c.lineTo(gap*.69,16);c.lineTo(gap*.32,21);
   c.lineTo(-8,12);c.closePath();c.clip();
   c.drawImage(this.valley,-bx,-by+26,720,240);
   const haze=c.createLinearGradient(0,0,0,23);
   haze.addColorStop(0,'rgba(79,137,172,0)');
   haze.addColorStop(.53,'rgba(79,137,172,.21)');
   haze.addColorStop(1,'rgba(79,137,172,0)');
   c.fillStyle=haze;c.fillRect(-12,0,50,23);c.restore();
   const shade=c.createLinearGradient(0,0,0,67);
   shade.addColorStop(0,'rgba(8,24,44,0)');
   shade.addColorStop(.36,'rgba(4,13,29,.84)');
   shade.addColorStop(1,'rgba(7,27,41,.45)');
   c.fillStyle=shade;c.fillRect(-12,0,50,73);
   // Leave a cool broken face exposed along one side of the chasm.
   c.globalAlpha*=s;
   const lip=new Path2D();
   for(let j=3;j<=17;j+=.25)lip.lineTo(edge(j)+opening(j),4*j);
   for(let j=17;j>=3;j-=.25)lip.lineTo(edge(j)+opening(j)*(.73+.16*Math.sin(j*7+index)),4*j+1);
   c.clip(lip);c.drawImage(this.valley,-250,-96,720,240);
   const rim=c.createLinearGradient(0,10,0,67);
   rim.addColorStop(0,'rgba(106,152,189,.06)');
   rim.addColorStop(.27,'rgba(112,165,199,.24)');
   rim.addColorStop(1,'rgba(57,99,137,.02)');
   c.fillStyle=rim;c.fillRect(-14,0,50,72);
   c.restore();
   if(age<120){
    for(let i=0;i<25;i++){
     const u=clamp((age-i*1.45)/79),px=edge(i)+gap*.55+Math.sin(i*137)*u*18,py=i%9+u*u*83;
     c.save();c.globalAlpha*=Math.sin(Math.PI*Math.sqrt(u));
     c.fillStyle=i%2?'#102538':'#304a59';c.fillRect(px,py,1+i%3,2+i%4);
     c.globalAlpha*=.28;const r=5+18*u;
     c.drawImage(this.vapor(),px-r-u*7,py-r*.8,2*r,r*1.3);c.restore();
    }
   }
   c.restore();
  }
 }
 private valley?:HTMLImageElement;
 private water=new Path2D();
 private mist?:HTMLCanvasElement;
 async loadValley(){
  const image=new Image();image.src='/hdpack/scenes/stage13-depth/valley.png';
  try{await image.decode();this.valley=image;}catch{console.warn('山谷底图不可用，保留原夜景');}
 }
 addWater(p:SceneCrop,mask:Uint8ClampedArray){
  const {x,y,w,h}=p.rect;
  for(let j=0;j<h;j++){
   let start=-1;
   for(let i=0;i<=w;i++){
    if(i<w&&mask[4*(j*w+i)+3]>160){if(start<0)start=i;}
    else if(start>=0){this.water.rect(x+start,y+j,i-start,1);start=-1;}
   }
  }
 }
 // Deterministic soft density field cached once, then advected in two wind bands.
 private vapor(){
  if(this.mist)return this.mist;
  const a=document.createElement('canvas');a.width=256;a.height=96;
  const c=a.getContext('2d')!;let seed=1729;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<140;i++){
   const x=128+160*(rand()+rand()-1),y=48+40*(rand()+rand()-1),r=6+rand()*24;
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'rgba(187,197,225,.45)');g.addColorStop(1,'rgba(142,144,193,0)');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  c.globalCompositeOperation='destination-in';c.translate(128,48);c.scale(128,48);
  const fade=c.createRadialGradient(0,0,.25,0,0,1);fade.addColorStop(0,'white');fade.addColorStop(1,'transparent');
  c.fillStyle=fade;c.fillRect(-1,-1,2,2);
  return this.mist=a;
 }
 private clouds(c:Brush,t:number,cx:number,opacity:number){
  c.save();c.globalAlpha*=opacity;
  for(let i=0;i<6;i++){
   const x=wrap(101*i+t*(i%2?3:5)-cx*.09,540)-150;
   c.drawImage(this.vapor(),x,6+i*8+2*Math.sin(i+t*.32),128+i*7,17+i*2);
  }
  c.restore();
 }
 private city?:HTMLImageElement;
 private plate?:Brush;
 private shields:{x:number;y:number;w:number;h:number;mask:HTMLCanvasElement|ImageBitmap}[]=[];
 async loadFactory(tiles:{rect:SceneCrop['rect'];image:HTMLImageElement|HTMLCanvasElement}[],pieces:SceneCrop[]){
  const city=new Image();city.src='/hdpack/scenes/stage13-depth/moon-city.png';
  try{await city.decode();}catch{console.warn('工业远景不可用，保留原图');return;}
  // Hold out warm steel and pale structures baked into the old violet sky.
  // The registered terrain alpha takes precedence even in deep shadow.
  for(const {rect:r,image} of tiles){
   if(r.y>938)continue;
   const mask=document.createElement('canvas');mask.width=Math.round(r.w*3);mask.height=Math.round(r.h*3);
   const c=mask.getContext('2d',{willReadFrequently:true})!;
   c.drawImage(image,0,0,mask.width,mask.height);
   const im=c.getImageData(0,0,mask.width,mask.height),d=im.data;
   for(let i=0;i<d.length;i+=4)d[i+3]=255*clamp(Math.max((d[i+1]-21)/18,(d[i]-d[i+2]+3)/15,(d[i]-54)/32));
   c.putImageData(im,0,0);c.scale(mask.width/r.w,mask.height/r.h);
   for(const {rect:q,nearImage} of pieces)if(q.x<r.x+r.w&&q.x+q.w>r.x&&q.y<r.y+r.h&&q.y+q.h>r.y)
    c.drawImage(nearImage,q.x-r.x,q.y-r.y,q.w,q.h);
   c.fillStyle='#000';
   c.fillRect(38-r.x,911-r.y,192,31);
   c.fillRect(854-r.x,907-r.y,192,36);
   c.clearRect(655-r.x,650-r.y,97,68);
   // Old bullet streaks in the window matte otherwise punch a second
   // dashed line through the moving sky after the plate is repaired.
   for(const [left,right,y] of [[2349,2364,479],[2385,2413,479],[2435,2459,479],[2479,2508,479],[2528,2554,479],
    [2832,2845,375],[2865,2897,375],[2917,2942,375],[2962,2991,375],[3012,3060,375]]){
    for(const line of [y,y+8])c.clearRect(left-r.x,line-2-r.y,right-left,4);
   }
   this.shields.push({...r,mask:await createImageBitmap(mask).catch(()=>mask)});
  }
  const a=document.createElement('canvas');a.width=768;a.height=720;
  this.plate=a.getContext('2d')!;this.plate.scale(3,3);this.city=city;
 }
 factory(out:Brush,t:number,cx:number,cy:number,arena=false){
  const c=this.plate;if(!c||!this.city)return;
  c.clearRect(0,0,256,240);c.save();
  const dx=5+cx*.187,dy=6+(cy-224)*.035;
  c.drawImage(this.city,-dx,-dy,960,320);
  c.fillStyle='rgba(9,6,31,.46)';c.fillRect(0,0,256,240);
  this.clouds(c,t*2.4,cx,.19);
  for(let i=0;i<5;i++){
   const x=wrap(i*111+t*13-cx*.31,555)-155;
   c.globalAlpha=.14;c.drawImage(this.vapor(),x,96+i*13+5*Math.sin(t+i),172,34);
  }
  c.globalAlpha=1;
  stormSky(c,Math.round(t*60),dx);
  c.translate(-dx,-dy);c.scale(960/2172,960/2172);
  for(const [x,y] of [[77,225],[224,250],[326,305],[576,246],[778,185],[1047,302],[1245,272],[1500,307],[1774,344],[1962,325],[2053,325],[2130,342]]){
   if(x*.442<dx-110||x*.442>dx+260)continue;
   c.save();c.translate(x,y);
   if([77,576,1047,1500,1774].includes(x)){
    c.rotate(1.04*Math.sin(.86*t+x));
    const beam=c.createLinearGradient(0,0,0,-245);
    beam.addColorStop(0,'rgba(217,206,255,.40)');beam.addColorStop(1,'rgba(158,163,240,0)');
    c.fillStyle=beam;c.beginPath();c.moveTo(0,0);c.lineTo(-29,-245);c.lineTo(29,-245);c.fill();
   }else if(x===224||x===326||x>=1962){
    for(let i=0;i<16;i++){
     const u=wrap(t*.215+i/16+x*.001,1),r=(x>=1962?48:12)+74*u;
     c.globalAlpha=.28*Math.sin(Math.PI*Math.sqrt(u));
     c.drawImage(this.vapor(),-u*160+Math.sin(i+t)*u*14-r,-172*u-r*.7,2*r,1.3*r);
    }
   }
   c.globalAlpha=.22+.62*Math.pow(.5+.5*Math.sin(3*t+x),5);
   c.fillStyle='#ff5541';c.fillRect(-2,-3,4,3);c.restore();
  }
  c.restore();
  this.warSmoke(c,t,dx,dy);
  if(!arena){
   c.save();c.globalCompositeOperation='destination-out';
   for(const m of this.shields)if(m.x<cx+256&&m.x+m.w>cx&&m.y<cy+240&&m.y+m.h>cy)
    c.drawImage(m.mask,m.x-cx,m.y-cy,m.w,m.h);
   c.restore();
  }
  // Recessed exhaust pair below the two vents on the first raised hut.
  if(!arena&&cx<1170&&cx>880){
   for(const x of [1145,1164]){
    c.save();c.translate(x-cx,648-cy);c.fillStyle='#120e1b';c.strokeStyle='#796764';
    c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.fill();c.lineWidth=.6;c.stroke();
    c.rotate(t*(x===1145?3.8:4.2));c.fillStyle='#504759';
    for(let j=0;j<6;j++){c.rotate(Math.PI/3);c.beginPath();c.ellipse(3,0,3,1.1,.26,0,Math.PI*2);c.fill();}
    c.restore();
   }
  }
  c.save();c.fillStyle='#e0ac94';
  for(let i=0;i<24;i++){
   const u=wrap(t*.13+i*.618,1);
   c.globalAlpha=.36*Math.sin(Math.PI*u);
   c.fillRect(wrap(i*113+t*9-cx*.53,270)-6,166-112*u,.6,.45);
  }
  c.restore();
  out.save();out.globalAlpha*=.9;out.drawImage(c.canvas,0,0,256,240);out.restore();
 }
 // Calculate one damped impulse per observed fracture, before drawing any layers.
 private tremor={x:0,y:0,age:Infinity};
 shock(clock:number,events:Iterable<{start:number}>){
  this.faultAges.length=0;
  let x=0,y=0,age=Infinity;
  for(const event of events){
   const a=clock-event.start;
   this.faultAges.push(a);
   if(a<0||a>=90)continue;
   age=Math.min(age,a);
   const amp=Math.exp(-a/32)*clamp((90-a)/18);
   x+=amp*(Math.cos(a*.55)+.37*Math.sin(a*1.73));
   y+=amp*(Math.sin(a*.64)+.48*Math.cos(a*.42));
  }
  this.tremor={x:Math.tanh(x),y:Math.tanh(y),age};
 }
 shakeFace(c:Brush,top:number){
  // Zero displacement along the registered contact line. Motion grows with depth.
  const shear=this.tremor.x*.075;
  c.transform(1,0,shear,1,-top*shear,0);
 }
 scree(c:Brush,cx:number,cy:number){
  const {age,x,y}=this.tremor;
  if(age>=80)return;
  const t=age/60;
  c.save();c.translate(7*x,5*y-cy);
  // Heavy foreground chips stay below the playable edge.
  for(let i=0;i<14;i++){
   const u=t-(i%7)*.05;if(u<0)continue;
   const px=wrap(i*79.6-cx*1.25,300)-22+u*12*Math.sin(i);
   const py=204+16*Math.sin(i*4)+u*(178*u-68);
   c.save();c.translate(px,py);c.rotate(i+u*8);
   const r=1.3+2.4*(.5+.5*Math.sin(i*7));c.scale(r,r);
   c.globalAlpha=.8*clamp((80-age)/25);
   c.fillStyle='#211c20';c.beginPath();c.moveTo(-1,.2);c.lineTo(-.4,-1);c.lineTo(1,-.3);c.lineTo(.63,.7);c.lineTo(-.5,.8);c.fill();
   c.fillStyle='#645444';c.beginPath();c.moveTo(-1,.2);c.lineTo(-.4,-1);c.lineTo(1,-.3);c.lineTo(.3,0);c.fill();c.restore();
  }
  c.globalAlpha=.23*Math.sin(Math.PI*age/80);
  for(let i=0;i<5;i++)c.drawImage(this.vapor(),wrap(i*82-cx*1.23+t*20,410)-120,193-18*t+7*Math.sin(i),127,45);
  c.restore();
 }
 valleyWeight(cx:number){return this.valley?clamp((cx-3321)/135)*clamp((4850-cx)/150):0;}
 mountain(c:Brush,t:number,cx:number,cy:number){
  if(!this.valley)return;
  const q=this.tremor;
  const x=-12-(cx-3321)*.27+q.x*4.8,y=-cy+q.y*3.8;
  c.drawImage(this.valley,x,y,720,240);
  this.scarps(c,x,y);
  this.clouds(c,t*1.7,cx,.18);this.valleyAir(c,t,cx);
  if(q.age<85){
   // Secondary rockslides travel down the far escarpment, behind the actors.
   c.save();
   for(let i=0;i<4;i++){
    const bx=x+[189,268,391,454][i],by=y+[109,84,115,93][i];
    const v=clamp((q.age-[3,13,0,21][i])/(61+i*2));
    if(bx< -48||bx>304||!v)continue;
    const fade=Math.sin(Math.PI*Math.sqrt(v));
    for(let j=0;j<9;j++){
     const u=clamp(v*1.8-j*.047);
     const r=4+i*1.4+u*16;
     c.globalAlpha=(.15+.065*Math.sin(i*9+j*.2))*fade;
     c.drawImage(this.vapor(),bx-r+Math.sin(j*18+i)*9+u*(11*i-15),by+u*u*55-r*.5,2*r,r*1.6);
     c.fillStyle='#53687a';c.globalAlpha=.8*fade;
     c.fillRect(bx+Math.sin(j*24)*12,by+u*u*72,1.2,2);
    }
   }
   c.restore();
   const u=q.age/85;
   c.save();c.globalAlpha*=.25*Math.sin(Math.PI*Math.sqrt(u));
   // Dust sweeps down distant ravines after the first impact.
   for(let i=0;i<7;i++){
    const px=wrap(i*87+32*Math.sin(i*39)-cx*.38,609)-116;
    c.drawImage(this.vapor(),px+q.x*2-u*20,82+21*Math.sin(i*17)+u*30+q.y*2,76+u*82,25+u*31+14*Math.cos(i*7));
   }
   c.restore();
  }
  const fx=x+297,fy=y+104;
  if(fx < -25||fx>280)return;
  if(q.age<60){
   c.save();c.globalAlpha=.42*Math.sin(Math.PI*q.age/60);
   c.drawImage(this.vapor(),fx-32+q.x*4,fy+35+q.age*.42,67,37);c.restore();
  }
  c.save();c.fillStyle='#a6e5fc';
  for(let i=0;i<42;i++){
   const u=wrap(t*(.39+i%5*.04)+i*.618,1);
   c.globalAlpha=.52*Math.sin(Math.PI*u);
   c.fillRect(fx+q.x*2*u+(i%7-3)*(.73+u*.5)+u*2,fy+u*u*76,.42+(i%3)*.13,2+u*7);
  }
  for(let i=0;i<3;i++){c.globalAlpha=.12;c.drawImage(this.vapor(),fx-26+7*Math.sin(t+i*2),fy+72+i*3,54,12);}
  c.restore();
 }
 private gorge?:HTMLImageElement;
 private woodland=new Map<string,HTMLCanvasElement|ImageBitmap>();
 async loadGorge(pieces:SceneCrop[]){
  const image=new Image();image.src='/hdpack/scenes/stage13-depth/karst.png';
  try{await image.decode();}catch{return;}
  this.gorge=image;
  // Extract the trunks from the cool blue gaps, preserving dark bark at the roots.
  for(const p of pieces){
   if(p.rect.x>3360)continue;
   const a=document.createElement('canvas');a.width=1200;a.height=720;
   const c=a.getContext('2d',{willReadFrequently:true})!;c.drawImage(p.farImage,0,0);
   const im=c.getImageData(0,0,a.width,a.height),d=im.data;
   for(let i=0;i<d.length;i+=4){
    const y=Math.floor(i/4800)/5;
    d[i+3]=255*Math.max(clamp((y-99)/37),clamp((d[i]-d[i+2]+13)/14),clamp((d[i+1]-d[i+2]+2)/12));
   }
   c.putImageData(im,0,0);this.woodland.set(p.id,await createImageBitmap(a).catch(()=>a));await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
 }
 // The outlet is at (662,99.5) in the 780 x 260 karst painting.
 // Advect highlights and troughs along separate falling streams. Keep the
 // cliff fixed and composite before the trunk masks, in the same parallax space.
 private karstFalls(c:Brush,t:number,cx:number,cy:number){
  const x=662-cx*.15,y=99.5-8-cy;
  if(x>268||x< -12||!c.globalAlpha)return;
  c.save();c.translate(x,y);
  const alpha=c.globalAlpha;
  const flow=(u:number)=>u*(.12+.88*u);
  // Uneven lip, then a slight leftward arc as the sheet fans out.
  const stream=(u:number,k:number)=>-4*u+(2.25+2.5*u)*k+.22*Math.sin(11*k+3*u+t*2.1);
  c.save();
  c.beginPath();c.moveTo(-2.5,0);c.lineTo(2.9,-.55);
  c.bezierCurveTo(1.1,3,1.7,20,1,46);c.lineTo(-9,46);
  c.bezierCurveTo(-7,28,-4.8,4,-2.5,0);c.clip();
  const body=c.createLinearGradient(0,0,0,46);
  body.addColorStop(0,'#78badd');body.addColorStop(.12,'#29618b');
  body.addColorStop(.62,'#24587c');body.addColorStop(1,'rgba(42,103,133,0)');
  c.fillStyle=body;c.globalAlpha=alpha*.83;c.fillRect(-10,-1,14,48);
  c.lineCap='round';
  for(let i=0;i<16;i++){
   const k=(i-7.5)/8,rate=.84+.14*Math.sin(i*17),phase=t*rate+i*.618;
   for(let j=0;j<7;j++){
    const u=wrap(phase+j/7,1);
    const head=flow(u),tail=Math.max(0,u-.14-.041*Math.sin(j*17+i*3));
    const intensity=.5+.5*Math.cos(8*k+6*(u-t*.86)+1.5*Math.sin(i*17));
    const sx=stream(tail,k),sy=46*flow(tail),ex=stream(u,k),ey=46*head;
    if(ey-sy<.02)continue;
    const streak=c.createLinearGradient(sx,sy,ex,ey);
    const tint=i%4===1?'#153958':i%3?'#94d7f4':'#e4faff';
    streak.addColorStop(0,tint+'00');streak.addColorStop(.58,tint);streak.addColorStop(1,tint+'00');
    c.globalAlpha=alpha*(.32+.59*intensity)*clamp((1-head)*2.6);
    c.strokeStyle=streak;c.lineWidth=.34+.32*intensity+.41*u;
    c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();
   }
  }
  c.restore();
  c.fillStyle='#d2f6ff';
  for(let i=0;i<26;i++){
   const u=wrap(i*.38197+t*(.9+.17*Math.cos(i)),1);
   c.globalAlpha=alpha*.78*Math.sin(Math.PI*u);
   c.fillRect(stream(u,Math.sin(7*i)*1.26),46*flow(u),.24,.3+u*1.3);
  }
  for(let i=0;i<5;i++){
   const u=wrap(t*.57+i*.2,1);
   c.globalAlpha=alpha*.38*Math.sin(Math.PI*u);
   c.drawImage(this.vapor(),-11-10*u+Math.sin(i*24)*4,39-11*u,15+22*u,6+9*u);
  }
  c.restore();
 }
 private forest(c:Brush,t:number,cx:number,cy:number,visible:SceneCrop[]){
  if(!this.gorge)return;
  c.save();c.beginPath();c.rect(8,8,240,140);c.clip();
  c.globalAlpha=clamp((3321-cx)/130)*.76;
  c.drawImage(this.gorge,-cx*.15,-8-cy,780,260);
  this.karstFalls(c,t,cx,cy);
  this.clouds(c,t*2,cx,.26);this.valleyAir(c,t,cx);
  for(let i=0;i<5;i++){
   const x=wrap(i*110-t*11-cx*.34,550)-160;
   c.save();c.globalAlpha*=.39;c.drawImage(this.vapor(),x,77+i*11+4*Math.sin(t*.7+i),152,29);c.restore();
  }
  c.globalAlpha=1;
  for(const p of visible){
   const m=this.woodland.get(p.id);if(m)c.drawImage(m,p.rect.x-cx,8-cy,240,144);
  }
  c.restore();
 }
 private river(c:Brush,t:number,cx:number,pieces:SceneCrop[]){
  const source=pieces.find(p=>p.id==='screen-012')?.farImage;
  if(!source)return;
  // Only sample open water. Counter-moving facets break up the flowing reflections.
  for(let y=152;y<226;y+=2){
   const depth=(y-152)/74,phase=y*.39+2*t;
   const sy=155+depth*60+1.4*Math.sin(phase);
   const offset=wrap(cx+t*(12+depth*18)+4*Math.sin(phase)+3*Math.cos(y*1.5+t),184);
   c.globalAlpha=.74;
   for(let x=cx-offset;x<cx+256;x+=184)
    c.drawImage(source,120,(sy-8)*5,920,10,x,y,184,2.03);
  }
  for(let i=0;i<460;i++){
   const y=154+wrap(i*37.37,69),speed=13+(y-154)*.25;
   const x=1810+wrap(97*i-t*speed,1160);
   if(x<cx-24||x>cx+255)continue;
   const light=.5+.5*Math.sin(3.4*t+i*4);
   c.globalAlpha=(.14+.52*light*light)*clamp((224-y)/9);
   c.fillStyle=i%4?'#56b6c8':'#c0e7e8';
   c.beginPath();c.ellipse(x,y+Math.sin(t*2+i)*.72,1+light*(2+i%7),.19+.28*light,.04*Math.sin(i+t),0,Math.PI*2);c.fill();
  }
 }
 private palm?:HTMLCanvasElement;
 private peaks:{x:number;y:number;leaf:HTMLCanvasElement}[]=[];
 private crowns:{x:number;y:number}[]=[];
 private foliage=new Map<string,HTMLImageElement>();
 async loadCrowns(pieces:SceneCrop[]){
  const asset=new Image();asset.src='/hdpack/scenes/stage13-depth/palm.png';
  try{
   await asset.decode();
   const a=document.createElement('canvas');a.width=480;a.height=240;
   const brush=a.getContext('2d')!;brush.imageSmoothingQuality='high';
   brush.drawImage(asset,0,0,480,240);this.palm=a;
  }catch{console.warn('保留静态树冠');}
  const roots:{x:number;y:number}[]=[];
  await Promise.all(pieces.filter(p=>p.rect.x<3361).map(async p=>{
   const path='/hdpack/scenes/stage-3-night-reference/'+p.id;
   try{
    const meta=await (await fetch(path+'-layers.json')).json();
    if(!meta.foliagePivotsNative.length)return;
    const image=new Image();image.src=path+'-foliage.png';await image.decode();
    this.foliage.set(p.id,image);
    // Extract the highest leaves from each transparent crown sheet. The
    // feathered base stays inside foliage and the trunk is never sampled.
    const strip=document.createElement('canvas');strip.width=240;strip.height=40;
    const scan=strip.getContext('2d',{willReadFrequently:true})!;
    scan.drawImage(image,0,0,240,224);
    const alpha=scan.getImageData(0,0,240,40).data;
    for(let x=16;x<224;x+=26){
     let top=38;
     for(let j=x-9;j<=x+9;j++)for(let y=0;y<top;y++){
      if(alpha[(240*y+j)*4+3]>150){top=y;break;}
     }
     if(top>28)continue;
     const leaf=document.createElement('canvas');leaf.width=160;leaf.height=150;
     const b=leaf.getContext('2d')!;
     b.drawImage(image,(x-16)*5,top*5,160,150,0,0,160,150);
     b.globalCompositeOperation='destination-in';
     const g=b.createRadialGradient(80,54,33,80,54,80);
     g.addColorStop(0,'white');g.addColorStop(1,'transparent');
     b.fillStyle=g;b.fillRect(0,0,160,150);
     this.peaks.push({x:p.rect.x+x,y:p.rect.y+top+26,leaf});
    }
    for(const point of meta.foliagePivotsNative)roots.push({x:p.rect.x+point.x,y:p.rect.y+point.y});
   }catch{console.warn('保留合成树冠',p.id);}
  }));
  for(const root of roots.sort((a,b)=>a.x-b.x||a.y-b.y)){
   const prev=this.crowns[this.crowns.length-1];
   if(!prev||root.x-prev.x>4)this.crowns.push(root);
  }
 }
 canopy(c:Brush,t:number,cx:number,cy:number,pieces:SceneCrop[]){
  c.save();c.beginPath();c.rect(8,8,240,88);c.clip();
  // Fixed crown silhouettes and rigid front fronds share the very same pass
  // for tree-shooter occlusion. No shear or moving strip boundaries.
  for(const p of pieces)if(p.rect.y===8&&p.rect.x<cx+248&&p.rect.x+240>cx+8)
   c.drawImage(this.art.get<CanvasImageSource>(this.foliage.get(p.id)??p.nearImage),p.rect.x-cx,8-cy,240,224);
  for(const a of this.peaks){
   if(a.x<cx-20||a.x>cx+276)continue;
   c.save();c.translate(a.x-cx,a.y-cy);
   c.rotate(.078*Math.sin(t*2.38-a.x*.028)+.033*Math.cos(3*t+a.x*.09));
   c.drawImage(a.leaf,-16,-26,32,30);c.restore();
  }
  if(this.palm)for(const a of this.crowns){
   if(a.x<cx-36||a.x>cx+292)continue;
   const phase=a.x*.043+a.y*.11;
   const size=32+8*Math.sin(phase*5)+(a.y<60?12:0);
   const gust=Math.sin(t*2.38-a.x*.028);
   const wind=.115*gust+.045*Math.sin(3.25*t+phase);
   c.save();c.translate(a.x-cx,a.y-cy-4+2*Math.sin(phase*4));
   c.rotate(.12*Math.sin(phase*3)+wind);
   c.drawImage(this.palm,-size*.51,-size*.23,size,size*.5);
   c.translate(0,-size*.46);c.rotate(-wind*.6+.14*Math.sin(phase));
   c.globalAlpha=.86;c.drawImage(this.palm,-size*.68,-size*.32,size*1.36,size*.68);
   c.restore();
  }
  c.restore();
 }
 // Paint after the soil and falling pieces. Native grass CHR starts one row
 // above the boot line. No blades are emitted over a missing block.
 private blades?:{key:string;paths:Path2D[]};
 /** Phones rebuild the swaying blades at 30 Hz; they stay fixed to the world
  * and scroll with every frame. */
 private readonly bladeStep=typeof location!=='undefined'&&new URLSearchParams(location.search).has('mobile')?2:1;
 grass(c:Brush,t:number,cx:number,cy:number,blocks:{piece:{x:number;width:number};top:number;hidden?:boolean}[]){
  if(cy>2)return;
  c.save();c.translate(-cx,-cy);
  const first=Math.floor(cx/16)*4,key=[Math.floor(t*60/this.bladeStep+.01),first,...blocks.map(b=>b.hidden?'h':b.top)].join();
  const known=this.bladeStep>1&&this.blades?.key===key?this.blades.paths:undefined;
  const paths=known??[new Path2D(),new Path2D(),new Path2D(),new Path2D()];
  if(!known)for(let i=this.bladeStep>1?first:Math.floor(cx/4);i*4<(this.bladeStep>1?first*4+276:cx+260);i++){
   const x=i*4+Math.sin(i*12.2);
   const cliff=x>=3870&&x<4840;
   const bank=x>1800&&x<2940;
   if(x>3290&&!cliff)continue;
   const b=cliff?blocks.find(v=>x>=v.piece.x&&x<v.piece.x+v.piece.width):undefined;
   if(b?.hidden||(b&&b.top>=224))continue;
   const gust=1.9*Math.sin(t*2.9-x*.041)+.8*Math.sin(t*5.2-x*.12);
   for(let k=0;k<(cliff?2:bank?2:5);k++){
    const base=cliff?(b?.top??160)+8+k*3:bank?(k?224:151):163+k*10;
    const root=base+1.3*Math.sin(i*41+k*18);
    for(let j=-1;j<2;j++){
     const px=x+j+k%2*1.7,h=(cliff?4:5)+2*Math.cos(i*17+j*13+k);
     const tip=px+j*2+gust*h*.48,py=root-h+.17*gust*gust;
     const path=paths[(i+k+j+5)%4];
     path.moveTo(px-.58,root);path.quadraticCurveTo(px,root-h*.7,tip,py);
     path.quadraticCurveTo(px+.72,root-h*.49,px+.57,root);path.closePath();
    }
   }
  }
  if(this.bladeStep>1)this.blades={key,paths};
  c.globalAlpha=.69;
  paths.forEach((p,i)=>{c.fillStyle=(cx>3600?['#374510','#738721','#abc43b','#596f16']:['#193810','#40621b','#69872c','#2b531a'])[i];c.fill(p);});
  c.restore();
 }
 private valleyAir(c:Brush,t:number,cx:number){
  c.save();
  const alpha=c.globalAlpha;
  for(let i=0;i<7;i++){
   const x=wrap(i*109+t*(7+i%3*5)-cx*.35,560)-159;
   c.globalAlpha=alpha*(.21+.12*Math.sin(t*.71+i));
   c.drawImage(this.vapor(),x,67+14*i+6*Math.sin(t*.72+i*9),151,20+i*2);
  }
  c.globalAlpha=alpha*.86;c.strokeStyle='#071a27';c.lineWidth=.77;
  for(let i=0;i<6;i++){
   const x=wrap(28*t-cx*.12-i*8,470)-55,y=46+Math.sin(t*.87+i*.51)*5+Math.sin(21*i)*8;
   const wing=2.6*Math.sin(t*9+i*3);
   c.beginPath();c.moveTo(x-3,y-wing);c.quadraticCurveTo(x-1,y-1,x,y+.5);c.quadraticCurveTo(x+1,y-1,x+3,y-wing);c.stroke();
  }
  c.restore();
 }
 private understory(c:Brush,t:number,cx:number,cy:number){
  c.save();c.translate(-cx,-cy);
  const start=Math.floor(cx/80);
  for(let i=start;i<=start+4;i++){
   const x=i*80+24+17*Math.sin(i*7),sway=Math.sin(t*1.7+i)*4;
   if(x>3290)continue;
   c.save();c.globalAlpha=.18;c.drawImage(this.vapor(),x-68+12*Math.sin(t*.43+i),109+7*Math.sin(i),144,31);c.restore();
   c.strokeStyle='#203e27';c.lineWidth=.68;
   c.beginPath();c.moveTo(x,51);c.bezierCurveTo(x+5,71,x-4,78,x+sway,91+9*Math.sin(i));c.stroke();
   for(let k=0;k<6;k++){
    const h=(k+1)/7;
    c.fillStyle=k%2?'#32552b':'#203b22';
    c.beginPath();c.ellipse(x+sway*h*h+(k%2?1:-1),51+h*(40+9*Math.sin(i)),2.1,.85,k%2?.84:-.84,0,Math.PI*2);c.fill();
   }
   const u=wrap(t*.157+i*.618,1);
   c.save();c.translate(x+17*Math.sin(t+i)+u*18,56+u*96);c.rotate(t*2+i);
   c.fillStyle='#829342';c.globalAlpha=.68*Math.sin(Math.PI*u);c.beginPath();c.ellipse(0,0,2.3,.76,0,0,Math.PI*2);c.fill();c.restore();
  }
  c.restore();
 }
 wake(c:Brush,t:number,cx:number,cy:number,x:number,y:number){
  c.save();c.translate(-cx,-cy);c.clip(this.water);c.translate(cx+x,cy+y+3);
  c.fillStyle='#a6e5fc';c.strokeStyle='#90cfdf';c.lineWidth=.45;
  for(let i=0;i<12;i++){
   const u=wrap(t*1.8+i*.618,1),side=i%2?1:-1;
   c.globalAlpha=.58*Math.sin(Math.PI*u);
   c.fillRect(side*(6+8*u),-u*(1-u)*(8+i%5),.8,.6);
  }
  const r=wrap(t*1.4,1);c.globalAlpha=.5*(1-r);
  c.beginPath();c.ellipse(0,0,9+r*10,1+r*2,0,0,Math.PI*2);c.stroke();c.restore();
 }
 // Local +X points into the remaining cliff. Keep the grass contact line untouched.
 fault(c:Brush,wx:number,h:number){
  c.save();c.beginPath();c.rect(-6,0,24,h);c.clip();
  const shade=c.createLinearGradient(-1,0,10,0);
  shade.addColorStop(0,'rgba(9,6,15,.59)');shade.addColorStop(1,'rgba(17,10,12,0)');
  c.fillStyle=shade;c.fillRect(0,3,11,h);
  for(let j=6;j<h;j+=13+Math.floor(6*Math.sin(wx+j))){
   const sign=Math.sin(wx*1.3+j)*5;
   c.beginPath();c.moveTo(0,j);c.lineTo(4,j+sign);c.lineTo(7,j+sign-.7);c.lineTo(14+sign,j+sign+5);
   c.lineTo(7,j+sign+.2);c.lineTo(4,j+sign+1.1);c.lineTo(0,j+1.8);c.fillStyle='rgba(21,15,20,.81)';c.fill();
  }
  c.restore();
 }
 rockfall(c:Brush,age:number,x:number,y:number,width:number,seed:number){
  if(age<0||age>=76)return;
  const t=age/60;
  c.save();c.translate(x,y);
  for(const side of [-1,1]){
   const edge=side<0?0:width;
   c.globalAlpha=.52*Math.sin(Math.PI*Math.sqrt(age/76));
   const r=9+27*t;
   c.drawImage(this.vapor(),edge+side*8*t-r,-7-16*t,2*r,14+23*t);
   for(let i=0;i<18;i++){
    const u=t-(i%6)*.046;if(u<0)continue;
    const k=seed*79+i*33+side,v=Math.sin(k)*.5+.5;
    const dx=side*(u*(8+43*Math.cos(k*37))-i%5),dy=u*((126+42*v)*u-17-39*Math.sin(7*k));
    if(dy>80)continue;
    c.save();c.translate(edge+dx,dy);c.rotate(k+u*(5+i%7)*side);
    const size=.42+1.86*v*v;c.scale(size,size);
    c.globalAlpha=clamp((80-dy)/16);
    c.fillStyle='#33282a';c.beginPath();c.moveTo(-1,-.35);c.lineTo(.1,-1);c.lineTo(.93,0);c.lineTo(.53,.92);c.lineTo(-.71,.5);c.fill();
    c.fillStyle=i%2?'#9c845e':'#7c765e';c.beginPath();c.moveTo(-1,-.35);c.lineTo(.1,-1);c.lineTo(.93,0);c.lineTo(-.2,.28);c.fill();c.restore();
   }
  }
  c.restore();
 }
 readonly art=new ArtWindow();
 jungle(c:Brush,t:number,cx:number,cy:number,pieces:SceneCrop[]){
  if(cy>2)return;
  const amount=this.valleyWeight(cx);
  this.art.track(pieces.map(p=>({rect:p.rect,images:[p.farImage,p.nearImage,this.foliage.get(p.id)??p.nearImage]})),cx,cy);
  const visible=pieces.filter(p=>p.rect.y===8&&p.rect.x<cx+252&&p.rect.x+240>cx+4);
  if(amount){
   c.save();c.globalAlpha=amount;this.mountain(c,t,cx,cy);c.restore();
   // Overlaps share identical world samples. Each pixel has one owner even at fractional output scales.
   c.save();
   if(cx>=3600){
    // Keep the grass fringe, removing the flat registration strip above it.
    c.beginPath();c.moveTo(0,240);
    for(let x=0;x<=256;x++){
     const wx=x+cx;
     const blend=clamp((wx-3860)/16);
     const fringe=162.5+Math.sin(wx*.67)+Math.sin(wx*2.34)*.7;
     c.lineTo(x,145+(fringe-145)*blend*blend*(3-2*blend)-cy);
    }
    c.lineTo(256,240);c.closePath();c.clip();
   }
   if(cx>=3900)this.shakeFace(c,160-cy);
   for(const p of visible){
    const x=p.rect.x-cx,next=pieces.find(q=>q.rect.y===8&&q.rect.x>p.rect.x);
    const end=next?Math.min(240,next.rect.x-p.rect.x+16):240;
    const start=p.id==='screen-000'?0:16;
    c.drawImage(this.art.get(p.nearImage),start*5,0,(end-start)*5,1120,x+start,8-cy,end-start,224);
   }
   c.restore();
  }
  if(cx<=3321){
   // Separate canopy at its trunk line. Both overlapping source crops receive
   // the same transform, so branches remain continuous as the camera scrolls.
   c.save();c.beginPath();c.rect(8,8,240,88);c.clip();
   for(const p of visible)c.drawImage(this.art.get(p.farImage),p.rect.x-cx,8-cy,240,224);
   c.restore();this.forest(c,t,cx,cy,visible);c.save();
   this.canopy(c,t,cx,cy,visible);
   c.restore();
  }
  if(cx<3321)this.understory(c,t,cx,cy);
  if(cx<1616||cx>2950)return;
  c.save();c.translate(-cx,-cy);c.clip(this.water);
  this.river(c,t,cx,pieces);
  c.restore();
 }
}
