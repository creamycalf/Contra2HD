// node tools/trailer/survey.mjs <lab.js> <states> <out> <from> <to> <step> : small HD stills to choose clips from.
import fs from 'node:fs';import {open} from './cap.mjs';
const [,,LAB,ST,OUT,a,b,k]=process.argv;fs.mkdirSync(OUT,{recursive:true});
const g=await open(LAB,ST,640,360);try{for(let f=+a;f<+b;f+=+k){const s=g.before(f-30);if(!s)continue;await g.load(s);await g.run(s.f,f,0);const im=await g.still(.8);fs.writeFileSync(`${OUT}/${String(f).padStart(5,'0')}.jpg`,im)}}finally{await g.close()}
