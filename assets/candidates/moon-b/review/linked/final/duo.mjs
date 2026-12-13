import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL('C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs').href);
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const root='assets/candidates/moon-b/review/linked/final',errors=[],results=[];
try{
 const page=await browser.newPage({viewport:{width:1680,height:1050},reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('response',r=>{if(r.status()>=400&& !r.url().includes('favicon'))errors.push(r.url())});
 await page.goto('http://127.0.0.1:5217',{waitUntil:'domcontentloaded',timeout:90000});
 const data=()=>page.locator('#game-canvas').evaluate(c=>({...c.dataset}));
 const toggle=page.locator('#btn-art-ambient');
 await page.waitForFunction(()=>!document.querySelector('#btn-start-2p').disabled,null,{timeout:60000});
 await page.selectOption('#display-aspect','16:10');
 for(const stage of [1,3]){
  await page.selectOption('#trial-stage',String(stage));
  await page.click(stage===1?'#btn-start-2p':'#btn-stage-enter');
  await page.waitForFunction(stage=>{const d=document.querySelector('#game-canvas').dataset;return +d.stage===stage&&d.newArt==='true'&&+d.p1State===(stage===1?6:2)},stage,{timeout:30000});
  const entrance=await data();
  await page.waitForFunction(()=>document.querySelector('#game-canvas').dataset.p1State==='2');
  await page.click('#btn-art-ambient');if(await toggle.getAttribute('aria-pressed')!=='false')throw Error('off');
  await page.click('#btn-art-ambient');if(await toggle.getAttribute('aria-pressed')!=='true')throw Error('on');
  const before=await data();
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(x=>{const d=document.querySelector('#game-canvas').dataset;return +d.cameraX+(+d.p1X)>x+8},+before.p1X+(+before.cameraX),{timeout:5000});
  await page.keyboard.up('ArrowRight');
  const after=await data();
  if(+before.p1Lives!==99||+before.p2Lives!==99||+before.players!==2)throw Error('Unexpected lives '+JSON.stringify(before));
  await page.screenshot({path:root+'/duo-'+stage+'.png'});
  results.push({stage,entrance,before,after});
 }
 console.log(JSON.stringify({results,errors}));fs.writeFileSync(root+'/duo.json',JSON.stringify({results,errors},null,2));
 if(errors.length)throw Error('load errors');
}finally{await browser.close()}
