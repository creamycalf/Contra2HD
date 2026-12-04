import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const out='output/stage-1-contact-review';fs.mkdirSync(out,{recursive:true});
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false}});await server.listen();
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:5189/');
 const pads=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
 await page.evaluate(async pads=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts'),{readNativeCollision}=await import('/src/emu/NativeCollisionReader.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1440;const r=new NativeHdRenderer(canvas,core);await r.assetsReady;await r.worldScenes.load(core,true);
  const contours=(await(await fetch('/hdpack/candidates/terrain/landing-contours.json')).json()).contours;
  window.lab={core,r,canvas,pads,frame:0,readNativeCollision,contours};
 },pads);const reports=[];
 for(const target of [600,900,1100,1400,1700,2100,2300,2600,2721,2800,3000,3200,3400]){
  const shot=await page.evaluate(target=>{
   const l=window.lab,{core,r,canvas,pads,readNativeCollision,contours}=l;
   while(l.frame<target){core.nativeBackground.enabled=l.frame>=target-2;const pad=pads[l.frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();l.frame++;}
   r.render();const off=canvas.toDataURL(),ram=core.nativeScene.ram,cx=ram[0x63]*256+ram[0xfd],cy=ram[0x82]*240+ram[0xfc];
   const lines=[[[0,872],[768,872],[800,872],[1056,744],[1312,744],[1536,632],[1792,632]],[[1728,632],[1824,632],[2080,512],[2320,512],[2408,544],[2592,512],[2816,400],[3120,400],[3208,432],[3312,400]]];
   const points=[],c=canvas.getContext('2d');
   for(let x=8;x<248;x++){
    const wx=x+cx,line=wx<1728?lines[0]:lines[1];let expected=null;
    for(let i=1;i<line.length;i++)if(wx>=line[i-1][0]&&wx<line[i][0])expected=line[i-1][1]+(line[i][1]-line[i-1][1])*(wx-line[i-1][0])/(line[i][0]-line[i-1][0]);
    if(expected===null||expected-cy<8||expected-cy>=232)continue;
    const contacts=[];
    for(let y=Math.max(8,Math.floor(expected-cy-32));y<Math.min(232,expected-cy+32);y++){
     const hit=readNativeCollision(ram,x,y),v=contours[hit.code]?.[hit.localX&15];
     if(hit.irq||v===undefined||!(hit.code===2||hit.code>=6&&hit.code<=11))continue;
     const surface=y-(hit.localY&15)+v;
     if(surface>=8&&surface<232&&!contacts.some(p=>p.y===surface))contacts.push({y:surface,code:hit.code});
    }
    contacts.sort((a,b)=>Math.abs(a.y+cy-expected)-Math.abs(b.y+cy-expected));const p=contacts[0];if(!p)continue;
    const delta=p.y+cy-expected;points.push({x:wx,paintedAnchorY:expected,romY:p.y+cy,delta,code:p.code});
    c.fillStyle=Math.abs(delta)<=1?'#33ff88':'#ff3344';c.fillRect(x*6,(expected-cy)*6,6,3);c.fillStyle='#00ccff';c.fillRect(x*6,p.y*6,6,3);
   }
   const edges=[];
   for(const region of r.worldScenes.regions.filter(v=>v.stage===1&&!v.id.includes('tower'))){
    const image=region.bitmap,a=region.registration,b=document.createElement('canvas');b.width=image.width;b.height=image.height;const bc=b.getContext('2d');bc.drawImage(image,0,0);const data=bc.getImageData(0,0,b.width,b.height).data;
    for(const p of points){if(p.x<a.x||p.x>=a.x+a.w||p.x<region.clip.x||p.x>=region.clip.x+region.clip.w)continue;const ix=Math.floor((p.x-a.x)/a.w*b.width),sy=b.height/a.h,candidates=[];
     for(let iy=Math.max(1,Math.floor((p.paintedAnchorY-a.y-32)*sy));iy<Math.min(b.height,(p.paintedAnchorY-a.y+32)*sy);iy++)if(data[(iy*b.width+ix)*4+3]>=128&&data[((iy-1)*b.width+ix)*4+3]<128)candidates.push(a.y+iy/sy);
     candidates.sort((u,v)=>Math.abs(u-p.paintedAnchorY)-Math.abs(v-p.paintedAnchorY));if(candidates.length)edges.push({region:region.id,x:p.x,paintedY:candidates[0],romY:p.romY,error:p.romY-candidates[0]});
    }
   }
   return {off,heatmap:canvas.toDataURL(),result:{frame:target,camera:[cx,cy],points,edges,scope:'Authored registration and actual alpha rising edge vs nearest live ROM contour within32px; missing alpha transitions retained as unmeasured. Red/green authored edge and cyan ROM line.'}};
  },target);
  for(const k of ['off','heatmap'])fs.writeFileSync(`${out}/solo-${target}-${k}.png`,Buffer.from(shot[k].split(',')[1],'base64'));reports.push(shot.result);
  console.log(target,shot.result.camera,shot.result.points.length,[...new Set(shot.result.points.map(p=>p.delta))].slice(0,12));
 }
 fs.writeFileSync(out+'/measurements.json',JSON.stringify({status:'候选',reports},null,2));fs.writeFileSync('verification/hd-kit/stage-1-contact-offsets.json',JSON.stringify({status:'候选',raw:out+'/measurements.json',reports:reports.map(r=>({frame:r.frame,camera:r.camera,anchorColumns:r.points.length,alphaEdgeColumns:r.edges.length,maxAuthoredOffset:r.points.length?Math.max(...r.points.map(p=>Math.abs(p.delta))):null,scope:r.scope}))},null,2));
}finally{await browser.close();await server.close();}



