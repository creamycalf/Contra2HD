import fs from 'node:fs';
import path from 'node:path';
const [planFile,choicesFile,reportFile]=process.argv.slice(2);
const plan=JSON.parse(fs.readFileSync(planFile)),choices=JSON.parse(fs.readFileSync(choicesFile));
const manifestFile='public/hdpack/candidates/refine/manifest.json',manifest=JSON.parse(fs.readFileSync(manifestFile));
const results=[];
for(const p of plan){
 const id=path.basename(p.out),choice=choices[id];if(!choice)throw Error(`Missing explicit selection ${id}`);
 const meta=JSON.parse(fs.readFileSync(`${p.out}/reference.json`)),measurement=JSON.parse(fs.readFileSync(`${p.out}/measurement.json`));
 const selected=measurement.reports.find(r=>r.source===`generated-${choice}.png`);
 if(!selected?.compositionAccepted||selected.density<4.5||selected.boundaryMaxChannelDifference!==0||selected.boundaryMaxLuminanceDifference!==0)throw Error(`Unqualified selection ${id}`);
 const last=selected.tested.at(-1),image=`/hdpack/candidates/refine/${id}.png`;
 fs.copyFileSync(`${p.out}/${selected.output}`,`public${image}`);
 const patch={id,region:p.region,rect:p.rect,image,compositionAccepted:true,runtimeAccepted:false,visualAccepted:false,SSIM:last.SSIM,density:selected.density,reference:`${p.out}/reference.json`,preserveRects:meta.preserveRects||[],scope:'Offline installed-painting composition/edge/seam checks only. Native contact, character inspection and intact/destroyed object state screenshots pending; no automatic accepted preset.'};
 manifest.patches=manifest.patches.filter(r=>r.id!==id&&r.image!==image);manifest.patches.push(patch);
 results.push({id,selected:choice,rect:p.rect,density:selected.density,SSIM:last.SSIM,edges:last.edges,boundaryMaxChannelDifference:selected.boundaryMaxChannelDifference,boundaryMaxLuminanceDifference:selected.boundaryMaxLuminanceDifference,preserveRects:patch.preserveRects,reference:patch.reference,image,provenance:`${p.out}/provenance.json`});
}
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(reportFile,JSON.stringify({status:'候选',scope:'Batch offline art production; source and opaque-region edge checks do not certify ROM collision or whole-stage quality.',results},null,2)+'\n');console.log(results.map(r=>({id:r.id,SSIM:r.SSIM,density:r.density,edges:r.edges.maxError})));
