import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
import {importTs} from './lib/import-ts.mjs';
const {locateNativeBoss}=await importTs('src/render/NativeBossFrames.ts');
const capture=JSON.parse(fs.readFileSync('output/stage-2-movie/frame-19500.json')),root='output/boss-references/stage-2';fs.mkdirSync(root,{recursive:true});
// Original whole tank in the recorded IRQ window: twelve columns, thirteen rows.
// The three gunners and electrode assemblies are independent native OAM actors.
const x=144,y=41,columns=12,rows=13,signatures=[],palettes=[],indices=[],rgba=Buffer.alloc(768*832*4),zoom=8;
for(let ty=0;ty<rows;ty++)for(let tx=0;tx<columns;tx++){
 const row=capture.background.rows[y+ty*8],col=(x+tx*8+row.fineX)/8;if(!Number.isInteger(col)||row.fineY!==0)throw Error('Unaligned native reference');
 const tile=capture.background.tiles[row.tiles[col]],pal=row.palettes[col];signatures.push(tile.signature);palettes.push(pal);indices.push(row.indices[col]);
 for(let yy=0;yy<8;yy++)for(let xx=0;xx<8;xx++){const v=tile.pixels[yy*8+xx],color=pal[v];if(row.indices[col]===8||v===0)continue;for(let dy=0;dy<zoom;dy++)for(let dx=0;dx<zoom;dx++){const q=(((ty*8+yy)*zoom+dy)*768+(tx*8+xx)*zoom+dx)*4;rgba[q]=color&255;rgba[q+1]=color>>8&255;rgba[q+2]=color>>16&255;rgba[q+3]=255;}}
}
fs.writeFileSync(`${root}/tank-body.png`,encodePng(768,832,rgba));fs.writeFileSync(`${root}/tank-body.json`,JSON.stringify({stage:2,enemyType:105,columns,rows,signatures,palettes,indices,originEvidence:{file:'output/stage-2-movie/frame-19500.json',x,y},source:'Whole background tank from a continuous power-on play capture. Native OAM gunners and electrodes are separate.'},null,2));
const sheet=Buffer.alloc(1024*1024*4),parts=[];
for(const [state,file]of [[0,19500],[1,20400]]){
 const c=JSON.parse(fs.readFileSync(`output/stage-2-movie/frame-${file}.json`)),o=locateNativeBoss(c.background,{columns,rows,signatures},[]);if(!o)throw Error('Tank body not located');
 for(const side of [0,1]){
  const cell=state*2+side,p={kind:side?'right-seat':'left-seat',frame:state,cell,columns:4,rows:4,signatures:[],palettes:[]};
  for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++){
   const row=c.background.rows[o.y+40+ty*8],col=(o.x+side*64+tx*8+row.fineX)/8,tile=c.background.tiles[row.tiles[col]],pal=row.palettes[col];if(!tile||row.fineY!==0)throw Error('Tank seat misaligned');p.signatures.push(tile.signature);p.palettes.push(pal);
   for(let yy=0;yy<8;yy++)for(let xx=0;xx<8;xx++){const v=tile.pixels[yy*8+xx];if(!v)continue;const color=pal[v];for(let dy=0;dy<14;dy++)for(let dx=0;dx<14;dx++){const q=((Math.floor(cell/2)*512+32+(ty*8+yy)*14+dy)*1024+cell%2*512+32+(tx*8+xx)*14+dx)*4;sheet[q]=color&255;sheet[q+1]=color>>8&255;sheet[q+2]=color>>16&255;sheet[q+3]=255;}}
  }parts.push(p);
 }
}
fs.writeFileSync(`${root}/seats.png`,encodePng(1024,1024,sheet));fs.writeFileSync(`${root}/seats.json`,JSON.stringify({columns:2,rows:2,parts,dynamicRegions:[{kind:'left-seat',x:0,y:40,width:32,height:32},{kind:'right-seat',x:64,y:40,width:32,height:32}]},null,2));
