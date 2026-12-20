import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),root=path.join(project,'dist');
if(!fs.existsSync(path.join(root,'index.html'))){console.error('缺少构建文件，请先运行 npm run build。');process.exit(1);}
const arg=process.argv.find(x=>x.startsWith('--port=')),port=arg?Number(arg.slice(7)):5178;
if(!Number.isInteger(port)||(port!==0&&port<1024)||port>65535)throw Error('Invalid local port');
const mime={'.ogg':'audio/ogg','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.nes':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),candidate=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!candidate.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
  const file=fs.realpathSync(candidate);if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile()){res.writeHead(403);res.end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache','X-SuperC-Build':'eight-stage-trial'});
  if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404);res.end('Not found');}
});
server.on('error',e=>{console.error('本地游戏服务启动失败：'+e.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>{const url='http://127.0.0.1:'+server.address().port;console.log('超级魂斗罗 · 八关试玩版\n'+url+'\n关闭此窗口可停止服务。');if(process.argv.includes('--open'))execFile('powershell.exe',['-NoProfile','-Command',`Start-Process '${url}'`],{windowsHide:true},error=>{if(error)console.error('请在浏览器打开上面的地址。');});});
