import {createServer} from 'vite';
import assert from 'node:assert/strict';
const [pw,stage,frames,manifest,root,...flags]=process.argv.slice(2);
assert(pw&&stage&&frames&&manifest&&root,'Usage: playwright stage frames manifest output [--coop --layers --continuous-from=N]');
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
try{
 await server.listen();
 process.argv=['node','check-whole-scene-candidate.mjs',pw,stage,frames,'--url=http://127.0.0.1:5189',`--candidate-manifest=${manifest}`,`--output=${root}`,...flags];
 await import('./check-whole-scene-candidate.mjs');
}finally{await server.close();}
