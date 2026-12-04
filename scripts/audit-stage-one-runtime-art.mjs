import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const stage=Number(process.argv[3]||1);
const emitted=process.argv.includes('--emitted');
const romSha256=crypto.createHash('sha256').update(fs.readFileSync('public/roms/superc.nes')).digest('hex');
assert.equal(romSha256,JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).romSha256);
const audit=JSON.parse(fs.readFileSync('verification/hd-kit/installed-audit.json'));
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const reports=[];
 for(const mode of ['solo','coop']){
  const movie=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8');
  const inputSha256=crypto.createHash('sha256').update(movie).digest('hex');
  const frames=movie.split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
  const page=await browser.newPage();await page.goto('http://127.0.0.1:5189/');
  const report=await page.evaluate(async({frames,audit,stage,emitted})=>{
   const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
   const {nativeOamOwnership,matchActorOam}=await import('/src/render/NativeMetasprites.ts');
   const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
   const renderer=new NativeHdRenderer(document.createElement('canvas'),core);await renderer.assetsReady;
   const catalog=core.presentation.catalog;
   const manifest=await(await fetch('/hdpack/actors/manifest.json')).json(),identities=new Map(),counts=new Map();
   manifest.pages.forEach((page,pi)=>page.frames.forEach(frame=>{
    const key=page.kind==='native'?`native:${frame.code}`:`${page.kind}:${page.kind==='player'?page.player:page.palette}:${frame.code}`;
    const index=counts.get(key)||0;counts.set(key,index+1);
    const art=renderer.variants.get(key)?.[index];if(!art)throw Error(`Unmapped runtime art ${key}`);
    const id=`public\\hdpack\\actors\\manifest.json:$.pages[${pi}]/code${frame.code}/cell${frame.cell}`;
    identities.set(art,{id,image:page.image,page:pi,code:frame.code,cell:frame.cell});
   }));
   const seen=new Map(),native=new Map();let frame=0,observed=0,emptySpriteSamples=0,notEmitted=0;
   for(;frame<frames.length;frame++){
    core.nativeBackground.enabled=false;const pad=frames[frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();
    const scene=core.nativeScene.scene;if(scene?.gameRoutine===4&&(stage===8?core.getRam()[0x38]===8&&core.getRam()[0x51]===1:scene.stage===stage))break;
    if(scene?.gameRoutine!==4||scene.stage!==stage-1||scene.levelRoutine!==3)continue;observed++;
    const ownership=emitted?nativeOamOwnership(scene,core.nativeScene.ram,catalog,core.nativeScene.oam):null;
    for(const actor of [...scene.players,...scene.enemies,...scene.projectiles]){
     if(!actor.visible)continue;
     if(actor.kind!=='player'&&actor.code===1){emptySpriteSamples++;continue;}
     const selected=emitted?(core.presentation.replaced.includes(actor)?renderer.selected.get(actor):undefined):renderer.findArt(actor),identity=selected&&identities.get(selected),type=`${actor.kind}/type${actor.type}/code${actor.code}/palette${actor.attr&3}`;
     if(emitted&&!identity){const sprite=(actor.kind==='player'?catalog.players:catalog.sprites).find(s=>s.code===actor.code);const slots=ownership.conflicts.length?(sprite?matchActorOam(actor,sprite,core.nativeScene.oam):null):ownership.owners.get(actor);if(!slots?.some(slot=>core.presentation.visibleNativeOam[slot])){notEmitted++;continue;}}
     const target=identity?seen:native,key=identity?identity.id:type;
     let entry=target.get(key);if(!entry){entry={...(identity||{id:type}),first:frame+1,last:frame+1,count:0,types:[]};target.set(key,entry);}
     entry.last=frame+1;entry.count++;if(!entry.types.includes(type))entry.types.push(type);
    }
   }
   const bindings=[...seen.values()].map(b=>{const a=audit.assets.find(a=>a.id===b.id);return {...b,status:a?.status||'needs-evidence',checks:a?.checks||null};});
   return {terminal:frame+1,stage:core.nativeScene.scene.stage+1,completed:core.getRam()[0x51]===1,observed,emptySpriteSamples,notEmitted,bindings,native:[...native.values()]};
  },{frames,audit,stage,emitted});assert(stage===8?report.completed:report.stage===stage+1);reports.push({mode,romSha256,inputSha256,...report});console.log({stage,mode,bindings:report.bindings.length,native:report.native.length,frames:report.observed});await page.close();
 }
 const bindings=new Map();for(const r of reports)for(const b of r.bindings)bindings.set(b.id,b);
 const densityFailures=[...bindings.values()].filter(b=>b.checks?.density?.status==='fail');
 const report={status:'候选',stage,scope:emitted?'Original power-on, both modes. Uses exact presentation.replaced actor and renderer.selected art retained during PPU composition, not end-frame CHR queries. Remaining native actors require nonzero visible OAM samples. Existing gate source measurements joined by identity; quality/anchors pending.':'End-frame findArt eligibility query against current PPU CHR, original power-on both modes. IRQ bank changes can differ from actual render-time selection; this is candidate eligibility, not proof of actual emitted binding or missing art.',reports,uniqueBindings:bindings.size,densityFailures};
 fs.writeFileSync(`verification/hd-kit/stage-${stage}-runtime-art${emitted?'-emitted':''}.json`,JSON.stringify(report,null,2));console.log({uniqueBindings:bindings.size,densityFailures:densityFailures.length});
}finally{await browser.close();await server.close();}
