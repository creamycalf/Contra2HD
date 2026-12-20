import fs from 'node:fs';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile),root='output/releases/SuperC-HD-PC-P9/dist',out='output/mobile/assets/';
const jobs=[];
function walk(d){
 for(const name of fs.readdirSync(root+'/'+d)){
 const p=d+name,src=root+'/'+p,dst=out+p;
 if(fs.statSync(src).isDirectory()){if(!/^hdpack\/scenes\/stage-[1-8]$/.test(p))walk(p+'/');continue}
 if(!p.startsWith('hdpack/')&&!p.startsWith('roms/')&&!p.startsWith('assets/portrait'))continue;
 fs.mkdirSync(path.dirname(dst),{recursive:true});
 if(p.startsWith('hdpack/scenes/')&&p.endsWith('.png')&&fs.statSync(src).size>250000&&!/mask|matte|depth-map/i.test(p)){
 jobs.push([src,dst+'.webp']);
 }else fs.copyFileSync(src,dst);
 }
}
walk('');
console.log('converting',jobs.length);
async function worker(){
 while(jobs.length){
 const [src,dst]=jobs.pop();
 if(fs.existsSync(dst)&&fs.statSync(dst).size>0)continue;
 await run('ffmpeg',['-nostdin','-loglevel','error','-y','-i',src,'-frames:v','1','-c:v','libwebp','-quality','94','-compression_level','3',dst],{windowsHide:true});
 }
}
await Promise.all([worker(),worker()]);
console.log('ready');
