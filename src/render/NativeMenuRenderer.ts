import type {NesCore} from '../emu/NesCore';

const areas=[
 {name:'烈火前哨',en:'FORT FIRESTORM',line:'穿过风暴中的防线，深入被占领的军事基地。',color:'#e4b181'},
 {name:'第一基地',en:'FIRST BASE',line:'沿设施走廊推进，突破重装防御。',color:'#8dcbd0'},
 {name:'雨林腹地',en:'JUNGLE',line:'穿越潮湿密林与河床，追踪隐藏的威胁。',color:'#b5c991'},
 {name:'地下要塞',en:'INNER BASE',line:'进入工业深井，向设施内部继续推进。',color:'#91c3cb'},
 {name:'绝壁',en:'THE CLIFF',line:'攀越岩壁，逼近受到异形侵蚀的高地。',color:'#bfc0aa'},
 {name:'巢穴入口',en:'ENTRY TO HQ',line:'穿过生物化的防线，进入未知区域。',color:'#a6c79d'},
 {name:'异形总部',en:'HEADQUARTERS',line:'深入巢穴，清除潜伏在黑暗中的威胁。',color:'#b3b6e0'},
 {name:'最后核心',en:'THE FINAL STAGE',line:'抵达入侵的源头，终结这场战争。',color:'#c5a7cf'},
];

/** Presentation only: selection, reveal timing, stage cards, score and Continue
 * remain driven by the original ROM. Repeated render calls never advance time. */
export class NativeMenuRenderer {
 private logo=new Image();private backdrop=new Image();private ready=false;
 private environments=new Map<number,HTMLCanvasElement>();
 private titleSurface=document.createElement('canvas');private logoSurface=document.createElement('canvas');
 private composed=document.createElement('canvas');private composedKey='';private composedActive=false;
 async load():Promise<void>{
  this.logo.src='/hdpack/ui/title-logo-v1.png';this.backdrop.src='/hdpack/ui/v2/title-background.png';
  const response=await fetch('/hdpack/scenes/depth/manifest.json');if(!response.ok)throw Error('关卡展示素材不可用');
  const manifest:{planes:{stage:number;image:string}[]}=await response.json();
  await Promise.all([this.logo.decode(),this.backdrop.decode(),...manifest.planes.map(async p=>{const image=new Image();image.src=p.image;await image.decode();const surface=document.createElement('canvas');surface.width=1024;surface.height=960;this.cover(surface.getContext('2d')!,image,0,0,1024,960);this.environments.set(p.stage,surface);})]);
  // Rasterize scaled images once: browser image-resampling caches must not
  // change a paused frame when the same menu is rendered again.
  this.titleSurface.width=1024;this.titleSurface.height=960;const tc=this.titleSurface.getContext('2d')!;tc.imageSmoothingQuality='high';tc.drawImage(this.backdrop,0,35,1024,1024*this.backdrop.height/this.backdrop.width);
  this.logoSurface.width=700;this.logoSurface.height=Math.round(700*this.logo.height/this.logo.width);const lc=this.logoSurface.getContext('2d')!;lc.imageSmoothingQuality='high';lc.drawImage(this.logo,0,0,this.logoSurface.width,this.logoSurface.height);this.ready=true;
 }
 private cover(ctx:CanvasRenderingContext2D,image:HTMLImageElement,x:number,y:number,w:number,h:number):void{
  const scale=Math.max(w/image.width,h/image.height),sw=w/scale,sh=h/scale;
  ctx.drawImage(image,(image.width-sw)/2,(image.height-sh)/2,sw,sh,x,y,w,h);
 }
 private shade(ctx:CanvasRenderingContext2D):void{
  const g=ctx.createLinearGradient(0,0,0,960);g.addColorStop(0,'rgba(3,8,14,.35)');g.addColorStop(.42,'rgba(3,8,14,.05)');g.addColorStop(.72,'rgba(3,8,14,.75)');g.addColorStop(1,'#03080e');ctx.fillStyle=g;ctx.fillRect(0,0,1024,960);
 }
 private atmosphere(ctx:CanvasRenderingContext2D,t:number,organic:boolean):void{
  // Slow, deterministic suspended dust/spores; never full-screen flashes.
  ctx.save();ctx.fillStyle=organic?'#b6c2da':'#c9d5de';
  for(let i=0;i<28;i++){const x=(i*137.31+Math.sin(t/230+i)*18)%1024,y=(i*73.13+t*(organic?.12:.22))%760;ctx.globalAlpha=.07+.10*(.5+.5*Math.sin(i+t/140));ctx.beginPath();ctx.ellipse(x,y,organic?1.8:.8,organic?1.8:1.7,0,0,Math.PI*2);ctx.fill();}ctx.restore();
 }
 private score(r:number[],address:number):string{return [2,1,0].map(i=>r[address+i].toString(16).padStart(2,'0')).join('')+'0';}
 render(ctx:CanvasRenderingContext2D,core:NesCore,width:number,height:number):boolean{
  const key=`${this.ready}:${width}:${height}:${core.nativeScene.dmaCount}:${core.nativeScene.scene?.supported}:${core.getRam().join(',')}`;
  if(key!==this.composedKey){
   if(this.composed.width!==width||this.composed.height!==height){this.composed.width=width;this.composed.height=height;}
   this.composedActive=this.paint(this.composed.getContext('2d',{willReadFrequently:true})!,core,width,height);this.composedKey=key;
  }
  if(this.composedActive)ctx.drawImage(this.composed,0,0);return this.composedActive;
 }
 private paint(ctx:CanvasRenderingContext2D,core:NesCore,width:number,height:number):boolean{
  const s=core.nativeScene.scene,r=core.getRam();
  const intro=r[0x18]===0&&r[0x19]===1,title=r[0x18]===0&&[2,3].includes(r[0x19]),card=r[0x18]===4&&r[0x1f]===0&&[1,6,7].includes(r[0x38]);
  if(!this.ready||!s?.supported||(!intro&&!title&&!card))return false;
  const stage=Math.max(0,Math.min(7,s.stage)),area=areas[stage],t=core.nativeScene.dmaCount||0;
  ctx.save();ctx.scale(width/1024,height/960);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.fillStyle='#03080e';ctx.fillRect(0,0,1024,960);
  if(card){
   const image=this.environments.get(stage+1)||this.titleSurface;ctx.drawImage(image,0,0);this.shade(ctx);this.atmosphere(ctx,t,stage>=5);
   ctx.fillStyle=area.color;ctx.textAlign='left';ctx.font='600 18px sans-serif';ctx.fillText('SUPER C  /  FIELD OPERATIONS',64,66);
   ctx.fillStyle='rgba(225,235,245,.08)';ctx.font='800 360px sans-serif';ctx.fillText(String(stage+1).padStart(2,'0'),560,425);
   ctx.fillStyle=area.color;ctx.fillRect(66,455,52,3);ctx.font='600 22px sans-serif';ctx.fillText(`AREA ${String(stage+1).padStart(2,'0')}   /   ${area.en}`,66,502);
   ctx.fillStyle='#f0f1ed';ctx.font='700 76px sans-serif';ctx.fillText(r[0x38]===1?area.name:r[0x38]===6?'任务中断':'继续作战',60,593);
   ctx.font='24px sans-serif';ctx.fillStyle='#b1bec7';ctx.fillText(r[0x38]===1?area.line:r[0x38]===6?'防线暂时失守。':'重新投入行动，继续突破防线。',66,640);
   if(r[0x38]===7){
    for(let i=0;i<2;i++){const selected=r[0x2c]===i;ctx.fillStyle=selected?'rgba(219,188,131,.16)':'rgba(4,10,16,.55)';ctx.fillRect(66+i*455,699,430,72);ctx.strokeStyle=selected?'#dabb85':'#3d4a53';ctx.strokeRect(66+i*455,699,430,72);ctx.fillStyle=selected?'#f1d29b':'#b1bec7';ctx.font='600 26px sans-serif';ctx.fillText(i?'结束行动  /  END':'继续  /  CONTINUE',90+i*455,744);}
   }else{
    for(let i=0;i<8;i++){ctx.fillStyle=i<=stage?area.color:'rgba(187,202,215,.2)';ctx.fillRect(66+i*112,716,96,3);}
   }
   ctx.strokeStyle='rgba(190,210,225,.18)';ctx.beginPath();ctx.moveTo(66,805);ctx.lineTo(958,805);ctx.stroke();
   ctx.font='19px monospace';ctx.fillStyle='#a5b4be';ctx.fillText('HI  '+this.score(r,0x7e0),66,852);
   for(let p=0;p<2;p++){ctx.fillStyle=p?'#d59e94':'#9fc9de';ctx.fillText(`${p+1}P  ${this.score(r,0x7e3+p*3)}  /  REST ${r[0x53+p].toString().padStart(2,'0')}`,66+p*455,902);}
   ctx.restore();return true;
  }
  // Preserve the wide authored composition so both commandos remain visible.
  ctx.drawImage(this.titleSurface,0,0);this.shade(ctx);this.atmosphere(ctx,t,false);
  ctx.textAlign='center';ctx.fillStyle='#b3c2cb';ctx.font='600 17px sans-serif';ctx.fillText('THE WAR RETURNS',512,83);
  const logoWidth=this.logoSurface.width,h=this.logoSurface.height;
  if(intro){
   const phase=r[0x80];
   if(phase===1){const parity=r[0x1b]&1,scroll=r[0x83+parity],offset=parity?(256-scroll)%256:scroll;ctx.save();ctx.beginPath();ctx.rect(32,32,960,896);ctx.clip();ctx.drawImage(this.logoSurface,(1024-logoWidth)/2+(parity?-1:1)*(256-offset)*4,120,logoWidth,h);ctx.restore();}
   else if(phase>=2){ctx.save();ctx.globalAlpha=phase>=3?1:[.15,.4,.7,1][Math.min(3,r[0x82])];ctx.drawImage(this.logoSurface,(1024-logoWidth)/2,120,logoWidth,h);ctx.restore();}
   ctx.restore();return true;
  }
  ctx.drawImage(this.logoSurface,(1024-logoWidth)/2,120,logoWidth,h);
  ctx.fillStyle='#b4c0c8';ctx.font='500 21px sans-serif';ctx.fillText('深入敌后 · 终结入侵',512,689);
  for(let p=0;p<2;p++){
   const selected=r[0x22]===p,x=90+p*432;
   if(r[0x19]===3&&selected&&(r[0x3c]&8))continue;
   ctx.fillStyle=selected?'rgba(204,169,108,.13)':'rgba(7,15,22,.7)';ctx.fillRect(x,746,412,91);ctx.strokeStyle=selected?'#d6b47b':'#384650';ctx.lineWidth=selected?2:1;ctx.strokeRect(x,746,412,91);
   ctx.fillStyle=selected?'#f4ddb0':'#afbfc9';ctx.font='600 29px sans-serif';ctx.fillText(p?'双人合作':'单人作战',x+206,786);ctx.font='15px sans-serif';ctx.fillStyle=selected?'#d3c3a7':'#7c919f';ctx.fillText(p?'2 PLAYERS':'1 PLAYER',x+206,814);
  }
  ctx.font='19px sans-serif';ctx.fillStyle='#b1bec6';ctx.fillText('Shift  选择       Enter  开始',512,889);
  ctx.font='15px sans-serif';ctx.fillStyle='#6f8492';ctx.fillText('1P  WASD · J 射击 · K 跳跃       2P  TFGH · N 射击 · M 跳跃',512,927);
  ctx.restore();return true;
 }
}
