import fs from 'node:fs';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),base=process.argv[3]||'http://127.0.0.1:5176';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const report=[];fs.mkdirSync('output/native-reference',{recursive:true});
try{for(const players of [1,2]){
 const page=await browser.newPage({viewport:{width:1440,height:1080}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.locator('#btn-start-game').waitFor();await page.waitForFunction(()=>!document.querySelector('#btn-start-game').disabled);
 await page.locator(players===1?'#btn-start-game':'#btn-start-2p').click();await page.waitForFunction(()=>document.querySelector('#start-overlay').classList.contains('hidden'),{},{timeout:60000});
 const data=()=>page.locator('#game-canvas').evaluate(e=>({...e.dataset}));
 const frames=async n=>{const start=Number((await data()).frame);await page.waitForFunction(target=>Number(document.querySelector('#game-canvas').dataset.frame)>=target,start+n);};
 await frames(2);assert.equal(Number((await data()).players),players,JSON.stringify(await data()));
 await page.waitForFunction(()=>document.querySelector('#game-canvas').dataset.p1Jump==='0'&&document.querySelector('#game-canvas').dataset.p1State==='2');await frames(6);
 // The original intro temporarily uses invisible sprite code 1. Assert art
 // after the real landing, when both original players are actually displayed.
 await page.waitForFunction(count=>Number(document.querySelector('#game-canvas').dataset.replaced)>=count,players);
 assert.equal(Number((await data()).replaced),players,JSON.stringify(await data()));
  const initialX=Number((await data()).p1X);await page.keyboard.down('ArrowLeft');await frames(10);await page.keyboard.up('ArrowLeft');assert(Number((await data()).p1X)<initialX);
 await page.keyboard.down('ArrowDown');await frames(3);assert([22,23].includes(Number((await data()).p1Code)),JSON.stringify(await data()));await page.keyboard.up('ArrowDown');
 await page.keyboard.down('KeyK');await frames(10);await page.keyboard.up('KeyK');assert([26,27,28,29].includes(Number((await data()).p1Code)));await frames(60);
 await page.keyboard.down('ArrowUp');await page.keyboard.down('KeyJ');await frames(3);assert([24,25].includes(Number((await data()).p1Code)));await page.keyboard.up('ArrowUp');await page.keyboard.up('KeyJ');
 await page.locator('#btn-pause').click();const paused=(await data()).frame;await page.waitForTimeout(150);assert.equal((await data()).frame,paused);
 await page.screenshot({path:`output/native-reference/game-${players}p.png`,fullPage:true});
 await page.locator('[data-mode="classic"]').click();await page.locator('[data-mode="hd"]').click();
 await page.locator('#btn-reset').click();await page.waitForFunction(()=>!document.querySelector('#btn-start-game').disabled&&Number(document.querySelector('#game-canvas').dataset.frame)<1400,{},{timeout:60000});
 assert.deepEqual(errors,[]);report.push({players,status:'PASS',checks:['native menu boot','HD actors present','left movement','prone','native jump frames','up shooting','pause','mode switch','reset','no browser errors']});await page.close();
}fs.writeFileSync('output/native-reference/game-browser-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}finally{await browser.close();}
