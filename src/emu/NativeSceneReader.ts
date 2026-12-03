/** Addresses checked against the bundled ROM's sprite tables and OAM output.
 * These are presentation snapshots, never a second simulation of gameplay. */
// US PRG SHA-1 verified; local CHR retained for the existing art identities.
export const NATIVE_ROM_SHA256='c9cb2aab9363775d17e40880487394e019db1b4fae66ba92f0d95a3a690c6ee3';
export interface NativeActor {
 kind:'player'|'enemy'|'projectile'; slot:number; code:number; x:number; y:number;
 attr:number; visible:boolean; state:number; type:number; animation:number;
 surface:number; aim:number; weapon:number; invincibility:number;
}
export interface NativeScene {
 supported:boolean; gameRoutine:number; levelRoutine:number; stage:number;
 overhead:boolean; demo:boolean; paused:boolean; frame:number;
 camera:{x:number;y:number;screenX:number;screenY:number;vertical:boolean};
 players:NativeActor[]; enemies:NativeActor[]; projectiles:NativeActor[];
 lives:number[]; playerCount:number;
}
export function readNativeScene(r:ArrayLike<number>,verified:boolean):NativeScene {
 const players=Array.from({length:2},(_,slot):NativeActor=>({
  kind:'player',slot,code:r[0x518+slot],x:r[0x54c+slot],y:r[0x532+slot],attr:r[0x566+slot],
  visible:r[0x518+slot]!==0,state:r[0xa0+slot],type:slot,animation:r[0xb4+slot],
  surface:r[0xb2+slot],aim:r[0xba+slot],weapon:r[0xb8+slot],invincibility:r[0xd4+slot],
 }));
 const enemies=Array.from({length:14},(_,slot):NativeActor=>({
  kind:'enemy',slot,code:r[0x508+slot],x:r[0x53c+slot],y:r[0x522+slot],attr:r[0x556+slot],
  visible:r[0x508+slot]!==0&&r[0x668+slot]!==0,state:r[0x668+slot],type:r[0x6d8+slot],
  animation:r[0x710+slot],surface:0,aim:0,weapon:0,invincibility:0,
 }));
 // These eight slots are the sprites actually submitted to OAM. The sixteen
 // logical bullet slots at $0568 are multiplexed by the ROM; drawing all of
 // those would create bullets that the original frame did not display.
 const projectiles=Array.from({length:8},(_,slot):NativeActor=>({
  kind:'projectile',slot,code:r[0x500+slot],x:r[0x534+slot],y:r[0x51a+slot],attr:r[0x54e+slot],
  visible:r[0x500+slot]!==0,state:0,type:0,animation:0,surface:0,aim:0,weapon:0,invincibility:0,
 }));
 return {supported:verified&&r[0x50]<8,gameRoutine:r[0x18],levelRoutine:r[0x38],stage:r[0x50],
  overhead:r[0x5d]!==0,demo:r[0x1f]!==0,paused:r[0x39]!==0,frame:r[0x1b],
  camera:{x:r[0xfd],y:r[0xfc],screenX:r[0x63],screenY:r[0x82],vertical:r[0x61]!==0},
  players,enemies,projectiles,lives:[r[0x53],r[0x54]],playerCount:r[0x20]+1};
}
