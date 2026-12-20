// node scripts/smoke-pc.mjs v1.0.0 : real packaged exe, window parked off screen without focus, throwaway profile; every stage twice.
import path from 'node:path';
const {_electron}=await import('file:///C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs');
import fs from 'node:fs';
if(!fs.readFileSync(path.resolve('output/releases/SuperC-HD-PC-'+process.argv[2]+'/resources/app/main.cjs'),'utf8').includes('--hidden-game-test'))throw Error('This build lacks hidden test support');
fs.mkdirSync('output/package-smoke',{recursive:true});
const app=await _electron.launch({executablePath:path.resolve('output/releases/SuperC-HD-PC-'+process.argv[2]+'/SuperC-HD.exe'),args:['--hidden-game-test','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--user-data-dir='+path.resolve('output/package-smoke/profile-'+process.argv[2]), '--no-first-run'],timeout:20000});
await app.evaluate(({app,BrowserWindow})=>{global.ev=[];app.on('render-process-gone',(e,w,d)=>global.ev.push(['render',d]));app.on('child-process-gone',(e,d)=>global.ev.push(['child',d]));const w=BrowserWindow.getAllWindows()[0];w.setSkipTaskbar(true);w.setFocusable(false);w.setPosition(-6000,200);w.showInactive();w.setPosition(-6000,200)});
try{
 const p=await app.firstWindow();p.setDefaultTimeout(90000);await p.waitForFunction(()=>document.getElementById("loading").hidden,null,{polling:100});
 p.on('pageerror',e=>console.log(String(e).slice(0,160)));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,130))});
 p.on('requestfailed',r=>console.log('FAILED',r.url()));p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});
 console.log('menu ms',Math.round(performance.now()));console.log(p.url());
 for(let i=1;i<=16;i++){
 const n=(i-1)%8+1,solo=!!(n%2)===(i<=8);
 await p.evaluate(v=>{const el=document.querySelector('#display-aspect');el.value=v;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'))},i<=8?'fill':'native');
 await p.click('#story');await p.click('#stage-choice');
 
 await p.click('#cards button:nth-child('+n+')');
 await p.click(solo?'#btn-start-game':'#btn-start-2p');if(solo&&await p.locator('.fighter').count())await p.click(n===1||n===5?'.fighter.lance':'.fighter.bill');
 await p.waitForFunction(()=>document.querySelector('#loading').hidden);
 const state=()=>p.evaluate(()=>{const a=document.querySelector('canvas#game-canvas').dataset;return [a.stage,a.players,a.frame,a.p1Lives,document.querySelector('#start-overlay').className]});
 const a=await state();
 if(a[0]!=n||a[1]!=(solo?1:2)||a[3]!=3||!a[4].includes('hidden'))throw Error(String(a));
 if(i<=8)fs.writeFileSync("output/package-smoke/stage-"+n+".jpg",Buffer.from(await p.evaluate(()=>document.getElementById("game-canvas").toDataURL("image/jpeg").split(",")[1]),"base64"));
 console.log(n,a,await app.evaluate(({app})=>app.getAppMetrics().filter(m=>['GPU','Tab'].includes(m.type)).map(m=>Math.round(m.memory.workingSetSize/1024)).join()));
 console.log(await p.evaluate(()=>new Promise(r=>{let t=performance.now(),i=0;function f(){i++;if(performance.now()-t>=1400)r(i*1000/(performance.now()-t));else requestAnimationFrame(f)}f()})),await state());
 if(!(await state())[4].includes('hidden'))throw Error('home');
 await p.locator('#game-home').click();
 await p.waitForFunction(()=>!document.querySelector('#start-overlay').classList.contains('hidden'),null,{polling:100});
 }
}catch(e){console.log('FAIL',String(e).slice(0,200))}finally{console.log(JSON.stringify(await app.evaluate(({app})=>[global.ev,app.getAppMetrics().map(m=>[m.type,Math.round(m.memory.workingSetSize/1024)])])));await app.close()}
