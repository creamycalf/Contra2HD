import fs from 'node:fs';
const root='public/hdpack/bosses',jagger=JSON.parse(fs.readFileSync(`${root}/stage-6/manifest.json`)),face=JSON.parse(fs.readFileSync(`${root}/stage-6-face/manifest.json`));
// bank-8 jagger_froid_tile_tbl writes bottom-to-top strips; they are the
// same exact CHR as the authored whole boss. Exclude the surrounding cave
// and floor from entrance ownership, retaining every native zero inside.
const spans=[[0,14],[0,14],[0,14],[0,14],[0,14],[1,12],[2,10],[2,10],[3,8],[3,8],[4,6],[4,6],[4,6],[5,4]],dynamicRegions=[];
for(let y=0;y<14;y++){const[x,n]=spans[y];if(x)dynamicRegions.push({x:0,y:y*8,width:x*8,height:8,kind:'outside-native-entrance'});if(x+n<14)dynamicRegions.push({x:(x+n)*8,y:y*8,width:(14-x-n)*8,height:8,kind:'outside-native-entrance'});}
const entrance={stage:6,enemyType:101,activeStates:[5],anchorMinMatches:2,uniqueAnchor:true,wholeFrames:true,frames:[jagger.frames[0]],dynamicRegions,parts:{columns:1,rows:1,image:'',parts:[]},provenance:{source:'references/nes-super-c/src/bank-8.asm jagger_froid_tile_tbl',art:'Existing generated whole Jagger frame; crop placement follows exact native CHR, no new image or motion synthesis'}};
fs.mkdirSync(`${root}/stage-6-entrance`,{recursive:true});fs.writeFileSync(`${root}/stage-6-entrance/manifest.json`,JSON.stringify(entrance,null,2));
jagger.activeMinState=6;face.activeMinState=2;face.sceneryFrames=[0];face.alternateActivation={enemyType:101,states:[2,3,4,5,6],frames:[3]};
fs.writeFileSync(`${root}/stage-6/manifest.json`,JSON.stringify(jagger,null,2));fs.writeFileSync(`${root}/stage-6-face/manifest.json`,JSON.stringify(face,null,2));
