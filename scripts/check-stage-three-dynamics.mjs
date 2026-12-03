import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();const results=[];
try{
 for(const effect of ['wind','water']){
  const out=`output/stage-3-dynamics/${effect}`;
  const code=await new Promise((resolve,reject)=>{const p=spawn(process.execPath,[`scripts/check-native-world-${effect}.mjs`,process.argv[2],'--url=http://127.0.0.1:5189',`--output=${out}`],{stdio:'inherit'});p.on('error',reject);p.on('exit',resolve);});
  const report=fs.existsSync(`${out}/report.json`)?JSON.parse(fs.readFileSync(`${out}/report.json`)):null;
  results.push({effect,exitCode:code,report});
 }
 fs.writeFileSync('verification/hd-kit/stage-3-dynamics.json',JSON.stringify({status:results.every(r=>r.exitCode===0)?'候选':'否定',scope:'Current installed sources; original power-on SOLO inputs to stage 3; effects compared with native sprite/border/pool region protection; original START pause300frames/resume. These checks do not validate full-stage art geometry or source density.',results},null,2));
 if(results.some(r=>r.exitCode!==0))process.exitCode=1;
}finally{await server.close();}
