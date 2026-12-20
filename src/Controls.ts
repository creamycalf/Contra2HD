import type {NesButtonName} from './emu/NesCore';
type Keys=Record<string,NesButtonName>;
const labels:Record<NesButtonName,string>={UP:'向上 / 向上瞄准',DOWN:'向下 / 卧倒',LEFT:'向左',RIGHT:'向右',B:'射击',A:'跳跃',START:'暂停 / 继续',SELECT:'选择'};
const keyName=(code:string)=>({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'空格',ShiftLeft:'左 Shift',ShiftRight:'右 Shift'} as Record<string,string>)[code]||code.replace(/^(Key|Digit)/,'');
export function bindControls(p1:Keys,p2:Keys){
 const maps=[p1,p2],slots=maps.flatMap((m,p)=>Object.entries(m).map(([code,action])=>({p,code,action})));
 const defaults=slots.map(s=>s.code),store='superc.keys.v2';
 let keys=[...defaults],page=0,waiting=-1;
 try{
  const saved=JSON.parse(localStorage.getItem(store)||'null');
  if(Array.isArray(saved)&&saved.length===slots.length&&saved.every(k=>typeof k==='string'&&k)&&new Set(saved).size===slots.length)keys=saved;
 }catch{}
 const el=(id:string)=>document.getElementById(id)!;
 const draw=()=>{
  for(const m of maps)for(const k of Object.keys(m))delete m[k];
  el('key-grid').replaceChildren();
  const seen=new Set<string>();
  slots.forEach(({p,action},i)=>{
   maps[p][keys[i]]=action;
   if(page!==p)return;
   const row=document.createElement('div'),btn=document.createElement('button');
   row.textContent=labels[action]+(seen.has(action)?' · 备用':'');seen.add(action);
   btn.textContent=keyName(keys[i]);btn.onclick=()=>{draw();waiting=i;const b=el('key-grid').querySelectorAll('button')[i-slots.findIndex(s=>s.p===page)];b.textContent='请按键…';b.focus()};
   row.append(btn);el('key-grid').append(row);
  });
  const legend=document.querySelector('.controls-legend')!;
  legend.replaceChildren();
  for(const [label,actions] of [['移动',['UP','LEFT','DOWN','RIGHT']],['射击',['B']],['跳跃',['A']],['暂停',['START']]] as const){
   const hint=document.createElement('span');
   const title=document.createElement('strong');title.textContent=label+' ';
   hint.append(title,actions.map(action=>keyName(keys[slots.findIndex(s=>s.p===0&&s.action===action)])).join(' '));
   legend.append(hint);
  }
  el('kb1').setAttribute('aria-pressed',String(!page));el('kb2').setAttribute('aria-pressed',String(!!page));
  el('key-note').textContent='选择动作后按下新键，重复的按键会自动交换。';
  waiting=-1;
 };
 const save=()=>{localStorage.setItem(store,JSON.stringify(keys));draw()};
 el('kb1').onclick=()=>{page=0;draw()};el('kb2').onclick=()=>{page=1;draw()};
 el('defaults').onclick=()=>{keys=[...defaults];save()};
 el('options').addEventListener('close',draw);
 window.addEventListener('keydown',e=>{
  if(waiting<0)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='Escape'){draw();return}
  if(!e.code||/^(Digit[123]|F\d+|Tab|Meta.*|Control.*|Alt.*)$/.test(e.code)){el('key-note').textContent='这是保留键，请换一个键，或按 Esc 取消。';return}
  const old=keys.indexOf(e.code);if(old>=0)keys[old]=keys[waiting];
  keys[waiting]=e.code;save();
 },true);
 draw();
}
