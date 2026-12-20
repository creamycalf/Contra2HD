import type {NesCore} from '../emu/NesCore';
interface HudSprite {x:number;y:number;tile:number;attr:number}
interface Crop {image:HTMLImageElement;x:number;y:number;w:number;h:number}
/** The ROM's actual HUD OAM entries choose medal count, palette and visibility. */
const GAME_OVER:Record<number,[string,string]>={
 0x83:['游','20200200022202220020200020220222202200202202222222020020022002200000000000000000000000000000000000000000000000000000000000000000'],
 0x85:['戏','00002020222020022022222020202020020002200200020020202020000200020000000000000000000000000000000000000000000000000000000000000000'],
 0x87:['结','02000200200222222020020022002222020000002220222200002002222022220000000000000000000000000000000000000000000000000000000000000000'],
 0x89:['束','00020000222222220002000002222220020200200222222000220200220200220000000000000000000000000000000000000000000000000000000000000000'],
};
export class NativeHudRenderer {
 private art=new Map<number,Crop>();private pattern:{tile:number;signature:string}[]=[];
 constructor(private core:NesCore){core.presentation.canReplaceHud=s=>this.matches(s);}
 private matches(s:HudSprite):boolean {
  // One partner is out of lives: the ROM writes 游戏结束 over that medal row.
  const word=GAME_OVER[s.tile];
  if(word&&s.y===16&&s.attr<=1&&s.x===16+s.attr*176+(s.tile-0x83)*6)return this.core.presentation.matchesChrPattern([{tile:s.tile,signature:word[1]}]);
  return s.tile===0x8d&&s.y===16&&s.attr<=1&&[16,28,40,52].includes(s.x-s.attr*176)&&this.art.has(s.attr)&&this.core.presentation.matchesChrPattern(this.pattern);
 }
 async load():Promise<void>{
  const response=await fetch('/hdpack/hud/manifest.json');if(!response.ok)return;const manifest=await response.json();this.pattern=manifest.chrPattern;
  const image=new Image();image.src=manifest.image;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0);const pixels=c.getImageData(0,0,image.width,image.height).data,cw=image.width/2;
  for(let p=0;p<2;p++){let x1=cw,y1=image.height,x2=-1,y2=-1;for(let y=0;y<image.height;y++)for(let x=0;x<cw;x++)if(pixels[(y*image.width+p*cw+x)*4+3]>=96){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);}if(x2>=0)this.art.set(p,{image,x:p*cw+x1,y:y1,w:x2-x1+1,h:y2-y1+1});}
 }
 render(ctx:CanvasRenderingContext2D,widthScale=1,soloFighter=0,inset=0):void {
  for(const s of this.core.presentation.replacedHud){
   const shift=s.attr===1?inset:0,word=GAME_OVER[s.tile];
   if(word){
    const i=(s.tile-0x83)/2,x=s.attr?240-shift-(3-i)*11*widthScale-6*widthScale:16+(i*11+5)*widthScale;
    ctx.save();ctx.translate(x,22);ctx.scale(widthScale,1);ctx.font='bold 10px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineWidth=2.4;ctx.lineJoin='round';ctx.strokeStyle='#05090ee6';ctx.strokeText(word[0],0,0);ctx.fillStyle=s.attr?'#ff8a74':'#8fd0f5';ctx.fillText(word[0],0,0);ctx.restore();continue;
   }
   const a=this.art.get(s.attr===0&&soloFighter?soloFighter:s.attr);if(a)ctx.drawImage(a.image,a.x,a.y,a.w,a.h,s.x-shift+4-3*widthScale,s.y+2,6*widthScale,14);}
 }
}
