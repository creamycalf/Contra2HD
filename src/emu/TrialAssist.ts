/** User-requested trial aids. Applied once during a fresh original-menu boot.
 * ROM bytes and normal simulation steps remain unchanged. */
export class TrialAssist {
 private selected=false;
 constructor(private stage:number){if(!Number.isInteger(stage)||stage<1||stage>8)throw Error('Invalid trial stage');}
 beforeFrame(r:number[]):void{
  // Original menu init has completed, before game_routine_03 starts level init.
  if(!this.selected&&r[0x18]===3){r[0x50]=this.stage-1;this.selected=true;}
 }
 finish(r:number[],players:1|2,lives=3):void{
  if(!this.selected||r[0x50]!==this.stage-1)throw Error('试玩选关初始化失败');
  // Native counter stores spare lives; zero still includes the active life.
  // On the rope the first deployment has not yet consumed its reserve.
  for(let p=0;p<players;p++)r[0x53+p]=this.stage===1&&r[0xa0+p]===6?lives:lives-1;
 }
}
