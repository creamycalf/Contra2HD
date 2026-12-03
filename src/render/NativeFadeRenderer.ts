import type {NesCore} from '../emu/NesCore';
/** Cache authored backgrounds before bank-f's original end-level palette fade.
 * CHR geometry and palette-slot identity authorize reuse. Actors/HUD still
 * render from the current native OAM; no independent clock or state writes. */
export class NativeFadeRenderer {
 public active=false;
 private image=document.createElement('canvas');
 private palette:number[]=[];private geometry='';private stage=-1;
 private snapshots=new Map<string,{image:HTMLCanvasElement;palette:number[]}>();
 private capturedFrame=-1;
 private basePalette:number[]=[];private darkness=0;
 private key(core:NesCore):string {
  const visible=core.presentation.nativeSpriteSamples,samples:number[]=[];
  for(let y=8;y<232;y++)for(let x=8;x<248;x++){const i=y*256+x;if(visible[i])samples.push(i,visible[i]);}
  return JSON.stringify([samples,core.nativeBackground.rows.map((r,y)=>r&&y>=8&&y<232?[r.fineX,r.fineY,r.tiles.map(id=>core.nativeBackground.tiles[id]?.signature),r.paletteSlots]:null)]);
 }
 private resolve(key:string,width:number,height:number):{image:HTMLCanvasElement;palette:number[]}|undefined {
  const samePalette=(p:number[])=>p.every((v,i)=>v===this.basePalette[i]);
  const exact=this.snapshots.get(key);if(exact&&samePalette(exact.palette))return exact;
  const [sprites,rows]=JSON.parse(key),spriteKey=JSON.stringify(sprites),occupied=new Set<number>();
  for(let i=0;i<sprites.length;i+=2)occupied.add(Math.floor(sprites[i]/256));
  for(const [oldKey,snapshot]of this.snapshots){
   if(!samePalette(snapshot.palette))continue;
   const [oldSprites,oldRows]=JSON.parse(oldKey);if(JSON.stringify(oldSprites)!==spriteKey)continue;
   const transfers:{image:HTMLCanvasElement;from:number;to:number}[]=[];let valid=true;
   for(let y=8;y<232;y++){
    const rowKey=JSON.stringify(rows[y]);if(rowKey===JSON.stringify(oldRows[y]))continue;
    // An IRQ may move the terrain-bank boundary by one line during native
    // freeze. Reuse only an already authored, exactly equal CHR/fine-scroll/
    // palette-slot row with no sprites at either end; never ignore that change.
    if(!rows[y]||occupied.has(y)){valid=false;break;}
    let found=false;
    for(const [sourceKey,source]of this.snapshots){const [sourceSprites,sourceRows]=JSON.parse(sourceKey);
     if(JSON.stringify(sourceSprites)!==spriteKey)continue;
     const from=sourceRows.findIndex((r:unknown,i:number)=>i>=8&&i<232&&!occupied.has(i)&&JSON.stringify(r)===rowKey);if(from<0)continue;
     const r=sourceRows[from],paletteValid=r[2].every((signature:string,col:number)=>[1,2,3].every(v=>!signature.includes(String(v))||source.palette[r[3][col]+v]===this.basePalette[r[3][col]+v]));
     if(!paletteValid)continue;transfers.push({image:source.image,from,to:y});found=true;break;
    }
    if(!found){valid=false;break;}
   }
   if(!valid)continue;const image=document.createElement('canvas');image.width=width;image.height=height;const c=image.getContext('2d')!;c.drawImage(snapshot.image,0,0);
   for(const row of transfers)c.drawImage(row.image,0,row.from*height/240,width,height/240,0,row.to*height/240,width,height/240);
   const result={image,palette:snapshot.palette};this.snapshots.set(key,result);return result;
  }
  return undefined;
 }
 public render(ctx:CanvasRenderingContext2D,core:NesCore,width:number,height:number):boolean {
  this.active=false;const s=core.nativeScene.scene,sub=core.nativeScene.ram[0x3e];
  if(s?.gameRoutine!==4||s.levelRoutine!==4||sub<4||sub>5||s.stage!==this.stage||!this.palette.length||this.image.width!==width||this.image.height!==height)return false;
  const key=this.key(core),snapshot=this.resolve(key,width,height);if(!snapshot)return false;
  this.geometry=key;this.image=snapshot.image;this.palette=snapshot.palette;
  const current=core.nativeBackground.paletteIndices;if(current.length!==16)return false;
  let palette=this.palette.slice(),step=-1;
  for(let n=0;n<=4;n++){if(palette.every((v,i)=>v===current[i])){step=n;break;}palette=palette.map(v=>v===15||v<16?15:v-16);}
  if(step<0)return false;
  ctx.drawImage(this.image,0,0);this.darkness=current.every(v=>v===15)?1:step/4;this.active=true;return true;
 }
 public finish(ctx:CanvasRenderingContext2D,width:number,height:number):void {
  if(!this.active)return;ctx.save();ctx.fillStyle='#000';ctx.globalAlpha=this.darkness;ctx.fillRect(0,0,width,height);ctx.restore();
 }
 public capture(canvas:HTMLCanvasElement,core:NesCore):void {
  const s=core.nativeScene.scene,sub=core.nativeScene.ram[0x3e];
  if(s?.gameRoutine!==4||s.levelRoutine!==4||![2,3].includes(sub))return;
  if(this.stage!==s.stage||this.capturedFrame>core.nativeBackground.frame||core.nativeBackground.frame>this.capturedFrame+1)this.snapshots.clear();
  this.capturedFrame=core.nativeBackground.frame;
  const key=this.key(core);this.image=this.snapshots.get(key)?.image||document.createElement('canvas');
  this.image.width=canvas.width;this.image.height=canvas.height;this.image.getContext('2d')!.drawImage(canvas,0,0);
  this.palette=core.nativeBackground.paletteIndices.slice();this.geometry=this.key(core);this.stage=s.stage;
  this.basePalette=this.palette.slice();
  this.snapshots.set(this.geometry,{image:this.image,palette:this.palette});
  if(this.snapshots.size>16)this.snapshots.delete(this.snapshots.keys().next().value!);
 }
}
