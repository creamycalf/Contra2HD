import fs from 'node:fs';import {createServer} from 'vite';import {pathToFileURL} from 'node:url';
process.env.TEMP=fs.realpathSync('assets/candidates/actors-b/.browser-temp');process.env.TMP=process.env.TEMP;
const {chromium}=await import(pathToFileURL('C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs').href);
const root='assets/candidates/repair-d';fs.mkdirSync(root,{recursive:true});
const frames=fs.readFileSync('output/controller-validation/coop-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(s=>s.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const targets=[150,200,260,305,350,400,480,600,865,1249,1800,2434,3434,6000,9500,12000,12120,21345,21600,21900,22500,23752,24168,24432,24848,25573,25885,26400,27778,28194,28818,29205,30000,31000,32000,32785];
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5260,strictPort:true,hmr:false,watch:{ignored:['**/assets/candidates/**','**/output/**','**/dist/**']}}});let browser;const results=[],errors=[];
try{await server.listen();browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--js-flags=--max-old-space-size=8192']});const page=await browser.newPage({viewport:{width:640,height:600}});page.on('pageerror',e=>errors.push(String(e).slice(0,350)));await page.route('**/src/main.ts',r=>r.fulfill({contentType:'application/javascript',body:''}));await page.goto('http://127.0.0.1:5260');
const initial=await page.evaluate(async()=>{const{NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');document.body.innerHTML='<canvas width="640" height="600"></canvas>';document.body.style.margin='0';const canvas=document.querySelector('canvas'),core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);const defaultOff=!renderer.artPreviewEnabled;await renderer.prepareTrialBosses();renderer.artPreviewEnabled=true;const p=renderer.previewForStage(1);p.enabled=true;await p.ensureReady();p.occlusionEnabled=true;p.enemyLightingEnabled=true;const p3=renderer.previewForStage(3);p3.enabled=true;await p3.ensureReady();p.animationEnabled=p3.animationEnabled=true;window.lab={core,renderer,canvas,frame:0};return{defaultOff,nightLighting:p.nightLighting,atlasTiles:p.atlas.length,screens:p.pieces.length,waterMasks:p.waterMasks.size};});

const audit=await page.evaluate(({frames})=>{
 const l=window.lab,c=l.canvas.getContext('2d'),p=l.renderer.previewForStage(3),log=[],draw=c.drawImage.bind(c);
 let boots=[];
 c.drawImage=(im,...args)=>{if(args.length===8)for(const a of l.core.presentation.replaced){if(a.kind!=='player')continue;const art=l.renderer.selected.get(a);if(art&&(im===art.image||im===art.readableImage)){const m=c.getTransform();boots[a.slot]=(m.f+m.d*(args[5]+args[7]))/2.5;}}draw(im,...args)};
 for(let f=0;f<35964;f++){
 const pad=f>=35755?(f<35794?[64,64]:[0,0]):frames[f];l.core.nativeBackground.enabled=l.core.nativeScene.scene?.stage===2&&l.core.nativeScene.ram[0x63]>=13;
 for(let i=1;i<=2;i++)for(let b=0;b<8;b++)l.core.nes[pad[i-1]&(1<<b)?'buttonDown':'buttonUp'](i,b);
 l.core.stepFrame();const s=l.core.nativeScene.scene;
 if(!s||s.gameRoutine!==4||s.levelRoutine!==3)continue;if(s.stage===3)break;
 if(s.stage!==2||s.camera.screenX*256+s.camera.x<3700||s.camera.screenY)continue;
 boots=[];l.renderer.render(false);
 const {x,y}=p.camera;
 for(const a of s.players){
 if(a.surface!==2||l.core.nativeScene.ram[0xae+a.slot]||boots[a.slot]==null)continue;
 const wx=x+a.x;if(wx<3968||wx>=4840)continue;
 const k=p.quakePieces.find(v=>v.x<=wx&&wx<v.x+v.width),st=k&&p.confirmedQuake.get(k.id);
 log.push([f+1,a.slot,wx,k?.width,st?.top??160,Math.round(boots[a.slot]+y-(st?.top??160)-8),a.code]);
 }
 }
 return log;
},{frames});
console.log(audit.length,errors);fs.writeFileSync(root+'/slab.json',JSON.stringify(audit));
}finally{if(browser)await browser.close();await server.close()}
