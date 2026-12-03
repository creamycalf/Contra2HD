/** Experimentally verified for the bundled ROM's first-stage 1P sample only. */
export const PROFILE_SHA256='8a32772433528b52c54018cb4a84d40156ff2ddd9d82035bbfbb60737765d8fd';
export interface BoundPlayer {x:number;y:number;camera:number;facingLeft:boolean;pose:'idle'|'run'|'prone'|'up'|'jump'|'unsupported';frame:number;active:boolean;aim:number;flags:number}
export function readBoundPlayer(r:ArrayLike<number>,profileVerified:boolean):BoundPlayer {
 const flags=r[0xb0],aim=r[0xba],moving=r[0xac]===1||r[0xac]===255;
 const active=profileVerified&&r[0x18]===4&&r[0x50]===0&&r[0x19]===0;
 let pose:BoundPlayer['pose']='unsupported';
 if(active&&[0,1,2,128].includes(flags)) {
   if(flags!==0)pose='jump';
   else if(aim===5||aim===7)pose='prone';
   else if(aim===0||aim===12)pose='up';
   else if(aim===2||aim===10)pose=moving?'run':'idle';
 }
 const frame=pose==='run'?Math.max(0,((r[0xb4]-2)*2+(r[0xb6]>=3?1:0)))%8:pose==='jump'?(r[0xb4]*2+(r[0xb6]>=3?1:0))%4:0;
 return{x:r[0xcc],y:r[0xce],camera:r[0xfd],facingLeft:aim===7||aim===10||aim===12,pose,frame,active,aim,flags};
}


