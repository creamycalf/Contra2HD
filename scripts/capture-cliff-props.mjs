import fs from 'node:fs';import jsnes from 'jsnes';import {importTs} from './lib/import-ts.mjs';import {encodePng} from './png-utils.mjs';
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts'),{NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts');
const metal=process.argv.includes('--metal'),offset=metal?135:1,mode=process.argv[2]||'solo',root=`output/whole-map-redesign/stage-5-cliff/${metal?'metal':'props'}-${mode}`;fs.mkdirSync(root,{recursive:true});
const modules=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).levels[4].modules.slice(offset,metal?141:19),byIndex=new Map();
modules.forEach((m,i)=>{const key=m.chrTiles.join(',');byIndex.set(key,[...(byIndex.get(key)||[]),i+offset]);});
const starts=new Set(modules.map(m=>m.chrTiles[0])),variants=new Map(),n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});
n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));const scene=new NativeSceneObserver(n),bg=new NativeBackgroundObserver(n.ppu,false);
const movie=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|'));
for(let f=0;f<movie.length;f++){
 bg.enabled=scene.ram[0x50]===4&&f%4===0;const pads=movie[f].split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0));
 for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[pads[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);n.frame();const ram=scene.ram;if(ram[0x50]>4)break;if(!bg.enabled||ram[0x50]!==4||ram[0x38]!==3)continue;
 for(const row of bg.rows){if(!row||row.y<8||row.y+32>232||row.fineY!==0)continue;
 for(let col=1;col<28;col++){if(!starts.has(row.indices[col]))continue;const indices=[],signatures=[],palettes=[];let valid=true;
 for(let ty=0;ty<4;ty++){const r=bg.rows[row.y+ty*8];if(!r||r.fineY!==0||r.fineX!==row.fineX){valid=false;break;}for(let tx=0;tx<4;tx++){const t=bg.tiles[r.tiles[col+tx]];if(!t){valid=false;break;}indices.push(r.indices[col+tx]);signatures.push(t.signature);palettes.push(r.palettes[col+tx]);}}
 const ids=valid?byIndex.get(indices.join(',')):null;if(!ids)continue;const key=JSON.stringify({ids,signatures,palettes});if(variants.has(key)){variants.get(key).samples++;continue;}
 const rgba=Buffer.alloc(4096);for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++)for(let y=0;y<8;y++)for(let x=0;x<8;x++){const i=ty*4+tx,v=Number(signatures[i][y*8+x]),c=palettes[i][v],o=((ty*8+y)*32+tx*8+x)*4;rgba[o]=c&255;rgba[o+1]=c>>8&255;rgba[o+2]=c>>16&255;rgba[o+3]=v?255:0;}
 const index=variants.size,entry={index,ids,frame:f+1,x:col*8-row.fineX,y:row.y,camera:[ram[0x63]*256+ram[0xfd],ram[0x82]*240+ram[0xfc]],columns:4,rows:4,indices,signatures,palettes,samples:1,reference:`native-${index}.png`};variants.set(key,entry);fs.writeFileSync(`${root}/${entry.reference}`,encodePng(32,32,rgba));
 }}
}
const report={mode,scope:metal?'Independent power-on original input. Stage5 bank9 metal-covered turret modules135..140 full32x32 actual CHR/palette. No simulation changes. Not full action/art acceptance.':'Independent power-on original input. Stage5 bank9 modules1..18 full32x32 native patterns. No simulation changes. Not full action/art acceptance.',frames:[...variants.values()]};fs.writeFileSync(`${root}/native-evidence.json`,JSON.stringify(report,null,2));console.log({mode,variants:variants.size,ids:[...new Set([...variants.values()].flatMap(v=>v.ids))].sort((a,b)=>a-b)});
