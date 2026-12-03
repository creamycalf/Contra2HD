import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),root=process.argv[4]||'output/whole-map-redesign/stage-3-rupture/stability';fs.mkdirSync(root,{recursive:true});
const mode=process.argv.includes('--coop')?'coop':'solo',frames=fs.readFileSync('output/controller-validation/'+mode+'-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{const page=await browser.newPage();await page.goto('http://127.0.0.1:5177');await page.evaluate(async()=>{
 const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts');const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=960;const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;await renderer.worldScenes.load(core,true);window.lab={core,renderer,canvas,frame:0};
});const report=[];
for(const target of (process.argv[3]||'25600,25800').split(',').map(Number)){
 const value=await page.evaluate(({frames,target})=>{const l=window.lab,{core,renderer:r,canvas}=l;while(l.frame<target){core.nativeBackground.enabled=l.frame>=target-2;const pads=frames[l.frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pads[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();l.frame++;}
  const before=JSON.stringify(core.nes.toJSON()),passes=[];let pass;
  const hooks=[];for(const [owner,key,label] of [[r,'base','base'],...['depth','scenes','worldScenes','bosses','arenaBands','backgroundEffects','worldProps','hud'].map(k=>[r[k],'render',k])]){const fn=owner[key];owner[key]=function(...args){const result=fn.apply(this,args);pass.push({label,png:canvas.toDataURL()});return result;};hooks.push(()=>owner[key]=fn);}
  for(let i=0;i<3;i++){pass=[];r.render();pass.push({label:'complete',png:canvas.toDataURL()});passes.push(pass);}hooks.forEach(f=>f());return{frame:target,readOnly:before===JSON.stringify(core.nes.toJSON()),passes};
 },{frames,target});
 const info={frame:target,readOnly:value.readOnly,layers:[]};
 for(let i=0;i<value.passes[0].length;i++){const a=value.passes[0][i],b=value.passes[1][i],c=value.passes[2][i];info.layers.push({layer:a.label,firstEqualsSecond:a.png===b.png,secondEqualsThird:b.png===c.png});if(a.png!==b.png)for(const [j,p]of [a,b,c].entries())fs.writeFileSync(`${root}/${target}-${i}-${a.label}-${j}.png`,Buffer.from(p.png.split(',')[1],'base64'));}
 report.push(info);console.log(info);
}fs.writeFileSync(`${root}/report.json`,JSON.stringify(report,null,2));
}finally{await browser.close();}
