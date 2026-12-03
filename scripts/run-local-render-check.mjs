import {spawn} from 'node:child_process';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();
try{
 const code=await new Promise((resolve,reject)=>{const p=spawn(process.execPath,[process.argv[2],process.argv[3],'--url=http://127.0.0.1:5189',`--output=${process.argv[4]}`,...process.argv.slice(5)],{stdio:'inherit'});p.on('error',reject);p.on('exit',resolve);});
 process.exitCode=code??1;
}finally{await server.close();}
