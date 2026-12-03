import fs from 'node:fs';import crypto from 'node:crypto';import jsnes from 'jsnes';import {importTs} from './lib/import-ts.mjs';import {encodePng} from './png-utils.mjs';
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts'),{NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts');
const out='output/whole-map-redesign/overhead-turret';fs.mkdirSync(out,{recursive:true});const variants=new Map();
for(const mode of ['solo','coop']){
 const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));const scene=new NativeSceneObserver(n),bg=new NativeBackgroundObserver(n.ppu,false);
 const movie=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|'));
 for(let f=0;f<movie.length;f++){
  bg.enabled=scene.ram[0x50]===1;const pads=movie[f].split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0));for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[pads[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);n.frame();if(scene.ram[0x50]>1)break;if(!bg.enabled||scene.ram[0x50]!==1)continue;
  const x=64-scene.ram[0x63]*256-scene.ram[0xfd],y=1440-scene.ram[0x82]*240-scene.ram[0xfc];if(x<8||x+64>248||y<8||y+64>232)continue;
  const signatures=[],palettes=[],indices=[],pixels=Buffer.alloc(64*64*4);let valid=true;
  for(let ty=0;ty<8;ty++)for(let tx=0;tx<8;tx++){const row=bg.rows[y+ty*8],col=row?(x+tx*8+row.fineX)/8:-1,tile=row&&Number.isInteger(col)?bg.tiles[row.tiles[col]]:null;if(!tile||row.fineY!==0){valid=false;continue;}signatures.push(tile.signature);palettes.push(row.palettes[col]);indices.push(row.indices[col]);for(let dy=0;dy<8;dy++)for(let dx=0;dx<8;dx++){const value=tile.pixels[dy*8+dx],color=row.palettes[col][value],i=((ty*8+dy)*64+tx*8+dx)*4;pixels[i]=color&255;pixels[i+1]=color>>8&255;pixels[i+2]=color>>16&255;pixels[i+3]=value?255:0;}}
  if(!valid)continue;const hash=crypto.createHash('sha256').update(JSON.stringify({signatures,palettes})).digest('hex'),old=variants.get(hash);if(old){old.samples++;continue;}
  const id=variants.size,reference=`native-${id}.png`;fs.writeFileSync(`${out}/${reference}`,encodePng(64,64,pixels));variants.set(hash,{id,mode,frame:f+1,samples:1,columns:8,rows:8,signatures,palettes,indices,reference,actors:scene.scene.enemies.filter(e=>e.type===0x5b&&e.state>0)});console.log({id,mode,frame:f+1});
 }
}
fs.writeFileSync(`${out}/native-variants.json`,JSON.stringify({scope:'Independent solo and coop power-on controller replay. Entire 64x64 background turret, native OAM excluded.',world:{x:64,y:1440,w:64,h:64},variants:[...variants.values()]},null,2));console.log({variants:variants.size});
