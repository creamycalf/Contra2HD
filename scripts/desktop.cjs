const {app, BrowserWindow, protocol, net} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname,'../../dist');
protocol.registerSchemesAsPrivileged([{scheme:'superc',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true,corsEnabled:true}}]);
const testing=process.argv.includes('--hidden-game-test');
let game;
if (!app.requestSingleInstanceLock()) app.quit();
else {
 app.on('second-instance',()=>{if(game){game.restore();game.focus()}});
 app.on('window-all-closed',()=>app.quit());
 app.whenReady().then(()=>{
  protocol.handle('superc',req=>{
   const url=new URL(req.url);
   let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
   if(url.host!=='game'||!file.startsWith(root+path.sep)||file.slice(root.length).includes(':'))return new Response(null,{status:403});
   // Release packages store the art as lossless WebP under the same name.
   if(file.endsWith('.png')&&!fs.existsSync(file))file=file.slice(0,-4)+'.webp';
   return net.fetch(pathToFileURL(file).href);
  });
  game=new BrowserWindow({icon:path.join(__dirname,'superc.ico'),show:!testing,width:1280,height:780,minWidth:800,minHeight:540,backgroundColor:'#060e14',webPreferences:{backgroundThrottling:!testing,sandbox:true,nodeIntegration:false,contextIsolation:true}});

  game.setMenu(null);
  game.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  game.webContents.on('will-navigate',e=>e.preventDefault());
  game.webContents.on('before-input-event',(e,k)=>{
   if(k.type==='keyDown'&&(k.key==='F11'||k.alt&&k.key==='Enter')){
    e.preventDefault();if(!k.isAutoRepeat)game.setFullScreen(!game.isFullScreen());
   }
  });
  game.loadURL('superc://game/index.html');
 });
}
