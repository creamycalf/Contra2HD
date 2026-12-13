type SceneCrop={id:string;rect:{x:number;y:number;w:number;h:number};nearImage:HTMLImageElement;farImage:HTMLImageElement};
type Brush=CanvasRenderingContext2D;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const wrap=(v:number,n:number)=>v-n*Math.floor(v/n);

// All positions are native pixels. Only the decorative clock advances these layers.
export class StageAtmosphere {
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
 private shields:{x:number;y:number;w:number;h:number;mask:HTMLCanvasElement}[]=[];
 async loadFactory(tiles:{rect:SceneCrop['rect'];image:HTMLImageElement}[],pieces:SceneCrop[]){
  const city=new Image();city.src='/hdpack/scenes/stage13-depth/refinery.png';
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
   c.clearRect(655-r.x,650-r.y,97,68);
   this.shields.push({...r,mask});
  }
  const a=document.createElement('canvas');a.width=768;a.height=720;
  this.plate=a.getContext('2d')!;this.plate.scale(3,3);this.city=city;
 }
 factory(out:Brush,t:number,cx:number,cy:number,arena=false){
  const c=this.plate;if(!c||!this.city)return;
  c.clearRect(0,0,256,240);c.save();
  const dx=5+cx*.187,dy=17+(cy-224)*.085;
  c.drawImage(this.city,-dx,-dy,960,320);
  c.fillStyle='rgba(14,12,55,.27)';c.fillRect(0,0,256,240);
  this.clouds(c,t,cx,.12);
  c.translate(-dx,-dy);c.scale(960/2172,960/2172);
  for(const [x,y] of [[117,280],[217,249],[268,259],[452,357],[658,355],[783,386],[1070,421],[1168,433],[1269,449],[1622,355],[1815,367],[1953,420]]){
   if(x*.442<dx-110||x*.442>dx+260)continue;
   c.save();c.translate(x,y);
   if(x===658||x===1953){
    c.rotate(.74*Math.sin(.41*t+x));
    const beam=c.createLinearGradient(0,0,0,-245);
    beam.addColorStop(0,'rgba(206,200,255,.22)');beam.addColorStop(1,'rgba(158,163,240,0)');
    c.fillStyle=beam;c.beginPath();c.moveTo(0,0);c.lineTo(-29,-245);c.lineTo(29,-245);c.fill();
   }else if(x!==1622){
    for(let i=0;i<16;i++){
     const u=wrap(t*.12+i/16+x*.001,1),r=(x>=1070&&x<1300?48:10)+74*u;
     c.globalAlpha=.16*Math.sin(Math.PI*Math.sqrt(u));
     c.drawImage(this.vapor(),u*u*150+Math.sin(i+t)*u*14-r,-172*u-r*.7,2*r,1.3*r);
    }
   }
   c.globalAlpha=.22+.62*Math.pow(.5+.5*Math.sin(3*t+x),5);
   c.fillStyle='#ff5541';c.fillRect(-2,-3,4,3);c.restore();
  }
  c.restore();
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
 valleyWeight(cx:number){return this.valley?clamp((cx-3321)/135)*clamp((4850-cx)/150):0;}
 mountain(c:Brush,t:number,cx:number,cy:number){
  if(!this.valley)return;
  const x=-12-(cx-3321)*.27,y=-cy;
  c.drawImage(this.valley,x,y,720,240);
  this.clouds(c,t,cx,.095);
  const fx=x+297,fy=y+104;
  if(fx < -25||fx>280)return;
  c.save();c.fillStyle='#a6e5fc';
  for(let i=0;i<42;i++){
   const u=wrap(t*(.39+i%5*.04)+i*.618,1);
   c.globalAlpha=.24*Math.sin(Math.PI*u);
   c.fillRect(fx+(i%7-3)*(.73+u*.5)+u*2,fy+u*u*76,.22+(i%3)*.08,1+u*5);
  }
  for(let i=0;i<3;i++){c.globalAlpha=.12;c.drawImage(this.vapor(),fx-26+7*Math.sin(t+i*2),fy+72+i*3,54,12);}
  c.restore();
 }
 private crowns:{x:number;y:number}[]=[];
 private foliage=new Map<string,HTMLImageElement>();
 async loadCrowns(pieces:SceneCrop[]){
  const roots:{x:number;y:number}[]=[];
  await Promise.all(pieces.filter(p=>p.rect.x<3361).map(async p=>{
   const path='/hdpack/scenes/stage-3-night-reference/'+p.id;
   try{
    const meta=await (await fetch(path+'-layers.json')).json();
    if(!meta.foliagePivotsNative.length)return;
    const image=new Image();image.src=path+'-foliage.png';await image.decode();
    this.foliage.set(p.id,image);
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
  // Both sides meet at the same moving leaf tip. Trunk connections stay fixed.
  const strength=clamp((3321-cx)/60);
  const nodes=[{x:cx-96,y:0}];
  const roots=this.crowns.filter(a=>a.x>cx-96&&a.x<cx+352);
  for(let i=0;i<roots.length;i++){
   const a=roots[i],b=roots[i+1];
   nodes.push({x:a.x,y:0});
   if(!b)continue;
   const wind=Math.sin(t*1.63+a.x*.05)+.34*Math.sin(t*2.8+a.y*.16);
   nodes.push({x:Math.round((a.x+b.x)/2),y:strength*wind*Math.min(.94,(b.x-a.x)*.053)});
  }
  nodes.push({x:cx+352,y:0});
  const scale=c.getTransform().a;
  for(let i=1;i<nodes.length;i++){
   const a=nodes[i-1],b=nodes[i],slope=(b.y-a.y)/(b.x-a.x);
   if(b.x<=cx+8||a.x>=cx+248)continue;
   const l=Math.round((a.x-cx)*scale)/scale,r=Math.round((b.x-cx)*scale)/scale;
   c.save();c.beginPath();c.rect(l,8,r-l,88);c.clip();
   c.transform(1,slope,0,1,0,a.y-slope*(a.x-cx));
   const owner=pieces.find(q=>q.rect.y===8&&q.rect.x<=a.x&&q.rect.x+240>=b.x);
   for(const q of owner?[owner]:pieces)if(q.rect.y===8&&q.rect.x<b.x&&q.rect.x+240>a.x)
    c.drawImage(this.foliage.get(q.id)??q.nearImage,q.rect.x-cx,8-cy,240,224);
   c.restore();
  }
  c.restore();
 }
 private understory(c:Brush,t:number,cx:number,cy:number){
  c.save();c.translate(-cx,-cy);
  const start=Math.floor(cx/80);
  for(let i=start;i<=start+4;i++){
   const x=i*80+24+17*Math.sin(i*7),sway=Math.sin(t*1.4+i)*3;
   if(x>3290)continue;
   c.save();c.globalAlpha=.085;c.drawImage(this.vapor(),x-68+12*Math.sin(t*.43+i),109+7*Math.sin(i),144,31);c.restore();
   c.strokeStyle='#203e27';c.lineWidth=.68;
   c.beginPath();c.moveTo(x,51);c.bezierCurveTo(x+5,71,x-4,78,x+sway,91+9*Math.sin(i));c.stroke();
   const u=wrap(t*.117+i*.618,1);
   c.save();c.translate(x+17*Math.sin(t+i)+u*18,56+u*96);c.rotate(t*2+i);
   c.fillStyle='#829342';c.globalAlpha=.68*Math.sin(Math.PI*u);c.beginPath();c.ellipse(0,0,2.3,.76,0,0,Math.PI*2);c.fill();c.restore();
  }
  for(let i=Math.floor(cx/13);i*13<cx+256;i++){
   const x=i*13+3*Math.cos(i*17);
   if(x>3260||x>1790&&x<2960)continue;
   for(let j=-2;j<=2;j++){
    const bend=j*1.9+1.6*Math.sin(t*2+x*.07);
    c.beginPath();c.moveTo(x,165);c.quadraticCurveTo(x+j,160,x+bend,157+Math.abs(j)+Math.sin(i));
    c.strokeStyle=j%2?'#456823':'#274716';c.lineWidth=.61;c.stroke();
   }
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
 dust(c:Brush,t:number,x:number,y:number,height:number){
  c.save();c.translate(x,y);
  c.globalAlpha=.27*clamp(height/18);c.drawImage(this.vapor(),-13,-5+Math.sin(t*3+x),26,11);
  c.fillStyle='#a18b69';
  for(let i=0;i<9;i++){
   const u=wrap(t*(1.1+i*.05)+i*.618+x,1);
   c.globalAlpha=.8*Math.sin(Math.PI*u);
   c.fillRect(2+u*(4+6*Math.sin(i*31)),u*u*height,1+i%3*.4,.75+i%2);
  }
  c.restore();
 }
 jungle(c:Brush,t:number,cx:number,cy:number,pieces:SceneCrop[]){
  if(cy>2)return;
  const amount=this.valleyWeight(cx);
  const visible=pieces.filter(p=>p.rect.y===8&&p.rect.x<cx+252&&p.rect.x+240>cx+4);
  if(amount){
   c.save();c.globalAlpha=amount;this.mountain(c,t,cx,cy);c.restore();
   // Overlaps share identical world samples. Each pixel has one owner even at fractional output scales.
   c.save();
   if(cx>=3705){
    // Keep the grass fringe, removing the flat registration strip above it.
    c.beginPath();c.moveTo(0,240);
    for(let x=0;x<=256;x++){
     const wx=x+cx;
     c.lineTo(x,(wx<3953?145:162.5+Math.sin(wx*.67)+Math.sin(wx*2.34)*.7)-cy);
    }
    c.lineTo(256,240);c.closePath();c.clip();
   }
   for(const p of visible){
    const x=p.rect.x-cx,next=pieces.find(q=>q.rect.y===8&&q.rect.x>p.rect.x);
    const end=next?Math.min(240,next.rect.x-p.rect.x+16):240;
    const start=p.id==='screen-000'?0:16;
    c.drawImage(p.nearImage,start*5,0,(end-start)*5,1120,x+start,8-cy,end-start,224);
   }
   c.restore();
  }
  if(cx<=3321){
   // Separate canopy at its trunk line. Both overlapping source crops receive
   // the same transform, so branches remain continuous as the camera scrolls.
   c.save();c.beginPath();c.rect(8,8,240,88);c.clip();
   for(const p of visible)c.drawImage(p.farImage,p.rect.x-cx,8-cy,240,224);
   this.canopy(c,t,cx,cy,visible);
   c.restore();
  }
  if(cx<3321)this.understory(c,t,cx,cy);
  if(cx<1616||cx>2950)return;
  c.save();c.translate(-cx,-cy);c.clip(this.water);
  for(let i=0;i<330;i++){
   const x=1810+wrap(97*i-t*(6+i%9),1160);
   if(x<cx-20||x>cx+255)continue;
   const y=134+(i*41)%91+Math.sin(t*2+i)*.65;
   c.globalAlpha=.08+.15*(.5+.5*Math.sin(i+t*2.6));
   c.fillStyle=i%3?'#6ed1db':'#b0e8fa';
   c.fillRect(x,y,3+i%12,.34);c.fillRect(x+4,y+1,1+i%4,.24);
  }
  c.restore();
 }
}
