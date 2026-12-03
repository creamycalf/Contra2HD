import fs from 'node:fs';import assert from 'node:assert/strict';import jsnes from 'jsnes';import {importTs} from './lib/import-ts.mjs';
const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts'),{NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts'),{NativeWorldMapResolver}=await importTs('src/emu/NativeWorldMapResolver.ts');
const rom=fs.readFileSync('public/roms/superc.nes','binary'),make=()=>{let framebuffer;const n=new jsnes.NES({onFrame:f=>framebuffer=f.slice(),onAudioSample:()=>{}});n.loadROM(rom);return{n,get:()=>framebuffer};},a=make(),b=make();
const bg=new NativeBackgroundObserver(a.n.ppu,false),scene=new NativeSceneObserver(a.n),resolver=new NativeWorldMapResolver(JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).levels);
const frames=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).slice(0,2000).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));let samples=0,resolved=0,rejected=0;
for(let f=0;f<frames.length;f++){
 bg.enabled=f%16===0;
 for(const v of[a,b]){for(let p=1;p<=2;p++)for(let k=0;k<8;k++)v.n[frames[f][p-1]&(1<<k)?'buttonDown':'buttonUp'](p,k);v.n.frame();}
 if(!bg.enabled)continue;assert.deepEqual(a.n.cpu.mem,b.n.cpu.mem);assert.deepEqual(a.get(),b.get());
 if(scene.ram[0x18]!==4||scene.ram[0x38]!==3)continue;
 const before=JSON.stringify(a.n.toJSON()),rows=resolver.resolve(1,scene.ram,bg.rows);assert.deepEqual(rows,resolver.resolve(1,scene.ram,bg.rows));assert.equal(before,JSON.stringify(a.n.toJSON()));samples++;resolved+=rows.length;
 if(rows.length){const bad=bg.rows.map(r=>r?{...r,indices:Array(32).fill(-42)}:null);assert.deepEqual(resolver.resolve(1,scene.ram,bad),[]);rejected++;}
}
assert.deepEqual(a.n.toJSON(),b.n.toJSON());assert(resolved>1000&&rejected>20);
const result={status:'PASS',frames:frames.length,samples,resolvedRows:resolved,wrongIndexFramesRejected:rejected,cpuParity:true,framebufferParity:true,serializedParity:true,repeatResolveStable:true,scope:'Original controller power-on replay through stage 1; does not certify every world-map translation or dynamic boss region.'};fs.writeFileSync('output/whole-level-maps/resolver-verification.json',JSON.stringify(result,null,2));console.log(result);
