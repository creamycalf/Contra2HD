import fs from 'node:fs';import crypto from 'node:crypto';import jsnes from 'jsnes';
const root='output/scene-variants',rom=fs.readFileSync('public/roms/superc.nes');fs.mkdirSync(root,{recursive:true});
const report={romSha256:crypto.createHash('sha256').update(rom).digest('hex'),method:'Original entry fixtures followed by controller input only; sampled every 30 frames; not complete coverage or playthrough',stages:[]};
for(let stage=1;stage<=8;stage++){
 const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom.toString('binary'));n.fromJSON(JSON.parse(fs.readFileSync(`output/native-reference/stage-${stage}.state.json`)));
 const seen=new Map(),variants=[];let playableVariant=null;
 for(let frame=0;frame<900;frame++){
  if(frame===0)n.buttonDown(1,stage===2||stage===6?4:7);
  if(frame%12===0)n.buttonDown(1,1);if(frame%12===4)n.buttonUp(1,1);
  if(frame%90===0)n.buttonDown(1,0);if(frame%90===12)n.buttonUp(1,0);n.frame();
  if(frame%30||n.cpu.mem[0x50]!==stage-1||n.cpu.mem[0x18]!==4||![3,4].includes(n.cpu.mem[0x38]))continue;
  const p=n.ppu,base=p.regS?256:0,tiles=p.ptTile.slice(base,base+256).map(t=>t.pix.slice()),palette=p.imgPalette.slice();
  const hash=crypto.createHash('sha256').update(JSON.stringify({tiles,palette})).digest('hex');
  let file=seen.get(hash);
  if(!file){file=`stage-${stage}-variant-${variants.length}.json`;seen.set(hash,file);const banks=n.cpu.mem.slice(0x7f0,0x7f6);fs.writeFileSync(`${root}/${file}`,JSON.stringify({stage,frame,hash,banks,base,tiles,palette,collisionThresholds:n.cpu.mem.slice(0x3d0,0x3e0)}));variants.push({file,firstFrame:frame,banks,hash});}
  if(frame>=180&&!playableVariant)playableVariant=file;
 }
 report.stages.push({stage,variants,playableVariant});console.log(JSON.stringify({stage,variants:variants.length,playableVariant}));
}
fs.writeFileSync(`${root}/manifest.json`,JSON.stringify(report,null,2));
