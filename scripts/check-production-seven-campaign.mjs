import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'vite';
const root=process.argv.find(v=>v.startsWith('--output='))?.slice(9)||'output/production-7/campaign';fs.mkdirSync(root,{recursive:true});
function snapshot(){
 const hashes={};
 function visit(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=dir+'/'+item.name;if(item.isDirectory())visit(p);else hashes[p]=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');}}
 for(const dir of ['src','public/hdpack','public/roms'])visit(dir);
 return hashes;
}
const before=snapshot();fs.writeFileSync(`${root}/sources-before.json`,JSON.stringify(before,null,2));
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});await server.listen();
try{
 for(const mode of ['solo','coop'])await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,['scripts/check-production-six-campaign.mjs',process.argv[2],mode,'--url=http://127.0.0.1:5189',`--output=${root}/${mode}`],{stdio:'inherit'});
  child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error(`${mode} exited ${code}`)));
 });
 const after=snapshot(),unchanged=JSON.stringify(before)===JSON.stringify(after);fs.writeFileSync(`${root}/sources-after.json`,JSON.stringify(after,null,2));
 const reports=['solo','coop'].map(mode=>JSON.parse(fs.readFileSync(`${root}/${mode}/report.json`)));
 const passed=unchanged&&reports.every(r=>r.progressionPassed&&r.sampleChecksPassed);
 fs.writeFileSync(`${root}/verification.json`,JSON.stringify({status:passed?'PASS':'FAIL',sourcesUnchanged:unchanged,scope:'Installed production assets only. Independent original power-on inputs for both modes, no RAM writes/state loads. Render every60 frames; stability/read-only every900. Not all-frame visual acceptance, recording, density or final delivery approval.',reports:reports.map(({checks,...r})=>({...r,checkCount:checks.length}))},null,2));assert(passed);
}finally{await server.close();}
