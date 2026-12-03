import fs from 'node:fs';
const path='public/hdpack/faithful-pack.json',pack=JSON.parse(fs.readFileSync(path,'utf8'));
pack.entries=pack.entries.filter(p=>!['stage1-walkway','stage1-broken-column','stage1-steel-frame'].some(id=>p.id.startsWith(id)));
for(const id of ['stage1-walkway','stage1-broken-column','stage1-steel-frame']){
 const ref=JSON.parse(fs.readFileSync(`public/hdpack/reference/${id}.json`,'utf8')),seen=new Set();
 for(let y=0;y<ref.height;y+=32)for(let x=0;x<ref.width;x+=32){const w=Math.min(32,ref.width-x),h=Math.min(32,ref.height-y),pixels=[];for(let j=0;j<h;j++)pixels.push(...ref.pixels.slice((y+j)*ref.width+x,(y+j)*ref.width+x+w));const key=pixels.join(',');if(seen.has(key)||new Set(pixels).size<3)continue;seen.add(key);
 const name=`${id}-${x}-${y}`;fs.writeFileSync(`public/hdpack/reference/${name}.json`,JSON.stringify({width:w,height:h,pixels}));pack.entries.push({id:name,reference:`/hdpack/reference/${name}.json`,image:`/hdpack/generated/${id}.png`,cutout:id!=='stage1-walkway',crop:[x/ref.width,y/ref.height,w/ref.width,h/ref.height]});}
}
fs.writeFileSync(path,JSON.stringify(pack,null,2));console.log('Pack entries',pack.entries.length);

