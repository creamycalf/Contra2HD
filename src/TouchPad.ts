import type {NesButtonName} from './emu/NesCore';
type Send=(source:string,button:NesButtonName,down:boolean)=>void;
const byId=(id:string)=>document.getElementById(id)!;
const directions=['LEFT','RIGHT','UP','DOWN'] as const;
/** Eight-way pad plus two action keys. Only button edges leave this class. */
export class TouchPad{
 follow=true;
 private zone=byId('touch-move');private stick=byId('stick');private knob=byId('stick-knob');private act=byId('touch-act');
 private pointer=-1;private cx=0;private cy=0;
 private held=new Set<NesButtonName>();
 private fingers=new Map<number,NesButtonName|undefined>();
 constructor(private send:Send){
  const {zone,act}=this;
  zone.onpointerdown=e=>{
   if(this.pointer!==-1)return;e.preventDefault();
   this.pointer=e.pointerId;zone.setPointerCapture(e.pointerId);
   this.stick.style.transform='';
   const r=this.stick.getBoundingClientRect(),radius=r.width/2;
   this.cx=r.left+radius;this.cy=r.top+radius;
   // A thumb landing well outside the resting pad brings the pad to the thumb.
   if(this.follow&&Math.hypot(e.clientX-this.cx,e.clientY-this.cy)>radius*1.35)this.center(e.clientX,e.clientY,radius);
   this.steer(e);
  };
  zone.onpointermove=e=>{if(e.pointerId===this.pointer)this.steer(e);};
  zone.onlostpointercapture=e=>{if(e.pointerId===this.pointer)this.dropStick();};
  act.onpointerdown=e=>{e.preventDefault();act.setPointerCapture(e.pointerId);this.touch(e);};
  act.onpointermove=e=>{if(this.fingers.has(e.pointerId))this.touch(e);};
  act.onlostpointercapture=e=>this.lift(e.pointerId);
 }
 /** Menus and pausing release every key; a resting finger must press again. */
 reset():void{this.dropStick();for(const id of [...this.fingers.keys()])this.lift(id);}
 private center(x:number,y:number,radius:number){
  const box=this.zone.getBoundingClientRect();
  const nx=Math.max(radius*.7,x),ny=Math.max(box.top+radius*.5,Math.min(innerHeight-radius*.7,y));
  const rest=this.stick.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(this.stick).transform);
  this.stick.style.transform=`translate(${m.e+nx-rest.left-radius}px,${m.f+ny-rest.top-radius}px)`;
  this.cx=nx;this.cy=ny;
 }
 private steer(e:PointerEvent){
  const radius=this.stick.offsetWidth/2;let x=e.clientX-this.cx,y=e.clientY-this.cy;const far=Math.hypot(x,y);
  if(this.follow&&far>radius*1.45){
   const k=1-radius*1.45/far;this.center(this.cx+x*k,this.cy+y*k,radius);x=e.clientX-this.cx;y=e.clientY-this.cy;
  }
  const next=new Set<NesButtonName>(),dead=radius*.2;
  // Running must not slip into an aimed shot: up and down need a clear tilt.
  if(Math.abs(x)>Math.max(dead,Math.abs(y)*.41))next.add(x>0?'RIGHT':'LEFT');
  if(Math.abs(y)>Math.max(dead,Math.abs(x)*.5))next.add(y>0?'DOWN':'UP');
  this.hold(next);
  const k=Math.min(1,radius*.55/(Math.hypot(x,y)||1));
  this.knob.style.transform=`translate(${x*k}px,${y*k}px)`;
 }
 private hold(next:Set<NesButtonName>){
  for(const key of directions){
   if(this.held.has(key)===next.has(key))continue;
   this.send('pad:'+key,key,next.has(key));
   this.stick.querySelector('[data-dir='+key+']')!.classList.toggle('on',next.has(key));
  }
  this.held=next;
 }
 private dropStick(){
  this.pointer=-1;this.hold(new Set());this.stick.style.transform=this.knob.style.transform='';
 }
 /** The nearest key wins, so a thumb can roll from fire to jump. */
 private touch(e:PointerEvent){
  let best:HTMLElement|undefined,gap=Infinity;
  for(const el of this.act.querySelectorAll<HTMLElement>('[data-key]')){
   const r=el.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)/r.width;
   if(d<gap){gap=d;best=el;}
  }
  const key=gap<.95?best!.dataset.key as NesButtonName:undefined,old=this.fingers.get(e.pointerId);
  this.fingers.set(e.pointerId,key);if(key===old)return;
  if(old)this.send('touch:'+e.pointerId+old,old,false);
  if(key)this.send('touch:'+e.pointerId+key,key,true);
  this.mark();
 }
 private lift(id:number){
  const key=this.fingers.get(id);this.fingers.delete(id);
  if(key)this.send('touch:'+id+key,key,false);
  this.mark();
 }
 private mark(){
  const down=new Set(this.fingers.values());
  for(const el of this.act.querySelectorAll<HTMLElement>('[data-key]'))el.classList.toggle('pressed',down.has(el.dataset.key as NesButtonName));
 }
}
