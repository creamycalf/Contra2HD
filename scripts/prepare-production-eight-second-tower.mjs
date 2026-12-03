import fs from 'node:fs';
import {registrationGrid} from './lib/scene-registration-grid.mjs';
const root='output/production-8/second-tower',manifest=JSON.parse(fs.readFileSync('public/hdpack/scenes/world/manifest.json'));
// Native crop x2368..2560 proves the second slab runs x2368..2544;
// its wall and three left vents differ from the first tower.
const region={id:'stage-1-second-tower-storey-v1',stage:1,image:`/${root}/storey-v3.png`,source:'/hdpack/scenes/world/stage-1-upper-continuous-sources.json',coordinateSpace:'native-camera',registration:{x:2368,y:360,w:176,h:80},clip:{x:2320,y:352,w:256,h:88},mesh:registrationGrid([0,82,1552,1726],[0,8,160,176],[0,128,808,911],[0,8,72,80])};
manifest.regions.push(region);
fs.writeFileSync(`${root}/candidate.json`,JSON.stringify(manifest,null,2));
fs.writeFileSync(`${root}/new-materials.json`,JSON.stringify({enabled:false,regions:[region]},null,2));
console.log(region.registration);
