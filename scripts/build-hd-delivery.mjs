import {build} from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

// Reuse the local runtime license only for a matching Node build.
const license='output/releases/SuperC-HD-eight-stage-trial-2026-11-30/licenses/node-LICENSE.txt';
if(process.platform!=='win32'||process.version!=='v20.14.0'||!fs.existsSync(license))
 throw Error('The portable runtime requires Windows Node 20.14.0 and its local license.');
const name=process.argv[2]||'SuperC-HD-8';
if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Invalid delivery name');
const root=path.resolve('output/releases',name);
if(fs.existsSync(root))throw Error('Choose a fresh output name');
const dist=path.join(root,'dist');
fs.mkdirSync(root,{recursive:true});
await build({configFile:false,build:{outDir:dist,emptyOutDir:false,copyPublicDir:false}});
function copy(source,target){
 const file=path.join(root,target);
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.copyFileSync(source,file,fs.constants.COPYFILE_EXCL);
}
function walk(dir,visit){
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,e.name);
  if(e.isDirectory())walk(p,visit);
  else if(e.isFile())visit(p);
 }
}
walk('public/hdpack',p=>{
 const target=path.relative('public',p).replaceAll('\\','/');
 if(!/\.(png|jpg|json)$/i.test(target)||/gemini-|provenance|audit23/i.test(target))return;
 if(target.endsWith('.json')){
  const data=JSON.parse(fs.readFileSync(p,'utf8'));
  const text=JSON.stringify(data,(_key,value)=>typeof value==='string'&&/^[A-Za-z]:[\\/]/.test(value)?undefined:value);
  fs.mkdirSync(path.dirname(path.join(dist,target)),{recursive:true});
  fs.writeFileSync(path.join(dist,target),text,{flag:'wx'});
 }else copy(p,'dist/'+target);
});
for(const asset of ['roms/superc.nes','assets/portrait_p1.jpg','assets/portrait_p2.jpg'])copy('public/'+asset,'dist/'+asset);
copy(process.execPath,'runtime/node.exe');
copy('scripts/serve-build.mjs','scripts/serve-build.mjs');
copy('node_modules/jsnes/LICENSE','licenses/jsnes-LICENSE.txt');
copy(license,'licenses/node-LICENSE.txt');
fs.writeFileSync(path.join(root,'START-GAME.cmd'),'@echo off\r\ncd /d "%~dp0"\r\n"%~dp0runtime\\node.exe" "%~dp0scripts\\serve-build.mjs" --port=0 --open\r\nif errorlevel 1 pause\r\n');
fs.writeFileSync(path.join(root,'使用说明.txt'),[
 '超级魂斗罗 · 八关高清版','',
 '请将整个文件夹解压到本地，双击 START-GAME.cmd。游戏在默认浏览器打开，无需联网或另装 Node。',
 '关闭游戏后，关闭本地服务窗口即可退出。服务仅监听本机。','',
 '单人或双人均可从第一关开始，也可通过上方菜单选关。沿用每人 99 命的设置。',
 '高清模式可选原比例和宽屏拉伸。默认宽屏。菜单、结尾、FC 原版和分屏对比保留原比例。',
 '环境动态可以随时关闭。开启系统减少动态效果时，默认关闭。','',
 '1P　方向键或 WASD 移动，J 或 Z 射击，K 或 X 跳跃，Enter 开始，左 Shift 选择。',
 '2P　TFGH 移动，N 射击，M 跳跃，R 开始，右 Shift 选择。',
 '顶部按钮可暂停、重置、调整亮度与声音。数字键 1、2、3 切换高清、分屏对比、FC 原版。',
 '保留原游戏逻辑、音乐和音效。部分未匹配的动作或转场会沿用原画面。','',
 '本地交付文件包含项目已有的游戏数据和素材，请仅在授权范围内使用。'
].join('\r\n'),'utf8');
const files=[];
walk(root,p=>{
 const data=fs.readFileSync(p);
 files.push({path:path.relative(root,p).replaceAll('\\','/'),size:data.length,sha256:createHash('sha256').update(data).digest('hex')});
});
fs.writeFileSync(path.join(root,'FILES-SHA256.json'),JSON.stringify(files,null,2));
console.log(root,files.length,files.reduce((s,f)=>s+f.size,0));
