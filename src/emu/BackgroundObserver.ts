/** Read-only observer for jsnes 1.2.x. Copies transparent CHR coverage during scanline rendering.
 * Does not infer transparency from RGB or change CPU/PPU state values.
 */
export class BackgroundObserver {
  private blank = new Uint8Array(256 * 240);
  public mask = new Uint8Array(256 * 240);
  constructor(private ppu: any) {
    const start = ppu.startFrame;
    const scanline = ppu.renderBgScanline;
    const observer = this;
    ppu.startFrame = function (...args: any[]) { observer.blank.fill(0); return start.apply(this, args); };
    ppu.renderBgScanline = function (buffer: boolean, scan: number) {
      const valid = scan >= 0 && scan < 240 && scan - this.cntFV >= 0;
      const fineX = this.regFH, fineY = this.cntFV;
      const result = scanline.call(this, buffer, scan);
      if (valid) {
        observer.blank.fill(0,scan*256,(scan+1)*256);
        for (let col=0; col<32; col++) {
          const tile=this.scantile[col];
          if (!tile) continue;
          for(let dx=0;dx<8;dx++) {const x=col*8-fineX+dx; if(x>=8&&x<248 && tile.pix[fineY*8+dx]===0)observer.blank[scan*256+x]=1;}
        }
      }
      return result;
    };
  }
  public finish(): Uint8Array {
    const ppu=this.ppu;
    this.mask.fill(0);
    // Stage-one sample only: preserve HUD and the entire lower ground area.
    for(let y=32;y<176;y++)for(let x=8;x<248;x++) {
      const i=y*256+x;
      if(this.blank[i] && ppu.pixrendered[i]===65)this.mask[i]=1;
    }
    return this.mask;
  }
}

