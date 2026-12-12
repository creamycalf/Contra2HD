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
 factory(c:Brush,t:number,cx:number,cy:number){
  this.clouds(c,t,cx,.12);
  // Distant plumes, anchored in the gaps between roof structures.
  for(const [wx,wy] of [[52,568],[384,793],[747,793],[1000,674],[1320,642],[1526,607],[1810,534],[2096,469],[2460,421],[2724,390],[2990,320],[3230,315]]){
   const x=wx-cx,y=wy-cy;
   if(x < -84||x>290||y<8||y>235)continue;
   c.save();
   for(let i=0;i<9;i++){
    const u=wrap(t*.135+i/9+wx*.001,1),r=5+31*u;
    c.globalAlpha=.19*Math.sin(Math.PI*u);
    c.drawImage(this.vapor(),x+u*u*42+Math.sin(i+t)*u*5-r,y-75*u-r*.67,2*r,1.34*r);
   }
   c.restore();
  }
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
 canopy(c:Brush,t:number,cx:number,cy:number,pieces:SceneCrop[]){
  c.save();c.beginPath();c.rect(8,8,240,88);c.clip();
  const wind=clamp((3321-cx)/60)*(.021*Math.sin(t*1.75)+.008*Math.sin(t*3.1));
  c.transform(1,0,wind,1,-wind*(70-cy),0);
  for(const p of pieces)if(p.rect.x<cx+252&&p.rect.x+240>cx+4)c.drawImage(p.nearImage,p.rect.x-cx,8-cy,240,224);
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
