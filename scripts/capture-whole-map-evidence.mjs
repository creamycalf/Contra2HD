import fs from 'node:fs';
import crypto from 'node:crypto';
import jsnes from 'jsnes';
import {importTs} from './lib/import-ts.mjs';
import {encodePng} from './png-utils.mjs';
const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts');
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts');
const {NativeWorldMapResolver}=await importTs('src/emu/NativeWorldMapResolver.ts');
const mode=process.argv[2]||'solo',step=Number(process.argv[3]||16),limit=Number(process.argv[4]||Infinity);
const input=`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,rom=fs.readFileSync('public/roms/superc.nes'),data=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json'));
if(crypto.createHash('sha256').update(rom).digest('hex')!==data.romSha256)throw Error('ROM identity mismatch');
const frames=fs.readFileSync(input,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const root=`output/whole-level-maps/live-${mode}`;fs.mkdirSync(root,{recursive:true});
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom.toString('binary'));
const scene=new NativeSceneObserver(n),bg=new NativeBackgroundObserver(n.ppu,false),resolver=new NativeWorldMapResolver(data.levels);
const stages=data.levels.map(l=>({stage:l.stage,w:l.width*256,h:l.height*256,rgba:Buffer.alloc(l.width*l.height*256*256*4),coverage:new Uint8Array(l.width*l.height*256*256),samples:0,resolvedRows:0,unresolvedRows:0,frames:[],variants:new Map()}));
for(let f=0;f<Math.min(frames.length,limit);f++){
 bg.enabled=f%step===0;
 for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[frames[f][p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);
 n.frame();if(!bg.enabled)continue;
 const ram=scene.ram;if(ram[0x18]!==4||ram[0x38]!==3||ram[0x50]>=8)continue;
 const s=stages[ram[0x50]],rows=resolver.resolve(s.stage,ram,bg.rows);s.samples++;s.resolvedRows+=rows.length;s.unresolvedRows+=232-rows.length;
 const transforms=[...new Set(rows.map(r=>`${r.worldX}:${r.worldY-r.y}`))];
 s.frames.push({frame:f+1,mapCounter:[ram[0x63],ram[0x74]],scrollType:ram[0x61],scroll:[ram[0xfd],ram[0xfc]],resolved:rows.length,transforms});
 for(const match of rows){
  const row=bg.rows[match.y];
  for(let col=0;col<32;col++){
   if(match.columns?.[col]===false)continue;
   const tile=bg.tiles[row.tiles[col]],palette=row.palettes[col];if(!tile||palette.length!==4)continue;
   const wx=match.worldX+col*8-row.fineX,wy=match.worldY;
   const cell=`${Math.floor(wx/256)},${Math.floor(wy/256)}`;
   const paletteSlot=row.paletteSlots[col];
   const signature=`${row.indices[col]}:${paletteSlot}:${tile.signature}:${palette.join(',')}`;
   const vk=`${cell}/${signature}`;let v=s.variants.get(vk);
   if(!v){v={cell,chrIndex:row.indices[col],paletteSlot,signature:tile.signature,palette,firstFrame:f+1,samples:0};s.variants.set(vk,v);}v.samples++;
   for(let dx=0;dx<8;dx++){
    const screenX=col*8-row.fineX+dx,x=wx+dx;if(screenX<0||screenX>=256||x<0||x>=s.w||wy<0||wy>=s.h)continue;
    const i=wy*s.w+x,value=tile.pixels[row.fineY*8+dx],color=palette[value];
    // Keep the first actual observation, with explicit coverage. Later variants
    // remain in the evidence manifest; this atlas is not a blended final asset.
    if(s.coverage[i])continue;s.coverage[i]=1;s.rgba[i*4]=color&255;s.rgba[i*4+1]=color>>8&255;s.rgba[i*4+2]=color>>16&255;s.rgba[i*4+3]=255;
   }
  }
 }
 if(f%4000===0)console.log({frame:f+1,stage:s.stage,resolved:rows.length});
}
const report={romSha256:data.romSha256,resolverSha256:crypto.createHash('sha256').update(fs.readFileSync('src/emu/NativeWorldMapResolver.ts')).digest('hex'),input,frameLimit:Math.min(frames.length,limit),sampleEvery:step,method:'Read-only power-on replay. Match complete 32-CHR-index rows against decoded ROM map, requiring at least three distinct row anchors at the same translation. Ambiguous/dynamically modified rows are unresolved. Image stores first actually displayed CHR/palette per coordinate; opaque black is observed empty terrain, alpha zero is unobserved. Not a final art asset or all-state certification.',stages:[]};
for(const s of stages){
 fs.writeFileSync(`${root}/stage-${s.stage}-observed.png`,encodePng(s.w,s.h,s.rgba));
 fs.writeFileSync(`${root}/stage-${s.stage}-frames.json`,JSON.stringify(s.frames));
 fs.writeFileSync(`${root}/stage-${s.stage}-variants.json`,JSON.stringify([...s.variants.values()]));
 report.stages.push({stage:s.stage,samples:s.samples,resolvedRows:s.resolvedRows,unresolvedRows:s.unresolvedRows,observedPixels:s.coverage.reduce((a,b)=>a+b,0),logicalPixels:s.w*s.h,variants:s.variants.size});
}
fs.writeFileSync(`${root}/report.json`,JSON.stringify(report,null,2));console.log(report.stages);
