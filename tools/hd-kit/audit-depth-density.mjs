import fs from 'node:fs';
const manifest=JSON.parse(fs.readFileSync('public/hdpack/scenes/depth/manifest.json'));
const assets=manifest.planes.map(p=>{
 const file=`public${p.image}`,bytes=fs.readFileSync(file);
 if(bytes.toString('ascii',1,4)!=='PNG')throw Error(`PNG required: ${file}`);
 const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20),overscan=p.view==='overhead'?1.12:1.28;
 // Match NativeDepthRenderer's cover scale, including the hidden crop margin.
 const nativeScale=Math.max(256/width,240/height)*overscan,density=1/nativeScale;
 return {stage:p.stage,image:p.image,width,height,overscan,density,status:density>=3?'候选':'否定',minimum:3,minimumSameAspectSize:{width:Math.ceil(width*3/density),height:Math.ceil(height*3/density)}};
});
fs.writeFileSync('verification/hd-kit/depth-runtime-density.json',JSON.stringify({status:'候选',method:'Source PNG dimensions divided by actual backdrop cover scale including overscan. No resizing. Decorative background minimum3 per 2026-12-04 direction; no resizing. Density check only.',assets},null,2));
console.log(assets.map(a=>({stage:a.stage,density:a.density,status:a.status})));

