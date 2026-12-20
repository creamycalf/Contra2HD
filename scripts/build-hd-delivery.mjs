import {build} from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

// Reuse the local runtime license only for a matching Node build.
const license='tools/runtime/node-LICENSE.txt';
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
// Ship the album byte-for-byte, including the licenses listed in its catalog.
const album='hdpack/music/album-v2';
const catalog=JSON.parse(fs.readFileSync('public/'+album+'/manifest.json','utf8'));
const cues=[...catalog.tracks,...Object.values(catalog.cues)];
const filesByCode=new Map(cues.map(t=>[t.musicCodes[0],t.file]));
if(filesByCode.size!==15||new Set(filesByCode.values()).size!==14||
   Array.from({length:15},(_,i)=>40+i).some(id=>!filesByCode.has(id)))
 throw Error('Incomplete album-v2 catalog');
for(const t of cues){
 const data=fs.readFileSync('public/'+album+'/'+t.file);
 if(createHash('sha256').update(data).digest('hex')!==t.sha256)throw Error('Album checksum: '+t.file);
}
for(const file of new Set(['manifest.json',...catalog.licenses,...filesByCode.values()])){
 if(path.basename(file)!==file)throw Error('Invalid album filename');
 copy('public/'+album+'/'+file,'dist/'+album+'/'+file);
}
walk('public/hdpack',p=>{
 const target=path.relative('public',p).replaceAll('\\','/');
 if(target.startsWith('hdpack/music/'))return;
 if(!/\.(png|jpg|json)$/i.test(target)||/gemini-|provenance|audit23/i.test(target))return;
 if(target.endsWith('.json')){
  const data=JSON.parse(fs.readFileSync(p,'utf8'));
  const text=JSON.stringify(data,(_key,value)=>typeof value==='string'&&/^[A-Za-z]:[\\/]/.test(value)?undefined:value);
  fs.mkdirSync(path.dirname(path.join(dist,target)),{recursive:true});
  fs.writeFileSync(path.join(dist,target),text,{flag:'wx'});
 }else copy(p,'dist/'+target);
});
for(const asset of ['roms/superc.nes','assets/portrait_p1.jpg','assets/portrait_p2.jpg'])copy('public/'+asset,'dist/'+asset);
const desktop=name.startsWith('SuperC-HD-PC-');
if(desktop){
 const runtime=path.resolve(process.env.SUPERC_ELECTRON||'../../ContraHD/ContraHD-Transfer-v076/project/pc-runtime');
 fs.cpSync(runtime,root,{recursive:true,filter:f=>!['electron.exe','resources'].includes(path.basename(f))});
 const {Data,Resource,NtExecutable,NtExecutableResource}=await import('resedit');
 const pe=NtExecutable.from(fs.readFileSync(path.join(runtime,'electron.exe')),{ignoreCert:true});
 const res=NtExecutableResource.from(pe);
 const icon=Data.IconFile.from(fs.readFileSync('assets/launcher/superc.ico'));
 Resource.IconGroupEntry.replaceIconsForResource(res.entries,1,1033,icon.icons.map(i=>i.data));
 res.outputResource(pe);
 fs.writeFileSync(path.join(root,'SuperC-HD.exe'),Buffer.from(pe.generate()));
 copy('assets/launcher/superc.ico','resources/app/superc.ico');
 copy('scripts/desktop.cjs','resources/app/main.cjs');
 fs.writeFileSync(path.join(root,'resources/app/package.json'),JSON.stringify({name:'superc-hd-pc',productName:'SuperC HD PC',version:'1.0.0',main:'main.cjs'}));
 copy('node_modules/jsnes/LICENSE','licenses/jsnes-LICENSE.txt');
}else{
copy(process.execPath,'runtime/node.exe');
copy('scripts/serve-build.mjs','scripts/serve-build.mjs');
copy('node_modules/jsnes/LICENSE','licenses/jsnes-LICENSE.txt');
copy(license,'licenses/node-LICENSE.txt');
fs.writeFileSync(path.join(root,'START-GAME.cmd'),'@echo off\r\ncd /d "%~dp0"\r\n"%~dp0runtime\\node.exe" "%~dp0scripts\\serve-build.mjs" --port=5196 --open\r\nif errorlevel 1 pause\r\n');
}
fs.writeFileSync(path.join(root,'使用说明.txt'),[
 '超级魂斗罗 · 八关高清版','',
 ...(desktop?['完整解压后，双击 SuperC-HD.exe。F11 或 Alt + Enter 切换全屏。请保留同目录资源。']: [ '请将整个文件夹解压到本地，双击 START-GAME.cmd。游戏在默认浏览器打开，无需联网或另装 Node。',
 '关闭游戏后，关闭本地服务窗口即可退出。服务仅监听本机。']),'',
 '剧情模式支持选关和继续剧情。关卡起点、人数及当局金手指在本机保存。设置中可为剧情新开局选择每人 3、30 或 99 命，并可开启默认散弹枪，开局和复活时配备。闯关模式从第一关开始，每人 3 命，全员阵亡后从头挑战。',
 '高清模式可选原比例和宽屏拉伸。默认宽屏。菜单、结尾、FC 原版和分屏对比保留原比例。',
 '环境动态可以随时关闭。开启系统减少动态效果时，默认关闭。','',
 '1P　方向键或 WASD 移动，J 或 Z 射击，K 或 X 跳跃，Enter 开始，左 Shift 选择。',
 'PC 支持两个标准手柄，也可键盘和手柄混用。方向键或左摇杆移动，A 跳跃，X 或 B 射击，Start 暂停。设置中可以交换玩家和动作键，分别修改两位玩家的键盘按键。LB + RB 打开设置。Esc 返回主菜单。',
 '2P　TFGH 移动，N 射击，M 跳跃，R 开始，右 Shift 选择。',
 '顶部可暂停、打开设置或回主菜单。设置中可调整亮度与声音、重置游戏或返回主菜单。数字键 1、2、3 切换高清、分屏对比、FC 原版。',
 '保留原游戏逻辑和音效。默认使用 album-v2 全套重制音乐。可在设置中切换背景音乐，原版音效始终保留。曲目与授权说明位于 dist/hdpack/music/album-v2。高清模式结尾含童年回忆和同帧画质对比。部分未匹配的动作或转场会沿用原画面。','',
 '本地交付文件包含项目已有的游戏数据和素材，请仅在授权范围内使用。'
].join('\r\n'),'utf8');
const files=[];
walk(root,p=>{
 const data=fs.readFileSync(p);
 files.push({path:path.relative(root,p).replaceAll('\\','/'),size:data.length,sha256:createHash('sha256').update(data).digest('hex')});
});
fs.writeFileSync(path.join(root,'FILES-SHA256.json'),JSON.stringify(files,null,2));
console.log(root,files.length,files.reduce((s,f)=>s+f.size,0));
