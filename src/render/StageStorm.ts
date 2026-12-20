// Original 60 Hz presentation clock. Rendering and audio use the same storm schedule.
export function strike(frame:number){
 const cycle=Math.floor(frame/960),local=frame-cycle*960;
 const second=local>=514;
 return {id:cycle*2+Number(second),age:local-(second?514:63)};
}
export const stormSamplesPerFrame=800;
const rate=stormSamplesPerFrame*60;
let roll:Float32Array|undefined;
function thunder(){
 if(roll)return roll;
 roll=new Float32Array(rate*4);
 let seed=36149,bass=0,body=0,air=0,dc=0;
 for(let i=0;i<roll.length;i++){
  const t=i/rate;
  const noise=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1;
  bass+=.016*(noise-bass);body+=.031*(bass-body);air+=.19*(noise-air);dc+=.004*(body-dc);
  const swell=(a:number)=>t<a?0:Math.exp(-3*(t-a))*Math.min(1,(t-a)*23);
  const env=Math.exp(-1.17*t)+.65*swell(.29)+.54*swell(.81)+.32*swell(1.53);
  roll[i]=.36*Math.tanh(10*(body-dc)*env+1.65*air*Math.exp(-9*t)+.28*noise*Math.exp(-29*t))*Math.min(1,t*280,4-t);
 }
 return roll;
}
export function thunderAt(frame:number){
 const {age}=strike(frame);
 return age>=22&&age<262?thunder().subarray((age-22)*stormSamplesPerFrame,(age-21)*stormSamplesPerFrame):undefined;
}

export function stormSky(c:CanvasRenderingContext2D,frame:number,dx:number){
 const {id,age}=strike(frame);
 // Moving lights along the bridge and slow traffic in the distance.
 c.save();
 for(let i=0;i<9;i++){
  const x=496+((i*61+frame*.23)%306)-dx;
  c.fillStyle=i%3?'#fac481':'#ff7661';c.globalAlpha=.72;
  c.fillRect(x,171-5*Math.cos(x*.013),1.75,.62);
 }
 const plane=((frame*.29+42-dx*.4)%390+390)%390-65;
 c.globalAlpha=.68;c.fillStyle='#191328';
 c.beginPath();c.moveTo(plane,39);c.lineTo(plane-11,40);c.lineTo(plane-13,36);c.lineTo(plane-9,38);c.lineTo(plane-6,38);c.lineTo(plane-9,35);c.lineTo(plane-4,38);c.fill();
 c.fillStyle=frame%75<10?'#ff8966':'#78364a';c.fillRect(plane-12,36,.95,.8);
 c.restore();
 if(age<0||age>36)return;
 const x=[197,61,152,96][id%4],dir=x>128?-1:1;
 const energy=Math.exp(-age/11);
 c.save();c.globalCompositeOperation='screen';
 const halo=c.createRadialGradient(x,26,0,x,26,149);
 halo.addColorStop(0,'#c2bfff');halo.addColorStop(.42,'#655aa0');halo.addColorStop(1,'rgba(47,53,120,0)');
 c.globalAlpha=.88*energy;c.fillStyle=halo;c.fillRect(0,0,256,185);
 let seed=159+id*711;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function fork(px:number,py:number,len:number,drift:number,main:boolean){
  const path=new Path2D();path.moveTo(px,py);
  for(let i=0;i<len;i++){
   px+=drift+(rand()-.5)*(main?8:5);py+=1.3+rand()*2.8;path.lineTo(px,py);
   if(main&&i%8===4)fork(px,py,7+Math.floor(rand()*9),(rand()>.5?1:-1)*2,false);
  }
  c.lineJoin='round';
  for(const [width,alpha] of [[6,.13],[2,.42],[.67,1]]){
   c.strokeStyle=width<1?'#f2faff':'#908aff';c.lineWidth=width*(main?1:.55);
   c.globalAlpha=alpha*(main?1:.64)*Math.exp(-age/8);c.stroke(path);
  }
 }
 fork(x,1,39,.57*dir,true);c.restore();
}
