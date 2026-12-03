import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {importTs} from './lib/import-ts.mjs';
const root='output/production-6/combat-readability';fs.mkdirSync(root,{recursive:true});
const {lightCombatPixels}=await importTs('src/render/NativeCombatLighting.ts');
const colors=new Uint8ClampedArray(256*4);for(let i=0;i<256;i++)colors.set([i,i,i,i],i*4);const original=colors.slice();lightCombatPixels(colors);
for(let i=0;i<256;i++){assert.equal(colors[i*4+3],original[i*4+3]);assert(colors[i*4]>=i);if(i)assert(colors[i*4]>=colors[(i-1)*4]);}assert.equal(colors[1020],255);
const {chromium}=await import(pathToFileURL(process.argv[2]).href),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const results=[];
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5177');await page.evaluate(async()=>{const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=960;const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);window.lab={core,renderer,canvas};});
 for(let stage=1;stage<=8;stage++){
  const state=JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`));
  const result=await page.evaluate(({state,stage})=>{const {core,renderer:r,canvas}=window.lab;core.nes.fromJSON(state);core.nativeScene.reset();core.nativeBackground.reset();core.presentation.reset();r.fade.active=false;for(let i=0;i<120;i++){core.nativeBackground.enabled=true;core.stepFrame();}const before=JSON.stringify(core.nes.toJSON());r.combatReadability=false;r.render();r.render();const old=canvas.toDataURL(),ctx=canvas.getContext('2d'),a=ctx.getImageData(0,0,1024,960).data;r.combatReadability=true;r.render();const revised=canvas.toDataURL(),b=ctx.getImageData(0,0,1024,960).data;let changed=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])changed++;r.render();return{stage,actualStage:core.nativeScene.scene.stage+1,readOnly:before===JSON.stringify(core.nes.toJSON()),stable:revised===canvas.toDataURL(),changed,replaced:r.replacedCount,old,revised};},{state,stage});
  for(const key of ['old','revised']){fs.writeFileSync(`${root}/stage-${stage}-${key}.png`,Buffer.from(result[key].split(',')[1],'base64'));delete result[key];}results.push(result);console.log(result);assert(result.readOnly&&result.stable&&result.stage===result.actualStage);assert(result.changed>0);
 }
 const records=JSON.parse(fs.readFileSync('output/production-3-coop-visual/report.json')).samples;
 const pads=fs.readFileSync('output/controller-validation/coop-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
 const laserChecks=[];
 for(let code=21;code<=24;code++){
  const record=records.find(s=>s.scene?.projectiles?.some(a=>a.code===code));assert(record);
  const state=JSON.parse(fs.readFileSync(`output/production-3-coop-visual/${record.name}.state.json`));
  const result=await page.evaluate(({state,pad,code})=>{const {core,renderer:r,canvas}=window.lab;core.nes.fromJSON(state);core.nativeScene.reset();core.nativeBackground.reset();core.presentation.reset();for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.nativeBackground.enabled=true;core.stepFrame();const before=JSON.stringify(core.nes.toJSON());r.combatReadability=false;r.render();r.render();const old=canvas.toDataURL();r.combatReadability=true;r.render();const revised=canvas.toDataURL();r.render();const bound=core.presentation.replaced.filter(a=>a.kind==='projectile'&&a.code===code&&r.findArt(a)?.laserImage).length;return{code,bound,readOnly:before===JSON.stringify(core.nes.toJSON()),stable:revised===canvas.toDataURL(),changed:old!==revised,old,revised};},{state,pad:pads[record.frame],code});
  for(const key of ['old','revised']){fs.writeFileSync(`${root}/laser-${code}-${key}.png`,Buffer.from(result[key].split(',')[1],'base64'));delete result[key];}laserChecks.push({...result,source:record.name});console.log(result);assert(result.bound>0&&result.readOnly&&result.stable&&result.changed);
 }
 fs.writeFileSync(`${root}/laser-report.json`,JSON.stringify({scope:'Four recorded co-op projectile states with next original input, diagnostic continuation only.',results:laserChecks},null,2));
 const laser=await page.evaluate(async()=>{const {createLaserArt}=await import('/src/render/NativeLaserArt.ts');const c=document.createElement('canvas');c.width=600;c.height=250;const ctx=c.getContext('2d');ctx.fillStyle='#172735';ctx.fillRect(0,0,600,250);for(let code=21;code<=24;code++){ctx.drawImage(createLaserArt(code),30+(code-21)*145,25,64,code===22?64:128);ctx.fillStyle='white';ctx.fillText(String(code),30+(code-21)*145,200);}return c.toDataURL();});fs.writeFileSync(`${root}/laser-directions.png`,Buffer.from(laser.split(',')[1],'base64'));
 fs.writeFileSync(`${root}/report.json`,JSON.stringify({scope:'Eight diagnostic snapshot continuations, 120 native frames each; not power-on completion or all animation acceptance. Before/after uses identical emulator state with runtime comparison switch.',alphaPreserved:true,monotonicCurve:true,results},null,2));
}finally{await browser.close();}
