import fs from 'node:fs';import j from 'jsnes';
const n=new j.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes').toString('binary'));
for(let i=0;i<1340;i++){if(i===600||i===790)n.buttonDown(1,3);if(i===610||i===800)n.buttonUp(1,3);n.frame();}
function snap(){return [...n.cpu.mem.slice(0,0x100)];}const a=snap();n.buttonDown(1,7);for(let i=0;i<10;i++)n.frame();n.buttonUp(1,7);const b=snap();n.buttonDown(1,0);for(let i=0;i<10;i++)n.frame();n.buttonUp(1,0);const c=snap();
for(let i=0;i<256;i++)if(a[i]!==b[i]||b[i]!==c[i])console.log(i.toString(16).padStart(2,'0'),a[i],b[i],c[i]);
console.log('OAM',n.ppu.spriteMem.slice(0,80));
for(let i=0;i<64;i++){const [y,t,a,x]=n.ppu.spriteMem.slice(i*4,i*4+4);if(y>32&&y<232)console.log({i,x,y,t,pal:a&3,a});}
