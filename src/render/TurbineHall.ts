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
  c.drawImage(this.hall,-48-dx,-10-dy,800,348);
  c.fillStyle='rgba(1,7,20,.28)';c.fillRect(0,0,256,240);
  const mx=enabled?x*.56:0,my=enabled?(y-2880)*.51:0;
  for(const [u,h,offset] of [[-9,358,-40],[208,405,-92],[394,326,-24],[616,412,-108]]){
   const left=u-mx;
   if(left>256||left+h/3<0)continue;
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
}
