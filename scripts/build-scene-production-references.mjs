import fs from 'node:fs';
import jsnes from 'jsnes';
import {encodePng} from './png-utils.mjs';
const levels=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json'));
const observed=process.argv.includes('--observed');
const variants=observed?JSON.parse(fs.readFileSync('output/scene-variants/manifest.json')):null;
const root=observed?'output/scene-production-observed':'output/scene-production';fs.mkdirSync(root,{recursive:true});
const manifest={version:1,romSha256:levels.romSha256,method:observed?'Decoded templates using a CHR/palette variant observed after 180 controller frames. Only matching live variants are usable; not all-screen validation.':'Decoded logical screen templates using level-entry CHR and palettes. Not a playthrough; later bank/palette variants require capture.',stages:[]};
for(const level of levels.levels){
 const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes').toString('binary'));
 n.fromJSON(JSON.parse(fs.readFileSync(`output/native-reference/stage-${level.stage}.state.json`)));n.frame();
 const p=n.ppu,base=p.regS?256:0,dir=`${root}/stage-${level.stage}`;fs.mkdirSync(dir,{recursive:true});
 let variantFile=null;
 if(observed){variantFile=variants.stages.find(s=>s.stage===level.stage).playableVariant;if(!variantFile)throw Error(`No observed playable variant for stage ${level.stage}`);const variant=JSON.parse(fs.readFileSync(`output/scene-variants/${variantFile}`));for(let i=0;i<256;i++)p.ptTile[base+i].pix=variant.tiles[i];p.imgPalette=variant.palette;}
 const modules=level.modules.map(m=>({...m,signatures:m.chrTiles.map(t=>p.ptTile[base+t].pix.join('')),palettes:m.chrTiles.map((_,i)=>{const shift=(Math.floor(i/4)>=2?4:0)+(i%4>=2?2:0),a=((m.palette>>shift)&3)*4;return p.imgPalette.slice(a,a+4);})}));
 const screens=[];
 for(const screen of level.screens){
  if(!screen.tiles){screens.push({id:screen.id,status:screen.status});continue;}
  const scale=4,w=1024,rgba=Buffer.alloc(w*w*4);
  for(let my=0;my<8;my++)for(let mx=0;mx<8;mx++){
   const m=modules[screen.tiles[my*8+mx]];
   for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++){
    const i=ty*4+tx,t=p.ptTile[base+m.chrTiles[i]];
    for(let py=0;py<8;py++)for(let px=0;px<8;px++){
     const color=m.palettes[i][t.pix[py*8+px]],x=(mx*32+tx*8+px)*scale,y=(my*32+ty*8+py)*scale;
     for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){const off=((y+dy)*w+x+dx)*4;rgba[off]=color&255;rgba[off+1]=(color>>8)&255;rgba[off+2]=(color>>16)&255;rgba[off+3]=255;}
    }
   }
  }
  const file=`screen-${String(screen.id).padStart(2,'0')}.png`;fs.writeFileSync(`${dir}/${file}`,encodePng(w,w,rgba));
  screens.push({id:screen.id,file,modules:screen.tiles,status:observed?'observed-bank-reference-only':'entry-bank-reference-only'});
 }
 fs.writeFileSync(`${dir}/modules.json`,JSON.stringify({stage:level.stage,view:level.view,modules}));
 manifest.stages.push({stage:level.stage,view:level.view,screens,modules:modules.length,variantFile});
}
fs.writeFileSync(`${root}/manifest.json`,JSON.stringify(manifest,null,2));console.log(JSON.stringify(manifest.stages.map(s=>({stage:s.stage,screenReferences:s.screens.filter(x=>x.file).length,modules:s.modules}))));
