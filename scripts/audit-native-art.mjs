import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),stage=Number(process.argv[3]||8),out=`output/art-audit-stage-${stage}`;fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5176');
 const result=await page.evaluate(async({stage,state})=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts'),{resolveNativeSceneFragments}=await import('/src/render/NativeSceneFragments.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.muted=true;core.nativeScene.verified=true;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=960;document.body.replaceChildren(canvas);const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;
  core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();core.nativeBackground.reset();
  for(let i=0;i<240;i++){if(i===0)core.buttonDown(1,'RIGHT');if(i===180)core.buttonUp(1,'RIGHT');if(i%90===0)core.buttonDown(1,'A');if(i%90===12)core.buttonUp(1,'A');core.stepFrame();}renderer.render();
  const pack=renderer.scenes.stages.get(stage),fragments=resolveNativeSceneFragments(core.nativeBackground,pack.sources);
  const unmatched=[...core.nativeScene.scene.players,...core.nativeScene.scene.enemies,...core.nativeScene.scene.projectiles].filter(a=>a.visible&&!core.presentation.replaced.some(r=>r.kind===a.kind&&r.slot===a.slot));
  const background=core.nativeBackground;
  return{unmatched:unmatched.map(a=>({...a,artAvailable:!!renderer.findArt(a)})),fragments:fragments.map(f=>({...f,arts:f.candidates.map(c=>({id:c.id,art:pack.art.get(c.id)?.image.src,identity:pack.art.get(c.id)?.identity}))})),background:{rows:background.rows,tiles:background.tiles}};
 },{stage,state:JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`))});
 fs.writeFileSync(`${out}/audit.json`,JSON.stringify(result));await page.screenshot({path:`${out}/frame.png`});console.log(JSON.stringify({unmatched:result.unmatched,fragments:result.fragments.length}));
}finally{await browser.close();}
