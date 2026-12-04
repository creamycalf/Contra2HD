import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const out='assets/candidates/stage-1-slope-local';fs.mkdirSync(out,{recursive:true});
const {chromium}=await import(pathToFileURL(process.argv[2]).href),server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false}});await server.listen();
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5189/?alignment=v2');
 const data=await page.evaluate(async()=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeWorldSceneRenderer}=await import('/src/render/NativeWorldSceneRenderer.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());const r=new NativeWorldSceneRenderer();await r.load(core,true);
  const region=r.regions.find(v=>v.id==='stage-1-upper-continuous'),a=region.registration;
  const canvas=document.createElement('canvas');canvas.width=1152;canvas.height=1152;const c=canvas.getContext('2d');
  c.drawImage(region.bitmap,(a.x-1904)*6,(a.y-480)*6,a.w*6,a.h*6);const painting=canvas.toDataURL();
  c.strokeStyle='#00ddff';c.lineWidth=3;c.beginPath();c.moveTo(0,(608-480)*6);c.lineTo(1152,(512-480)*6);c.stroke();
  const guide=canvas.toDataURL(),base=document.createElement('canvas');base.width=1254;base.height=1254;
  const corrected=r.aligned.get(region.id),b=base.getContext('2d'),py=479.1369636783906,ph=168.97039732703385;
  b.drawImage(corrected.bitmap,(a.x-1920)*1254/160,(a.y-py)*1254/ph,a.w*1254/160,a.h*1254/ph);
  return {painting,guide,base:base.toDataURL()};
 });
 for(const [k,v]of Object.entries(data))fs.writeFileSync(`${out}/${k}.png`,Buffer.from(v.split(',')[1],'base64'));
 fs.writeFileSync(`${out}/reference.json`,JSON.stringify({status:'候选',rect:{x:1904,y:480,w:192,h:192},targetLine:[[1904,608],[2096,512]],source:'stage-1-upper-continuous registered installed painting',sourceFiles:['painting.png','guide.png'],note:'Local edit only; cyan is ROM contour guide, not visible game art.'},null,2));
}finally{await browser.close();await server.close();}
