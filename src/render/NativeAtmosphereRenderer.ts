/** Atmospheric motion in the generated distant scenery only. The caller's
 * native foreground/sprite mask clips this layer. It cannot create terrain,
 * hazards or destruction states. Time is supplied by native frame advancement. */
export class NativeAtmosphereRenderer {
 private fog(ctx:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string,alpha:number):void{
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(${color},${alpha})`);g.addColorStop(.45,`rgba(${color},${alpha*.45})`);g.addColorStop(1,`rgba(${color},0)`);ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 render(ctx:CanvasRenderingContext2D,stage:number,frame:number,width:number,height:number):void{
  const t=frame,organic=stage>=6;ctx.save();ctx.scale(width/1024,height/960);
  // Each environment uses a separate motion vocabulary. Steam rises; ravine
  // dust sinks; alien spores suspend and drift. No random or wall clock state.
  if(stage===1||stage===3){
   if(stage===1){ctx.strokeStyle='rgba(156,186,205,.12)';ctx.lineWidth=.8;ctx.beginPath();for(let i=0;i<42;i++){const x=(i*131.9+t*.9)%1100-40,y=(i*89.7+t*3.4)%1020-30;ctx.moveTo(x,y);ctx.lineTo(x-3,y+12);}ctx.stroke();}
   for(let i=0;i<3;i++)this.fog(ctx,180+i*370+Math.sin(t/520+i)*100,480+i*130,420,110,stage===1?'126,151,171':'116,148,135',.035);
  }
  if(stage===2||stage===4){
   for(let i=0;i<4;i++){const p=((t+i*157)%811)/811,x=100+i*280+Math.sin(t/200+i)*22,y=800-p*550;this.fog(ctx,x,y,55+p*110,60+p*140,'146,176,182',Math.sin(p*Math.PI)*.065);}
   const phase=(t+stage*93)%937;if(phase<13){const strength=Math.sin(phase/13*Math.PI)*.13;this.fog(ctx,stage===2?145:825,stage===2?460:310,110,150,'140,193,227',strength);}
  }
  if(stage===5){
   for(let i=0;i<4;i++)this.fog(ctx,120+i*330+Math.sin(t/610+i)*160,260+i*170,380,115,'136,152,164',.035);
  }
  if(organic){
   const pulse=.022+.016*(.5+.5*Math.sin(t/105+stage));
   this.fog(ctx,350+Math.sin(t/570)*120,520,560,440,stage===6?'104,164,118':stage===7?'104,130,185':'166,104,170',pulse);
   if(stage===8){const phase=t%1103;if(phase<17)this.fog(ctx,770,270,130,190,'146,176,225',Math.sin(phase/17*Math.PI)*.12);}
  }
  const count=stage===3?24:stage===5?32:organic?25:stage===4?12:0;
  for(let i=0;i<count;i++){
   const speed=stage===5?.47:organic?.11:.27,x=(i*167.13+Math.sin(t/190+i)*24+t*(stage===3?.15:.03))%1080-28,y=(i*97.31+t*speed)%1000-20;
   ctx.globalAlpha=(organic?.12:.10)+Math.sin(i+t/150)*.035;ctx.fillStyle=stage===3?'#96a77e':stage===5?'#b3b4af':stage===8?'#c8accd':'#a8bbc2';
   ctx.beginPath();ctx.ellipse(x,y,stage===3?1.9:1,stage===3?.75:1.2,Math.sin(t/100+i),0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
}
