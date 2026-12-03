import fs from 'node:fs';import {renderNativeParts} from './lib/boss-reference.mjs';
const frames=JSON.parse(fs.readFileSync('output/production-6/mouth-pit/evidence.json')).frames;renderNativeParts('output/production-6/mouth-pit/native-five-states.png',Array.from({length:5},(_,i)=>frames.find(p=>p.state===i)),5,1,512);
