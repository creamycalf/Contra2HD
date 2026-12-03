/** Diagnostic search checkpoints for one live JSNES machine. Its public JSON
 * save format omits the APU, controller and several PPU caches. Preserve the
 * complete mutable object graph, including shared tile references, instead.
 * ROM storage and callbacks are immutable and are not copied. Never used by
 * the production game or accepted in place of a power-on input replay. */
export function machineCheckpoint(machine){
 const records=[],seen=new Set(),skip=new Set([machine.rom,machine.opts,machine.ui]);
 function visit(object){
  if(!object||typeof object!=='object'||seen.has(object)||skip.has(object))return;
  seen.add(object);const array=Array.isArray(object),values=array?object.slice():{...object};records.push({object,values,array});
  for(const value of Object.values(values))visit(value);
 }
 visit(machine);
 return()=>{for(const {object,values,array}of records){
  if(array){object.length=values.length;for(let i=0;i<values.length;i++)object[i]=values[i];}
  else {for(const key of Object.keys(object))if(!(key in values))delete object[key];Object.assign(object,values);}
 }};
}
