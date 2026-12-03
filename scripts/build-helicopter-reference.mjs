import fs from 'node:fs';import {encodePng} from './png-utils.mjs';
const rom=fs.readFileSync('public/roms/superc.nes'),debug=fs.readFileSync('output/rom-audit/reference-build/restored.dbg','utf8'),capture=JSON.parse(fs.readFileSync('output/movie-presentation/frame-9600.json'));
const root='output/boss-references/stage-1';fs.mkdirSync(root,{recursive:true});
function address(name){const line=debug.split(/\r?\n/).find(l=>l.startsWith('sym\t')&&l.includes(`name="${name}"`)&&l.includes('val='));if(!line)throw Error(name);const cpu=parseInt(line.match(/val=0x([\da-f]+)/i)[1],16);return 16+2*8192+cpu-0x8000;}
const tilePixels=Array.from({length:256},(_,tile)=>{const o=131088+4*1024+tile*16;return Array.from({length:64},(_,i)=>((rom[o+(i>>3)]>>(7-i%8))&1)|(((rom[o+(i>>3)+8]>>(7-i%8))&1)<<1));});
const start=address('helicopter_draw_00'),tilemap=[...rom.subarray(start,address('helicopter_core_animate'))],columns=28,rows=tilemap.length/28,signatures=tilemap.map(t=>tilePixels[t].join(''));if(!Number.isInteger(rows))throw Error('Helicopter table size');
const votes=new Map();for(const row of capture.background.rows){if(!row||row.fineY!==0)continue;for(let col=0;col<32;col++){const signature=capture.background.tiles[row.tiles[col]]?.signature;if(!signature||!/[123]/.test(signature))continue;for(let i=0;i<signatures.length;i++){if(signatures[i]!==signature)continue;const x=col*8-row.fineX-i%columns*8,y=row.y-Math.floor(i/columns)*8,key=x+':'+y;votes.set(key,(votes.get(key)||0)+1);}}}
const best=[...votes].sort((a,b)=>b[1]-a[1])[0],origin=best[0].split(':').map(Number);console.log({origin,matches:best[1],core:capture.scene.enemies.find(e=>e.type===33)});
const palettes=tilemap.map((_,i)=>{const y=origin[1]+Math.floor(i/columns)*8,row=capture.background.rows[y],col=row?Math.round((origin[0]+i%columns*8+row.fineX)/8):-1;return row?.palettes[col]||capture.palette.slice(8,12);});
function render(name,tiles,w,h,pals){const scale=4,rgba=Buffer.alloc(w*8*scale*h*8*scale*4),width=w*8*scale;for(let i=0;i<tiles.length;i++)for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=tilePixels[tiles[i]][y*8+x];if(!v)continue;const c=pals[i][v];for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){const q=(((Math.floor(i/w)*8+y)*scale+dy)*width+(i%w*8+x)*scale+dx)*4;rgba[q]=c&255;rgba[q+1]=c>>8&255;rgba[q+2]=c>>16&255;rgba[q+3]=255;}}fs.writeFileSync(`${root}/${name}.png`,encodePng(width,h*8*scale,rgba));}
render('helicopter-body-native',tilemap,columns,rows,palettes);
fs.writeFileSync(`${root}/body.json`,JSON.stringify({stage:1,columns,rows,tilemap,signatures,palettes,originEvidence:{capture:'frame-9600',origin,matches:best[1]},source:'Original verified PRG helicopter_draw_00 and local CHR banks 4-7. Live body anchor matched by CHR identity.'},null,2));
const grid=Array(64*30).fill(0);for(let i=0;i<tilemap.length;i++)grid[(15+Math.floor(i/28))*64+3+i%28]=tilemap[i];
const rotorFrames=[];
for(let cycle=0;cycle<2;cycle++)for(let frame=0;frame<6;frame++){
 let pos=address('helicopter_core_bg_tile_'+String(frame).padStart(2,'0'));
 while(rom[pos]<128){const x=rom[pos++],y=rom[pos++],length=rom[pos++];for(let i=0;i<length;i++)grid[y*64+x+i]=rom[pos++];}
 if(cycle===0)continue;
 const cols=34,rows=12,tiles=[],colors=[];for(let y=14;y<26;y++)for(let x=0;x<34;x++){tiles.push(grid[y*64+x]);colors.push(y>=15&&x>=3&&x<31?palettes[(y-15)*28+x-3]:capture.palette.slice(8,12));}
 render('helicopter-rotor-'+frame,tiles,cols,rows,colors);rotorFrames.push({frame,columns:cols,rows,tiles,signatures:tiles.map(t=>tilePixels[t].join('')),palettes:colors});
}
fs.writeFileSync(`${root}/rotor-frames.json`,JSON.stringify({stage:1,frames:rotorFrames,bodyOffset:{x:24,y:8},coreOffset:{x:160,y:56},dynamicRegions:[{kind:'bay',x:64,y:56,width:40,height:32},...[0,1,2,3].map(i=>({kind:'turret',slot:i,x:104+i*24,y:48,width:16,height:16}))]},null,2));
// The moving door and turret rectangles are independent original PPU writes.
const parts=[];
for(let f=0;f<4;f++){const p=address('helicopter_bay_frame_0'+f),tiles=[...rom.subarray(p,p+20)];parts.push({kind:'bay',frame:f,columns:5,rows:4,tiles});}
const turretTiles=[[0xbe,0xbf,0xc0,0xc1],[0x52,0x53,0x5e,0x5f],[0xba,0xbb,0xbc,0xbd],[0xc2,0xc3,0xc4,0xc5]];
for(let f=0;f<4;f++)parts.push({kind:'turret',frame:f,columns:2,rows:2,tiles:turretTiles[f]});
const sheet=Buffer.alloc(1024*1024*4);
for(const [cell,p]of parts.entries()){
 p.cell=cell;p.signatures=p.tiles.map(t=>tilePixels[t].join(''));p.palette=capture.palette.slice(8,12);
 const zoom=Math.min(224/(p.columns*8),224/(p.rows*8)),ox=cell%4*256+(256-p.columns*8*zoom)/2,oy=Math.floor(cell/4)*256+(256-p.rows*8*zoom)/2;
 for(let yy=0;yy<p.rows*8*zoom;yy++)for(let xx=0;xx<p.columns*8*zoom;xx++){
  const x=Math.floor(xx/zoom),y=Math.floor(yy/zoom),v=tilePixels[p.tiles[Math.floor(y/8)*p.columns+Math.floor(x/8)]][y%8*8+x%8];if(!v)continue;const color=p.palette[v],q=(Math.floor(oy+yy)*1024+Math.floor(ox+xx))*4;sheet[q]=color&255;sheet[q+1]=color>>8&255;sheet[q+2]=color>>16&255;sheet[q+3]=255;
 }
}
fs.writeFileSync(`${root}/parts.png`,encodePng(1024,1024,sheet));fs.writeFileSync(`${root}/parts.json`,JSON.stringify({columns:4,rows:4,parts},null,2));
