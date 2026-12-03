import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const levels=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json')).levels,variants=JSON.parse(fs.readFileSync('output/scene-variants/manifest.json')),root='output/whole-level-maps/art-reference';fs.mkdirSync(root,{recursive:true});
const report={method:'Complete ROM geometry rendered with most frequently observed CHR/palette for each logical cell and CHR index. Sources are independently mapped power-on solo/coop scanlines. Missing cell evidence uses the nearest observed cell only as an UNVERIFIED reference fallback, then the documented playable variant. A stage-wide frequency winner is forbidden because CHR indices change meaning between banks. Static reference only: dynamic objects and alternate states must be authored separately. No inferred collision, no baked sprites/UI.',stages:[]};
for(const l of levels){
 const choices=new Map();let modes=[];
 for(const mode of ['solo','coop']){const file=`output/whole-level-maps/live-${mode}/stage-${l.stage}-variants.json`;if(!fs.existsSync(file))continue;modes.push(mode);
  for(const v of JSON.parse(fs.readFileSync(file))){if(v.paletteSlot===undefined)throw Error('Recapture evidence with palette-slot identity');const key=`${v.cell}/${v.chrIndex}/${v.paletteSlot}`;let values=choices.get(key);if(!values)choices.set(key,values=new Map());const identity=`${v.signature}:${v.palette.join(',')}`,old=values.get(identity);if(old)old.samples+=v.samples;else values.set(identity,{...v});}
 }
 const best=(map,key)=>{const values=map.get(key);return values?[...values.values()].sort((a,b)=>b.samples-a.samples)[0]:null;};
 const near=(index,slot,x,y)=>{const candidates=[];for(const [key,values]of choices){const [cell,chr,palette]=key.split('/');if(Number(chr)!==index||Number(palette)!==slot)continue;const [cx,cy]=cell.split(',').map(Number);for(const v of values.values())candidates.push({...v,distance:Math.abs(cx-x)+Math.abs(cy-y)});}return candidates.sort((a,b)=>a.distance-b.distance||b.samples-a.samples)[0]||null;};
 const nearbyCache=new Map();
 const fallbackFile=variants.stages.find(s=>s.stage===l.stage).playableVariant,fallback=JSON.parse(fs.readFileSync(`output/scene-variants/${fallbackFile}`));
 const w=l.width*256,h=l.height*256,rgba=Buffer.alloc(w*h*4),evidence=Buffer.alloc(w*h*4),counts={cellObserved:0,stageObserved:0,playableFallback:0,undefined:0},cells=[],identities=new Map();
 for(let gy=0;gy<l.height;gy++)for(let gx=0;gx<l.width;gx++){
  const screen=l.screens.find(s=>s.id===l.layout[gy*l.width+gx]);if(!screen?.tiles){counts.undefined++;continue;}
  const stats={x:gx,y:gy,screenId:screen.id,cellObserved:0,stageObserved:0,playableFallback:0};
  for(let my=0;my<8;my++)for(let mx=0;mx<8;mx++){
   const m=l.modules[screen.tiles[my*8+mx]];
   for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++){
    const shift=(ty>=2?4:0)+(tx>=2?2:0),slot=((m.palette>>shift)&3)*4;
    const index=m.chrTiles[ty*4+tx],lookup=`${gx},${gy}/${index}/${slot}`,direct=best(choices,lookup);
    if(!direct&&!nearbyCache.has(lookup))nearbyCache.set(lookup,near(index,slot,gx,gy));
    // A CHR index changes meaning across banks even within one stage. Never
    // select a distant region merely because the player spent more time there.
    // Nearest-cell fallback remains explicitly unverified in the evidence map.
    const global=direct||nearbyCache.get(lookup),kind=direct?'cellObserved':global?'stageObserved':'playableFallback';counts[kind]++;stats[kind]++;
    const pix=global?[...global.signature].map(Number):fallback.tiles[index],palette=global?global.palette:fallback.palette.slice(slot,slot+4);
    identities.set(`${gx},${gy}/${index}/${slot}`,{cell:`${gx},${gy}`,chrIndex:index,paletteSlot:slot,signature:pix.join(''),palette,evidence:kind,referenceSourceCell:global?.cell??null,referenceSourceFrame:global?.firstFrame??null});
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){
     const value=pix[y*8+x],color=palette[value],i=((gy*256+my*32+ty*8+y)*w+gx*256+mx*32+tx*8+x)*4;
     rgba[i]=color&255;rgba[i+1]=color>>8&255;rgba[i+2]=color>>16&255;rgba[i+3]=value?255:0;
     const c=direct?[54,160,130]:global?[196,153,65]:[167,65,95];evidence[i]=c[0];evidence[i+1]=c[1];evidence[i+2]=c[2];evidence[i+3]=255;
    }
   }
  }cells.push(stats);
 }
 fs.writeFileSync(`${root}/stage-${l.stage}-canonical.png`,encodePng(w,h,rgba));fs.writeFileSync(`${root}/stage-${l.stage}-evidence.png`,encodePng(w,h,evidence));
 fs.writeFileSync(`${root}/stage-${l.stage}-reference-identities.json`,JSON.stringify([...identities.values()]));
 if(l.stage===1){
  // Large overlapping production regions, each keeping four full map columns.
  // The full-map reference accompanies every request; no 32px material cells.
  const regions=[{id:'entry',x:0,y:512,w:1024,h:512},{id:'ascent-a',x:768,y:384,w:1024,h:640},{id:'ascent-b',x:1536,y:128,w:1024,h:768},{id:'summit',x:2304,y:0,w:1024,h:768},{id:'boss',x:2560,y:0,w:1024,h:768}];
  for(const r of regions){const pixels=Buffer.alloc(r.w*r.h*4);for(let y=0;y<r.h;y++)rgba.copy(pixels,y*r.w*4,((r.y+y)*w+r.x)*4,((r.y+y)*w+r.x+r.w)*4);fs.writeFileSync(`${root}/stage-1-${r.id}.png`,encodePng(r.w,r.h,pixels));}
  fs.writeFileSync(`${root}/stage-1-regions.json`,JSON.stringify({status:'Reference crop bounds, not accepted runtime art',regions},null,2));
 }
 report.stages.push({stage:l.stage,modes,fallbackFile,counts,cells});
}
fs.writeFileSync(`${root}/report.json`,JSON.stringify(report,null,2));console.log(report.stages.map(s=>({stage:s.stage,modes:s.modes,...s.counts})));
