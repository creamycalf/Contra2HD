import fs from 'node:fs';import{encodePng}from'./png-utils.mjs';
const input=process.argv[2],a=JSON.parse(fs.readFileSync(input+'.json')),size=512,w=a.columns*size,h=a.rows*size,data=Buffer.alloc(w*h*4);
for(const f of a.frames)for(let y=0;y<32;y++)for(let x=0;x<32;x++){const tile=(y>>3)*4+(x>>3),v=+f.signatures[tile][y%8*8+x%8];if(!v)continue;const c=f.palettes[tile][v];for(let dy=0;dy<16;dy++)for(let dx=0;dx<16;dx++){const i=((Math.floor(f.cell/a.columns)*size+y*16+dy)*w+f.cell%a.columns*size+x*16+dx)*4;data[i]=c&255;data[i+1]=c>>8&255;data[i+2]=c>>16&255;data[i+3]=255;}}
fs.writeFileSync(input+'.png',encodePng(w,h,data));
