import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {encodePng} from '../../scripts/png-utils.mjs';

// bank-f calc_bg_collision_nibble uses the upper-left CHR of each 16px cell.
export function collisionCode(chr, thresholds) {
  if (chr === 255) return 0;
  const code = thresholds.findIndex(limit => chr < limit);
  assert(code >= 0, `Unterminated collision thresholds for CHR ${chr}`);
  return code;
}
export function extract(stage, output = `output/masks/stage-${stage}`) {
  const rom = fs.readFileSync('public/roms/superc.nes');
  const data = JSON.parse(fs.readFileSync('public/hdpack/native/levels.json'));
  assert.equal(crypto.createHash('sha256').update(rom).digest('hex'), data.romSha256);
  const level = data.levels.find(l => l.stage === stage);
  assert(level);
  const statePath = `output/native-reference/stage-${stage}.state.json`;
  const state = JSON.parse(fs.readFileSync(statePath));
  assert.equal(state.cpu.mem[0x50], stage - 1);
  const thresholds = state.cpu.mem.slice(0x3d0, 0x3e0);
  const width = level.width * 256, height = level.height * 256;
  const codes = Buffer.alloc(width * height, 255), materials = Buffer.alloc(width * height, 255);
  const rgba = Buffer.alloc(width * height * 4), paths = Array.from({length:16},()=>[]);
  const cells = [];
  const offset = address => 16 + level.source.bank * 8192 + address - 0x8000;
  for(let gy=0;gy<level.height;gy++) for(let gx=0;gx<level.width;gx++) {
    const screenId = rom[offset(level.source.layoutAddress) + gy*level.width+gx];
    const pointer = rom.readUInt16LE(offset(level.source.screenAddress)+screenId*2);
    if(pointer<0x8000 || pointer>=0xc000) continue;
    for(let my=0;my<8;my++) for(let mx=0;mx<8;mx++) {
      const module = rom[offset(pointer)+my*8+mx];
      for(let cy=0;cy<2;cy++) for(let cx=0;cx<2;cx++) {
        const chr=rom[offset(level.source.tileAddress)+module*16+cy*8+cx*2];
        const code=collisionCode(chr,thresholds), x=gx*256+mx*32+cx*16,y=gy*256+my*32+cy*16;
        cells.push({x,y,code,module,chr});
        paths[code].push(`M${x} ${y}h16v16h-16z`);
        for(let dy=0;dy<16;dy++) for(let dx=0;dx<16;dx++) {
          const i=(y+dy)*width+x+dx;codes[i]=code;materials[i]=module;
          rgba[i*4]=code===4?40:code?180:0;rgba[i*4+1]=code===4?120:code?200:0;
          rgba[i*4+2]=code===4?220:code?160:0;rgba[i*4+3]=code?255:0;
        }
      }
    }
  }
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(`${output}/collision-codes.bin`,codes);
  fs.writeFileSync(`${output}/material-ids.bin`,materials);
  fs.writeFileSync(`${output}/collision-native.png`,encodePng(width,height,rgba));
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width*6}" height="${height*6}" viewBox="0 0 ${width} ${height}">${paths.map((p,c)=>p.length&&c?`<path data-code="${c}" fill="${c===4?'#2878dc':'#b4c8a0'}" d="${p.join('')}"/>`:'').join('')}</svg>`;
  fs.writeFileSync(`${output}/collision-x6.svg`,svg);
  const report={stage,width,height,coordinateSpace:'ROM logical layout, 256 rows per screen',romSha256:data.romSha256,statePath,thresholds,scale:6,unknownPixels:codes.reduce((a,c)=>a+(c===255),0),cells,
    scope:'Collision code regions, not a filled terrain silhouette. Codes 6..11 need bank-f get_landing_y_pos contours. Water code4 is separate. Runtime destruction, IRQ and 240-row scroll require live validation before renderer use.'};
  fs.writeFileSync(`${output}/mask.json`,JSON.stringify(report,null,2));
  return {stage,width,height,cells:cells.length,unknownPixels:report.unknownPixels};
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/extract-mask.mjs')) {
  const stages=process.argv.includes('--all')?[1,2,3,4,5,6,7,8]:[Number(process.argv[2]||1)];
  for(const s of stages) console.log(extract(s));
}
