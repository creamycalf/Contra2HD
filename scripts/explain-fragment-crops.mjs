import fs from 'node:fs';
const stage=Number(process.argv[2]),frame=Number(process.argv[3]),d=JSON.parse(fs.readFileSync(`output/production-3-residual-audit/stage-${stage}/diagnosis-${frame}.json`));
for(const f of d.fragments.filter(f=>f.y>=180))for(let dy=0;dy<f.height;){
 const sy=f.sy+dy,y=f.y+dy,height=Math.min(f.height-dy,8-sy%8);dy+=height;
 const candidates=d.canonical.filter(c=>c.signatures.length===4&&Array.from({length:height},(_,yy)=>yy).every(yy=>{
  const row=d.background.rows[y+yy],localY=(sy+yy)%8;if(!row||row.fineY!==localY)return false;
  for(let dx=0;dx<f.width;dx++){const col=Math.floor((f.x+dx+row.fineX)/8),index=Math.floor((f.sx+dx)/8),sig=d.background.tiles[row.tiles[col]]?.signature;if(sig!==c.signatures[index])return false;for(let v=1;v<4;v++)if(sig.includes(String(v))&&c.palettes[index][v]!==row.palettes[col][v])return false;}return true;
 }));
 const covered=d.mask.slice(y*256+f.x,y*256+f.x+f.width).filter(v=>v).length;
 if(covered<f.width&&f.x>=8&&f.x+f.width<248)console.log({x:f.x,y,sy,height,covered,matches:candidates.map(c=>c.id)});
}
