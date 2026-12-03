import fs from 'node:fs';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';
import {importTs} from '../../scripts/lib/import-ts.mjs';

const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts');
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts');
const {NativeWorldMapResolver}=await importTs('src/emu/NativeWorldMapResolver.ts');
const mode=process.argv[2]||'solo',output=`output/masks/stage-1/validation-${mode}.json`;
const data=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json'));
const mask=JSON.parse(fs.readFileSync('output/masks/stage-1/mask.json'));
const codes=fs.readFileSync('output/masks/stage-1/collision-codes.bin');
const nes=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});
nes.loadROM(fs.readFileSync('public/roms/superc.nes').toString('binary'));
const observer=new NativeSceneObserver(nes), bg=new NativeBackgroundObserver(nes.ppu,false),resolver=new NativeWorldMapResolver(data.levels);
const input=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8');
assert(!input.includes('\nsavestate '));
const frames=input.split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
let compared=0,mismatches=0,samples=0;const failures=[];
for(let f=0;f<frames.length;f++) {
  bg.enabled=f%120===0;
  for(let p=1;p<=2;p++)for(let b=0;b<8;b++)nes[frames[f][p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);
  nes.frame();const ram=observer.ram;
  if(ram[0x18]===4&&ram[0x50]>0)break;
  if(!bg.enabled||ram[0x18]!==4||ram[0x38]!==3||ram[0x50]!==0)continue;
  samples++;
  for(const row of resolver.resolve(1,ram,bg.rows)) {
    if(row.y%16!==0||row.y<16||row.y>=224)continue;
    for(let x=16;x<240;x+=16) {
      const col=Math.floor((x+(ram[0xfd]&7))/8);
      if(row.columns?.[col]===false)continue;
      const wx=row.worldX+x,wy=row.worldY;
      if(wx<0||wx>=mask.width||wy<0||wy>=mask.height)continue;
      const irq=row.y>=ram[0x45]&&row.y<ram[0x49];
      const sx=ram[irq?0xfa:0xfd],sy=ram[irq?0xf9:0xfc],ctrl=ram[irq?0xfb:0xff];
      if(irq&&sy===255)continue;
      const xx=(sx+x)&255, yy=(sy+row.y)%240;
      let nt=((sx+x)>255?1:0)|((sy+row.y)>=240?2:0);
      nt^=ctrl;nt=ram[0x26]?(nt>>1)&1:nt&1;
      const byte=ram[0x400+nt*128+Math.floor(yy/16)*8+Math.floor(xx/32)];
      const actual=(xx&16)?byte&15:byte>>4;
      const expected=codes[wy*mask.width+wx];compared++;
      if(actual!==expected){mismatches++;if(failures.length<20)failures.push({frame:f+1,x,y:row.y,wx,wy,expected,actual,irq,scroll:[sx,sy],chr:bg.rows[row.y]?.indices[col],thresholds:[...ram.slice(0x3d0,0x3e0)]});}
    }
  }
}
const report={status:compared>0&&mismatches===0?'pass':'fail',mode,samples,compared,mismatches,failures,scope:'Independent original power-on input, stage1, source-matched displayed rows, raw collision codes only; no state injection, no slope landing contour certification.'};
fs.writeFileSync(output,JSON.stringify(report,null,2));console.log(report);assert.equal(report.status,'pass');
