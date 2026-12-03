import assert from 'node:assert/strict';import {importTs} from './lib/import-ts.mjs';
const {nativeTileKey,nativePaletteMatches}=await importTs('src/render/NativeTileIdentity.ts');
for(let mask=0;mask<8;mask++){
 const used=[1,2,3].filter(i=>mask&(1<<(i-1))),signature=('0'+used.join('')).repeat(64).slice(0,64),palette=[0,0x102030,0x405060,0x708090];
 for(let index=0;index<4;index++){const changed=palette.slice();changed[index]^=255;const same=index===0||!used.includes(index);assert.equal(nativePaletteMatches(signature,palette,changed),same);assert.equal(nativeTileKey(signature,palette)===nativeTileKey(signature,changed),same);}
}
assert(!nativePaletteMatches('1'.repeat(64),[0,1,2,3],[]));console.log('PASS: all CHR color-use combinations, used-color changes rejected, unused/transparent entries ignored.');
