import fs from 'node:fs';
/** Preserve independent local-cell observations from both controller movies.
 * Revised captures include the native spider lock and quake scroll phases.
 * Changed columns are excluded by the resolver before recording a proof. */
export function stageThreeWorldSources(){
 const values=[];
 for(const mode of ['solo','coop'])for(const prefix of ['live','live-stage3-revised','live-stage3-fortress']){
  const file=`output/whole-level-maps/${prefix}-${mode}/stage-3-variants.json`;
  if(prefix!=='live'&&!fs.existsSync(file))continue;
  values.push(...JSON.parse(fs.readFileSync(file)));
 }
 return [...new Map(values.map(v=>[`${v.sourceMode||'static'}/${v.cell}/${v.chrIndex}/${v.paletteSlot}/${v.signature}/${v.palette.join(',')}`,v])).values()];
}
