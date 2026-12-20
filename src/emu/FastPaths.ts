/** Equivalent shortcuts for jsnes hot paths. They skip work whose result is
 * already in place and never change a value the game or the PPU can observe. */
const revisions=new WeakMap<object,number>();
const hooked=new WeakSet<object>();
/** Changes whenever a pattern tile is rewritten (CHR-RAM, bank or save state). */
export const tileRevision=(tile:object)=>revisions.get(tile)??0;
export function trackTiles(ppu:any):void{
 const tile=ppu.ptTile?.find(Boolean);if(!tile)return;
 const proto=Object.getPrototypeOf(tile);if(hooked.has(proto))return;hooked.add(proto);
 for(const name of ['setScanline','fromJSON']){
  const original=proto[name];
  proto[name]=function(...args:any[]){revisions.set(this,(revisions.get(this)??0)+1);return original.apply(this,args);};
 }
}
/** The sound driver re-selects the same PRG page many times per frame. ROM
 * pages are never writable, so an identical selection needs no 8 KB copy. */
export function skipRepeatedBanks(nes:any):void{
 const map=nes.mmap,load=map?.load8kRomBank;if(!load)return;
 let memory:any;const pages=new Map<number,number>();
 map.load8kRomBank=function(bank:number,address:number){
  if(memory!==nes.cpu.mem){memory=nes.cpu.mem;pages.clear();}
  if(pages.get(address)===bank)return;
  load.call(this,bank,address);pages.set(address,bank);
 };
}
