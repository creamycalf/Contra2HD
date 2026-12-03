import fs from 'node:fs';
const root='output/production-7/tower';fs.mkdirSync(root,{recursive:true});
const inputs=[
 ['output/production-7/tower-density-v2.png','tower-full-v2.png'],
 ['C:/Users/lxx/.codex/generated_images/01a23901-2ab9-7491-869e-0876898d4a6b/exec-836f108e-5330-478e-80e5-39cd9715e01d.png','tower-upper-v3.png']
];
for(const [src,name] of inputs)fs.copyFileSync(src,`${root}/${name}`);
const png=name=>{const b=fs.readFileSync(`${root}/${name}`);return{w:b.readUInt32BE(16),h:b.readUInt32BE(20)};};
const full=png('tower-full-v2.png'),upper=png('tower-upper-v3.png');
const base=JSON.parse(fs.readFileSync('output/production-6/resolution/panels/candidate.json'));
base.regions=base.regions.filter(r=>r.id!=='stage-1-tower-density');
const source='/hdpack/scenes/world/stage-1-upper-continuous-sources.json';
function mesh(w,h,points){return{source:points.map(p=>[p[0]*w,p[1]*h]),target:points.map(p=>p.slice(2))};}
base.regions.push({id:'stage-1-tower-density-v2',stage:1,image:`/${root}/tower-full-v2.png`,source,coordinateSpace:'native-camera',registration:{x:2112,y:352,w:192,h:224},clip:{x:2112,y:352,w:192,h:224},blendLeft:16,blendRight:16,blendTop:8,blendBottom:16,mesh:mesh(full.w,full.h,[[0,0,0,0],[1,0,192,0],[0,1,0,224],[1,1,192,224],[100/1161,20/1354,24,8],[1060/1161,20/1354,176,8],[100/1161,410/1354,24,80],[1060/1161,410/1354,176,80],[0,915/1354,0,160],[1,915/1354,192,160],[0,1060/1354,0,184],[1,1060/1354,192,184]])});
base.regions.push({id:'stage-1-tower-upper-v3',stage:1,image:`/${root}/tower-upper-v3.png`,source,coordinateSpace:'native-camera',registration:{x:2112,y:352,w:192,h:168},clip:{x:2112,y:352,w:192,h:168},blendLeft:16,blendRight:16,blendTop:8,blendBottom:8,mesh:mesh(upper.w,upper.h,[[0,0,0,0],[1,0,192,0],[0,1,0,168],[1,1,192,168],[90/1340,20/1174,24,8],[1250/1340,20/1174,176,8],[90/1340,480/1174,24,80],[1250/1340,480/1174,176,80],[0,1116/1174,0,160],[1,1116/1174,192,160]])});
fs.writeFileSync(`${root}/candidate.json`,JSON.stringify(base,null,2));
fs.writeFileSync(`${root}/provenance.json`,JSON.stringify({status:'GENERATED-CANDIDATE-NOT-INSTALLED',tool:'built-in image_gen',references:['output/production-6/resolution/panels/stage1-tower-native.png','public/hdpack/scenes/world/stage-1-tower-density-v1.png'],inputs,full:{...full,averageMinimum:Math.min(full.w/192,full.h/224)},upper:{...upper,averageMinimum:Math.min(upper.w/192,upper.h/168)},scope:'Original independently authored artwork; original-map reference for placement only. Average density is not acceptance: registration local density and cross-boundary art review still required. No production manifest change.'},null,2));
console.log({full,upper});
