import fs from 'node:fs';import {spawnSync} from 'node:child_process';
const results=[];
for(const mode of ['solo','coop']){
 const events=JSON.parse(fs.readFileSync(`output/production-3-${mode}-continuous/report.json`)).events;
 const files=fs.readdirSync(`output/production-3-${mode}-visual`);
 for(let stage=1;stage<=8;stage++){
  const clear=events.find(e=>e.stage===stage&&e.game===4&&e.level===4),end=events.find(e=>e.frame>clear.frame&&(e.stage!==stage||e.level!==4)).frame-1;
  const start=Math.max(...files.map(f=>f.match(new RegExp(`^stage-${stage}-frame-(\\d+)\\.state\\.json$`))).filter(Boolean).map(m=>Number(m[1])).filter(f=>f<end-90));
  if(!Number.isFinite(start))throw Error('No prior capture');
  const r=spawnSync(process.execPath,['scripts/check-native-fade.mjs',process.argv[2],mode,String(stage),String(start),String(end)],{encoding:'utf8'});
  results.push({mode,stage,start,end,passed:r.status===0,output:r.stdout,error:r.stderr});console.log({mode,stage,start,end,passed:r.status===0});
  fs.writeFileSync('output/native-reference/all-fades-verification.json',JSON.stringify(results,null,2));
 }
}
if(results.some(r=>!r.passed))process.exitCode=1;
