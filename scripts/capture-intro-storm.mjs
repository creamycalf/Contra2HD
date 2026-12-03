import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {encodePng} from './png-utils.mjs';
const {chromium}=await import(pathToFileURL(process.argv[2]).href),out='output/intro-storm';fs.mkdirSync(out,{recursive:true});
const frames=fs.readFileSync('output/controller-validation/solo-eight-stages-fullcredits.fm2','utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'?1<<(7-i):0),0)));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{const page=await browser.newPage();await page.goto('http://127.0.0.1:5176');const result=await page.evaluate(async frames=>{
 const{NesCore}=await import('/src/emu/NesCore.ts');const core=new NesCore();core.loadRomBuffer(await(await fetch('/roms/superc.nes')).arrayBuffer());core.nativeScene.verified=true;core.nativeBackground.enabled=true;core.muted=true;const samples=[],seen=new Set();
 for(let f=0;f<400;f++){for(let p=1;p<=2;p++)for(let b=0;b<8;b++)core.nes[frames[f][p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);core.stepFrame();if(f<291)continue;
 const x=0,y=128,columns=32,rows=10,signatures=[],palettes=[],indices=[];
 for(let dy=0;dy<rows;dy++)for(let dx=0;dx<columns;dx++){const row=core.nativeBackground.rows[y+dy*8];if(!row)continue;const col=(x+dx*8+row.fineX)/8;signatures.push(core.nativeBackground.tiles[row.tiles[col]]?.signature);palettes.push(row.palettes[col]);indices.push(row.indices[col]);}
 if(signatures.length!==columns*rows||signatures.some(s=>!s))continue;
 const key=JSON.stringify(palettes);if(seen.has(key))continue;seen.add(key);samples.push({frame:samples.length,movieFrame:f+1,columns,rows,signatures,palettes,indices,origin:{x,y}});
 }return samples;
},frames);
for(const s of result){const width=s.columns*8*4,height=s.rows*8*4,data=Buffer.alloc(width*height*4);s.bodyTiles=s.indices.map(()=>true);for(let i=0;i<s.signatures.length;i++){if(!s.bodyTiles[i])continue;for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=Number(s.signatures[i][y*8+x]);if(!v)continue;const c=s.palettes[i][v];for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){const k=(((Math.floor(i/s.columns)*8+y)*4+dy)*width+(i%s.columns*8+x)*4+dx)*4;data[k]=c&255;data[k+1]=c>>8&255;data[k+2]=c>>16&255;data[k+3]=255;}}}fs.writeFileSync(`${out}/frame-${s.frame}.png`,encodePng(width,height,data));}
fs.writeFileSync(`${out}/frames.json`,JSON.stringify(result,null,2));console.log(result.map(s=>({frame:s.frame,movieFrame:s.movieFrame,omitted:[...new Set(s.indices.filter((t,i)=>!s.bodyTiles[i]))]})));
}finally{await browser.close();}
