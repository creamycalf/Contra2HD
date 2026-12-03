import fs from 'node:fs';
const references=JSON.parse(fs.readFileSync('output/native-reference/player-reference-pages.json','utf8'));
const names=['01-10','11-20','21-30','31-3d'];
const pages=[];
for(let player=0;player<2;player++)for(let i=0;i<4;i++){
 const image=`/hdpack/actors/p${player+1}-native-${names[i]}-v1.png`;
 if(!fs.existsSync('public'+image))continue;
 pages.push({kind:'player',image,columns:4,rows:4,player,frames:references[i].frames});
}
const enemies=JSON.parse(fs.readFileSync('output/native-reference/enemy-reference-pages.json','utf8'));
for(const group of enemies)for(const [color,palette]of [['green',3],['red',1]]){const image=`/hdpack/actors/${group.id}-${color}-v1.png`;if(fs.existsSync('public'+image))pages.push({kind:'enemy',image,columns:4,rows:4,palette,frames:group.frames});}
if(fs.existsSync('public/hdpack/effects/manifest.json')){
 const effects=JSON.parse(fs.readFileSync('public/hdpack/effects/manifest.json'));
 for(const page of effects.pages){if(!fs.existsSync('public'+page.image)||page.frames.some(f=>!f.chrPattern?.length))throw Error('Effects require image and native CHR identity');pages.push(page);}
}
if(fs.existsSync('public/hdpack/enemies/manifest.json')){
 const enemies=JSON.parse(fs.readFileSync('public/hdpack/enemies/manifest.json'));
 for(const page of enemies.pages){if(!fs.existsSync('public'+page.image)||page.frames.some(f=>!f.chrPattern?.length))throw Error('Enemy art requires exact native CHR identity');pages.push(page);}
}
fs.writeFileSync('public/hdpack/actors/manifest.json',JSON.stringify({version:1,status:'production-draft-native-frame-bindings',timing:'Original ROM sprite codes only; no independent animation timer',coverage:pages.reduce((n,p)=>n+p.frames.length,0),pages},null,2));
console.log(`Bound ${pages.reduce((n,p)=>n+p.frames.length,0)} actor frame / palette mappings`);
