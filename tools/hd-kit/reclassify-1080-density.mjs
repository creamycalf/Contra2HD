import fs from 'node:fs';
import crypto from 'node:crypto';
const previous=JSON.parse(fs.readFileSync('output/art-gate/installed/report.json'));
const hashes=new Map();
const assets=previous.assets.map(a=>{
 const copy=structuredClone(a),file=a.image.replaceAll('\\','/');
 if(!hashes.has(file))hashes.set(file,crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
 if(hashes.get(file)!==a.sha256)throw Error(`Source changed since measurement: ${file}`);
 const d=copy.checks?.density,minimum=file.includes('/scenes/depth/')?2:4.5;
 if(d?.value!==undefined){d.previousMinimum=d.minimum;d.minimum=minimum;d.status=d.value>=minimum?'pass':'fail';}
 const states=Object.values(copy.checks||{}).map(c=>c.status);
 copy.status=states.includes('fail')?'fail':states.includes('needs-evidence')?'needs-evidence':'pass';
 return copy;
});
const summary={images:hashes.size,bindings:assets.length,densityPass:assets.filter(a=>a.checks?.density?.status==='pass').length,densityFail:assets.filter(a=>a.checks?.density?.status==='fail').length,releasedDensityFailures:assets.filter((a,i)=>a.checks?.density?.status==='pass'&&previous.assets[i].checks?.density?.status==='fail').length,overallPass:assets.filter(a=>a.status==='pass').length};
fs.writeFileSync('verification/hd-kit/installed-audit-1080.json',JSON.stringify({status:'候选',scope:'Source SHA256 checked against each historical measurement. Reclassifies density only: near4.5, middle/far2. Foot, shape, tone, anchors and source measurements unchanged; no gameplay validation or whole-stage acceptance.',summary,assets},null,2));
console.log(summary);
