import fs from 'node:fs';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';
import {importTs} from './lib/import-ts.mjs';
import {encodePng} from './png-utils.mjs';
const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts');
const rom=fs.readFileSync('public/roms/superc.nes').toString('binary');
const out='output/native-background';fs.mkdirSync(out,{recursive:true});
function make(observe){const nes=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});nes.loadROM(rom);return {nes,observer:observe?new NativeBackgroundObserver(nes.ppu):null};}
const results=[];
for(let stage=1;stage<=8;stage++) {
 const state=JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`));
 const a=make(true),b=make(false);a.nes.fromJSON(structuredClone(state));b.nes.fromJSON(structuredClone(state));
 let samples=0,rows=0;const started=performance.now();
 for(let frame=0;frame<180;frame++) {
  for(const {nes}of[a,b]){if(frame===0)nes.buttonDown(1,stage===2||stage===6?4:7);if(frame===90)nes.buttonUp(1,stage===2||stage===6?4:7);if(frame%40===0)nes.buttonDown(1,0);if(frame%40===8)nes.buttonUp(1,0);nes.frame();}
  assert.deepEqual(a.nes.cpu.mem,b.nes.cpu.mem);assert.deepEqual(a.nes.ppu.buffer,b.nes.ppu.buffer);
  const rgba=Buffer.alloc(256*240*4);for(let i=0;i<256*240;i++)rgba[i*4+3]=255;
  for(const row of a.observer.rows)if(row){rows++;
   for(let col=0;col<32;col++){const tile=a.observer.tiles[row.tiles[col]];if(!tile)continue;
    for(let px=0;px<8;px++){const x=col*8-row.fineX+px,y=row.y;if(x<0||x>=256)continue;
     const v=tile.pixels[row.fineY*8+px],color=row.palettes[col][v],i=y*256+x;
     // The PPU only writes nonzero pattern samples to bgbuffer. Its zero
     // samples retain old values, so they cannot be used as an RGB oracle.
     if(v&&y>0){assert.equal(color,a.nes.ppu.bgbuffer[i],`stage ${stage}, frame ${frame}, ${x},${y}`);samples++;}
     rgba[i*4]=color&255;rgba[i*4+1]=(color>>8)&255;rgba[i*4+2]=(color>>16)&255;
    }
   }
  }
  if(frame===0){fs.writeFileSync(`${out}/stage-${stage}-background.png`,encodePng(256,240,rgba));fs.writeFileSync(`${out}/stage-${stage}-source.json`,JSON.stringify({stage,method:'Original level-init fixture; diagnostic, not playthrough',rows:a.observer.rows,tiles:a.observer.tiles}));}
 }
 assert.deepEqual(a.nes.toJSON(),b.nes.toJSON());assert(samples>100000);
 results.push({stage,frames:180,rows,samples,uniqueChrPatterns:a.observer.tiles.length,elapsedMs:Math.round(performance.now()-started),stateParity:true,frameParity:true});
 console.log(JSON.stringify(results.at(-1)));
}
fs.writeFileSync(`${out}/verification.json`,JSON.stringify({status:'PASS',method:'Eight level-init fixtures with controller input; not a complete playthrough',results},null,2));
