import fs from 'node:fs';
import {registrationGrid} from './lib/scene-registration-grid.mjs';
const root='output/production-7/continuous',manifest=JSON.parse(fs.readFileSync('public/hdpack/scenes/world/manifest.json'));
manifest.regions=manifest.regions.filter(r=>!['stage-1-tower-storey-v5','stage-1-tower-supports-v5','stage-1-tower-west-transition-v5','stage-1-tower-deck-v5'].includes(r.id));
const source='/hdpack/scenes/world/stage-1-upper-continuous-sources.json';
const material=(id,file,registration,clip,mesh,extra={})=>({id,stage:1,image:`/${root}/${file}`,source,coordinateSpace:'native-camera',registration,clip,mesh,...extra});
// Replacement coverage is the complete verified static scene footprint. It
// includes original sky-decoration tuples as well as native zero background,
// while dynamic source changes and sprites remain protected by the renderer.
manifest.regions.push(material('stage-1-tower-storey-v5','tower-storey-v5.png',{x:2136,y:360,w:152,h:80},{x:2080,y:352,w:240,h:88},registrationGrid([0,100,1630,1729],[0,16,136,152],[0,128,799,910],[0,8,72,80])));
if(fs.existsSync(`${root}/tower-supports-v5.png`)){
 const b=fs.readFileSync(`${root}/tower-supports-v5.png`),w=b.readUInt32BE(16),h=b.readUInt32BE(20);
 manifest.regions.push(material('stage-1-tower-supports-v5','tower-supports-v5.png',{x:2144,y:440,w:144,h:72},{x:2080,y:440,w:240,h:72},registrationGrid([0,w],[0,144],[0,h],[0,72])));
}
if(fs.existsSync(`${root}/west-transition-v5.png`)){
 const sourceX=[0,610,880,1049],targetX=[0,64,96,112],ys=[[0,0,0,0],[210,210,210,210],[285,285,285,285],[900,600,568,568],[1270,990,865,865],[1499,1499,1499,1499]],yt=[[0,0,0,0],[20,20,20,20],[32,32,32,32],[96,64,64,64],[136,104,88,88],[160,160,160,160]],mesh={source:[],target:[]};
 for(let row=0;row<ys.length;row++)for(let col=0;col<sourceX.length;col++){mesh.source.push([sourceX[col],ys[row][col]]);mesh.target.push([targetX[col],yt[row][col]]);}
 manifest.regions.push(material('stage-1-tower-west-transition-v5','west-transition-v5.png',{x:2016,y:448,w:112,h:160},{x:2016,y:448,w:112,h:160},mesh,{blendLeft:12,blendBottom:16}));
}
manifest.regions.push(material('stage-1-tower-deck-v5','deck-v5.png',{x:2112,y:512,w:192,h:64},{x:2112,y:512,w:192,h:64},registrationGrid([0,2172],[0,192],[0,264,724],[0,24,64]),{blendLeft:16,blendRight:16,blendBottom:16}));
fs.writeFileSync(`${root}/candidate.json`,JSON.stringify(manifest,null,2));
// Same new regions, isolated, for the source-density gate. The final runtime
// candidate retains the production baseline and is validated separately.
fs.writeFileSync(`${root}/new-materials.json`,JSON.stringify({enabled:false,regions:manifest.regions.filter(r=>r.id.endsWith('-v5'))},null,2));
console.log(manifest.regions.filter(r=>r.id.endsWith('-v5')).map(r=>r.id));
