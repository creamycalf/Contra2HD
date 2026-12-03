import fs from 'node:fs';
import jsnes from 'jsnes';
const root='output/production-7/prone';fs.mkdirSync(root,{recursive:true});const results=[];
for(const mode of ['solo','coop']){
 const movie=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8'),lines=movie.split(/\r?\n/).filter(l=>l.startsWith('|'));
 const nes=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});nes.loadROM(fs.readFileSync('public/roms/superc.nes').toString('binary'));
 const wanted=new Set(mode==='solo'?['0/22','0/23']:['0/22','0/23','1/22','1/23']),found=[];
 for(let i=0;i<lines.length&&wanted.size;i++){
  const pads=lines[i].split('|').slice(2,4);for(let p=1;p<=2;p++)for(let b=0;b<8;b++)nes[pads[p-1][7-b]!=='.'&&pads[p-1][7-b]!==' '?'buttonDown':'buttonUp'](p,b);
  nes.frame();const r=nes.cpu.mem;if(r[0x18]!==4||r[0x38]!==3||r[0x1f])continue;
  for(let p=0;p<(mode==='solo'?1:2);p++){const key=p+'/'+r[0x518+p];if(wanted.has(key)){found.push({player:p,code:r[0x518+p],frame:i+1,stage:r[0x50]+1,x:r[0x54c+p],y:r[0x532+p]});wanted.delete(key);}}
 }
 results.push({mode,scope:'Original power-on input; observed native player display code. Visibility/artwork not yet certified.',found,missing:[...wanted]});
}
fs.writeFileSync(`${root}/observed-frames.json`,JSON.stringify({results},null,2));console.log(results);
