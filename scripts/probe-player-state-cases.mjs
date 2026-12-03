import fs from 'node:fs';import j from 'jsnes';
const binary=fs.readFileSync('public/roms/superc.nes').toString('binary');function make(){const n=new j.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(binary);return n;}
const n=make();for(let i=0;i<1300;i++){if(i===600||i===790)n.buttonDown(1,3);if(i===610||i===800)n.buttonUp(1,3);n.frame();}const state=n.toJSON();const cases={idle:[],left:[6],right:[7],up:[4],down:[5],jump:[0],leftJump:[6,0],fire:[1],leftProne:[5],leftUp:[4]};const out={};
for(const[name,buttons]of Object.entries(cases)){const t=make();t.fromJSON(JSON.parse(JSON.stringify(state)));if(name==='leftProne'||name==='leftUp'){t.buttonDown(1,6);for(let i=0;i<5;i++)t.frame();t.buttonUp(1,6);}for(const b of buttons)t.buttonDown(1,b);const rows=[];for(let i=0;i<80;i++){if(i===20)for(const b of buttons)t.buttonUp(1,b);t.frame();const r=t.cpu.mem;rows.push({i,x:r[0xcc],y:r[0xce],flags:r[0xb0],aim:r[0xba],move:r[0xac],anim:r[0xb4],pose:r[0xb6],scroll:r[0xfd],ppu:(t.ppu.regHT<<3)|t.ppu.regFH,input:r[0xf7],mode:r[0x18],oam:t.ppu.spriteMem.slice()});}out[name]=rows;console.log(name,JSON.stringify({first:rows[0].x,last:rows[79].x,minY:Math.min(...rows.map(r=>r.y)),lastY:rows[79].y,flags:[...new Set(rows.map(r=>r.flags))],camera:[rows[0].scroll,rows[19].scroll]}));}
fs.writeFileSync('output/original-reference/player-state-probes.json',JSON.stringify(out));



