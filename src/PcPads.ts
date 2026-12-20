import type {NesButtonName} from './emu/NesCore';
type Player=1|2;
type Key={player:Player;button:NesButtonName};
type Dispatch=(id:string,p:Player,b:NesButtonName,down:boolean)=>void;
export class PcPads {
 private held=new Map<string,Key>();
 private previous=new Set<string>();
 private slots:(number|undefined)[]=[undefined,undefined];
 private label='';
 private active=true;
 constructor(private send:Dispatch,private menu:(b:NesButtonName)=>void,private options:()=>void){
  window.addEventListener('blur',()=>{this.active=false;this.flush()});
  window.addEventListener('focus',()=>{this.active=true});
 }
 flush(){
  for(const [id,k] of this.held)this.send(id,k.player,k.button,false);
  this.held.clear();
 }
 poll(inMenu:boolean){
  if(!this.active||document.hidden||!navigator.getGamepads)return;
  const list=Array.from(navigator.getGamepads()).filter((v):v is Gamepad=>!!v&&v.connected);
  for(let i=0;i<2;i++)if(!list.some(p=>p.index===this.slots[i]))this.slots[i]=undefined;
  for(const pad of list)if(!this.slots.includes(pad.index)){
   const free=this.slots.indexOf(undefined);if(free>=0)this.slots[free]=pad.index;
  }
  const assignment=(document.getElementById('assignment') as HTMLSelectElement).value;
  const flip=(document.getElementById('layout') as HTMLSelectElement).value==='flip';
  const next=new Map<string,Key>(),names:string[]=[];
  const pressed=new Set<string>();
  for(const pad of list){
   const slot=this.slots.indexOf(pad.index);if(slot<0||assignment==='off')continue;
   const player:Player=slot===(assignment==='swap'?1:0)?1:2;
   names.push(player+'P · '+pad.id.split(' (')[0].slice(0,36));
   const b=(i:number)=>!!pad.buttons[i]?.pressed;
   const gear='gear:'+pad.index;
   if(b(4)&&b(5)){
    pressed.add(gear);
    if(!this.previous.has(gear))this.options();
   }
   const [x,y]=pad.axes;
   const states:Record<NesButtonName,boolean>={
    LEFT:b(14)||x<-.42,RIGHT:b(15)||x>.42,UP:b(12)||y<-.42,DOWN:b(13)||y>.42,
    A:b(0),B:b(1)||b(2),START:b(9),SELECT:b(8)
   };
   for(const key of Object.keys(states) as NesButtonName[]){
    if(!states[key])continue;
    const id='pad:'+pad.index+':'+key;
    pressed.add(id);
    if(inMenu){if(!this.previous.has(id))this.menu(key);continue}
    if(!this.previous.has(id)||this.held.has(id))
     next.set(id,{player,button:flip&&key==='A'?'B':flip&&key==='B'?'A':key});
   }
  }
  const label=names.join('　 /　 ')||(assignment==='off'?'仅键盘':'接入手柄后按任意键识别');
  if(label!==this.label){
   this.label=label;
   for(const id of ['pad-info','devices'])document.getElementById(id)!.textContent=label;
  }
  for(const [id,k] of this.held){
   const n=next.get(id);
   if(!n||n.player!==k.player||n.button!==k.button){this.send(id,k.player,k.button,false);this.held.delete(id)}
  }
  for(const [id,k] of next)if(!this.held.has(id))this.send(id,k.player,k.button,true);
  this.held=next;this.previous=pressed;
 }
}
