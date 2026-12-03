import type { NativeActor } from '../emu/NativeSceneReader';
import type { NativeScene } from '../emu/NativeSceneReader';
export interface NativeTile {x:number;y:number;tile:number;attr:number;recoil?:boolean}
export interface NativeSprite {compact?:boolean;id:string;code:number;name:string;referenceMatches:boolean;tiles:NativeTile[];bounds:{x:number;y:number;width:number;height:number}}
export interface NativeCatalog {version:number;romSha256:string;players:NativeSprite[];sprites:NativeSprite[]}
export interface OamTile {x:number;y:number;tile:number;attr:number}
export function actorTiles(actor:NativeActor,sprite:NativeSprite):OamTile[] {
 if(!actor.visible)return[];
 const player=actor.kind==='player';
 // ROM compact-sprite path ignores flip/recoil and propagates Y borrow to X.
 if(!player&&sprite.compact)return sprite.tiles.map(t=>({x:(actor.x-4-(actor.y<8?1:0))&255,y:(actor.y-8)&255,tile:t.tile,attr:actor.attr&0x3f}));
 return sprite.tiles.flatMap(t=>{
  const dx=(actor.attr&64)?-t.x-8:t.x, x=actor.x+dx;
  // The native player writer wraps at screen edges; the enemy writer clips X.
  if(!player&&(x<0||x>255))return[];
  const recoil=!player&&t.recoil&&(actor.attr&4)?1:0;
  const y=actor.y+t.y+recoil;
  // The normal enemy writer leaves Y hidden and does not advance OAM when
  // the signed Y addition goes above/below the screen. Players wrap instead.
  if(!player&&(y<0||y>255))return[];
  const attr=player?((t.attr&(actor.invincibility?0xfc:0xff))|(actor.attr&3))^(actor.attr&0xe0):(t.attr|(actor.attr&0x3f))^(actor.attr&0xc0);
  return[{x:x&255,y:y&255,tile:t.tile,attr}];
 });
}
/** Exact OAM tuples, not proximity or palette clustering. Identical tuples may occur when co-op players overlap. Consume each
 * exact occurrence once; missing tiles still fail closed. */
export function matchActorOam(actor:NativeActor,sprite:NativeSprite,oam:ArrayLike<number>,reserved:ReadonlySet<number>=new Set()):number[]|null {
 const tiles=actorTiles(actor,sprite),used=new Set<number>();
 for(const t of tiles){const candidates=[];for(let i=0;i<64;i++)if(!reserved.has(i)&&!used.has(i)&&oam[i*4]===t.y&&oam[i*4+1]===t.tile&&oam[i*4+2]===t.attr&&oam[i*4+3]===t.x)candidates.push(i);
  if(!candidates.length)return null;used.add(candidates[0]);}
 return [...used];
}
/** Replay only bank-6's OAM write order, including its modulo-64 overwrite.
 * The final hardware tuples must agree before any partial actor is authorized.
 * This decodes presentation ownership; it does not run AI or alter the NES. */
export function nativeOamOwnership(scene:NativeScene,ram:ArrayLike<number>,catalog:NativeCatalog,oam:ArrayLike<number>):{owners:Map<NativeActor,number[]>;conflicts:number[];writes:number} {
 const expected=Array.from(oam),owners:(NativeActor|null)[]=Array(64).fill(null),written=new Set<number>();let slot=(ram[0x24]>>2)&63,writes=0,unknown=false;
 const write=(tile:OamTile,owner:NativeActor|null)=>{const p=slot*4;expected[p]=tile.y;expected[p+1]=tile.tile;expected[p+2]=tile.attr;expected[p+3]=tile.x;owners[slot]=owner;written.add(slot);slot=(slot+49)&63;writes++;};
 // The native sentinel may itself be overwritten when the buffer wraps.
 expected[((slot-49+64)&63)*4+1]=0;
 if(ram[0x87])for(let player=ram[0x20];player>=0;player--){const gameOver=!!(ram[0xca+player]||ram[0x1f]),count=gameOver?4:Math.min(4,ram[0x53+player]);for(let i=0;i<count;i++)write({x:16+i*12+(player?176:0),y:16,tile:gameOver?[0x83,0x85,0x87,0x89][i]:0x8d,attr:player},null);}
 const draw=(original:NativeActor)=>{
  // Enemy code 1 is the empty sprite_00. Player code 1 instead selects
  // player_sprite_00, a five-tile pose used during level entrances.
  if(!original.code||original.kind!=='player'&&original.code===1)return;const sprite=(original.kind==='player'?catalog.players:catalog.sprites).find(s=>s.code===original.code);if(!sprite){unknown=true;return;}
  const actor={...original,visible:true};
  if(sprite.compact){for(const t of actorTiles(actor,sprite))write(t,original);return;}
  for(const source of sprite.tiles){const t=actorTiles(actor,{...sprite,tiles:[source]})[0];if(t){write(t,original);continue;}
   const x=actor.x+((actor.attr&64)?-source.x-8:source.x);
   // The offscreen-Y branch writes X/tile/attributes into the current slot
   // without advancing it. It can invalidate a previously wrapped owner.
   if(x>=0&&x<=255){owners[slot]=null;written.delete(slot);}
  }
 };
 for(const actor of scene.players)draw(actor);
 for(let i=23;i>=0;i--){let actor:NativeActor;if(i<8)actor=scene.projectiles[i];else if(i<22)actor=scene.enemies[i-8];else actor={kind:'enemy',slot:i-8,code:ram[0x500+i],x:ram[0x534+i],y:ram[0x51a+i],attr:ram[0x54e+i],visible:true,state:0,type:0,animation:0,surface:0,aim:0,weapon:0,invincibility:0};draw(actor);}
 const conflicts=[...written].filter(i=>[0,1,2,3].some(b=>expected[i*4+b]!==oam[i*4+b]));if(unknown)conflicts.push(-1);
 const result=new Map<NativeActor,number[]>();if(!conflicts.length)for(let i=0;i<64;i++){const owner=owners[i];if(owner){const list=result.get(owner)||[];list.push(i);result.set(owner,list);}}
 return{owners:result,conflicts,writes};
}
