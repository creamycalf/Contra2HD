import { NES_WIDTH, NES_HEIGHT } from '../emu/NesCore';
import { NativePatch, findPatch } from './ExactPatchMatcher';
import type { SuperCState } from '../emu/SuperCRamReader';
export type RenderMode = 'hd' | 'classic' | 'split';
interface PackEntry { id: string; reference: string; image: string; cutout?: boolean; crop?: [number,number,number,number] }
interface LoadedPatch { id: string; reference: NativePatch; image: HTMLImageElement; cutout?: boolean; crop?: [number,number,number,number] }
/** Presentation only. The ROM alone owns input, timing, physics, camera and progression. */
export class FaithfulHdRenderer {
  public mode: RenderMode = 'hd';
  public readonly assetsReady: Promise<void>;
  public status = '高清素材加载中';
  public matchedPatches = 0;
  private midground: HTMLImageElement | null = null;
  private backdrop: HTMLImageElement | null = null;
  private backdropCanvas = document.createElement('canvas');
  private unmaskedBackdrop = document.createElement('canvas');
  private maskCanvas = document.createElement('canvas');
  private scroll = 0;
  private previousScroll: number | null = null;
  public backgroundPixels = 0;
  private patches: LoadedPatch[] = [];
  private ctx: CanvasRenderingContext2D;
  private native = document.createElement('canvas');
  private nativeCtx: CanvasRenderingContext2D;
  private pixels: ImageData;
  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.native.width = NES_WIDTH; this.native.height = NES_HEIGHT;
    this.nativeCtx = this.native.getContext('2d')!;
    this.pixels = this.nativeCtx.createImageData(NES_WIDTH, NES_HEIGHT);
    this.assetsReady = this.loadPack();
  }
  private async loadPack(): Promise<void> {
    try {
      const response = await fetch('/hdpack/faithful-pack.json');
      if (!response.ok) throw new Error('素材清单加载失败');
      const pack: { entries: PackEntry[] } = await response.json();
      this.patches = await Promise.all(pack.entries.map(async entry => {
        const res = await fetch(entry.reference);
        if (!res.ok) throw new Error(`参考加载失败: ${entry.id}`);
        const reference: NativePatch = await res.json();
        findPatch(new Uint32Array(NES_WIDTH * NES_HEIGHT), NES_WIDTH, NES_HEIGHT, reference);
        const image = new Image(); image.src = entry.image; await image.decode();
        return {id:entry.id, reference, image, cutout: entry.cutout, crop: entry.crop};
      }));
      const bg = new Image(); bg.src = '/hdpack/generated/stage1-distant-outpost.png'; await bg.decode(); this.backdrop = bg;
      const mid = new Image(); mid.src = '/hdpack/generated/stage1-mid-ruins.png'; await mid.decode(); this.midground = mid;
      this.status = `已接入 ${this.patches.length} 个素材样板 · 其余保留原图`;
    } catch (error) { this.status = `素材加载失败，显示原图：${String(error)}`; console.error(error); }
  }
  private drawBackdrop(mask: Uint8Array,w: number,h: number): void {
    const layer=this.backdropCanvas;
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
    const ctx=layer.getContext('2d')!;ctx.clearRect(0,0,w,h);
    // Ping-pong mirrored repetitions keep the end values continuous at each join.
    const image=this.backdrop!, drawH=h*0.76, drawW=drawH*image.naturalWidth/image.naturalHeight;
    const offset=((this.scroll*w/256*0.18)%(drawW*2)+drawW*2)%(drawW*2);
    for(let i=-1;i<4;i++) {ctx.save();ctx.translate(i*drawW-offset,0);if(Math.abs(i)%2){ctx.translate(drawW,0);ctx.scale(-1,1);}ctx.drawImage(image,0,0,drawW,drawH);ctx.restore();}
    if(this.midground) {
      const mid=this.midground,mh=h*0.78,mw=mh*mid.naturalWidth/mid.naturalHeight;
      const off=((this.scroll*w/256*0.38)%(mw*2)+mw*2)%(mw*2);
      ctx.globalAlpha=0.65;
      for(let i=-1;i<4;i++){ctx.save();ctx.translate(i*mw-off,0);if(Math.abs(i)%2){ctx.translate(mw,0);ctx.scale(-1,1);}ctx.drawImage(mid,0,0,mw,mh);ctx.restore();}
      ctx.globalAlpha=1;
    }
    this.unmaskedBackdrop.width=w;this.unmaskedBackdrop.height=h;
    this.unmaskedBackdrop.getContext('2d')!.drawImage(layer,0,0);
    this.maskCanvas.width=256;this.maskCanvas.height=240;
    const mc=this.maskCanvas.getContext('2d')!, data=mc.createImageData(256,240);
    for(let i=0;i<mask.length;i++){data.data[i*4+3]=mask[i]?255:0;if(mask[i])this.backgroundPixels++;}
    mc.putImageData(data,0,0);
    ctx.globalCompositeOperation='destination-in';ctx.imageSmoothingEnabled=false;
    ctx.drawImage(this.maskCanvas,0,0,w,h);ctx.globalCompositeOperation='source-over';
    this.ctx.drawImage(layer,0,0);
  }
  public render(frame: Uint32Array, _bgColor: number, state: SuperCState, backgroundMask?: Uint8Array): void {
    new Uint32Array(this.pixels.data.buffer).set(frame);
    this.nativeCtx.putImageData(this.pixels, 0, 0);
    const ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.native, 0, 0, w, h);
    this.matchedPatches = 0;
    if (this.mode === 'classic') { this.backgroundPixels=0; this.previousScroll=null; return; }
    ctx.save();
    if (this.mode === 'split') { ctx.beginPath(); ctx.rect(w/2,0,w/2,h); ctx.clip(); }
    const found = this.patches.map(patch=>({patch,matches:findPatch(frame,NES_WIDTH,NES_HEIGHT,patch.reference)}));
    this.backgroundPixels = 0;
    if (this.backdrop && backgroundMask && state.stage===0 && found.some(p=>p.matches.length>0)) {
      const sx = state.scrollX;
      if(this.previousScroll!==null) {let delta=sx-this.previousScroll;if(delta>128)delta-=256;if(delta< -128)delta+=256;if(Math.abs(delta)<32)this.scroll+=delta;}
      this.previousScroll=sx;
      this.drawBackdrop(backgroundMask,w,h);
    } else {this.previousScroll=null;this.scroll=0;}
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Clear all verified cutout regions before drawing any replacements, so overlaps
    // cannot erase previously drawn HD art. Never clear an unmatched/occluded region.
    for(const {patch,matches} of found) if(patch.cutout) for(const {x,y} of matches) {
      const dx=x*w/NES_WIDTH,dy=y*h/NES_HEIGHT,dw=patch.reference.width*w/NES_WIDTH,dh=patch.reference.height*h/NES_HEIGHT;
      ctx.fillStyle='#000';ctx.fillRect(dx,dy,dw,dh);
      if(this.backgroundPixels>0)ctx.drawImage(this.unmaskedBackdrop,dx,dy,dw,dh,dx,dy,dw,dh);
    }
    for (const {patch,matches} of found) {

      this.matchedPatches += matches.length;
      for (const {x,y} of matches) {
        const [cx,cy,cw,ch]=patch.crop??[0,0,1,1];
        ctx.drawImage(patch.image,cx*patch.image.naturalWidth,cy*patch.image.naturalHeight,cw*patch.image.naturalWidth,ch*patch.image.naturalHeight,x*w/NES_WIDTH,y*h/NES_HEIGHT,patch.reference.width*w/NES_WIDTH,patch.reference.height*h/NES_HEIGHT);
      }
    }
    ctx.restore();
    if (this.mode === 'split') { ctx.fillStyle='#40ddea'; ctx.fillRect(w/2,0,1,h); }
  }
}





