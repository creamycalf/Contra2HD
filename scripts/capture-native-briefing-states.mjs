import fs from 'node:fs';import jsnes from 'jsnes';
const root='output/whole-map-redesign/briefings';fs.mkdirSync(root,{recursive:true});const reports=[];
for(const mode of ['solo','coop']){
 const input=`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,frames=fs.readFileSync(input,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
 const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(fs.readFileSync('public/roms/superc.nes','binary'));const seen=new Set();let cardFrames=0;
 for(let f=0;f<frames.length;f++){
  for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[frames[f][p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);n.frame();const r=n.cpu.mem;
  const card=r[0x18]===4&&r[0x38]===1&&r[0x50]<8;cardFrames=card?cardFrames+1:0;
  if(cardFrames===12&&!seen.has(r[0x50])){const stage=r[0x50]+1;seen.add(r[0x50]);const file=`${mode}-stage-${stage}.state.json`;fs.writeFileSync(`${root}/${file}`,JSON.stringify(n.toJSON()));reports.push({mode,input,frame:f+1,stage,file});console.log({mode,frame:f+1,stage});}
  if(seen.size===8)break;
 }if(seen.size!==8)throw Error(`Missing natural cards in ${mode}`);
}
fs.writeFileSync(`${root}/states.json`,JSON.stringify({method:'Independent power-on controller replay; snapshot on twelfth original AREA frame. No RAM modification.',states:reports},null,2));
