import fs from 'node:fs';import zlib from 'node:zlib';
// Numeric inspection of our unfiltered original-ROM PNG exports only.
// This is geometric review evidence, never collision or rendering authority.
const path=process.argv[2],b=fs.readFileSync(path),w=b.readUInt32BE(16),h=b.readUInt32BE(20),chunks=[];for(let o=8;o<b.length;){const n=b.readUInt32BE(o);if(b.toString('ascii',o+4,o+8)==='IDAT')chunks.push(b.subarray(o+8,o+8+n));o+=n+12;}const p=zlib.inflateSync(Buffer.concat(chunks));
for(const x of (process.argv[3]||'140').split(',').map(Number)){const runs=[];for(let y=0;y<h;y++){if(p[y*(w*4+1)]!==0)throw Error('Not an unfiltered native evidence PNG');const key=[...p.subarray(y*(w*4+1)+1+x*4,y*(w*4+1)+1+x*4+4)].join(',');if(runs.at(-1)?.rgba===key)runs.at(-1).end=y;else runs.push({start:y,end:y,rgba:key});}console.log(JSON.stringify({path,x,w,h,runs:runs.filter(r=>r.end-r.start>=3)},null,2));}
