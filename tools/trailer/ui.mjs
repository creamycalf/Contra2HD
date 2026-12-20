// node tools/trailer/ui.mjs <outDir> : real front end of the phone build, clicked through, as 1920x1080 stills with element boxes.
import fs from 'node:fs';import {createRequire} from 'node:module';
const {chromium}=createRequire('C:/Users/lxx/.codex/tmp/contrahd-check/package.json')('playwright');const O=process.argv[2];fs.mkdirSync(O,{recursive:true});
const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{const W=892,H=502,D=1920/W,p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:D,hasTouch:true,isMobile:true});p.setDefaultTimeout(60000);p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/*',async r=>{let f='output/mobile/assets'+decodeURIComponent(new URL(r.request().url()).pathname);if(!fs.existsSync(f))f+='.webp';if(!fs.existsSync(f))return r.fulfill({status:404});await r.fulfill({path:f})});
await p.goto('https://game.invalid/index.html?mobile=1');await p.waitForFunction(()=>document.querySelector('#loading').hidden);await p.waitForTimeout(600);const box={};
const shot=async(n,sel=[])=>{await p.waitForTimeout(350);await p.screenshot({path:`${O}/${n}.png`});box[n]={};for(const q of sel)box[n][q]=await p.evaluate(([q,D])=>{const r=document.querySelector(q)?.getBoundingClientRect();return r&&[r.x*D,r.y*D,r.width*D,r.height*D]},[q,D])};
await shot('title',['#story','#challenge','#open-options']);
await p.tap('#story');await shot('story',['#btn-start-game','#btn-start-2p','#stage-choice','#route-note']);
await p.tap('#stage-choice');await shot('picker',Array.from({length:8},(_,i)=>`#cards button:nth-child(${i+1})`));
await p.tap('#cards button:nth-child(5)');await shot('story5',['#btn-start-game','#stage-choice']);
await p.tap('#btn-start-game');await p.waitForTimeout(700);await shot('fighters',['.fighter.bill','.fighter.lance']);
await p.tap('#cancel-fighter');await p.tap('#back-title');await p.tap('#challenge');await shot('challenge',['#btn-start-game','#route-note']);await p.tap('#back-title');
await p.tap('#open-options');await p.evaluate(()=>document.querySelector('#lives').scrollIntoView({block:'center'}));await shot('set0',['#lives','#spread']);
await p.selectOption('#lives','30');await shot('set1',['#lives','#spread']);await p.tap('#close-options');await p.tap('#story');await shot('story30',['#route-note']);
await p.tap('#stage-choice');await p.tap('#cards button:nth-child(5)');await p.tap('#btn-start-game');await p.tap('.fighter.bill');await p.waitForFunction(()=>document.querySelector('#loading').hidden&&document.getElementById('start-overlay').classList.contains('hidden'));await p.waitForTimeout(1500);await shot('play',['#stick','.a-btn','.b-btn','#btn-pause']);
// The controls alone, to lay over recorded play.
await p.evaluate(()=>{document.querySelector('#game-canvas').style.visibility='hidden';for(const e of [document.documentElement,document.body,...document.querySelectorAll('#app,.stage-wrapper,.viewport-frame')])e.style.background='transparent'});await p.waitForTimeout(200);await p.screenshot({path:O+'/pad.png',omitBackground:true});
fs.writeFileSync(O+'/box.json',JSON.stringify(box,null,1));console.log(JSON.stringify(box));
}finally{await b.close()}
