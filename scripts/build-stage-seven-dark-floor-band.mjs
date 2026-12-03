import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {renderNativeBoss,cropNativeBoss} from './lib/boss-reference.mjs';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{const page=await browser.newPage();await page.goto('http://127.0.0.1:5176');const capture=await page.evaluate(async state=>{
 const {NesCore}=await import('/src/emu/NesCore.ts');const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.nativeBackground.enabled=true;core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();core.nativeBackground.reset();core.stepFrame();return {background:{rows:core.nativeBackground.rows,tiles:core.nativeBackground.tiles}};
},JSON.parse(fs.readFileSync('output/production-3-solo-visual/stage-7-frame-78300.state.json')));
const band=cropNativeBoss(capture,0,224,32,1);fs.writeFileSync('output/boss-references/stage-7/floor-band-dark.json',JSON.stringify(band,null,2));renderNativeBoss('output/boss-references/stage-7/floor-band-dark.png',band,6);console.log({columns:band.columns,rows:band.rows});
}finally{await browser.close();}
