import fs from 'node:fs';import assert from 'node:assert/strict';import jsnes from 'jsnes';import {importTs} from './lib/import-ts.mjs';
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts');
const {NativePresentationObserver}=await importTs('src/emu/NativePresentationObserver.ts');
const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts');
const binary=fs.readFileSync('public/roms/superc.nes').toString('binary'),results=[];
// Verify the collision-code-zero branch in the bundled ROM, not just the
// reference disassembly. Ldy #0; cmp #ff; beq; cmp $03d0,y; bcc; iny; bcs loop.
const rom=Buffer.from(binary,'binary'),collisionCode=Buffer.from([160,0,201,255,240,8,217,208,3,144,3,200,176,248]),collisionCodeOffset=rom.indexOf(collisionCode,16);
assert(collisionCodeOffset>=16&&rom.indexOf(collisionCode,collisionCodeOffset+1)===-1,'Native collision classification must have a unique code anchor');
for(let stage=1;stage<=8;stage++){
 const a=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}}),b=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});
 a.loadROM(binary);b.loadROM(binary);
 const state=JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`));a.fromJSON(structuredClone(state));b.fromJSON(structuredClone(state));
 const scene=new NativeSceneObserver(a);scene.verified=true;const background=new NativeBackgroundObserver(a.ppu),presentation=new NativePresentationObserver(a.ppu,scene);
 let empty=0,spritesProtected=0;
 for(let frame=0;frame<90;frame++){
  for(const n of[a,b]){if(frame===0)n.buttonDown(1,stage===2||stage===6?4:7);if(frame%25===0)n.buttonDown(1,0);if(frame%25===8)n.buttonUp(1,0);n.frame();}
  presentation.finish();assert.deepEqual(a.cpu.mem,b.cpu.mem);assert.deepEqual(a.ppu.buffer,b.ppu.buffer);
  for(let y=8;y<232;y++)for(let x=8;x<248;x++){
   const i=y*256+x;assert.equal(presentation.pixels[i]&0xffffff,b.ppu.buffer[i]);
   if(presentation.backgroundEmpty[i]){
    const row=background.rows[y];assert(row);const col=Math.floor((x+row.fineX)/8),tile=background.tiles[row.tiles[col]];
    assert.equal(tile.pixels[row.fineY*8+(x+row.fineX)%8],0,`Opaque sample admitted: stage ${stage} frame ${frame} ${x},${y}`);
    assert(row.indices[col]<scene.ram[0x3d0]||row.indices[col]===255,'Collision material admitted');
    assert.equal(presentation.backgroundOpaque[i],0);empty++;
    if(presentation.spriteVisible[i])spritesProtected++;
   }
  }
 }
 assert.deepEqual(a.toJSON(),b.toJSON());assert(empty>0);results.push({stage,frames:90,emptySamples:empty,spriteSamplesProtected:spritesProtected,stateParity:true,frameParity:true});console.log(JSON.stringify(results.at(-1)));
}
fs.mkdirSync('output/native-depth',{recursive:true});fs.writeFileSync('output/native-depth/mask-verification.json',JSON.stringify({status:'PASS',method:'Level-entry diagnostic fixtures, not playthrough',collisionCodeOffset,results},null,2));
