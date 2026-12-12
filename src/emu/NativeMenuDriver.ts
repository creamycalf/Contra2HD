/** Selects the requested original menu option using controller pulses only.
 * Menu progress is read from the ROM, not assumed from hard-coded frame delays. */
export class NativeMenuDriver {
 private frame=0;
 private cooldown=0;
 constructor(private players:1|2,private showEntrance=false){}
 public next(r:ArrayLike<number>):{button:'START'|'SELECT'|null;done:boolean}{
  this.frame++;
  const done=r[0x18]===4&&r[0x38]===3&&r[0x20]===this.players-1&&(this.showEntrance||Array.from({length:this.players},(_,p)=>r[0xa0+p]===2&&r[0x518+p]!==0).every(Boolean));
  if(done)return{button:null,done:true};
  if(this.frame>2000)throw Error('原版菜单未进入预期模式');
  if(this.cooldown>0){this.cooldown--;return{button:null,done:false};}
  let button:'START'|'SELECT'|null=null;
  if(this.frame>4&&r[0x18]===0){
   if(r[0x19]===1)button='START';
   else if(r[0x19]===2)button=r[0x22]===this.players-1?'START':'SELECT';
  }
  if(button)this.cooldown=4;
  return{button,done:false};
 }
}
