import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const [pw,id,xArg,yArg,sizeArg,out]=process.argv.slice(2),x=Number(xArg),y=Number(yArg),size=Number(sizeArg);fs.mkdirSync(out,{recursive:true});
const {chromium}=await import(pathToFileURL(pw).href),server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false}});await server.listen();
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5189/');
 const data=await page.evaluate(async({id,x,y,size})=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeWorldSceneRenderer}=await import('/src/render/NativeWorldSceneRenderer.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());const r=new NativeWorldSceneRenderer();await r.load(core,true);
  const region=r.regions.find(v=>v.id===id);if(!region)throw Error('Unknown installed region');const a=region.registration,canvas=document.createElement('canvas');canvas.width=size*4;canvas.height=size*4;const c=canvas.getContext('2d');c.drawImage(region.bitmap,(a.x-x)*4,(a.y-y)*4,a.w*4,a.h*4);
  return {image:canvas.toDataURL(),source:region.image,sourceRegistration:a,rect:{x,y,w:size,h:size}};
 },{id,x,y,size});
 fs.writeFileSync(`${out}/reference.png`,Buffer.from(data.image.split(',')[1],'base64'));delete data.image;fs.writeFileSync(`${out}/reference.json`,JSON.stringify({status:'候选',id,...data,referenceScale:4,overlap:8},null,2));
}finally{await browser.close();await server.close();}
