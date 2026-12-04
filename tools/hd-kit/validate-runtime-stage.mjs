import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';
import {importTs} from '../../scripts/lib/import-ts.mjs';
import {collisionOracle} from './collision-oracle.mjs';
const stage=Number(process.argv[2]||2),mode=process.argv[3]||'solo',trace=process.argv.includes('--trace');
assert(stage>=1&&stage<=8&&['solo','coop'].includes(mode));
const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts');
const {NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts');
const {NativeWorldMapResolver}=await importTs('src/emu/NativeWorldMapResolver.ts');
const {readNativeCollision}=await importTs('src/emu/NativeCollisionReader.ts');
const rom=fs.readFileSync('public/roms/superc.nes'),data=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json'));
const romSha256=crypto.createHash('sha256').update(rom).digest('hex');assert.equal(romSha256,data.romSha256);
const mask=JSON.parse(fs.readFileSync(`output/masks/stage-${stage}/mask.json`)),codes=fs.readFileSync(`output/masks/stage-${stage}/collision-codes.bin`);
assert.equal(mask.romSha256,romSha256);
const movie=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8');assert(!movie.includes('\nsavestate '));
const pads=movie.split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const nes=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});nes.loadROM(rom.toString('binary'));
const observer=new NativeSceneObserver(nes),bg=new NativeBackgroundObserver(nes.ppu,false),resolver=new NativeWorldMapResolver(data.levels),oracle=collisionOracle();
let currentFrame=0,dmaWrites=[];const writes=Array(256).fill(null),writeGroups={};
if(trace){const write=nes.cpu.write,dma=nes.ppu.sramDMA;nes.cpu.write=function(address,value){if(address>=0x400&&address<0x500)writes[address-0x400]={frame:currentFrame,pc:this.REG_PC,value};return write.call(this,address,value);};nes.ppu.sramDMA=function(value){const result=dma.call(this,value);dmaWrites=writes.slice();return result;};}
let samples=0,compared=0,mismatches=0,staticCompared=0,staticMismatches=0,terminal=null;const failures=[],histogram={};
for(let frame=0;frame<pads.length;frame++){
 currentFrame=frame+1;
 bg.enabled=(frame+1)%120===0;
 for(let p=1;p<=2;p++)for(let b=0;b<8;b++)nes[pads[frame][p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);
 nes.frame();const r=observer.ram;
 if(r[0x18]===4&&(stage===8?r[0x38]===8&&r[0x51]===1:r[0x50]===stage)){terminal={frame:frame+1,stage:r[0x50]+1,completed:r[0x51]===1};break;}
 if(!bg.enabled||r[0x18]!==4||r[0x38]!==3||r[0x50]!==stage-1)continue;samples++;
 const rows=new Map(resolver.resolve(stage,r,bg.rows).map(row=>[row.y,row]));
 for(let y=16;y<224;y+=16)for(let x=16;x<240;x+=16){
  const actual=readNativeCollision(r,x,y),expected=oracle.read(r,x,y);compared++;
  histogram[actual.code]=(histogram[actual.code]||0)+1;
  if(actual.code!==expected.code||actual.address!==null&&(actual.address!==expected.address||actual.localX!==expected.localX||actual.localY!==expected.localY)){mismatches++;if(failures.length<40)failures.push({frame:frame+1,x,y,actual,expected});}
  const row=rows.get(y),ppu=bg.rows[y];if(!row||!ppu||row.columns?.[Math.floor((x+ppu.fineX)/8)]===false||actual.irq&&actual.address===null)continue;
  const wx=row.worldX+x,wy=row.worldY;if(wx<0||wx>=mask.width||wy<0||wy>=mask.height)continue;
  const code=codes[wy*mask.width+wx];if(code===255)continue;staticCompared++;
  if(actual.code!==code){staticMismatches++;const lastWrite=actual.address===null?null:dmaWrites[actual.address-0x400],group=`${lastWrite?.pc??'unknown'}/${code}->${actual.code}`;writeGroups[group]=(writeGroups[group]||0)+1;if(failures.length<(trace?5000:40))failures.push({kind:'static-disagreement',frame:frame+1,x,y,wx,wy,staticCode:code,actual,chr:ppu.indices[Math.floor((x+ppu.fineX)/8)],ppuLocalY:ppu.coarseY*8+ppu.fineY,...(trace?{lastWrite,bank:nes.cpu.mem[0x32],sourceMode:row.sourceMode}: {})});}
 }
}
const report={status:compared>0&&mismatches===0?'候选':'否定',stage,mode,romSha256,inputSha256:crypto.createHash('sha256').update(movie).digest('hex'),oracleAddress:oracle.address,samples,compared,mismatches,staticCompared,staticMismatches,histogram,writeGroups,terminal,failures,scope:'Original power-on route, DMA snapshots vs isolated original-ROM get_bg_collision CPU at120-frame samples. Static ROM logical256-row codes compared only for matched source columns. Does not validate overhead wall/neighbor rules, player collision or visible landing geometry; no campaign RAM/state injection.'};
fs.writeFileSync(`verification/hd-kit/stage-${stage}-${mode}-collision-runtime${trace?'-trace':''}.json`,JSON.stringify(report,null,2));
console.log({...report,failures:failures.length});assert(compared>0&&mismatches===0&&terminal);
