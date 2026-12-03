import fs from 'node:fs';import crypto from 'node:crypto';import jsnes from 'jsnes';
import {importTs} from './lib/import-ts.mjs';import {encodePng} from './png-utils.mjs';
const {NativeBackgroundObserver}=await importTs('src/emu/NativeBackgroundObserver.ts'),{NativeSceneObserver}=await importTs('src/emu/NativeSceneObserver.ts'),{NativeWorldMapResolver}=await importTs('src/emu/NativeWorldMapResolver.ts');
const mode=process.argv[2]||'solo',limit=Number(process.argv[3]||Infinity),step=Number(process.argv[4]||16),root=`output/whole-level-maps/physical-${mode}`;fs.mkdirSync(root,{recursive:true});
const rom=fs.readFileSync('public/roms/superc.nes'),levels=JSON.parse(fs.readFileSync('public/hdpack/native/levels.json'));
if(crypto.createHash('sha256').update(rom).digest('hex')!==levels.romSha256)throw Error('ROM mismatch');
const input=`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,frames=fs.readFileSync(input,'utf8').split(/\r?\n/).filter(l=>l.startsWith('|')).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
const n=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});n.loadROM(rom.toString('binary'));const scene=new NativeSceneObserver(n),bg=new NativeBackgroundObserver(n.ppu,false),resolver=new NativeWorldMapResolver(levels.levels);
const stages=levels.levels.map(l=>({stage:l.stage,w:l.width*256,h:l.height*240,rgba:Buffer.alloc(l.width*256*l.height*240*4),coverage:new Uint8Array(l.width*256*l.height*240),frames:[],sourceOffsets:new Map(),observations:0,unmatchedRows:0,phaseRejected:0}));
for(let f=0;f<Math.min(frames.length,limit);f++){
 bg.enabled=f%step===0;for(let p=1;p<=2;p++)for(let b=0;b<8;b++)n[frames[f][p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);n.frame();if(!bg.enabled)continue;
 const ram=scene.ram;if(ram[0x18]!==4||ram[0x38]!==3||ram[0x50]>=8||ram[0x61]>1)continue;
 const s=stages[ram[0x50]],cameraX=ram[0x63]*256+ram[0xfd],cameraY=ram[0x82]*240+ram[0xfc],matches=resolver.resolve(s.stage,ram,bg.rows);let accepted=0;
 const matchedRows=new Map(matches.map(r=>[r.y,r]));
 for(const row of bg.rows){if(!row||row.y<8||row.y>=232)continue;const match=matchedRows.get(row.y);
  // ROM bank-0 handle_y_scroll wraps at $f0. The 256px source-layout
  // coordinate remains separately recorded; it is not the rendered camera.
  if(row.fineX!==(ram[0xfd]&7)||row.coarseX!==(ram[0xfd]>>3)||row.fineY!==((ram[0xfc]+row.y)&7)){s.phaseRejected++;continue;}
  const wy=cameraY+row.y;if(wy<0||wy>=s.h)continue;accepted++;
  const authorized=match?.worldX===cameraX;
  if(authorized){const offset=match.worldY-wy;s.sourceOffsets.set(offset,(s.sourceOffsets.get(offset)||0)+1);}else s.unmatchedRows++;
  for(let col=0;col<32;col++){const tile=bg.tiles[row.tiles[col]],palette=row.palettes[col];if(!tile||palette.length!==4)continue;
   for(let dx=0;dx<8;dx++){const sx=col*8-row.fineX+dx,x=cameraX+sx;if(sx<8||sx>=248||x<0||x>=s.w)continue;const i=wy*s.w+x;if(s.coverage[i])continue;
    s.coverage[i]=authorized&&match.columns?.[col]!==false?2:1;const value=tile.pixels[row.fineY*8+dx],color=palette[value];s.rgba[i*4]=color&255;s.rgba[i*4+1]=color>>8&255;s.rgba[i*4+2]=color>>16&255;s.rgba[i*4+3]=value?255:0;
   }
  }
 }
 s.observations+=accepted;s.frames.push({frame:f+1,cameraX,cameraY,mapY:ram[0x74],yScreen:ram[0x82],scroll:[ram[0xfd],ram[0xfc]],accepted,sourceTransforms:[...new Set(matches.map(r=>`${r.worldX}:${r.worldY-r.y}`))]});
 if(f%8000===0)console.log({frame:f+1,stage:s.stage,cameraX,cameraY,accepted});
}
const report={status:'DIAGNOSTIC-PHYSICAL-CAMERA-EVIDENCE',input,frameLimit:Math.min(frames.length,limit),step,source:'bank-0.asm handle_y_scroll wraps Y_SCROLL at $f0 and updates Y_SCREEN; bank-f x/y writers use different source row handling. Original layout identities remain independent authorization.',scope:'First observed native background only, no OAM sprites. All captured rows must match native scroll phase. Coverage green=original layout source matched; amber=actual observation without static source match (may include dynamic background objects). Transparent unobserved areas are separately counted. Does not certify dynamic regions, every source state or final art.',stages:[]};
for(const s of stages){fs.writeFileSync(`${root}/stage-${s.stage}-observed.png`,encodePng(s.w,s.h,s.rgba));fs.writeFileSync(`${root}/stage-${s.stage}-frames.json`,JSON.stringify(s.frames));const mask=Buffer.alloc(s.coverage.length*4);for(let i=0;i<s.coverage.length;i++)if(s.coverage[i]){const known=s.coverage[i]===2;mask[i*4]=known?54:196;mask[i*4+1]=known?160:153;mask[i*4+2]=known?130:65;mask[i*4+3]=255;}fs.writeFileSync(`${root}/stage-${s.stage}-coverage.png`,encodePng(s.w,s.h,mask));report.stages.push({stage:s.stage,w:s.w,h:s.h,samples:s.frames.length,acceptedRows:s.observations,unmatchedRows:s.unmatchedRows,phaseRejected:s.phaseRejected,observedPixels:s.coverage.reduce((a,b)=>a+(b?1:0),0),unmatchedPixels:s.coverage.reduce((a,b)=>a+(b===1?1:0),0),sourceOffsets:[...s.sourceOffsets]});}
fs.writeFileSync(`${root}/report.json`,JSON.stringify(report,null,2));console.log(report.stages);
