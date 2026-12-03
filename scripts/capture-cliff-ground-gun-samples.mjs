import fs from 'node:fs';import path from 'node:path';import {encodePng} from './png-utils.mjs';
const root='output/whole-map-redesign/stage-5-cliff',templates=JSON.parse(fs.readFileSync(`${root}/ground-gun-templates.json`)).frames,modules=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).levels[4].modules;
const all=[];function walk(dir){for(const d of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,d.name);if(d.isDirectory())walk(p);else if(d.name.endsWith('-background.json'))all.push(p);}}walk(root);
const variants=new Map();for(const file of all){const data=JSON.parse(fs.readFileSync(file)),{rows,tiles}=data;
 for(const row of rows){if(!row||row.fineY!==0||row.y<8||row.y+64>232)continue;for(let col=0;col<=28;col++){
 const indices=[],signatures=[],palettes=[];let valid=true;for(let ty=0;ty<8;ty++){const r=rows[row.y+ty*8];if(!r||r.fineY!==0||r.fineX!==row.fineX){valid=false;break;}for(let tx=0;tx<4;tx++){const t=tiles[r.tiles[col+tx]];if(!t){valid=false;break;}indices.push(r.indices[col+tx]);signatures.push(t.signature);palettes.push(r.palettes[col+tx]);}}
 if(!valid)continue;for(const t of templates){const pattern=[...modules[t.top].chrTiles,...modules[t.bottom].chrTiles];if(!indices.every((v,i)=>v===pattern[i]))continue;const key=JSON.stringify([t.id,signatures,palettes]);if(variants.has(key))continue;const entry={...t,signatures,palettes,file,x:col*8-row.fineX,y:row.y};variants.set(key,entry);
 const rgba=Buffer.alloc(32*64*4);for(let y=0;y<64;y++)for(let x=0;x<32;x++){const i=Math.floor(y/8)*4+Math.floor(x/8),v=Number(signatures[i][y%8*8+x%8]),c=palettes[i][v],o=(y*32+x)*4;rgba[o]=c&255;rgba[o+1]=c>>8&255;rgba[o+2]=c>>16&255;rgba[o+3]=v?255:0;}fs.writeFileSync(`${root}/ground-native-${variants.size-1}.png`,encodePng(32,64,rgba));
 }}}
}
const report={scope:'Full32x64 paired original index and actual CHR/palette samples from independent power-on diagnostic frames; not all action coverage.',files:all.length,frames:[...variants.values()]};fs.writeFileSync(`${root}/ground-gun-live.json`,JSON.stringify(report,null,2));console.log({files:all.length,variants:variants.size,ids:[...new Set(report.frames.map(f=>f.id))]});
