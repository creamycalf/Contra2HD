import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const root=process.argv[2]||'../../ContraHD/ContraHD-Transfer-v076/project/production-dependencies/music-v051';
const bank={};
for(const [name,src] of Object.entries({
 low:'Emilyguitar/notes/a2_f_rr1.wav',mid:'Emilyguitar/notes/a3_f_rr1.wav',high:'Emilyguitar/notes/a4_f_rr1.wav',
 double:'Emilyguitar/notes/a2_f_rr2.wav',
 bass:'Emilyguitar/notes/e2_f_rr1.wav',
 open:'BigRustyDrums/Samples/hihat_14/open/cl/ht_open_vl6_rr1.flac',
 bottom:'BigRustyDrums/Samples/snare_14/center/btm/sn_center_vl10_rr1.flac',
 tom:'BigRustyDrums/Samples/tom_14/center/cl/t14_vl6_rr1.flac',
 kick:'BigRustyDrums/Samples/kick_24/kick/kick/k_vl14_rr1.flac',
 snare:'BigRustyDrums/Samples/snare_14/center/top/sn_center_vl10_rr1.flac',
 hat:'BigRustyDrums/Samples/hihat_14/cl/cl/ht_cl_vl6_rr1.flac',
 crash:'BigRustyDrums/Samples/crash_17/cr/oh/cr_vl5_rr1.flac'
})){
 const pcm=execFileSync('ffmpeg',['-v','error','-i',path.join(root,src),'-ac','1','-ar','24000','-t','1.75','-af','highpass=f=36,afade=t=out:st=1.35:d=0.4','-f','s16le','-']);
 let peak=1;
 for(let i=0;i<pcm.length;i+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(i)));
 let start=0;
 while(start<pcm.length&&Math.abs(pcm.readInt16LE(start))<peak*.015)start+=2;
 for(let i=start;i<pcm.length;i+=2)pcm.writeInt16LE(Math.round(pcm.readInt16LE(i)*30000/peak),i);
 bank[name]=pcm.subarray(Math.max(0,start-48)).toString('base64');
}
fs.mkdirSync('public/hdpack/music',{recursive:true});
fs.writeFileSync('public/hdpack/music/rock-i.json',JSON.stringify({credits:'Karoryfer Samples, Emilyguitar and Big Rusty Drums, CC0 1.0',bank}));
