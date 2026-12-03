import fs from 'node:fs';
// Provenance is populated with exact submitted prompts by the production session.
const root='output/whole-map-redesign/production-5';
fs.mkdirSync(root,{recursive:true});
console.log(root);
