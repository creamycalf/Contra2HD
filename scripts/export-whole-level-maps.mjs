import fs from 'node:fs';import crypto from 'node:crypto';import jsnes from 'jsnes';import {encodePng} from './png-utils.mjs';
const rom=fs.readFileSync('public/roms/superc.nes'),data=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')),root='output/whole-level-maps';fs.mkdirSync(root,{recursive:true});
if(crypto.createHash('sha256').update(rom).digest('hex')!==data.romSha256)throw Error('ROM identity mismatch');
const report={romSha256:data.romSha256,method:'ROM layout -> screen pointer -> 8x8 supertiles -> 4x4 CHR tiles; placement in the logical layout grid. Entry-state CHR/palette only: dynamic bank swaps, enemies, destruction and rolling 30-row PPU wraps require separate live evidence. Undefined entries are explicit and never painted as inferred terrain.',levels:[]};
for(const level of data.levels){
 const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom.toString('binary'));n.fromJSON(JSON.parse(fs.readFileSync(`output/native-reference/stage-${level.stage}.state.json`)));n.frame();const p=n.ppu,base=p.regS?256:0,w=level.width*256,h=level.height*256,rgba=Buffer.alloc(w*h*4),screens=[];
 for(let gy=0;gy<level.height;gy++)for(let gx=0;gx<level.width;gx++){
  const id=level.layout[gy*level.width+gx],screen=level.screens.find(s=>s.id===id);screens.push({gridX:gx,gridY:gy,screenId:id,status:screen?.tiles?'decoded':'undefined-native-entry'});if(!screen?.tiles)continue;
  for(let my=0;my<8;my++)for(let mx=0;mx<8;mx++){const module=level.modules[screen.tiles[my*8+mx]];if(!module)throw Error(`Unknown module ${level.stage}/${id}`);
   for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++){const index=ty*4+tx,tile=p.ptTile[base+module.chrTiles[index]],shift=(ty>=2?4:0)+(tx>=2?2:0),palette=((module.palette>>shift)&3)*4;
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=tile.pix[y*8+x];if(!v)continue;const c=p.imgPalette[palette+v],i=(((gy*256+my*32+ty*8+y)*w)+gx*256+mx*32+tx*8+x)*4;rgba[i]=c&255;rgba[i+1]=c>>8&255;rgba[i+2]=c>>16&255;rgba[i+3]=255;}
   }
  }
 }
 const prefix=`stage-${level.stage}`;fs.writeFileSync(`${root}/${prefix}-native-layout.png`,encodePng(w,h,rgba));
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#18212a"/><image href="${prefix}-native-layout.png" width="${w}" height="${h}"/>${screens.map(s=>`<rect x="${s.gridX*256}" y="${s.gridY*256}" width="256" height="256" fill="${s.status==='decoded'?'none':'#a02040'}" stroke="#55b9db" stroke-width="1"/><text x="${s.gridX*256+8}" y="${s.gridY*256+20}" fill="white" font-family="monospace" font-size="14">${s.gridX},${s.gridY} / ${s.screenId}${s.status==='decoded'?'':' UNDEFINED'}</text>`).join('')}</svg>`;
 fs.writeFileSync(`${root}/${prefix}-indexed.svg`,svg);fs.writeFileSync(`${root}/${prefix}-layout.json`,JSON.stringify({stage:level.stage,view:level.view,grid:[level.width,level.height],logicalSize:[w,h],source:level.source,screens},null,2));
 report.levels.push({stage:level.stage,view:level.view,grid:[level.width,level.height],logicalSize:[w,h],uniqueScreens:level.screens.length,undefined:screens.filter(s=>s.status!=='decoded'),image:`${prefix}-native-layout.png`,index:`${prefix}-indexed.svg`});
}
fs.writeFileSync(`${root}/report.json`,JSON.stringify(report,null,2));console.log(report.levels.map(l=>({stage:l.stage,grid:l.grid,size:l.logicalSize,undefined:l.undefined.length})));
