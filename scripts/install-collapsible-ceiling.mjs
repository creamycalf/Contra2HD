import fs from 'node:fs';
const root='public/hdpack/props/collapsible-ceiling',evidence='output/whole-map-redesign/collapsible-ceiling',native=JSON.parse(fs.readFileSync(`${evidence}/solo/native-evidence.json`));
fs.mkdirSync(root,{recursive:true});fs.copyFileSync(`${evidence}/coupler-v2.png`,`${root}/coupler-v2.png`);
const image='/hdpack/props/collapsible-ceiling/coupler-v2.png';
const origins=[2896,2176].flatMap(y=>Array.from({length:10},(_,i)=>({x:816+i*16,y})));
const frames=native.variants.map(({id,columns,rows,signatures,palettes})=>({id,kind:'collapsible-ceiling',stage:4,columns,rows,signatures,palettes,worldOrigins:origins,minAnchorVotes:2,image,cell:0,atlasColumns:1,atlasRows:1,bounds:{x:0,y:1,w:16,h:14}}));
fs.writeFileSync(`${root}/manifest.json`,JSON.stringify({scope:'Only original bank-a 2c ceiling world placements. Complete visible CHR/palette proof and at least two anchors; original 2d falling sprite shares identical coupler artwork.',frames},null,2));
const path='public/hdpack/enemies/manifest.json',m=JSON.parse(fs.readFileSync(path));m.pages=m.pages.filter(p=>p.id!=='collapsible-ceiling-v2');m.pages.push({id:'collapsible-ceiling-v2',kind:'native',image,columns:1,rows:1,frames:[{code:98,cell:0,nativeBounds:{x:-8,y:-6,width:16,height:14},chrPattern:native.falling.chrPattern,recoil:true}]});fs.writeFileSync(path,JSON.stringify(m,null,2));
console.log({frames:frames.length,origins:origins.length,fallingFrame:native.falling.frame});
