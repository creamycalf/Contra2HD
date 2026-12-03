import {spawn} from 'node:child_process';
const output=process.argv.find(v=>v.startsWith('--output='))?.slice(9)||'output/production-7/built-trial';
const server=spawn(process.execPath,['scripts/serve-build.mjs','--port=5190'],{stdio:['ignore','pipe','inherit']});
try{
 await new Promise((resolve,reject)=>{server.stdout.on('data',data=>{process.stdout.write(data);if(String(data).includes('http://127.0.0.1:5190'))resolve();});server.on('error',reject);server.on('exit',code=>reject(Error(`Server exited ${code}`)));});
 await new Promise((resolve,reject)=>{const child=spawn(process.execPath,['scripts/smoke-trial-assist.mjs',process.argv[2],'--url=http://127.0.0.1:5190',`--output=${output}`],{stdio:'inherit'});child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error(`UI check exited ${code}`)));});
}finally{server.kill();}
