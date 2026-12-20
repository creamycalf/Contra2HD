import fs from 'node:fs';
import {chromium} from 'file:///C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
const p=await browser.newPage({viewport:{width:820,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});
p.on('pageerror',e=>console.log('error',e.message));
await p.route('**/*',async r=>{
 let f='output/mobile/assets'+decodeURIComponent(new URL(r.request().url()).pathname);
 if(!fs.existsSync(f))f+='.webp';
 if(!fs.existsSync(f)){console.log('missing',f);return r.fulfill({status:404})}
 await r.fulfill({path:f})
});
await p.goto('https://game.invalid/index.html?mobile=1');
p.setDefaultTimeout(60000);
await p.waitForFunction(()=>document.querySelector('#loading').hidden);
await p.screenshot({path:'output/mobile/title.jpg'});
for(let n of [1,2,3,4,5,6,7,8]){
 await p.tap('#story');await p.tap('#stage-choice');await p.tap('#cards button:nth-child('+n+')');await p.tap('#btn-start-game');await p.tap('.fighter.'+(n%2?'bill':'lance'));
 await p.waitForFunction(()=>document.querySelector('#loading').hidden);
 await p.waitForTimeout(600);
 const d=await p.locator('#stick').boundingBox(),j=await p.locator('.a-btn').boundingBox(),s=await p.locator('.b-btn').boundingBox();
 const c=await p.context().newCDPSession(p);
 const touchPoints=[{x:d.x+d.width*.87,y:d.y+d.height*.13,id:1},{x:s.x+20,y:s.y+20,id:2},{x:j.x+20,y:j.y+20,id:3}];
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
 await p.waitForTimeout(300);
 const status=await p.evaluate(()=>[document.querySelector('#game-canvas').dataset.stage,document.querySelector('#game-canvas').dataset.newArt,[...document.querySelectorAll('.t-btn.pressed,.stick .on')].map(el=>el.dataset.key||el.dataset.dir).sort().join()]);
 console.log(n,status);
 if(status[0]!=n||status[1]!=='true'||status[2]!=='A,B,RIGHT,UP')throw Error('input or stage');
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
 await p.screenshot({path:'output/mobile/game'+n+'.jpg'});
 await p.tap('#btn-pause');await p.tap('#sheet-home');
}
}finally{await browser.close()}
