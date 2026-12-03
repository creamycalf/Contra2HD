import type {NesCore} from '../emu/NesCore';
interface HelicopterFrame {code:number;cell:number;nativeBounds:{x:number;y:number;width:number;height:number};crop?:{x:number;y:number;width:number;height:number}}
/** Original credits scroll, helicopter pose and completion state drive this view. */
export class NativeEndingRenderer {
 private landscape=new Image();private helicopter=new Image();private frames:HelicopterFrame[]=[];private ready=false;
 async load():Promise<void>{this.landscape.src='/hdpack/ui/ending-landscape-v1.png';this.helicopter.src='/hdpack/ui/ending-helicopter-v1.png';const data=await(await fetch('/hdpack/ui/ending-helicopter.json')).json();this.frames=data.frames;await Promise.all([this.landscape.decode(),this.helicopter.decode()]);
  const canvas=document.createElement('canvas');canvas.width=this.helicopter.width;canvas.height=this.helicopter.height;const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(this.helicopter,0,0);const pixels=c.getImageData(0,0,canvas.width,canvas.height).data,cw=canvas.width/2;
  for(const frame of this.frames){let x1=cw,y1=canvas.height,x2=-1,y2=-1;const ox=frame.cell*cw;for(let y=0;y<canvas.height;y++)for(let x=0;x<cw;x++)if(pixels[(y*canvas.width+ox+x)*4+3]>=96){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);}if(x2>=0)frame.crop={x:ox+x1,y:y1,width:x2-x1+1,height:y2-y1+1};}
  this.ready=true;}
 render(ctx:CanvasRenderingContext2D,core:NesCore,width:number,height:number):boolean{
  const r=core.getRam();if(!this.ready||r[0x18]!==4||r[0x38]!==8||r[0x51]!==1||r[0x1f]!==0)return false;
  ctx.save();ctx.scale(width/256,height/240);ctx.fillStyle='#08050e';ctx.fillRect(0,0,256,240);
  const pan=r[0x74]/255*24;ctx.drawImage(this.landscape,-pan,8,280,120);
  const frame=this.frames.find(f=>f.code===r[0x508]);
  if(frame?.crop&&r[0x668]){const b=frame.nativeBounds,a=frame.crop;ctx.drawImage(this.helicopter,a.x,a.y,a.width,a.height,r[0x53c]+b.x,r[0x522]+b.y,b.width,b.height);}
  ctx.fillStyle='#090a12';ctx.fillRect(8,128,240,104);ctx.beginPath();ctx.rect(8,128,240,104);ctx.clip();ctx.textAlign='center';
  const lines:[number,string][]=[[2,'STAFF'],[10,'PROGRAMMER'],[14,'S.UMEZAKI'],[22,'GRAPHIC DESIGN'],[26,'S.MURAKI'],[34,'SOUND DESIGN'],[38,'H.MAEZAWA'],[46,'SPECIAL THANKS'],[50,'K.SHIMOIDE'],[53,'SUPER C TEAM'],[61,'DIRECTED BY'],[65,'UMECHAN TEAM'],[81,'KONAMI'],[83,'© 1990 KONAMI']];
  const scroll=r[0x72]*8+(r[0xf9]&7);
  for(const [row,text]of lines){const y=128+row*8-scroll;if(y<120||y>244)continue;ctx.font=text==='KONAMI'?'bold 11px sans-serif':[2,10,22,34,46,61].includes(row)?'bold 6px sans-serif':'7px sans-serif';ctx.fillStyle=row===81?'#e95d39':'#eee9dc';ctx.fillText(text,128,y);}
  if(r[0x61]>=3){ctx.font='bold 11px sans-serif';ctx.fillStyle='#ed813d';ctx.fillText('KONAMI',128,173);}
  ctx.restore();return true;
 }
}
