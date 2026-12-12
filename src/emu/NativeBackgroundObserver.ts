/** Exact CHR identity, palette and local sample coordinates captured as the PPU
 * renders. No RGB matching, inferred collision geometry or emulator writes.
 * IDs are session-local; exported signatures are the stable asset identity. */
export interface NativeBackgroundTile { id:number; signature:string; pixels:number[] }
export interface NativeBackgroundRow {
 edges?:{col:number;index?:number;signature:string;palette:number[]}[];
 y:number; fineX:number; fineY:number; coarseX:number; coarseY:number; tiles:number[]; palettes:number[][];indices:number[];paletteSlots?:number[];
}
/** Same nametable addressing used by jsnes before fetching a background row. */
export function readNativeBackgroundIndices(ppu:any):number[]{
 const result:number[]=[];
 for(let col=0;col<32;col++){
  const coarse=ppu.regHT+col,nt=ppu.ntable1[ppu.cntV*2+((ppu.regH+(coarse>>5))&1)];
  result.push(ppu.nameTable[nt].getTileIndex(coarse&31,ppu.cntVT));
 }
 return result;
}
export class NativeBackgroundObserver {
 public rows:(NativeBackgroundRow|null)[]=Array(240).fill(null);
 public tiles:NativeBackgroundTile[]=[];
 public frame=0;
 /** Palette addresses sampled on the displayed scanline, for the ROM's fade. */
 public paletteIndices:number[]=[];
 private identities=new Map<string,number>();
 private tileCache=new WeakMap<object,NativeBackgroundTile>();
 private paletteCache=new Map<number,number[]>();
 private indices:number[]=Array(32).fill(-1);
 constructor(ppu:any,public enabled=true) {
  const start=ppu.startFrame,scan=ppu.renderBgScanline,self=this;
  ppu.startFrame=function(...args:any[]) {self.rows.fill(null);self.frame++;return start.apply(this,args);};
  ppu.renderBgScanline=function(buffer:boolean,y:number) {
   const fineX=this.regFH,fineY=this.cntFV,coarseX=this.regHT,coarseY=this.cntVT,valid=y>=0&&y<240&&y-fineY>=0;
   if(valid&&self.enabled&&!this.validTileData)self.indices=readNativeBackgroundIndices(this);
   // Read only the adjacent tiles in the same hardware supertile. They
   // disambiguate a cropped screen edge without integrating a world camera.
   const edges:{col:number;index:number;signature:string;palette:number[]}[]=[];
   if(valid&&self.enabled&&coarseX%4){for(let col=-coarseX%4;col<36;col++){
    if(col>=0&&col<32)continue;if(col>=32&&col>=32+4-coarseX%4)continue;
    const coarse=coarseX+col,table=this.nameTable[this.ntable1[this.cntV*2+((this.regH+(coarse>>5))&1)]],tile=this.ptTile[(this.regS?256:0)+table.getTileIndex(coarse&31,coarseY)],attribute=table.getAttrib(coarse&31,coarseY);
    if(tile)edges.push({col,index:table.getTileIndex(coarse&31,coarseY),signature:tile.pix.join(''),palette:Array.from({length:4},(_,i)=>this.imgPalette[attribute+i])});
   }}
   const result=scan.call(this,buffer,y);
   if(valid&&self.enabled) {
    if(y===8)self.paletteIndices=Array.from({length:16},(_,i)=>this.vramMem[0x3f00+i]&63);
    const tiles:number[]=[],palettes:number[][]=[];
    for(let col=0;col<32;col++) {
     const tile=this.scantile[col];
     if(!tile){tiles.push(-1);palettes.push([]);continue;}
     // Object identity alone is insufficient: bank switches may mutate a Tile.
     // Compare all 64 pattern samples before reusing its immutable snapshot.
     let cached=self.tileCache.get(tile),same=!!cached;
     if(cached)for(let i=0;i<64;i++)if(cached.pixels[i]!==tile.pix[i]){same=false;break;}
     if(!same){const signature=tile.pix.join('');let id=self.identities.get(signature);
      if(id===undefined){id=self.tiles.length;self.identities.set(signature,id);self.tiles.push({id,signature,pixels:Array.from(tile.pix)});}
      cached=self.tiles[id];self.tileCache.set(tile,cached);
     }
     tiles.push(cached!.id);const attribute=this.attrib[col];let palette=self.paletteCache.get(attribute);
     if(!palette||palette.some((value,i)=>value!==this.imgPalette[attribute+i])){palette=Array.from({length:4},(_,i)=>this.imgPalette[attribute+i]);self.paletteCache.set(attribute,palette);}
     palettes.push(palette);
    }
    self.rows[y]={edges,y,fineX,fineY,coarseX,coarseY,tiles,palettes,indices:self.indices.slice(),paletteSlots:Array.from({length:32},(_,col)=>this.attrib[col])};
   }
   return result;
  };
 }
 public reset():void {this.rows.fill(null);this.frame=0;this.paletteIndices=[];this.tiles=[];this.identities.clear();this.tileCache=new WeakMap();this.paletteCache.clear();this.indices.fill(-1);}
}
