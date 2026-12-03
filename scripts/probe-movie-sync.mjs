import fs from 'node:fs';import jsnes from 'jsnes';
const movie=fs.readFileSync('output/validation-inputs/xipo-2480/xipo-superc-1p.fm2','utf8').split(/\r?\n/).filter(s=>s.startsWith('|')).map(s=>s.split('|').slice(2,4));
const rom=fs.readFileSync('public/roms/superc.nes').toString('binary'),results=[],anchor=Number(process.argv[2]||400),radius=Number(process.argv[3]||24),step=Number(process.argv[4]||2);
function apply(n,pads){for(let p=1;p<=2;p++)for(let bit=0;bit<8;bit++)n[pads[p-1][bit]!=='.'&&pads[p-1][bit]!==' '?'buttonDown':'buttonUp'](p,7-bit);}
for(let shift=-radius;shift<=radius;shift+=step){
 const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom);let firstDeath=null,maxScreen=0,maxX=0,stage=0;
 // jsnes 1.2.1's save format omits APU state. Always replay the real prefix;
 // restoring its snapshot does not preserve continuous movie synchronization.
 for(let frame=0;frame<anchor;frame++){apply(n,movie[frame]);n.frame();}
 for(let frame=anchor;frame<6000;frame++){
  apply(n,movie[Math.max(anchor,frame-shift)]);n.frame();const r=n.cpu.mem;stage=r[0x50];maxScreen=Math.max(maxScreen,r[0x63]);maxX=Math.max(maxX,r[0x63]*256+r[0xfd]+r[0x54c]);
  if(r[0xa0]>=3&&r[0xa0]<=5){firstDeath=frame;break;}if(stage>0)break;
 }
 results.push({shift,firstDeath,maxScreen,maxX,stage:stage+1});console.log(JSON.stringify(results.at(-1)));
}
fs.writeFileSync(`output/controller-validation/sync-power-on-${anchor}.json`,JSON.stringify({scope:'Fresh power-on per candidate, controller inputs only; synchronization diagnostic, not a completed playthrough',anchor,results},null,2));
