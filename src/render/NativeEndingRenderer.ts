import type {NesCore} from '../emu/NesCore';
interface HelicopterFrame {code:number;cell:number;nativeBounds:{x:number;y:number;width:number;height:number};crop?:{x:number;y:number;width:number;height:number}}
/** Original credits scroll, helicopter pose and completion state drive this view. */
export class NativeEndingRenderer {
 private memories:HTMLImageElement[][]=[];
 private async memoriesLoad(){
  this.memories=await Promise.all([339,23400,13700,62549].map(f=>Promise.all(['raw','orig'].map(async tag=>{
   const im=new Image();im.src='/hdpack/ui/memories/'+tag+'-'+f+'.jpg';await im.decode();return im;
  }))));
 }
 private memory(c:CanvasRenderingContext2D,frame:number,margin=0){
  const t=(frame-300)/540,i=Math.floor(t);
  if(i<0||i>=this.memories.length)return;
  const [fc,hd]=this.memories[i],p=t-i;
  const copy=[
   ['比起一代，我对《魂斗罗Ⅱ》总有一份偏爱。',''],
   ['有了红白机，我玩的第一款游戏就是它。',''],
   ['感谢 AI，','让我对游戏制作有了敬畏之心。'],
   ['不管多小的游戏，','都是一群人的心血。']
  ][i];
  c.save();c.globalAlpha=Math.min(1,p*12,(1-p)*12);
  c.fillStyle='#090a12';c.fillRect(-margin,0,256+margin*2,128);
  const cut=24+208*(.5+.5*Math.cos(Math.PI*Math.min(1,Math.max(0,(p-.14)/.72))));
  c.imageSmoothingEnabled=false;
  const sy=[9,104,68,66][i];
  c.drawImage(fc,8,sy,240,91,8,6,240,91);
  c.save();c.beginPath();c.rect(cut,6,248-cut,91);c.clip();c.imageSmoothingEnabled=true;
  c.drawImage(hd,0,(sy-8)*2.5,600,227.5,8,6,240,91);c.restore();
  c.fillStyle='#ffdc94';c.fillRect(cut-.4,6,.8,91);
  c.textAlign='center';c.font='bold 5px "Microsoft YaHei",sans-serif';
  for(const [x,label] of [[19,'原版'],[237,'高清']] as const){
   c.fillStyle='#080a13d9';c.fillRect(x-9,9,18,9);c.fillStyle='#ffde9c';c.fillText(label,x,15.5);
  }
  c.font='6.4px "Microsoft YaHei",sans-serif';c.fillStyle='#ffedcf';
  c.fillText(copy[0],128,copy[1]?109:115);c.fillText(copy[1],128,120);c.restore();
 }
 private landscape=new Image();private helicopter=new Image();private frames:HelicopterFrame[]=[];private ready=false;
 async load():Promise<void>{this.landscape.src='/hdpack/ui/ending-landscape-v1.png';this.helicopter.src='/hdpack/ui/ending-helicopter-v1.png';const data=await(await fetch('/hdpack/ui/ending-helicopter.json')).json();this.frames=data.frames;await Promise.all([this.landscape.decode(),this.helicopter.decode()]);
  const canvas=document.createElement('canvas');canvas.width=this.helicopter.width;canvas.height=this.helicopter.height;const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(this.helicopter,0,0);const pixels=c.getImageData(0,0,canvas.width,canvas.height).data,cw=canvas.width/2;
  for(const frame of this.frames){let x1=cw,y1=canvas.height,x2=-1,y2=-1;const ox=frame.cell*cw;for(let y=0;y<canvas.height;y++)for(let x=0;x<cw;x++)if(pixels[(y*canvas.width+ox+x)*4+3]>=96){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);}if(x2>=0)frame.crop={x:ox+x1,y:y1,width:x2-x1+1,height:y2-y1+1};}
  await this.memoriesLoad().catch(()=>{});this.ready=true;}
 /** On a wide screen the sky runs edge to edge and the credits stay centred. */
 render(ctx:CanvasRenderingContext2D,core:NesCore,width:number,height:number,wide=false):boolean{
  const r=core.getRam();if(!this.ready||r[0x18]!==4||r[0x38]!==8||r[0x51]!==1||r[0x1f]!==0)return false;
  const vw=wide?width*224/height:256,x0=(vw-256)/2,left=wide?0:8,right=vw-left;
  ctx.save();if(wide){ctx.scale(height/224,height/224);ctx.translate(0,-8);}else ctx.scale(width/256,height/240);ctx.fillStyle='#08050e';ctx.fillRect(0,0,vw,240);
  const pan=r[0x74]/255*24;const lw=vw+24,lh=Math.max(120,lw*this.landscape.height/this.landscape.width);
  if(wide){ctx.save();ctx.beginPath();ctx.rect(0,8,vw,120);ctx.clip();ctx.drawImage(this.landscape,-pan,128-lh,lw,lh);ctx.restore();}
  else ctx.drawImage(this.landscape,-pan,8,280,120);
  const frame=this.frames.find(f=>f.code===r[0x508]);
  if(frame?.crop&&r[0x668]){const b=frame.nativeBounds,a=frame.crop;ctx.drawImage(this.helicopter,a.x,a.y,a.width,a.height,(wide?r[0x53c]*vw/256:r[0x53c])+b.x,r[0x522]+b.y,b.width,b.height);}
  ctx.save();ctx.translate(x0,0);this.memory(ctx,core.endingFrames,x0);ctx.restore();
  ctx.fillStyle='#090a12';ctx.fillRect(left,128,right-left,104);ctx.beginPath();ctx.rect(left,128,right-left,104);ctx.clip();ctx.translate(x0,0);ctx.textAlign='center';
  const lines:[number,string][]=[[2,'STAFF'],[10,'PROGRAMMER'],[14,'S.UMEZAKI'],[22,'GRAPHIC DESIGN'],[26,'S.MURAKI'],[34,'SOUND DESIGN'],[38,'H.MAEZAWA'],[46,'SPECIAL THANKS'],[50,'K.SHIMOIDE'],[53,'SUPER C TEAM'],[61,'DIRECTED BY'],[65,'UMECHAN TEAM'],[81,'KONAMI'],[83,'© 1990 KONAMI']];
  const scroll=r[0x72]*8+(r[0xf9]&7);
  for(const [row,text]of lines){const y=128+row*8-scroll;if(y<120||y>244)continue;ctx.font=text==='KONAMI'?'bold 11px sans-serif':[2,10,22,34,46,61].includes(row)?'bold 6px sans-serif':'7px sans-serif';ctx.fillStyle=row===81?'#e95d39':'#eee9dc';ctx.fillText(text,128,y);}
  if(r[0x61]>=3){ctx.font='bold 11px sans-serif';ctx.fillStyle='#ed813d';ctx.fillText('KONAMI',128,173);}
  ctx.restore();return true;
 }
}
