// New independent depth plates. Retain the registered blue pipework,
// turbine rims and green machinery at their original world coordinates.
export class TurbineHall {
 private hall=new Image();
 private truss=new Image();
 async load(){
  this.hall.src='/hdpack/scenes/side-depth-j/hall.png';
  this.truss.src='/hdpack/scenes/side-depth-j/truss.png';
  await Promise.all([this.hall.decode(),this.truss.decode()]);
 }
 draw(c:CanvasRenderingContext2D,x:number,y:number,t:number,enabled:boolean){
  const dx=enabled?x*.32:140,dy=enabled?y*.032:65;
  c.drawImage(this.hall,-140-dx,-10-dy,850,348);
  if(enabled)this.freight(c,dx,dy,t);
  c.fillStyle='rgba(1,7,20,.28)';c.fillRect(-140,0,536,240);
  const mx=enabled?x*.56:0,my=enabled?(y-2880)*.51:0;
  for(const [u,h,offset] of [[-9,358,-40],[208,405,-92],[394,326,-24],[616,412,-108]]){
   const left=u-mx;
   if(left>396||left+h/3< -140)continue;
   const v=offset-my,top=v-Math.ceil(v/h)*h;
   for(let py=top;py<240;py+=h){
    c.save();c.globalAlpha=.84;c.drawImage(this.truss,left,py,h/3,h+.4);c.restore();
    const lx=left+h*.133,ly=py+h*.441;
    const glow=c.createRadialGradient(lx,ly,0,lx,ly,21);
    glow.addColorStop(0,'rgba(255,174,72,'+(.22+.06*Math.sin(t*4.1+u))+')');
    glow.addColorStop(1,'rgba(255,144,58,0)');
    c.fillStyle=glow;c.fillRect(lx-21,ly-21,42,42);
   }
  }
 }
 // The long bridge in the painting runs between the two silos. Hide
 // departing cars behind the silo walls before drawing the nearer truss.
 private freight(c:CanvasRenderingContext2D,dx:number,dy:number,t:number){
  c.save();c.translate(-140-dx,-10-dy);
  c.beginPath();c.rect(212,84,424,92);c.clip();
  for(let x=212+(t*42)%206;x<790;x+=206){
   c.save();c.translate(x,154);
   c.fillStyle='#15232b';c.fillRect(-91,-4,90,4);
   for(let i=0;i<3;i++){
    const u=-29-i*31;
    const body=c.createLinearGradient(0,-16,0,-2);
    body.addColorStop(0,'#64838b');body.addColorStop(.18,'#263e49');
    body.addColorStop(.65,'#0a202a');body.addColorStop(1,'#45606a');
    c.fillStyle=body;c.beginPath();c.roundRect(u,-16,29,14,[2,i?2:7,1,1]);c.fill();
    c.fillStyle='#0c161e';c.fillRect(u+1,-12,26,7);
    for(let w=0;w<5;w++){
     c.fillStyle=w===3&&i===1?'#8a623b':'#ffc474';
     c.fillRect(u+2+5*w,-11,3.7,4);
    }
    c.fillStyle='#0a1820';
    for(const a of [5,23]){c.beginPath();c.arc(u+a,-2,2.3,0,Math.PI*2);c.fill();}
   }
   const beam=c.createLinearGradient(0,0,44,0);
   beam.addColorStop(0,'#ffda8899');beam.addColorStop(1,'#f6c87500');
   c.fillStyle=beam;c.beginPath();c.moveTo(0,-7);c.lineTo(44,-16);c.lineTo(44,0);c.lineTo(0,-4);c.fill();
   // Exhaust trails the rear car and disperses above the bridge.
   for(let i=0;i<9;i++){
    const age=(t*.83+i/9)%1,r=3+age*12;
    const px=-85-age*48,py=-15-age*age*24+2*Math.sin(t*3+i);
    const puff=c.createRadialGradient(px,py,0,px,py,r);
    puff.addColorStop(0,'rgba(164,213,218,'+(.26*(1-age))+')');
    puff.addColorStop(1,'rgba(164,213,218,0)');
    c.fillStyle=puff;c.fillRect(px-r,py-r,2*r,2*r);
   }
   c.restore();
  }
  c.restore();
 }
}
