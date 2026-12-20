import {lightTexture} from './LightShader';
// A slow layer inside recesses and a faster glint on exposed material.
// Compute coverage once per painting. The source art stays at full resolution.
type Surface={deep:Float32Array;rim:Float32Array;cos:Float32Array;sin:Float32Array;light:ImageData};
const surfaces=new WeakMap<HTMLImageElement|HTMLCanvasElement,Surface>();
const clamp=(x:number)=>Math.min(1,Math.max(0,x));

function analyse(p:Panel,metal:boolean):Surface{
 const canvas=document.createElement('canvas');canvas.width=240;canvas.height=224;
 const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(p.farImage,0,0,240,224);
 const light=c.getImageData(0,0,240,224),d=light.data;
 const deep=new Float32Array(240*224),rim=new Float32Array(deep.length),phase=new Float32Array(deep.length);
 for(let i=0;i<deep.length;i++){
  const j=i*4,r=d[j],g=d[j+1],b=d[j+2],peak=Math.max(r,g,b);
  const x=p.rect.x+i%240,y=p.rect.y+Math.floor(i/240);
  if(metal){
   const blue=b>r&&b>g;
   const steel=clamp(Math.max(b-r,Math.min(g,r)-b)/26)*clamp((146-peak)/50);
   const recess=clamp((52-peak)/32)*(1-steel)*clamp((peak-5)/12);
   deep[i]=recess*clamp((Math.abs(x-128)-26)/32);
   rim[i]=steel*clamp((peak-24)/60);
   phase[i]=x*.042;
   d[j]=blue?96:255;d[j+1]=blue?192:162;d[j+2]=blue?255:59;
  }else{
   // Leave the ivory walkway alone; illuminate its cavities and wet tissue.
   const organic=clamp((peak-Math.min(r,g,b)-14)/34)*clamp((175-peak)/60);
   const cavity=clamp((50-peak)/34)*clamp((peak-4)/14);
   deep[i]=y>1410&&!(g>r||b>r)?0:Math.max(cavity*.38,organic*clamp((108-peak)/64));
   rim[i]=y>1410&&!(g>r||b>r)?0:organic*clamp((peak-43)/60);
   phase[i]=Math.sin(x*.072+y*.031)*1.3+Math.sin(x*.139-y*.05)*.55+peak*.012;
   const blue=b>r&&b>g,green=g>r&&g>b;
   d[j]=blue?54:green?67:255;d[j+1]=blue?147:green?255:64;d[j+2]=blue?255:green?125:48;
  }
 }
 // The spatial phase never changes. Rotate it once per row at runtime.
 return {deep,rim,cos:phase.map(Math.cos),sin:phase.map(Math.sin),light};
}

export class OverheadLight{
 prepare(p:Panel,stage:2|6){
  if(!surfaces.has(p.farImage))surfaces.set(p.farImage,analyse(p,stage===2));
 }
 private buffer?:CanvasRenderingContext2D;
 draw(c:CanvasRenderingContext2D,p:Panel,stage:2|6,x:number,y:number,t:number){
  const metal=stage===2;
  let map=surfaces.get(p.farImage);
  if(!map){map=analyse(p,metal);surfaces.set(p.farImage,map);}
  const gpu=lightTexture(map,metal,p.rect.y,t);
  if(gpu){
   c.save();c.globalCompositeOperation='screen';c.drawImage(gpu,p.rect.x-x,p.rect.y-y);c.restore();
   return;
  }
  if(!this.buffer){
   const canvas=document.createElement('canvas');canvas.width=240;canvas.height=224;
   this.buffer=canvas.getContext('2d')!;
  }
  const {deep,rim,cos,sin,light}=map;
  const alpha=light.data;
  const low=metal?66:92,high=metal?62:104;
  for(let row=0;row<224;row++){
   const v=row+p.rect.y;
   const slow=metal?v*.058+t*2.2:v*.038+t*1.85;
   const fast=metal?v*.046+t*3.9:v*.075+t*3.7;
   const a=Math.cos(slow),b=Math.sin(slow),d=Math.cos(fast),e=Math.sin(fast);
   const f=metal?0:Math.cos(fast-1.65),g=metal?0:Math.sin(fast-1.65);
   for(let i=row*240,end=i+240;i<end;i++){
    const u=cos[i],v=sin[i];
    const base=.5+.5*(a*u-b*v);
    let shine=Math.max(0,d*u-e*v),echo=Math.max(0,f*u-g*v);
    shine*=shine;shine*=shine;echo*=echo;echo*=echo;
    alpha[i*4+3]=low*deep[i]*base*base+high*rim[i]*(shine*shine+.46*echo*echo);
   }
  }
  this.buffer.putImageData(light,0,0);
  c.save();c.globalCompositeOperation='screen';
  c.drawImage(this.buffer.canvas,p.rect.x-x,p.rect.y-y);c.restore();
 }
}

type Panel={rect:{x:number;y:number;w:number;h:number};farImage:HTMLImageElement|HTMLCanvasElement};

// Select an unbroken path through the common part of adjacent overhead
// paintings. Sample only for choosing the cut. Display the original HD pixels.
export function overheadCuts(panels:Panel[]){
 const cuts=new Map<Panel,Int16Array>();
 const canvas=document.createElement('canvas');canvas.width=240;canvas.height=224;
 const c=canvas.getContext('2d',{willReadFrequently:true})!;
 const sample=(p:Panel)=>{
  c.clearRect(0,0,240,224);c.drawImage(p.farImage,0,0,240,224);
  return c.getImageData(0,0,240,224).data;
 };
 let previous:Uint8ClampedArray|undefined;
 for(let n=0;n<panels.length;n++){
  const p=panels[n],upper=sample(p),lower=previous;previous=upper;
  if(!lower)continue;
  const start=panels[n-1].rect.y,offset=start-p.rect.y,height=224-offset;
  if(offset<=0||height<6||height>100)continue;
  const parent=new Int16Array(240*height);
  let costs=new Float64Array(height),next=new Float64Array(height);
  for(let x=0;x<240;x++){
   next.fill(Infinity);
   for(let y=2;y<height-2;y++){
    const a=(y*240+x)*4,b=a+offset*240*4;
    let error=0;
    for(let k=0;k<3;k++)error+=Math.abs(lower[a+k]-upper[b+k]);
    let best=y;
    for(const candidate of [y-1,y+1])if(costs[candidate]+9<costs[best])best=candidate;
    parent[x*height+y]=best;
    next[y]=costs[best]+error+(best===y?0:9);
   }
   [costs,next]=[next,costs];
  }
  let row=costs.indexOf(Math.min(...costs));
  const cut=new Int16Array(240);
  for(let x=239;x>=0;x--){cut[x]=start+row;row=parent[x*height+row];}
  cuts.set(p,cut);
 }
 return cuts;
}
