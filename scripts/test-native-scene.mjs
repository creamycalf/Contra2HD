import fs from 'node:fs';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';
import { importTs } from './lib/import-ts.mjs';
import { encodePng } from './png-utils.mjs';
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts');
const {NativePresentationObserver}=await importTs('src/emu/NativePresentationObserver.ts');
const {matchActorOam}=await importTs('src/render/NativeMetasprites.ts');
const catalog=JSON.parse(fs.readFileSync('public/hdpack/native/catalog.json','utf8'));
const binary=fs.readFileSync('public/roms/superc.nes').toString('binary');
function make(observe=false){let frame=[];const n=new jsnes.NES({onFrame:f=>{frame=f.slice();},onAudioSample:()=>{}});n.loadROM(binary);const observer=observe?new NativeSceneObserver(n):null;if(observer)observer.verified=true;const presentation=observe?new NativePresentationObserver(n.ppu,observer):null;return{n,observer,presentation,getFrame:()=>frame};}
function boot(n){for(let i=0;i<1300;i++){if(i===600||i===790)n.buttonDown(1,3);if(i===610||i===800)n.buttonUp(1,3);n.frame();}}
const a=make(true),b=make();boot(a.n);boot(b.n);const baseline=structuredClone(a.n.toJSON());
let matched=0,attempts=0,mismatches=[];
function check(sample,label){const s=sample.observer.scene;if(!s||s.gameRoutine!==4||s.levelRoutine!==3)return;const actual=sample.presentation.finish(),native=sample.getFrame();for(let i=0;i<actual.length;i++)assert.equal(actual[i]&0xffffff,native[i],`${label}: compositor differs at ${i%256},${Math.floor(i/256)}`);for(const actor of s.players){if(!actor.visible)continue;const sprite=catalog.players.find(x=>x.code===actor.code);assert(sprite,`Unknown player code ${actor.code}`);attempts++;if(matchActorOam(actor,sprite,sample.observer.oam))matched++;else if(mismatches.length<10)mismatches.push({label,actor});}}
// Genuine controller-only run: no stage selection or RAM changes.
for(let f=0;f<900;f++) {for(const t of [a,b]){if(f%180===0)t.n.buttonDown(1,7);if(f%180===90)t.n.buttonUp(1,7);if(f%70===0)t.n.buttonDown(1,0);if(f%70===10)t.n.buttonUp(1,0);if(f%12===0)t.n.buttonDown(1,1);if(f%12===3)t.n.buttonUp(1,1);t.n.frame();}assert.deepEqual(a.n.cpu.mem,b.n.cpu.mem);assert.deepEqual(a.getFrame(),b.getFrame());check(a,`controller-${f}`);}
assert.deepEqual(a.n.toJSON(),b.n.toJSON());
const stageResults=[],snapshots=[];fs.mkdirSync('output/native-reference',{recursive:true});
function saveFrame(file,pixels){const rgba=Buffer.alloc(256*240*4);pixels.forEach((v,i)=>{rgba[i*4]=v&255;rgba[i*4+1]=(v>>8)&255;rgba[i*4+2]=(v>>16)&255;rgba[i*4+3]=255;});fs.writeFileSync(file,encodePng(256,240,rgba));}
// Explicit diagnostics: select each native level by invoking its original init
// routine. These samples are NOT evidence of beating the preceding boss.
for(let level=0;level<8;level++) {
 const sample=make(true);sample.n.fromJSON(structuredClone(baseline));const r=sample.n.cpu.mem;
 r[0x50]=level;r[0x18]=3;r[0x1f]=0;
 let waited=0,seenInit=false;while(waited++<1000){sample.n.frame();const s=sample.observer.scene;if(s?.levelRoutine!==3)seenInit=true;if(seenInit&&s?.stage===level&&s.levelRoutine===3&&s.players[0].state===2&&s.players[0].visible)break;}
 assert(waited<1000,`Stage ${level+1} didn't initialize`);
 fs.writeFileSync(`output/native-reference/stage-${level+1}.state.json`,JSON.stringify(sample.n.toJSON()));
 snapshots.push({tiles:sample.n.ppu.ptTile.map(t=>t.pix.slice()),palette:sample.n.ppu.sprPalette.slice()});
 saveFrame(`output/native-reference/stage-${level+1}.png`,sample.getFrame());
 const codes=new Set(),types=new Set();
 for(let f=0;f<300;f++){if(f%60===0)sample.n.buttonDown(1,level===1||level===5?4:7);if(f%60===20)sample.n.buttonUp(1,level===1||level===5?4:7);if(f%80===0)sample.n.buttonDown(1,0);if(f%80===8)sample.n.buttonUp(1,0);if(f%15===0)sample.n.buttonDown(1,1);if(f%15===3)sample.n.buttonUp(1,1);sample.n.frame();check(sample,`stage-${level+1}-${f}`);const s=sample.observer.scene;for(const p of s.players)if(p.visible)codes.add(p.code);for(const e of s.enemies)if(e.visible)types.add(e.type);}
 stageResults.push({stage:level+1,overhead:sample.observer.scene.overhead,initialized:true,frames:300,playerCodes:[...codes],enemyTypes:[...types]});
}
assert.deepEqual(mismatches,[]);assert(matched>1000);
fs.writeFileSync('output/native-reference/chr-snapshots.json',JSON.stringify(snapshots));
// Reference contact sheets decoded from this exact ROM's CHR and palettes.
// Every cell shares a (32,32) native-pixel origin, without silhouette recentering.
const pages=[];
for(let page=0;page<4;page++) {
 const scale=4,cell=64,w=4*cell*scale,h=w,rgba=Buffer.alloc(w*h*4),frames=[];
 for(let index=0;index<16;index++){const code=page*16+index+1;if(code>61)break;const sprite=catalog.players[code-1],bank=snapshots[code>=0x2c?1:code>=0x25?2:0];const native=Buffer.alloc(64*64*4);
  for(const t of [...sprite.tiles].reverse()){const top=(t.tile&1)?t.tile-1+256:t.tile;for(let py=0;py<16;py++)for(let px=0;px<8;px++){const sy=t.attr&128?15-py:py,sx=t.attr&64?7-px:px;const v=bank.tiles[top+(sy>=8?1:0)][(sy%8)*8+sx];if(!v)continue;const x=32+t.x+px,y=33+t.y+py;if(x<0||x>=64||y<0||y>=64)continue;const color=bank.palette[(t.attr&3)*4+v],i=(y*64+x)*4;native[i]=color&255;native[i+1]=(color>>8)&255;native[i+2]=(color>>16)&255;native[i+3]=255;}}
  let minX=64,minY=64,maxX=-1,maxY=-1;for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(native[(y*64+x)*4+3]){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){const dest=(((Math.floor(index/4)*64+y)*scale+dy)*w+((index%4*64+x)*scale+dx))*4;native.copy(rgba,dest,(y*64+x)*4,(y*64+x)*4+4);}}
  frames.push({code,cell:index,nativeBounds:{x:minX-32,y:minY-32,width:maxX-minX+1,height:maxY-minY+1}});
 }
 const file=`player-reference-${page+1}.png`;fs.writeFileSync(`output/native-reference/${file}`,encodePng(w,h,rgba));pages.push({file,columns:4,rows:4,frames});
}
fs.writeFileSync('output/native-reference/player-reference-pages.json',JSON.stringify(pages,null,2));
const result={status:'PASS',observerParity:{controllerFrames:900,bootFrames:1300,cpu:true,framebuffer:true,serializedState:true},presentationParity:{controllerFrames:900,diagnosticFrames:2400,method:'Every framebuffer pixel compared with replacements disabled'},oam:{attempts,matched},levelDiagnostics:stageResults,notVerified:['Unassisted eight-stage playthrough','All boss phases','All player actions observed in normal play','All art completed']};
fs.writeFileSync('output/native-reference/verification.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
