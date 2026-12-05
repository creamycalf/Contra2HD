import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const [pw,out='output/stage-1-batch-review']=process.argv.slice(2);
fs.mkdirSync(out,{recursive:true});
const {chromium}=await import(pathToFileURL(pw).href);
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});await server.listen();let browser;
try{
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const samples=[],missing=[];
 for(const mode of ['solo','coop']){
  const pads=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
  const page=await browser.newPage();await page.goto('http://127.0.0.1:5189/?alignment=v2&slope=v2&refine=v2');
  await page.evaluate(async({pads,mode})=>{
   const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');
   const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
   const canvas=document.createElement('canvas');canvas.width=1152;canvas.height=1080;const r=new NativeHdRenderer(canvas,core);await r.assetsReady;await r.worldScenes.load(core,true);
   const targets=mode==='solo'?[{id:'entry-seam-304-grounded',min:450,max:800,worldX:304,grounded:true},{id:'entry-seam-784-grounded',min:950,max:1250,worldX:784,grounded:true},{id:'slope-boundary',min:2450,max:2800,cameraMin:1850,cameraMax:2090}]:[{id:'fixed-enemy-intact',min:1800,max:4800,state:'intact'},{id:'fixed-enemy-destroyed',min:1800,max:5500,state:'destroyed'},{id:'rear-groove-boundary',min:2500,max:6000,cameraMin:2880,cameraMax:3100}];
   window.reviewLab={core,r,canvas,pads,frame:0,targets,mode,pending:null,done:[]};
  },{pads,mode});
  for(let count=0;count<3;count++){
   const result=await page.evaluate(()=>{
    const l=window.reviewLab,{core,r,canvas,pads}=l;
    const snapshot=(target,matched)=>{
     const ram=core.getRam(),cx=ram[0x63]*256+ram[0xfd],cy=ram[0x82]*240+ram[0xfc],scene=core.nativeScene.scene;
     const images={};for(const on of [false,true]){r.worldScenes.alignmentEnabled=on;r.worldScenes.slopePreviewEnabled=on;r.worldScenes.refinement.enabled=on;r.render();images[on?'on':'off']=canvas.toDataURL();}
     return {images,mode:l.mode,frame:l.frame,target:target.id,conditionMatched:matched,stage:ram[0x50]+1,camera:{x:cx,y:cy},players:scene.players.filter(p=>p.visible&&p.state>0).map(p=>({slot:p.slot,code:p.code,x:p.x+cx,y:p.y+cy,jumpStatus:ram[0xae+p.slot],surface:p.surface})),fixedEnemies:scene.enemies.filter(e=>e.type===0x20&&e.state>0).map(e=>({slot:e.slot,state:e.state,x:e.x+cx,y:e.y+cy})),refinementDraws:r.worldScenes.refinement.drawn};
    };
    while(l.frame<6000&&l.done.length<3){
     const target=l.targets.find(t=>!l.done.includes(t.id));if(!target)return null;
     core.nativeBackground.enabled=!!l.pending;
     const pad=pads[l.frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();l.frame++;
     const ram=core.getRam(),scene=core.nativeScene.scene;if(ram[0x50]!==0&&l.frame>500)return null;
     if(l.pending){if(--l.pending.frames<=0){const pending=l.pending;l.pending=null;l.done.push(pending.target.id);return snapshot(pending.target,pending.matched);}continue;}
     if(l.frame<target.min||ram[0x18]!==4||ram[0x38]!==3)continue;
     const cx=ram[0x63]*256+ram[0xfd],players=scene.players.filter(p=>p.visible&&p.state>0),guns=scene.enemies.filter(e=>e.type===0x20&&e.state>0&&e.x>=8&&e.x<248&&e.y>=8&&e.y<232);
     let matched=target.worldX!==undefined?players.some(p=>Math.abs(cx+p.x-target.worldX)<=64&&(!target.grounded||ram[0xae+p.slot]===0)):target.state?guns.some(e=>target.state==='intact'?e.state===4:e.state>=8):cx>=target.cameraMin&&cx<=target.cameraMax;
     if(matched||l.frame>=target.max)l.pending={target,matched,frames:2};
    }return null;
   });
   if(!result)break;
   for(const [key,url]of Object.entries(result.images))fs.writeFileSync(`${out}/${mode}-${result.frame}-${key}.png`,Buffer.from(url.split(',')[1],'base64'));
   delete result.images;samples.push(result);console.log(result.mode,result.frame,result.target,result.conditionMatched,result.players);
  }
  missing.push(...await page.evaluate(()=>window.reviewLab.targets.filter(t=>!window.reviewLab.done.includes(t.id)).map(t=>({mode:window.reviewLab.mode,target:t.id}))));await page.close();
 }
 fs.writeFileSync(`${out}/samples.json`,JSON.stringify({status:'候选',scope:'Six artwork samples selected at seams/grounded-player positions and native fixed-enemy states, with two observer lead frames. Original controller playback stops after samples/capped windows; no terminal, parity, stability or campaign validation. Unmatched conditions recorded explicitly.',samples,missing},null,2));
}finally{if(browser)await browser.close();await server.close();}
