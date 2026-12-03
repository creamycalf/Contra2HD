import type {NesCore} from '../emu/NesCore';
import {readNativeCollision} from '../emu/NativeCollisionReader';
import {NativeWorldMapResolver} from '../emu/NativeWorldMapResolver';

/** Opt-in material experiment: source identity and live collision must agree. */
export class NativeTerrainRenderer {
 public enabled=new URLSearchParams(location.search).get('terrain')==='v2';
 public pixels=0;
 private resolver:NativeWorldMapResolver|null=null;
 private contours:Record<string,number[]>={};
 private concrete:HTMLImageElement|null=null;
 private mask=new Uint8Array(256*240);
 async load(core:NesCore):Promise<void>{
  if(!this.enabled)return;
  const [levels,contours]=await Promise.all([fetch('/hdpack/native/levels.json').then(r=>r.json()),fetch('/hdpack/candidates/terrain/landing-contours.json').then(r=>r.json())]);
  this.resolver=new NativeWorldMapResolver(levels.levels);this.contours=contours.contours;
  const image=new Image();image.src='/hdpack/candidates/terrain/concrete.png';await image.decode();this.concrete=image;
  core.nativeBackground.enabled=true;
 }
 render(ctx:CanvasRenderingContext2D,core:NesCore,w:number,h:number):void{
  this.pixels=0;this.mask.fill(0);
  const ram=core.nativeScene.ram,s=core.nativeScene.scene;
  if(!this.enabled||!this.resolver||!this.concrete||s?.stage!==0||s.gameRoutine!==4||s.levelRoutine!==3||ram[0x27]!==0)return;
  const cameraX=ram[0x63]*256+ram[0xfd],cameraY=ram[0x82]*240+ram[0xfc];
  for(const row of this.resolver.resolve(1,ram,core.nativeBackground.rows)){
   const ppu=core.nativeBackground.rows[row.y];if(!ppu||row.y<8||row.y>=232)continue;
   for(let x=8;x<248;x++){
    const col=Math.floor((x+ppu.fineX)/8);if(row.columns?.[col]===false)continue;
    const wx=cameraX+x,wy=cameraY+row.y;
    if(wx>=2080&&wx<2320&&wy>=352&&wy<512)continue;
    const c=readNativeCollision(ram,x,row.y);
    if(c.irq||c.localY!==ppu.coarseY*8+ppu.fineY)continue;
    const surface=this.contours[c.code]?.[c.localX&15];
    let filled=(c.code===2||c.code>=6&&c.code<=11)&&surface!==undefined&&(c.localY&15)>=surface;
    // Codes 6/7/9/10 can land above their own collision stripe. Read the
    // following native stripe rather than clamping its negative contour.
    const nextY=row.y+16-(c.localY&15);
    if(!filled&&c.code===0&&nextY<232){
     const next=readNativeCollision(ram,x,nextY),upper=this.contours[next.code]?.[next.localX&15];
     if(!next.irq&&next.code>=6&&next.code<=11&&upper!==undefined&&upper<0&&(c.localY&15)-16>=upper)filled=true;
    }
    if(!filled)continue;
    if(core.presentation.spriteVisible[row.y*256+x])continue;
    this.mask[row.y*256+x]=1;this.pixels++;
   }
  }
  if(!this.pixels)return;
  const sx=w/256,sy=h/240;
  ctx.save();ctx.beginPath();
  for(let y=8;y<232;y++)for(let x=8;x<248;){if(!this.mask[y*256+x]){x++;continue;}const start=x;while(x<248&&this.mask[y*256+x])x++;ctx.rect(start*sx,y*sy,(x-start)*sx,sy);}
  ctx.clip();ctx.imageSmoothingEnabled=true;
  const pattern=ctx.createPattern(this.concrete,'repeat')!;
  pattern.setTransform(new DOMMatrix().translate(-cameraX*sx,-cameraY*sy).scale(128*sx/this.concrete.width,128*sy/this.concrete.height));
  ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);
  for(let y=8;y<232;y++)for(let x=8;x<248;){
   if(!this.mask[y*256+x]||this.mask[(y-1)*256+x]){x++;continue;}
   const start=x;while(x<248&&this.mask[y*256+x]&&!this.mask[(y-1)*256+x])x++;
   const gradient=ctx.createLinearGradient(0,y*sy,0,(y+5)*sy);gradient.addColorStop(0,'rgba(245,235,200,.38)');gradient.addColorStop(.25,'rgba(0,0,0,.32)');gradient.addColorStop(1,'rgba(0,0,0,0)');
   ctx.fillStyle=gradient;ctx.fillRect(start*sx,y*sy,(x-start)*sx,5*sy);
  }
  ctx.restore();
 }
}
