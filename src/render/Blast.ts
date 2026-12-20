// Presentation-only explosion drawn behind actors and bullets. Everything is
// a pure function of age, so a paused frame always repaints identically.
export const noise=(n:number)=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v);};
const ease=(u:number)=>1-(1-u)*(1-u);
// Soft balls are painted once and stamped. Building dozens of radial gradients
// every frame stalls the phone exactly when the screen is busiest.
const balls=new Map<string,HTMLCanvasElement>();
function ball(name:string,stops:[number,string][],ox=0,oy=0):HTMLCanvasElement{
 let a=balls.get(name);if(a)return a;
 a=document.createElement('canvas');a.width=a.height=96;const c=a.getContext('2d')!;
 const g=c.createRadialGradient(48+ox,48+oy,0,48,48,48);for(const [at,color] of stops)g.addColorStop(at,color);
 c.fillStyle=g;c.fillRect(0,0,96,96);balls.set(name,a);return a;
}
const smoke=()=>ball('smoke',[[0,'rgb(92,84,76)'],[.6,'rgba(45,41,40,.8)'],[1,'rgba(20,18,20,0)']],-9,-12);
const white=()=>ball('white',[[0,'rgb(255,246,205)'],[.42,'rgba(240,112,28,.7)'],[.78,'rgba(122,30,8,.4)'],[1,'rgba(60,10,0,0)']]);
const fire=()=>ball('fire',[[0,'rgba(255,178,74,.85)'],[.42,'rgba(240,112,28,.7)'],[.78,'rgba(122,30,8,.4)'],[1,'rgba(60,10,0,0)']]);
const flash=()=>ball('flash',[[0,'rgb(255,252,232)'],[.4,'rgba(255,206,120,.7)'],[1,'rgba(255,120,30,0)']]);
/** The GPU prepares each brush the first time it is used, which costs a visible
 * hitch in play. Draw the effect once off screen while the stage is loading. */
export function rehearse(draw:(c:CanvasRenderingContext2D)=>void):void{
 const a=document.createElement('canvas');a.width=1200;a.height=1120;const c=a.getContext('2d')!;
 // Same transform, clip and filtering as the playing field, or the GPU prepares twice.
 c.scale(1200/256,1120/240);c.beginPath();c.rect(8,8,240,224);c.clip();c.imageSmoothingQuality='medium';draw(c);c.getImageData(0,0,1,1);
}
/** c is centred on the blast, with square units. Lives for about 90 frames. */
export function drawBlast(c:CanvasRenderingContext2D,age:number,size:number,seed=0,detail=1):void{
 if(age<0||age>90)return;
 const stamp=(image:HTMLCanvasElement,x:number,y:number,r:number,alpha:number)=>{c.globalAlpha=Math.max(0,Math.min(1,alpha));c.drawImage(image,x-r,y-r,r*2,r*2);};
 c.save();c.imageSmoothingQuality='medium';
 // Smoke first: it is the lowest layer and outlives the fire.
 for(let i=0;i<14*detail;i++){
  const start=6+noise(seed+i)*14,u=(age-start)/(44+noise(seed+i*3)*26);if(u<=0||u>=1)continue;
  const a=noise(seed+i*5)*Math.PI*2,d=size*(.25+.75*noise(seed+i*7))*ease(Math.min(1,u*1.4));
  stamp(smoke(),Math.cos(a)*d,Math.sin(a)*d*.8-u*size*.45,size*(.2+.34*u),.5*Math.sin(Math.PI*Math.min(1,u*.85+.12)));
 }
 c.globalCompositeOperation='lighter';
 for(let i=0;i<16*detail;i++){
  const start=noise(seed+i*11)*9,u=(age-start)/(15+noise(seed+i*13)*16);if(u<=0||u>=1)continue;
  const a=noise(seed+i*17)*Math.PI*2,d=size*.72*Math.sqrt(noise(seed+i*19))*ease(u);
  stamp(u<.35?white():fire(),Math.cos(a)*d,Math.sin(a)*d*.85,size*(.14+.28*ease(u)),1-u*u);
 }
 if(age<9)stamp(flash(),0,0,size*(.7+age*.09),1-age/9);
 c.globalAlpha=1;
 if(age<20){
  const u=age/20;c.strokeStyle=`rgba(255,196,128,${.2*(1-u)*(1-u)})`;c.lineWidth=size*.16*(1-u)+.6;
  c.beginPath();c.arc(0,0,size*(.3+1.25*ease(u)),0,Math.PI*2);c.stroke();
 }
 // Sparks share four brightness steps, so they cost four strokes in all.
 c.lineCap='round';
 const steps=[new Path2D(),new Path2D(),new Path2D(),new Path2D()];
 for(let i=0;i<26*detail;i++){
  const u=age/(18+noise(seed+i*23)*26);if(u>=1)continue;
  const a=noise(seed+i*29)*Math.PI*2,d=size*(.5+1.2*noise(seed+i*31)),p=ease(u)*d,q=ease(Math.max(0,u-.09))*d,path=steps[Math.floor(u*4)];
  path.moveTo(Math.cos(a)*q,Math.sin(a)*q+u*u*5);path.lineTo(Math.cos(a)*p,Math.sin(a)*p+u*u*5);
 }
 steps.forEach((path,i)=>{const u=(i+.5)/4;c.strokeStyle=`rgba(255,${Math.round(225-110*u)},${Math.round(140-110*u)},${1-u})`;c.lineWidth=.9*(1-u)+.25;c.stroke(path);});
 c.restore();
}
/** One puff of grey dust; u runs from 0 to 1 over its life. */
export function drawDust(c:CanvasRenderingContext2D,u:number,size:number):void{
 if(u<=0||u>=1)return;c.save();c.imageSmoothingQuality='medium';c.globalAlpha=.34*Math.sin(Math.PI*Math.min(1,u+.1));
 const r=size*(.5+u);c.drawImage(smoke(),-r,-r,r*2,r*2);c.restore();
}
/** Burning wreck: smoke that keeps rising from a small fire. */
export function drawPlume(c:CanvasRenderingContext2D,clock:number,size:number):void{
 c.save();c.imageSmoothingQuality='medium';
 for(let i=0;i<9;i++){
  const u=((clock+i*9)%81)/81,r=size*(.28+.8*u);c.globalAlpha=.42*Math.sin(Math.PI*Math.min(1,u*.9+.06));
  c.drawImage(smoke(),-r+(noise(i)-.5)*size*.7+u*size*.5,-r-u*size*2.5,r*2,r*2);
 }
 c.globalCompositeOperation='lighter';
 for(let i=0;i<5;i++){const u=((clock*1.3+i*5)%25)/25,r=size*(.34-.2*u);c.globalAlpha=.8*(1-u);c.drawImage(fire(),-r+(noise(i+9)-.5)*size*.6,-r-u*size*.8,r*2,r*2);}
 c.restore();
}
/** Cut a painted object into ragged pieces, once. */
export function cutShards(source:HTMLCanvasElement,cols:number,rows:number,outline=true):HTMLCanvasElement[]{
 const sw=source.width/cols,sh=source.height/rows,list:HTMLCanvasElement[]=[];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const n=j*cols+i,a=document.createElement('canvas');a.width=Math.ceil(sw);a.height=Math.ceil(sh);const c=a.getContext('2d')!,w=a.width,h=a.height;
  c.beginPath();c.moveTo(w*(.2-.2*noise(n)),0);c.lineTo(w,h*(.25-.25*noise(n+9)));c.lineTo(w*(.75+.25*noise(n+4)),h);c.lineTo(0,h*(.7+.3*noise(n+6)));c.closePath();
  c.save();c.clip();c.drawImage(source,i*sw,j*sh,sw,sh,0,0,w,h);c.restore();if(outline){c.strokeStyle='rgba(176,184,146,.5)';c.lineWidth=1.6;c.stroke();}list.push(a);
 }
 return list;
}
/** Throw those pieces outward; the rectangle is relative to the blast centre. */
export function drawShards(c:CanvasRenderingContext2D,age:number,pieces:HTMLCanvasElement[],left:number,top:number,w:number,h:number,cols:number,unit=1):void{
 if(age<0||age>64)return;
 const rows=pieces.length/cols,cw=w/cols,ch=h/rows;
 c.save();
 pieces.forEach((piece,n)=>{
  const i=n%cols,j=Math.floor(n/cols),u=age/(34+noise(n*3)*28);if(u>=1)return;
  const x=left+(i+.5+.7*(noise(n*17)-.5))*cw,y=top+(j+.5+.7*(noise(n*19)-.5))*ch,size=.45+.95*noise(n*23);
  const a=Math.atan2(y*1.1,x*1.3)+(noise(n*5)-.5)*.9,d=(30+50*noise(n*7))*ease(u);
  c.save();c.translate(x+Math.cos(a)*d*unit,y+Math.sin(a)*d+u*u*9);c.scale(unit,1);
  c.rotate((noise(n*11)-.5)*9*u);const s=(1-.45*u)*size;c.scale(s,s*(.35+.65*Math.abs(Math.cos(u*(4+5*noise(n*13))))));
  c.globalAlpha=Math.min(1,(1-u)*2.6,(age+1)/7);
  const a0=cw*.5/unit,b0=ch*.5;c.drawImage(piece,-a0,-b0,a0*2,b0*2);c.restore();
 });
 c.restore();
}
