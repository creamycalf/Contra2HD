import {drawPlume} from './Blast';
const COLS=272,ROWS=96,HUB=160.3,HUB_Y=15.4,TAIL_X=21.3,TAIL_Y=18.2;
/** The stage-1 gunship as one hull with two real rotors. The six painted
 * poses disagree on blade length, stripes and fin, so they cannot be cycled. */
export class Helicopter {
 private hull=document.createElement('canvas');private blade=document.createElement('canvas');private tail=document.createElement('canvas');
 private spin=0;private speed=.46;private last=-1;
 constructor(body:CanvasImageSource&{width:number;height:number},stripes:CanvasImageSource&{width:number;height:number}){
  const k=body.width/COLS,l=body.height/ROWS,a=this.hull;a.width=body.width;a.height=body.height;
  const c=a.getContext('2d')!;c.drawImage(body,0,0);c.scale(k,l);
  // Painted main blade, on both sides of the mast.
  c.clearRect(60,12.6,93.2,5.9);c.clearRect(167.4,12.6,100,5.9);
  // Painted tail blade: everything outside the outline of the fin.
  c.save();c.beginPath();c.rect(0,0,46,40);
  c.moveTo(13.8,18.6);c.lineTo(14.6,16.2);c.lineTo(16.6,14.5);c.lineTo(19,13.8);c.lineTo(25.6,14.2);c.lineTo(27.4,15.2);c.lineTo(45,32.3);c.lineTo(46,32.6);c.lineTo(46,40);
  c.lineTo(30.4,40);c.lineTo(18.2,24.6);c.lineTo(14.6,20.8);c.closePath();c.clip('evenodd');c.clearRect(0,0,46,40);c.restore();
  // A gearbox plate covers what is left of it on the fin.
  const plate=c.createRadialGradient(TAIL_X-2,TAIL_Y-2.4,.4,TAIL_X,TAIL_Y,6.4);
  plate.addColorStop(0,'#a59a4c');plate.addColorStop(.45,'#5f6426');plate.addColorStop(.86,'#343c17');plate.addColorStop(1,'#14180a');
  c.fillStyle=plate;c.beginPath();c.arc(TAIL_X,TAIL_Y,6.2,0,Math.PI*2);c.fill();
  c.fillStyle='#17190c';for(let i=0;i<8;i++){const t=i*Math.PI/4+.3;c.beginPath();c.arc(TAIL_X+Math.cos(t)*4.9,TAIL_Y+Math.sin(t)*4.9,.45,0,7);c.fill();}
  // The loading bay is drawn live in every one of its poses.
  c.clearRect(64,56,40,32);
  // One painted half blade serves both rotors.
  const u=stripes.width/COLS,v=stripes.height/ROWS,b=this.blade;b.width=Math.round(98*u);b.height=Math.round(3.4*v);
  b.getContext('2d')!.drawImage(stripes,172*u,12.2*v,98*u,3.4*v,0,0,b.width,b.height);
  const t=this.tail;t.width=160;t.height=24;const g=t.getContext('2d')!,steel=g.createLinearGradient(0,0,0,24);
  steel.addColorStop(0,'#1c210c');steel.addColorStop(.3,'#8d8e3f');steel.addColorStop(.6,'#4b541d');steel.addColorStop(1,'#12160a');
  g.fillStyle=steel;g.beginPath();g.roundRect(0,2,160,20,8);g.fill();
  g.save();g.clip();g.fillStyle='rgba(236,229,206,.9)';g.fillRect(112,2,36,20);g.fillRect(60,2,14,20);
  g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,15,160,8);g.restore();
 }
 /** x,y place the hull in native units; parts are already registered to it. */
 draw(c:CanvasRenderingContext2D,x:number,y:number,clock:number,dying:boolean,parts:(c:CanvasRenderingContext2D)=>void,unit:number):void{
  const step=this.last<0||clock<this.last||clock-this.last>30?1:clock-this.last;this.last=clock;
  this.speed+=((dying?.13:.46)-this.speed)*Math.min(1,step*.02);this.spin=(this.spin+this.speed*step)%(Math.PI*2);
  c.save();c.translate(x,y);
  // Main rotor, seen edge on: the same striped blade only foreshortens.
  const haze=Math.max(0,this.speed-.13)/.33;
  if(haze>0){c.fillStyle=`rgba(150,152,112,${.16*haze})`;c.beginPath();c.ellipse(HUB,HUB_Y,99,1.5,0,0,Math.PI*2);c.fill();}
  const blades=[this.spin,this.spin+Math.PI/2].map(a=>({a,depth:Math.sin(a)})).sort((p,q)=>p.depth-q.depth);
  for(const {a} of blades)for(const side of [0,Math.PI]){
   const reach=Math.cos(a+side),near=Math.sin(a+side);if(Math.abs(reach)<.05)continue;
   c.save();c.translate(HUB,HUB_Y+near*.7);c.scale(reach,1);c.globalAlpha=near<0?.8:1;
   c.drawImage(this.blade,6,-1.7,93,3.4);c.restore();
  }
  c.drawImage(this.hull,0,0,COLS,ROWS);
  parts(c);
  c.save();c.translate(TAIL_X,TAIL_Y);c.scale(1/unit,1);
  if(haze>0){c.fillStyle=`rgba(170,170,140,${.07*haze})`;for(const r of [18.4,14,9]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();}}
  c.rotate(this.spin*1.31);
  for(const side of [0,1]){c.save();c.rotate(side*Math.PI);c.drawImage(this.tail,0,-1.45,18.6,2.9);c.restore();}
  c.fillStyle='#2a2d14';c.beginPath();c.arc(0,0,2.4,0,7);c.fill();c.fillStyle='#b3a65c';c.beginPath();c.arc(-.4,-.5,1.1,0,7);c.fill();
  c.restore();
  if(dying)for(const [u,v,r] of [[118,34,15],[182,30,18],[226,40,13]]){c.save();c.translate(u,v);c.scale(1/unit,1);drawPlume(c,clock+u,r);c.restore();}
  c.restore();
 }
}
