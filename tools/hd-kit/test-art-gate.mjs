import fs from 'node:fs';
import assert from 'node:assert/strict';
import {encodePng} from '../../scripts/png-utils.mjs';
import {gate} from './art-gate.mjs';
const root='output/art-gate/regression';fs.mkdirSync(root,{recursive:true});
const pixels=Buffer.alloc(120*120*4);
for(let y=0;y<120;y++)for(let x=0;x<120;x++) {
  const i=(y*120+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=120;pixels[i+3]=y>=12&&y<108&&x>=12&&x<108?255:0;
}
fs.writeFileSync(`${root}/valid.png`,encodePng(120,120,pixels));
const shifted=Buffer.alloc(pixels.length);
for(let y=0;y<108;y++)pixels.copy(shifted,(y+12)*120*4,y*120*4,(y+1)*120*4);
fs.writeFileSync(`${root}/shifted.png`,encodePng(120,120,shifted));
const seam=Buffer.from(pixels);for(let y=0;y<120;y++)seam.fill(255,(y*120+119)*4,(y*120+120)*4);
fs.writeFileSync(`${root}/seam.png`,encodePng(120,120,seam));
const valid={id:'valid',image:`${root}/valid.png`,nativeSize:[16,16],transparent:true,tileable:true,toneRange:[100,140],requiresFoot:true,footMask:`${root}/valid.png`,pixelsPerNative:6,requiresAnchors:true,anchors:[{pixel:[12,12],native:[2,2],scale:6,origin:[0,0]}]};
const assets=[valid,
  {...valid,id:'density',nativeSize:[32,32]},
  {...valid,id:'foot',footMask:`${root}/shifted.png`},
  {...valid,id:'alpha',image:`${root}/seam.png`},
  {...valid,id:'tiling',image:`${root}/seam.png`,transparent:false},
  {...valid,id:'tone',toneRange:[0,50]},
  {...valid,id:'anchors',anchors:[{pixel:[12,12],native:[20,20],scale:6,origin:[0,0]}]},
  {...valid,id:'missing-foot',footMask:undefined},
  {...valid,id:'zero-anchor-scale',anchors:[{pixel:[0,0],native:[0,0],scale:0,origin:[0,0]}]},
  {...valid,id:'shape-match',nativeAspectTolerance:.1},
  {...valid,id:'shape-stretched',nativeSize:[8,16],nativeAspectTolerance:.1},
  {...valid,id:'invalid-shape-tolerance',nativeAspectTolerance:-.1},
  {...valid,id:'1080-boundary',nativeSize:[96/4.5,96/4.5]},
  {...valid,id:'1080-below',nativeSize:[96/4.49,96/4.49]},
  {...valid,id:'far-boundary',nativeSize:[48,48],sceneLayer:'far'},
  {...valid,id:'far-below',nativeSize:[49,49],sceneLayer:'far'}
];
fs.writeFileSync(`${root}/spec.json`,JSON.stringify({assets}));
const report=await gate(`${root}/spec.json`,root);
assert.equal(report.assets[0].status,'pass');
for(const check of ['density','foot','alpha','tiling','tone','anchors'])assert.equal(report.assets.find(r=>r.id===check).checks[check].status,'fail');
assert.equal(report.assets.find(r=>r.id==='missing-foot').status,'needs-evidence');
assert.equal(report.assets.find(r=>r.id==='zero-anchor-scale').checks.anchors.status,'fail');
assert.equal(report.assets.find(r=>r.id==='shape-match').checks.shape.status,'pass');
assert.equal(report.assets.find(r=>r.id==='shape-stretched').checks.shape.status,'fail');
assert.match(report.assets.find(r=>r.id==='invalid-shape-tolerance').error,/nativeAspectTolerance/);
for(const id of ['1080-boundary','far-boundary'])assert.equal(report.assets.find(r=>r.id===id).checks.density.status,'pass');
for(const id of ['1080-below','far-below'])assert.equal(report.assets.find(r=>r.id===id).checks.density.status,'fail');
console.log('PASS: six negative checks, valid asset, missing evidence, invalid anchor scale and three optional shape checks');
