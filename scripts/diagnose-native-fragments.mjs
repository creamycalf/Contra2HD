import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),stage=Number(process.argv[3]),frame=Number(process.argv[4]),mode=process.argv[5]||'coop',browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{const page=await browser.newPage();await page.goto('http://127.0.0.1:5176');
 const result=await page.evaluate(async({state,stage})=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts'),{resolveNativeSceneFragments:resolve}=await import('/src/render/NativeSceneFragments.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;const canvas=document.createElement('canvas');canvas.width=256;canvas.height=240;const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();core.nativeBackground.reset();core.stepFrame();renderer.render();
  const b=core.nativeBackground,p=renderer.scenes.stages.get(stage),fragments=resolve(b,p.sources,true);
  return{fragments:fragments.map(f=>({...f,candidates:f.candidates.map(c=>({...c,image:p.art.get(c.id)?.image.src,identity:p.art.get(c.id)?.identity}))})),canonical:renderer.scenes.fragments.filter(d=>d.stage===stage).map(d=>({id:d.art.identity,signatures:d.signatures,palettes:d.palettes})),background:{rows:b.rows,tiles:b.tiles},mask:Array.from(renderer.scenes.maskPixels.data.filter((v,i)=>i%4===3))};
 },{stage,state:JSON.parse(fs.readFileSync(`output/production-3-${mode}-visual/stage-${stage}-frame-${frame}.state.json`))});
 fs.writeFileSync(`output/production-3-residual-audit/stage-${stage}/diagnosis-${mode==='solo'?'solo-':''}${frame}.json`,JSON.stringify(result));
 console.log(result.fragments.filter(f=>f.y>=180).map(f=>({x:f.x,y:f.y,sy:f.sy,h:f.height,choices:f.candidates.map(c=>[c.id,c.sourceY,!!c.image])})));
}finally{await browser.close();}
