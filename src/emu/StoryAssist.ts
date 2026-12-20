// Story-only loadout. Detect deployment edges, never overwrite pickups
// during ordinary play or refill the life counter on a stage transition.
export class StoryAssist {
 private previous=[0,0];
 constructor(readonly lives:number,readonly spread:boolean){}
 frame(r:number[],count:1|2){
  if(!this.spread||r[0x18]!==4||r[0x38]!==3)return;
  for(let p=0;p<count;p++){
   const state=r[0xa0+p];
   if(state===2&&this.previous[p]!==2&&(r[0xb8+p]&7)===0)r[0xb8+p]|=2;
   this.previous[p]=state;
  }
 }
}
