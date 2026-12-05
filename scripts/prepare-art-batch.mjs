import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const [pw,planFile]=process.argv.slice(2),plan=JSON.parse(fs.readFileSync(planFile));
const {chromium}=await import(pathToFileURL(pw).href);
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();let browser;
try{
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5189/');
 const results=await page.evaluate(async plan=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeWorldSceneRenderer}=await import('/src/render/NativeWorldSceneRenderer.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());
  const renderer=new NativeWorldSceneRenderer();await renderer.load(core,true);
  // Load source paintings only. No controller input, save state or stepFrame.
  return plan.map(p=>{
   const original=renderer.regions.find(r=>r.id===p.region);if(!original)throw Error(`Unknown region ${p.region}`);
   const region=p.aligned?(renderer.aligned.get(p.region)||original):original,a=region.registration;
   const canvas=document.createElement('canvas');canvas.width=p.rect.w*4;canvas.height=p.rect.h*4;
   canvas.getContext('2d').drawImage(region.bitmap,(a.x-p.rect.x)*4,(a.y-p.rect.y)*4,a.w*4,a.h*4);
   return {...p,image:canvas.toDataURL(),source:region.image,sourceRegistration:a};
  });
 },plan);
 for(const r of results){fs.mkdirSync(r.out,{recursive:true});fs.writeFileSync(`${r.out}/reference.png`,Buffer.from(r.image.split(',')[1],'base64'));delete r.image;fs.writeFileSync(`${r.out}/reference.json`,JSON.stringify({status:'候选',...r,id:r.region,referenceScale:4,overlap:8,scope:'Offline installed painting crop; optional existing local alignment. No ROM execution or new geometry evidence.'},null,2));console.log(r.out);}
}finally{if(browser)await browser.close();await server.close();}
