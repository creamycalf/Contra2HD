// node scripts/package-pc.mjs P8 P9 : new PC folder from the last release plus the current program.
// The base folder is never modified and an existing target is refused.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {build} from 'vite';import {execFileSync} from 'node:child_process';
const [,,from,to]=process.argv,base=`output/releases/SuperC-HD-PC-${from}`,out=`output/releases/SuperC-HD-PC-${to}`;
if(!from||!to||fs.existsSync(out)||fs.existsSync(out+'.zip'))throw Error('需要旧版号和一个尚不存在的新版号');
const tmp='output/package-build';
await build({configFile:false,logLevel:'warn',build:{outDir:tmp,emptyOutDir:true,copyPublicDir:false}});
const keep=new Set(fs.readFileSync('scripts/pc-boot-images.txt','utf8').split(/\s+/));
// Art goes in as lossless WebP: GitHub refuses release files over 2 GB.
fs.cpSync(base,out,{recursive:true,filter:p=>!p.toLowerCase().endsWith('.png')||keep.has(p.replaceAll('\\','/').split('/dist').pop())});
console.log(execFileSync('py',['scripts/pack-webp.py',base+'/dist',out+'/dist'],{encoding:'utf8'}).trim());
for(const f of fs.readdirSync(base+'/dist',{recursive:true}))if(f.endsWith('.png')&&!fs.existsSync(out+'/dist/'+f)&&!fs.existsSync(out+'/dist/'+f.slice(0,-4)+'.webp'))throw Error('缺图 '+f);
for(const f of fs.readdirSync(out+'/dist/assets'))if(/^index-.*\.(js|css)$/.test(f))fs.unlinkSync(out+'/dist/assets/'+f);
fs.cpSync(tmp,out+'/dist',{recursive:true});
fs.copyFileSync('scripts/desktop.cjs',out+'/resources/app/main.cjs');
const guide=out+'/使用说明.txt';let text=fs.readFileSync(guide,'utf8');
if(!text.includes('选择比尔或兰斯'))text=text.replace('剧情模式支持选关','单人开始时可选择比尔或兰斯，两人能力相同，双人固定 1P 比尔、2P 兰斯。\n剧情模式支持选关');
fs.writeFileSync(guide,text);
const list=[];
(function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){
 const p=path.join(dir,e.name);if(e.isDirectory()){walk(p);continue}
 const name=path.relative(out,p).replaceAll('\\','/');if(name==='FILES-SHA256.json')continue;
 const b=fs.readFileSync(p);list.push({path:name,size:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')});
}})(out);
list.sort((a,b)=>a.path<b.path?-1:1);fs.writeFileSync(out+'/FILES-SHA256.json',JSON.stringify(list,null,2));
console.log(out,list.length,'files');
