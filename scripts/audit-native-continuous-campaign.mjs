import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.argv[2]).href);
const mode=process.argv[3]||'solo',input=`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,out=process.argv[4]||`output/production-3-${mode}-continuous`;
const movie=fs.readFileSync(input,'utf8');
if(movie.includes('\nsavestate '))throw Error('Power-on movies only');
const frames=movie.split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>{const a=l.split('|');if(Number(a[1]))throw Error('Unexpected movie command');return a.slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0));});
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1024,height:960}});
 await page.route('**/@vite/client',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await page.goto('http://127.0.0.1:5176');
 await page.evaluate(async()=>{
  const {NesCore}=await import('/src/emu/NesCore.ts'),{NativeHdRenderer}=await import('/src/render/NativeHdRenderer.ts'),{actorTiles}=await import('/src/render/NativeMetasprites.ts');
  const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.muted=true;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=960;document.body.replaceChildren(canvas);
  const renderer=new NativeHdRenderer(canvas,core);await renderer.assetsReady;
  window.lab={core,renderer,canvas,actorTiles,seen:new Set(),frame:0,saved:0,report:{rendered:0,gameplayFrames:0,rawFrames:0,rawPixels:0,stages:[],cleared:[],endingFrames:0,checks:[],gaps:[],events:[]}};
 });
 const started=Date.now();let report;
 for(let start=0;start<frames.length;start+=120){
  const result=await page.evaluate(pads=>{
   const {core,renderer,canvas,actorTiles,seen,report}=window.lab,evidence=[];
   for(const pad of pads){
    for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);
    core.stepFrame();const frame=++window.lab.frame,r=core.getRam(),s=core.nativeScene.scene;
    const check=frame%900===0,before=check?JSON.stringify(core.nes.toJSON()):null;renderer.render();report.rendered++;
    if(check){const a=canvas.toDataURL();renderer.render();report.checks.push({frame,stable:a===canvas.toDataURL(),readOnly:before===JSON.stringify(core.nes.toJSON())});}
    const event=[r[0x18],r[0x50],r[0x38],r[0x1f]].join(':');
    if(event!==window.lab.event){report.events.push({frame,game:r[0x18],stage:r[0x50]+1,level:r[0x38],demo:r[0x1f],lives:r.slice(0x53,0x55)});window.lab.event=event;}
    if(r[0x18]===4&&!r[0x1f]){if(r[0x38]===3&&!report.stages.includes(r[0x50]+1))report.stages.push(r[0x50]+1);if(r[0x38]===4&&!report.cleared.includes(r[0x50]+1))report.cleared.push(r[0x50]+1);if(r[0x38]===8&&r[0x51]===1)report.endingFrames++;}
    if(!s||s.gameRoutine!==4||![3,4].includes(s.levelRoutine)||r[0x1f])continue;
    report.gameplayFrames++;
    const covered=new Uint8Array(61440),add=data=>{for(let i=0;i<61440;i++)if(data[i*4+3])covered[i]=1;};
    if(renderer.scenes.replacedPixels)add(renderer.scenes.maskPixels.data);
    for(const body of renderer.bosses.bodies)if(body.matchedTiles)add(body.pixels.data);
    if(renderer.arenaBands.replacedPixels)add(renderer.arenaBands.mask.getContext('2d').getImageData(0,0,256,240).data);
    if(renderer.backgroundEffects.replacedPixels)add(renderer.backgroundEffects.pixels.data);
    let raw=0;const fresh=[];
    for(let y=8;y<232;y++){const row=core.nativeBackground.rows[y];if(!row)continue;for(let x=8;x<248;x++){
     const i=y*256+x;if(covered[i]||core.presentation.spriteVisible[i])continue;
     const col=Math.floor((x+row.fineX)/8),tile=core.nativeBackground.tiles[row.tiles[col]],palette=row.palettes[col],signature=tile?.signature;
     if(!Number(signature?.[row.fineY*8+(x+row.fineX)%8]))continue;
     raw++;const key=`bg:${s.stage}:${signature}:${JSON.stringify(palette)}`;
     if(!seen.has(key)){seen.add(key);fresh.push({key,x,y,tile,palette});}
    }}
    if(raw){report.rawFrames++;report.rawPixels+=raw;}
    for(const actor of [...s.players,...s.enemies,...s.projectiles]){
     if(!actor.visible||actor.kind!=='player'&&actor.code===1)continue;
     const art=renderer.findArt(actor),native=actor.kind==='player'?core.presentation.catalog.players.find(p=>p.code===actor.code):renderer.nativeSprites.get(actor.code);
     if(native&&!actorTiles(actor,native).some(t=>t.x<248&&t.x+8>8&&t.y+1<232&&t.y+17>8))continue;
     // The renderer retains the exact art selected during the native DMA.
     // A later IRQ can change CHR before this end-of-frame diagnostic query.
     if(renderer.selected.get(actor)&&core.presentation.replaced.includes(actor))continue;
     const key=`actor:${s.stage}:${actor.kind}:${actor.code}:${actor.attr}:${!!art}`;
     if(!seen.has(key)){seen.add(key);fresh.push({key,actor,available:!!art});}
    }
    if(fresh.length){
     const name=`stage-${s.stage+1}-frame-${frame}`,save=window.lab.saved<200;
     report.gaps.push({frame,stage:s.stage+1,raw,name:save?name:null,items:fresh});
     if(save){window.lab.saved++;evidence.push({name,state:JSON.parse(JSON.stringify(core.nes.toJSON())),png:canvas.toDataURL().split(',')[1]});}
    }
   }
   return{report,evidence};
  },frames.slice(start,start+120));
  for(const e of result.evidence){fs.writeFileSync(`${out}/${e.name}.png`,Buffer.from(e.png,'base64'));fs.writeFileSync(`${out}/${e.name}.state.json`,JSON.stringify(e.state));}
  report={method:'Continuous power-on controller replay: every frame rendered at 1024x960, every playable frame audited for nonzero native background outside HD masks and visible sprites. No state loading or RAM writes. Stability/read-only checks every 900 frames. Raw mask coverage does not certify visual quality.',input,inputSha256:crypto.createHash('sha256').update(movie).digest('hex'),totalFrames:frames.length,elapsedSeconds:(Date.now()-started)/1000,...result.report};
  fs.writeFileSync(`${out}/report.json`,JSON.stringify(report,null,2));
  if(start%1200===0)console.log({frame:report.rendered,stage:report.stages.at(-1),rawFrames:report.rawFrames,gapKinds:report.gaps.reduce((n,g)=>n+g.items.length,0),seconds:Math.round(report.elapsedSeconds)});
 }
 report.status=report.stages.length===8&&report.cleared.length===8&&report.endingFrames>=180&&report.checks.every(c=>c.stable&&c.readOnly)?'PASS-CONTINUOUS-PROGRESSION':'FAIL-CONTINUOUS-PROGRESSION';
 report.visualCoverage=report.gaps.length?'GAPS-REQUIRE-REVIEW':'NO-DETECTED-GAPS';
 fs.writeFileSync(`${out}/report.json`,JSON.stringify(report,null,2));console.log({status:report.status,visualCoverage:report.visualCoverage,frames:report.rendered});
}finally{await browser.close();}
