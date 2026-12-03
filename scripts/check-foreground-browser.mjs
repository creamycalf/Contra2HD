import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
const page=await browser.newPage({viewport:{width:1100,height:1000}});
const errors=[];page.on('pageerror', e=>errors.push(e.message));
await page.goto('http://127.0.0.1:5176/scripts/foreground-smoke.html');
await page.waitForFunction(()=>document.querySelector('#result').textContent!=='RUNNING',{},{timeout:30000});
const result=await page.locator('#result').textContent();
await page.screenshot({path:'output/art-direction/stage1-foreground-integration.png'});
fs.writeFileSync('output/art-direction/foreground-verification.json',JSON.stringify({result,errors},null,2));
console.log(result);if(!result.startsWith('PASS')||errors.length)throw Error(JSON.stringify(errors));
await page.goto('http://127.0.0.1:5176/');
await page.locator('#btn-start-game').click();await page.waitForTimeout(1000);
if(errors.length)throw Error(errors.join('\n'));
console.log('Main entry starts without page errors');
}finally{await browser.close();}

