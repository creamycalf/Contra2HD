import type {NesCore} from '../emu/NesCore';
import type {NativeDepthRenderer} from './NativeDepthRenderer';
import {matchNativeBossRegion,type BossPattern} from './NativeBossFrames';
interface ScannedRow {y:number;fineX:number;fineY:number;indices:number[];signatures:string[];palettes:number[][]}
interface Band extends BossPattern {palettes:number[][];image:string;variants?:Band[];additionalBands?:Band[];anchorSearch?:{minY:number;maxY:number};displayRows?:ScannedRow[]}
interface LoadedBand {group:number;definition:Band;image:HTMLImageElement;crop:{x:number;y:number;width:number;height:number}}
function scannedBandOrigin(bg:NesCore['nativeBackground'],evidence:ScannedRow[]){
 if(!evidence.length)return undefined;const first=evidence[0].y;
 for(const[sampleIndex,s]of evidence.entries()){const row=bg.rows[s.y];if(s.y!==first+sampleIndex||!row||row.fineX!==s.fineX||row.fineY!==s.fineY||s.indices.length!==32||s.signatures.length!==32||s.palettes.length!==32)return undefined;
  for(let col=0;col<32;col++)if(row.indices[col]!==s.indices[col]||bg.tiles[row.tiles[col]]?.signature!==s.signatures[col]||s.palettes[col].some((v,i)=>v!==row.palettes[col]?.[i]))return undefined;
 }return bg.rows[first];
}
/** An authored whole arena strip resolves partial-module art seams. The whole
 * displayed strip must match its recorded native CHR and palette every frame. */
export class NativeArenaBandRenderer {
 private definition?:Band;private bands=new Map<number,LoadedBand[]>();private layer=document.createElement('canvas');private mask=document.createElement('canvas');
 public replacedPixels=0;
 async load():Promise<void>{this.mask.width=256;this.mask.height=240;await Promise.all([7,8].map(async stage=>{
  const response=await fetch(`/hdpack/bosses/stage-${stage}/floor-band.json`);if(!response.ok||!response.headers.get('content-type')?.includes('json'))return;
  const base:Band=await response.json(),loaded:LoadedBand[]=[];
  for(const[group,root]of[base,...(base.additionalBands||[])].entries())for(const definition of [root,...(root.variants||[])]){const image=new Image();image.src=definition.image;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(image,0,0);const p=c.getImageData(0,0,canvas.width,canvas.height).data;let x1=canvas.width,y1=canvas.height,x2=-1,y2=-1;for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(p[(y*canvas.width+x)*4+3]>=96){x1=Math.min(x1,x);y1=Math.min(y1,y);x2=Math.max(x2,x);y2=Math.max(y2,y);}
  if(x2<0)throw Error(`Empty arena strip ${stage}`);loaded.push({group,definition,image,crop:{x:x1,y:y1,width:x2-x1+1,height:y2-y1+1}});
  }this.bands.set(stage,loaded);if(stage===8)this.definition=base;
 }));}
 render(ctx:CanvasRenderingContext2D,core:NesCore,depth:NativeDepthRenderer,width:number,height:number):void{
  this.replacedPixels=0;const s=core.nativeScene.scene,bands=s&&this.bands.get(s.stage+1);if(!bands||!s||s.gameRoutine!==4||![3,4].includes(s.levelRoutine))return;
  if(s.stage===7&&!s.enemies.some(e=>e.type===109&&e.state>=3))return;
  const b=core.nativeBackground;
  // Floor/ceiling are independent planes. Ambiguous variants within a plane
  // remain native, while another independently identified plane can render.
  for(const group of new Set(bands.map(v=>v.group))){
  const choices=bands.filter(v=>v.group===group).map(band=>{const d=band.definition,search=d.anchorSearch||{minY:160,maxY:239},origin=d.displayRows?scannedBandOrigin(b,d.displayRows):b.rows.find(row=>row&&row.y>=search.minY&&row.y<=search.maxY&&row.fineY===0&&matchNativeBossRegion(b,d,-row.fineX,row.y)&&d.palettes.every((p,i)=>{const r=b.rows[row.y+Math.floor(i/d.columns)*8];return !r||p.every((v,j)=>r.palettes[i%d.columns]?.[j]===v);}));return{band,origin};}).filter(c=>c.origin);
  if(choices.length!==1)continue;const {band,origin}=choices[0],d=band.definition,xOrigin=-origin!.fineX,y=origin!.y,bandHeight=d.displayRows?.length??d.rows*8;
  if(this.layer.width!==width||this.layer.height!==height){this.layer.width=width;this.layer.height=height;}const c=this.layer.getContext('2d')!;c.clearRect(0,0,width,height);c.fillStyle='#080c14';c.fillRect(0,0,width,height);depth.renderBackdrop(c,core,width,height);c.imageSmoothingEnabled=true;const a=band.crop;c.drawImage(band.image,a.x,a.y,a.width,a.height,xOrigin/256*width,y/240*height,width,bandHeight/240*height);
  const m=this.mask.getContext('2d')!,pixels=m.createImageData(256,240);for(let yy=Math.max(8,y);yy<Math.min(232,y+bandHeight);yy++)for(let x=8;x<248;x++){const i=yy*256+x;if(!core.presentation.spriteVisible[i]){pixels.data[i*4+3]=255;this.replacedPixels++;}}m.putImageData(pixels,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingEnabled=false;c.drawImage(this.mask,0,0,width,height);c.globalCompositeOperation='source-over';ctx.drawImage(this.layer,0,0);
  }
 }
}
