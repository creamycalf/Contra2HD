import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import jsnes from 'jsnes';
const root='output/production-7/widescreen';fs.mkdirSync(root,{recursive:true});
const rom=fs.readFileSync('public/roms/superc.nes'),results=[];
for(const mode of ['solo','coop']){
 const movie=fs.readFileSync(`output/controller-validation/${mode}-eight-stages-fullcredits.fm2`,'utf8');assert(!movie.includes('\nsavestate '));
 const pads=movie.split(/\r?\n/).filter(l=>l.startsWith('|')).slice(0,12000).map(l=>l.split('|').slice(2,4).map(p=>[...p].reduce((m,c,i)=>m|(c!=='.'&&c!==' '?1<<(7-i):0),0)));
 const nes=new jsnes.NES({onFrame:()=>{},onAudioSample:()=>{}});nes.loadROM(rom.toString('binary'));
 const edges=[],newEnemies=[],towerFrames=[];let previous=null;
 for(let frame=0;frame<pads.length;frame++){
  const pad=pads[frame];for(let p=1;p<=2;p++)for(let b=0;b<8;b++)nes[pad[p-1]&(1<<b)?'buttonDown':'buttonUp'](p,b);
  nes.frame();const r=nes.cpu.mem,cameraX=r[0x63]*256+r[0xfd],cameraY=r[0x82]*240+r[0xfc];
  const bullets=Array.from({length:16},(_,i)=>({state:r[0x5a8+i],x:r[0x588+i],y:r[0x578+i],vx:r[0x618+i]<128?r[0x618+i]:r[0x618+i]-256,weapon:r[0x5b8+i]&15}));
  const enemies=Array.from({length:14},(_,i)=>({type:r[0x6d8+i],routine:r[0x668+i],x:r[0x53c+i],y:r[0x522+i]}));
  if(r[0x18]===4&&r[0x38]===3&&r[0x1f]===0){
   if(r[0x50]===0&&cameraX>=2040&&cameraX<=2080&&cameraY===336&&towerFrames.length<3)towerFrames.push(frame+1);
   if(previous&&previous.stage===r[0x50]){
    for(let i=0;i<16;i++){const before=previous.bullets[i],after=bullets[i];if(before.state===1&&before.x>=248&&before.vx>0&&after.state===0&&after.x<8&&edges.length<30)edges.push({frame:frame+1,stage:r[0x50]+1,slot:i,cameraX,before,after,scope:'Observed state removal coinciding with unsigned X wrap at original viewport edge; not an execution-PC trace.'});}
    for(let i=0;i<14;i++)if((previous.enemies[i].type===127||previous.enemies[i].routine===0)&&enemies[i].type!==127&&enemies[i].routine>0&&enemies[i].x>=232&&newEnemies.length<30)newEnemies.push({frame:frame+1,stage:r[0x50]+1,slot:i,cameraX,...enemies[i]});
   }
  }
  previous={stage:r[0x50],bullets,enemies};
 }
 results.push({mode,inputSha256:crypto.createHash('sha256').update(movie).digest('hex'),frames:pads.length,towerFrames,rightEdgeBulletRemovals:edges,edgeEnemyActivations:newEnemies});
}
const report={status:'NATIVE-LIMITS-CONFIRMED-NOT-WIDESCREEN-IMPLEMENTED',scope:'Original power-on controller inputs only. No RAM writes, state injection, ROM patch or extrapolated gameplay. Recorded removals are state observations, not proof of a specific executed branch.',romSha256:crypto.createHash('sha256').update(rom).digest('hex'),nativeViewport:{w:256,h:240},requiredAtNativeHeight:{ratio16to9:{w:240*16/9,h:240},ratio16to10:{w:384,h:240}},sourceEvidence:[{file:'references/nes-super-c/src/bank-0.asm',label:'handle_player_bullet',restriction:'8-bit X position; cmp #$08 after addition removes wrapped bullets; overhead #$1a lifetime and charged flame #$0a range are weapon rules, not viewport bounds.'},{file:'references/nes-super-c/src/bank-3.asm',label:'update_enemy_pos / apply_x_velocity',restriction:'8-bit screen-relative coordinates, cmp #$06 removes enemies on the native left edge.'},{file:'references/nes-super-c/src/bank-4.asm',label:'horizontal_level / check_screen_enemies_for_pos',restriction:'Screen-enemy loading tied to X_SCROLL checkpoint and next native screen; a wider renderer does not activate the extra world.'}],results};
fs.writeFileSync(`${root}/native-bounds-audit.json`,JSON.stringify(report,null,2));
assert(results.every(r=>r.towerFrames.length===3&&r.rightEdgeBulletRemovals.length>0));
console.log(results.map(r=>({mode:r.mode,towerFrames:r.towerFrames,bulletEdgeSamples:r.rightEdgeBulletRemovals.length,enemyEdgeSamples:r.edgeEnemyActivations.length})));
