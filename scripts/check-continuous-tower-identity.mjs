import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';

const mode=process.argv[3]||'solo';assert(['solo','coop'].includes(mode));
const manifestPath=process.argv.find(v=>v.startsWith('--manifest='))?.slice(11)||'output/production-7/continuous/candidate.json',expectedCount=Number(process.argv.find(v=>v.startsWith('--count='))?.slice(8)||3);
const targets=process.argv.find(v=>v.startsWith('--frames='))?.slice(9).split(',').map(Number)||JSON.parse(fs.readFileSync('output/production-7/widescreen/native-bounds-audit.json')).results.find(r=>r.mode===mode).towerFrames;
const regionId=process.argv.find(v=>v.startsWith('--region='))?.slice(9);
const root=process.argv.find(v=>v.startsWith('--output='))?.slice(9)||`output/production-7/continuous/identity-${mode}`;
fs.mkdirSync(root,{recursive:true});
const pads=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).slice(0,Math.max(...targets)).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();
let browser;
try{
 const {chromium}=await import(pathToFileURL(process.argv[2]).href);
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/hdpack/scenes/world/manifest.json',r=>r.fulfill({contentType:'application/json',body:fs.readFileSync(manifestPath,'utf8')}));
 await page.goto('http://127.0.0.1:5189');
 await page.evaluate(async ({expectedCount,regionId})=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=240;
  const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);
  renderer.worldScenes.regions=renderer.worldScenes.regions.filter(r=>regionId?r.id===regionId:r.id.endsWith('-v5'));
  if(renderer.worldScenes.regions.length!==expectedCount)throw Error('Unexpected continuous material count');
  window.lab={core,renderer,canvas,frame:0};
 },{expectedCount,regionId});
 const results=[];
 for(const target of targets){
  const result=await page.evaluate(({pads,target})=>{
   const {core,renderer,canvas}=window.lab,l=window.lab;
   while(l.frame<target){core.nativeBackground.enabled=l.frame>=target-2;const pad=pads[l.frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();l.frame++;}
   const before=JSON.stringify(core.nes.toJSON()),ctx=canvas.getContext('2d'),raw=ctx.createImageData(256,240);new Uint32Array(raw.data.buffer).set(core.presentation.pixels);
   const render=()=>{ctx.putImageData(raw,0,0);renderer.worldScenes.render(ctx,core,renderer.depth,256,240);return ctx.getImageData(0,0,256,240).data;};
   const positive=render(),positive2=render();let changed=0,unstable=0,spriteDamage=0,borderDamage=0,nonemptyReplaced=0;
   for(let i=0;i<61440;i++){
    if(positive.slice(i*4,i*4+4).some((v,c)=>v!==positive2[i*4+c]))unstable++;
    if(!positive.slice(i*4,i*4+3).some((v,c)=>v!==raw.data[i*4+c]))continue;
    changed++;if(core.presentation.spriteVisible[i])spriteDamage++;if(!core.presentation.backgroundEmpty[i])nonemptyReplaced++;
    const x=i%256,y=Math.floor(i/256);if(x<8||x>=248||y<8||y>=232)borderDamage++;
   }
   const regions=renderer.worldScenes.regions,regionHits=[];
   for(const region of regions){renderer.worldScenes.regions=[region];const actual=render();let count=0;for(let i=0;i<61440;i++)if(actual.slice(i*4,i*4+3).some((v,c)=>v!==raw.data[i*4+c]))count++;regionHits.push({id:region.id,changed:count});}
   renderer.worldScenes.regions=regions;
   const rows=core.nativeBackground.rows,tiles=core.nativeBackground.tiles,negatives=[];
   for(const kind of ['CHR-index','CHR-pattern','palette-slot','palette-colors']){
    const backupRows=rows.map(r=>r?{indices:r.indices,paletteSlots:r.paletteSlots,palettes:r.palettes}:null),backupTiles=tiles.map(t=>t?.signature);
    for(const row of rows)if(row){if(kind==='CHR-index')row.indices=row.indices.map(()=>-1);if(kind==='palette-slot')row.paletteSlots=row.paletteSlots.map(()=>-1);if(kind==='palette-colors')row.palettes=row.palettes.map(p=>p.map(()=>255));}
    if(kind==='CHR-pattern')for(const tile of tiles)if(tile)tile.signature='9'.repeat(tile.signature.length);
    const actual=render();let damage=0;for(let i=0;i<actual.length;i++)if(actual[i]!==raw.data[i])damage++;
    negatives.push({kind,changedBytes:damage,rejectedSources:renderer.worldScenes.rejectedSources.length});
    rows.forEach((r,i)=>{if(r)Object.assign(r,backupRows[i]);});tiles.forEach((t,i)=>{if(t)t.signature=backupTiles[i];});
   }
   return{frame:target,changed,unstable,spriteDamage,borderDamage,nonemptyReplaced,regionHits,negatives,readOnly:before===JSON.stringify(core.nes.toJSON())};
  },{pads,target});
  results.push(result);console.log(result);
 }
 const passed=errors.length===0&&results.every(r=>r.changed>0&&r.unstable===0&&r.spriteDamage===0&&r.borderDamage===0&&r.readOnly&&r.regionHits.every(h=>h.changed>0)&&r.negatives.every(n=>n.changedBytes===0));
 fs.writeFileSync(`${root}/verification.json`,JSON.stringify({mode,manifestPath,expectedCount,status:passed?'PASS':'FAIL',scope:'Continuous static scene material regions isolated, including exact authorized native decoration sources; not the backgroundEmpty-only restoration path. Independent original power-on replay at three in-view frames. Each region must have positive hits; wrong CHR index/pattern and palette slot/colors must change zero bytes. Not complete art/campaign/production acceptance.',results,errors},null,2));
 assert(passed);
}finally{await browser?.close();await server.close();}
