import {tileRevision,trackTiles} from './FastPaths';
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
 private tileCache=new WeakMap<object,{tile:NativeBackgroundTile;revision:number;pix:number[]}>();
 private patterns=new WeakMap<object,{signature:string;revision:number;pix:number[]}>();
 private paletteCache=new Map<number,number[]>();
 private indices:number[]=Array(32).fill(-1);
 constructor(ppu:any,public enabled=true) {
  trackTiles(ppu);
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
    if(tile)edges.push({col,index:table.getTileIndex(coarse&31,coarseY),signature:self.pattern(tile),palette:self.colours(this,attribute)});
   }}
   const result=scan.call(this,buffer,y);
   if(valid&&self.enabled) {
    if(y===8)self.paletteIndices=Array.from({length:16},(_,i)=>this.vramMem[0x3f00+i]&63);
    const tiles:number[]=[],palettes:number[][]=[];
    for(let col=0;col<32;col++) {
     const tile=this.scantile[col];
     if(!tile){tiles.push(-1);palettes.push([]);continue;}
     tiles.push(self.identify(tile).id);palettes.push(self.colours(this,this.attrib[col]));
    }
    self.rows[y]={edges,y,fineX,fineY,coarseX,coarseY,tiles,palettes,indices:self.indices,paletteSlots:this.attrib.slice(0,32)};
   }
   return result;
  };
 }
 /** Edge tiles are read but never numbered; only displayed tiles get an ID. */
 private pattern(tile:any):string{
  const known=this.patterns.get(tile),revision=tileRevision(tile);
  if(known&&known.revision===revision&&known.pix===tile.pix)return known.signature;
  const signature:string=tile.pix.join('');this.patterns.set(tile,{signature,revision,pix:tile.pix});return signature;
 }
 /** A tile object may be rewritten in place. Its revision and sample array
  * identify that, so unchanged patterns are compared once, not per scanline. */
 private identify(tile:any):NativeBackgroundTile{
  const known=this.tileCache.get(tile),revision=tileRevision(tile);
  if(known&&known.revision===revision&&known.pix===tile.pix)return known.tile;
  const signature=this.pattern(tile);let id=this.identities.get(signature);
  if(id===undefined){id=this.tiles.length;this.identities.set(signature,id);this.tiles.push({id,signature,pixels:Array.from(tile.pix)});}
  this.tileCache.set(tile,{tile:this.tiles[id],revision,pix:tile.pix});return this.tiles[id];
 }
 private colours(ppu:any,attribute:number):number[]{
  const source=ppu.imgPalette;let palette=this.paletteCache.get(attribute);
  if(!palette||palette[0]!==source[attribute]||palette[1]!==source[attribute+1]||palette[2]!==source[attribute+2]||palette[3]!==source[attribute+3]){
   palette=[source[attribute],source[attribute+1],source[attribute+2],source[attribute+3]];this.paletteCache.set(attribute,palette);
  }
  return palette;
 }
 public reset():void {this.rows.fill(null);this.frame=0;this.paletteIndices=[];this.tiles=[];this.identities.clear();this.tileCache=new WeakMap();this.paletteCache.clear();this.indices.fill(-1);}
}
