import fs from 'node:fs';import zlib from 'node:zlib';import {encodePng} from './png-utils.mjs';
// Reads only our unfiltered original-ROM evidence exports; no generated artwork
// is altered. Production crops retain exact native geometry and provenance.
function readExport(path){const b=fs.readFileSync(path),w=b.readUInt32BE(16),h=b.readUInt32BE(20),chunks=[];for(let o=8;o<b.length;){const n=b.readUInt32BE(o);if(b.toString('ascii',o+4,o+8)==='IDAT')chunks.push(b.subarray(o+8,o+8+n));o+=12+n;}const raw=zlib.inflateSync(Buffer.concat(chunks)),rgba=Buffer.alloc(w*h*4);for(let y=0;y<h;y++){if(raw[y*(w*4+1)]!==0)throw Error('Unexpected export PNG filter');raw.copy(rgba,y*w*4,y*(w*4+1)+1,(y+1)*(w*4+1));}return{w,h,rgba};}
const root='output/whole-level-maps/physical-art-reference';fs.mkdirSync(root,{recursive:true});
const regions=[{id:'stage-2-entry',stage:2,x:0,y:2640,w:256,h:480},{id:'stage-2-blue-green-transition',stage:2,x:0,y:2240,w:256,h:480},{id:'stage-6-entry',stage:6,x:0,y:2640,w:256,h:480},{id:'stage-4-entry-shaft',stage:4,x:768,y:2400,w:256,h:480},{id:'stage-4-full-shaft',stage:4,x:768,y:0,w:256,h:3120}];
regions.push({id:'stage-2-olive-lower',stage:2,x:0,y:1760,w:256,h:560},{id:'stage-2-olive-middle',stage:2,x:0,y:1280,w:256,h:560},{id:'stage-2-bridge',stage:2,x:0,y:720,w:256,h:640},{id:'stage-2-gate',stage:2,x:0,y:240,w:256,h:560});
regions.push({id:"stage-3-entry",stage:3,x:0,y:0,w:512,h:240},{id:"stage-3-entry-continuation",stage:3,x:448,y:0,w:512,h:240},{id:'stage-3-forest-continuation',stage:3,x:448,y:0,w:1024,h:240},{id:'stage-3-water-west',stage:3,x:1408,y:0,w:1024,h:240},{id:'stage-3-water-east',stage:3,x:2368,y:0,w:1024,h:240});
regions.push({id:'stage-3-cliff-west',stage:3,x:3328,y:0,w:1024,h:240},{id:'stage-3-cliff-east',stage:3,x:4288,y:0,w:832,h:240});
regions.push({id:'stage-4-entry-corridor',stage:4,x:0,y:2880,w:1024,h:240});
regions.push({id:'stage-4-shaft-lower-middle',stage:4,x:768,y:1920,w:256,h:544},{id:'stage-4-shaft-middle',stage:4,x:768,y:1360,w:256,h:624},{id:'stage-4-shaft-upper',stage:4,x:768,y:720,w:256,h:704},{id:'stage-4-shaft-exit',stage:4,x:768,y:240,w:256,h:544});
regions.push({id:'stage-5-cliff-entry',stage:5,x:0,y:1120,w:256,h:560},{id:'stage-5-cliff-middle',stage:5,x:0,y:624,w:256,h:624},{id:'stage-5-cliff-upper',stage:5,x:0,y:128,w:256,h:560});
regions.push({id:'stage-5-roof-west',stage:5,x:0,y:0,w:1024,h:640},{id:'stage-5-roof-east',stage:5,x:960,y:240,w:640,h:560});
regions.push({id:'stage-6-lower-continuation',stage:6,x:0,y:2160,w:256,h:544},{id:'stage-6-bone-middle',stage:6,x:0,y:1680,w:256,h:544});
regions.push({id:'stage-7-throat',stage:7,x:0,y:1504,w:256,h:688},{id:'stage-8-entry-continuous',stage:8,x:0,y:720,w:768,h:240});
for(const r of regions){const source=`output/whole-level-maps/physical-solo/stage-${r.stage}-observed.png`,image=readExport(source),pixels=Buffer.alloc(r.w*r.h*4);for(let y=0;y<r.h;y++)image.rgba.copy(pixels,y*r.w*4,((r.y+y)*image.w+r.x)*4,((r.y+y)*image.w+r.x+r.w)*4);fs.writeFileSync(`${root}/${r.id}.png`,encodePng(r.w,r.h,pixels));r.source=source;r.scope='Original actually displayed background pixels. Transparent does not imply empty space; inspect coverage. Background enemies, guns and dynamic structures must not be baked into static art.';}
fs.writeFileSync(`${root}/regions.json`,JSON.stringify({coordinateSpace:'native-camera',regions},null,2));console.log(regions);

