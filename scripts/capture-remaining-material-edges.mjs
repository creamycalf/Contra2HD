import fs from 'node:fs';import {pathToFileURL} from 'node:url';import crypto from 'node:crypto';import {encodePng} from './png-utils.mjs';
const root='output/production-3-material-edges';fs.mkdirSync(root,{recursive:true});
const {chromium}=await import(pathToFileURL(process.argv[2]).href),browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),groups=new Map(),rejected=[];
try{const page=await browser.newPage();await page.goto('http://127.0.0.1:5176');await page.evaluate(async()=>{const {NesCore}=await import('/src/emu/NesCore.ts');const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.nativeBackground.enabled=true;window.core=core;});
for(const mode of ['solo','coop']){
 const samples=JSON.parse(fs.readFileSync(`output/production-3-${mode}-pixel-coverage/report.json`)).samples.filter(s=>s.raw);
 for(const s of samples){const result=await page.evaluate(({state,blocks})=>{const core=window.core;core.nes.fromJSON(state);core.nativeScene.reset();core.presentation.reset();core.nativeBackground.reset();core.stepFrame();const b=core.nativeBackground,patches=new Map(),rejected=[];
  for(const block of blocks)for(let y=block.y;y<Math.min(232,block.y+8);y++){
   const r=b.rows[y];if(!r)continue;const sy=y-r.fineY;
   for(let x=block.x;x<Math.min(248,block.x+8);x+=4){const col=Math.floor((x+r.fineX)/8),from=col-(r.coarseX+col)%4,key=from+':'+sy;if(patches.has(key))continue;if(from<0||from+4>32||sy<0||sy+8>240){rejected.push({x,y,reason:'clipped'});continue;}
    const first=b.rows[sy];if(!first||first.fineY!==0)continue;const signatures=first.tiles.slice(from,from+4).map(t=>b.tiles[t].signature),palettes=first.palettes.slice(from,from+4);
    let valid=true;for(let dy=0;dy<8;dy++){const row=b.rows[sy+dy];if(!row||row.fineY!==dy||row.fineX!==first.fineX){valid=false;break;}for(let dx=0;dx<4;dx++)if(b.tiles[row.tiles[from+dx]]?.signature!==signatures[dx]||[1,2,3].some(v=>signatures[dx].includes(''+v)&&palettes[dx][v]!==row.palettes[from+dx][v]))valid=false;}
    if(valid)patches.set(key,{stage:core.nativeScene.scene.stage+1,columns:4,rows:1,signatures,palettes,x:from*8-first.fineX,y:sy});else rejected.push({x,y,reason:'scanline change'});
   }
  }return{patches:[...patches.values()],rejected};
 },{state:JSON.parse(fs.readFileSync(`output/production-3-${mode}-visual/${s.name}.state.json`)),blocks:s.blocks});
 for(const p of result.patches){const key=p.stage+':'+JSON.stringify([p.signatures,p.palettes]);if(!groups.has(key))groups.set(key,{...p,first:`${mode}/${s.name}`,identity:crypto.createHash('sha256').update(key).digest('hex')});}
 rejected.push(...result.rejected.map(r=>({...r,mode,frame:s.frame,stage:s.stage})));
 }
}
const list=[...groups.values()].sort((a,b)=>a.stage-b.stage);fs.writeFileSync(`${root}/references.json`,JSON.stringify({fragments:list,rejected},null,2));
for(let page=0;page<Math.ceil(list.length/8);page++){
 const frames=list.slice(page*8,page*8+8).map((f,cell)=>({...f,cell})),width=1024,height=512,pixels=Buffer.alloc(width*height*4);
 for(const f of frames)for(let y=0;y<8;y++)for(let x=0;x<32;x++){const t=x>>3,v=+f.signatures[t][y*8+x%8],color=f.palettes[t][v];if(!v)continue;for(let dy=0;dy<16;dy++)for(let dx=0;dx<16;dx++){const i=((Math.floor(f.cell/2)*128+y*16+dy)*width+f.cell%2*512+x*16+dx)*4;pixels[i]=color&255;pixels[i+1]=color>>8&255;pixels[i+2]=color>>16&255;pixels[i+3]=255;}}
 fs.writeFileSync(`${root}/page-${page}.png`,encodePng(width,height,pixels));fs.writeFileSync(`${root}/page-${page}.json`,JSON.stringify({columns:2,rows:4,frames},null,2));
}
console.log({fragments:list.length,pages:Math.ceil(list.length/8),rejected:rejected.length,stages:list.map(s=>s.stage)});
}finally{await browser.close();}
