import fs from 'node:fs';
import ts from 'typescript';
const source=fs.readFileSync('src/render/StageStorm.ts','utf8');
const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {thunderAt}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const r='assets/candidates/storm-b/fc/';
const {results}=JSON.parse(fs.readFileSync(r+'video-1.json'));
const data=new Float32Array(results.reduce((n,s)=>n+s.clocks.length,0)*735);
let pos=0;
for(const {clocks} of results)for(const [i,clock] of clocks.entries()){
 const samples=thunderAt(clock);
 if(samples)for(let j=0;j<735;j++)data[pos+j]=samples[j]*Math.min(1,(clocks.length-i-j/735)/8);
 pos+=735;
}
fs.writeFileSync(r+'thunder.f32',Buffer.from(data.buffer),{flag:'wx'});
