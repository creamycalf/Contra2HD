/* Super C HD trailer. 60 fps, 150 BPM: 24 frames per beat. Runs in the page (render.cjs) and is read by audio.py for cues. Framework from the Contra HD v149 trailer. */
const B=24,W=1920,H=1080;
const SC=[['open',0,12],['hd',12,20],['logo',20,28],['cmp',28,52],['depth',52,72],['rush',72,96],['story',96,114],['chal',114,122],['thirty',122,140],['boss',140,172],['phone',172,180],['end',180,192]];
const TOTAL=192*B;
const CMP=[['c1',1440,'要塞外围','混凝土、钢架，全部重画'],['c3',24540,'雨林','枝叶、水面，焕然一新'],['c7',74040,'白骨祭坛','每一颗头骨，都有了细节'],['c8',87230,'异形核心','最后的敌人，从墙里爬出来']];
// clip, first frame, title, caption, [label,x,y,tip x,tip y,far?]
const DEPTH=[
 ['d1',8950,'探照灯扫过夜空','雷云翻滚，远处的大桥灯火未灭',[['远景',1130,250,980,120,1],['近景',300,700,420,830,0]]],
 ['d3',27960,'瀑布在远山后流动','人往前跑，远山慢慢退',[['远景',1150,330,1030,470,1],['近景',260,560,330,690,0]]],
 ['d5',52640,'列车疾驰，飞鸟掠过','云雾一层一层往后退',[['远景',1130,250,960,400,1],['近景',250,520,330,640,0]]],
 ['d8',82420,'巢穴深处，火星飘动','管道、拱顶、地面，各走各的',[['远景',1180,300,1050,430,1],['近景',300,760,390,900,0]]]];
const RUSH=[['r1',2030,'要塞外围','FORT',.5,.55,1.4],['r2',14980,'第一基地','FIRST BASE',.5,.45,1.25],['r3',23080,'雨林腹地','JUNGLE',.45,.6,1.4],['r4',34180,'地下基地','INNER BASE',.45,.55,1.4],['r5',47720,'绝壁','THE CLIFF',.5,.5,1.3],['r6',57240,'巢穴入口','ENTRY TO HQ',.5,.5,1.25],['r7',62760,'异形总部','HEADQUARTERS',.5,.5,1.3],['r8',78880,'异形核心','THE LAIR',.5,.5,1.3]];
// clip, first frame, beats, focus x,y, zoom, speed
const BOSS=[['b1',11500,5,.0,.62,1.5,1],['b2',20340,3,.62,.4,1.35,1],['b3',29640,3,.5,.4,1.15,1],['b4',43560,3,.5,.4,1.2,1],['b5',54180,3,.5,.5,1.45,1],['b6',60900,3,.5,.25,1.4,1],['b7',74400,3,.5,.4,1.2,1],['w8',86020,4,1,.5,1.35,3],['b8',87520,5,.85,.7,1.35,1]];
// sound cues: [clip,firstFrame,frames,outFrame,gain,speed]
const CUES=[];const at=n=>SC.find(s=>s[0]===n)[1]*B;
CUES.push(['intro_s',480,252,36,1,1],['intro',732,192,at('hd'),.8,1]);
CMP.forEach((c,i)=>CUES.push([c[0],c[1],144,at('cmp')+i*144,.7,1]));
DEPTH.forEach((c,i)=>CUES.push([c[0],c[1],120,at('depth')+i*120,.4,1]));
RUSH.forEach((c,i)=>CUES.push([c[0],c[1],72,at('rush')+i*72,.75,1]));
CUES.push(['x1',50800,96,at('chal')+96,.7,1],['x1',50800,190,at('phone')+2,.6,1]);
{let t=at('boss');for(const b of BOSS){const n=b[2]*B;CUES.push([b[0],b[1],n*b[6],t,.95,b[6]]);t+=n}}
// synthetic hits: [kind,frame,gain]
const HITS=[['rise',at('hd')-72,.5],['boom',at('hd'),1],['boom',at('logo'),.9],['rise',at('cmp')-48,.35],['boom',at('depth'),.7],['boom',at('thirty')+192,1],['boom',at('boss'),.8],['boom',at('boss')+92,.9],['boom',at('end'),1],['rise',at('end')-48,.4],
 ['click',at('story')+60,1],['click',at('story')+106,1],['click',at('story')+190,1],['click',at('story')+254,1],['click',at('story')+392,1],['click',at('chal')+40,1],['click',at('thirty')+188,1]];
CMP.forEach((c,i)=>HITS.push(['swish',at('cmp')+i*144+20,.7]));DEPTH.forEach((c,i)=>i&&HITS.push(['swish',at('depth')+i*120-4,.45]));RUSH.forEach((c,i)=>HITS.push(['swish',at('rush')+i*72-4,.5]));
for(let i=0;i<30;i+=1)HITS.push(['tick',Math.round(at('thirty')+240+i*3.2),.35]);
if(typeof module!=='undefined')module.exports={B,SC,TOTAL,CMP,RUSH,BOSS,CUES,HITS};
if(typeof window!=='undefined'){
const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');document.body.append(cv);
const cache=new Map();const img=src=>{if(!cache.has(src)){const i=new Image();i.src=src;cache.set(src,i.decode().then(()=>i));if(cache.size>60)cache.delete(cache.keys().next().value)}else{const v=cache.get(src);cache.delete(src);cache.set(src,v)}return cache.get(src)};
const clip=(n,f)=>img(`/tr/clips/${n}/${String(Math.round(f)).padStart(5,'0')}.${n.endsWith('_n')?'png':'jpg'}`),ui=n=>img(`/tr/ui/${n}.png`);
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,out=t=>1-Math.pow(1-cl(t),3),io=t=>{t=cl(t);return t*t*(3-2*t)},back=t=>{t=cl(t);const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const rnd=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)};
const F='"NSC","Microsoft YaHei"',RED='#ff4a1c',GOLD='#ffc45e';
const font=(s,w=900)=>{x.font=`${w} ${s}px ${F}`};
function clear(c='#04070b'){x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.filter='none';x.globalCompositeOperation='source-over';x.fillStyle=c;x.fillRect(0,0,W,H)}
// draw source with camera: focus fx,fy (0..1), zoom z; stretched to 16:9 for wide clips, cover-cropped otherwise
function cam(im,fx=.5,fy=.5,z=1,dx=0,dy=0){const iw=im.naturalWidth,ih=im.naturalHeight,s=Math.max(W/iw,H/ih)*z,w=iw*s,h=ih*s;const X=cl(W/2-fx*w,W-w,0),Y=cl(H/2-fy*h,H-h,0);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(im,X+dx,Y+dy,w,h)}
function shake(f,amp,len=14){const k=amp*Math.pow(1-cl(f/len),2);return [Math.sin(f*2.7)*k,Math.cos(f*3.3)*k]}
function flash(f,len=9,c='255,244,224',a=.85){if(f>=0&&f<len){x.fillStyle=`rgba(${c},${a*Math.pow(1-f/len,2)})`;x.fillRect(0,0,W,H)}}
function vig(a=.55){const g=x.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,W*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${a})`);x.fillStyle=g;x.fillRect(0,0,W,H)}
function grad(y0,y1,a=.85){const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'rgba(2,5,9,0)');g.addColorStop(1,`rgba(2,5,9,${a})`);x.fillStyle=g;x.fillRect(0,Math.min(y0,y1),W,Math.abs(y1-y0))}
function text(s,X,Y,size,{c='#fff',a=1,al='left',w=900,skew=-.12,stroke=0,glow=0,sp=0}={}){x.save();x.globalAlpha*=a;x.translate(X,Y);x.transform(1,0,skew,1,0,0);font(size,w);x.letterSpacing=sp+'px';x.textAlign=al;x.textBaseline='alphabetic';if(glow){x.shadowColor=glow;x.shadowBlur=size*.35}else{x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=size*.16;x.shadowOffsetY=size*.04}if(stroke){x.lineWidth=stroke;x.strokeStyle='rgba(0,0,0,.85)';x.lineJoin='round';x.strokeText(s,0,0)}x.fillStyle=c;x.fillText(s,0,0);x.restore()}
const width=(s,size,w=900)=>{font(size,w);x.letterSpacing='0px';return x.measureText(s).width};
const fire=(y,s)=>{const g=x.createLinearGradient(0,-s*.85,0,s*.1);g.addColorStop(0,'#fff2c9');g.addColorStop(.45,'#ffb63d');g.addColorStop(1,'#ff4218');return g};
// slam headline: scales down into place
function slam(s,X,Y,size,f,{al='center',c,out:o=1e9,glow}={}){if(f<0)return;const k=cl(f/7),z=lerp(1.9,1,out(k)),a=cl(f/4)*cl((o-f)/8);const [sx,sy]=shake(f-6,f>=6?10:0,12);x.save();x.translate(X+sx,Y+sy);x.scale(z,z);text(s,0,0,size,{al,c:c||fire(0,size),a,stroke:size*.06,glow});x.restore()}
// tag line: red bar wipes in, then text
function tag(s,X,Y,size,f,{al='left',o=1e9,c='#fff'}={}){if(f<0)return;const p=out(f/12),a=cl((o-f)/8),w=width(s,size,700)+size*1.1,X0=al==='center'?X-w/2:X;x.save();x.globalAlpha=a;x.translate(X0,Y);x.transform(1,0,-.12,1,0,0);x.fillStyle='rgba(5,10,15,.82)';x.fillRect(0,-size*1.05,w*p,size*1.5);x.fillStyle=RED;x.fillRect(0,-size*1.05,size*.16,size*1.5);x.beginPath();x.rect(0,-size*2,w*p,size*4);x.clip();font(size,700);x.letterSpacing='0px';x.textAlign='left';x.fillStyle=c;x.fillText(s,size*.6,0);x.restore()}
function sparks(f,n=70,seed=1,up=1){x.save();x.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const life=70+rnd(i+seed)*110,t=((f+rnd(i*3+seed)*life)%life)/life,X=rnd(i*7+seed)*W+Math.sin(t*5+i)*50,Y=H+20-t*(400+rnd(i*5)*800)*up,r=1+rnd(i*11)*3.2;x.fillStyle=`rgba(255,${120+rnd(i)*110|0},50,${(1-t)*.85})`;x.beginPath();x.ellipse(X,Y,r,r*2.2,0,0,7);x.fill()}x.restore()}
function ring(X,Y,f,c=GOLD){if(f<0||f>22)return;const t=f/22;x.save();x.globalAlpha=1-t;x.strokeStyle=c;x.lineWidth=8*(1-t)+1;x.beginPath();x.arc(X,Y,20+90*out(t),0,7);x.stroke();x.restore()}
function box(r,f,c=GOLD){const p=out(f/10),e=lerp(40,8,p);x.save();x.globalAlpha=p;x.strokeStyle=c;x.lineWidth=5;x.shadowColor=c;x.shadowBlur=28;x.strokeRect(r[0]-e,r[1]-e,r[2]+2*e,r[3]+2*e);x.restore()}
function pointer(X,Y,press){x.save();x.translate(X,Y);const s=press?.82:1;x.scale(s*2.1,s*2.1);x.beginPath();[[0,0],[0,26],[6,20],[11,30],[15,28],[10,18],[19,18]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.shadowColor='#000';x.shadowBlur=8;x.fillStyle='#fff';x.fill();x.lineWidth=1.6;x.strokeStyle='#111';x.stroke();x.restore()}
// zoomed view over a UI page; returns mapping
function page(im,cx,cy,z,fn){x.save();const iw=im.naturalWidth,ih=im.naturalHeight;x.translate(W/2,H/2);x.scale(z,z);x.translate(-cx,-cy);x.drawImage(im,0,0,iw,ih);fn&&fn();x.restore()}
let BG,LOGO,MED,BOX;const MX=0.830;
// key art with the logo, cover-cropped; heads stay clear of the captions
function art(z,lz,la=1,dx=0,dy=0){x.imageSmoothingQuality='high';const w=W*z,h=w*2/3;x.drawImage(BG,W/2-w/2+dx,H*.42-h*.42+dy,w,h);if(la>0){const lw=1120*lz;x.save();x.globalAlpha*=la;x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=60;x.drawImage(LOGO,W/2-lw/2+dx,330-lw*.2133+dy,lw,lw*819/1920);x.restore()}}
async function bg(name,f,blur=14,dark=.62){x.save();x.filter=`blur(${blur}px)`;cam(await clip(name,f),.5,.5,1.08);x.restore();x.fillStyle=`rgba(3,6,10,${dark})`;x.fillRect(0,0,W,H)}
const mid=b=>[b[0]+b[2]/2,b[1]+b[3]/2];
// pointer glides from (ax,ay) to (bx,by) during [a,b], presses at c
function click(f,ax,ay,bx,by,a,b,c){const t=io((f-a)/(b-a));pointer(lerp(ax,bx,t),lerp(ay,by,t),f>=c-2&&f<c+6);ring(bx,by,f-c)}
function callout([s,X,Y,tx,ty,far],f){if(f<0)return;const p=out(f/12),c=far?'#8fd0ff':GOLD;x.save();x.globalAlpha=p;x.strokeStyle=c;x.lineWidth=5;x.shadowColor='#000';x.shadowBlur=10;x.beginPath();x.moveTo(X+(far?0:120),Y-(far?20:-10));x.lineTo(lerp(X,tx,p),lerp(Y,ty,p));x.stroke();x.fillStyle=c;x.beginPath();x.arc(lerp(X,tx,p),lerp(Y,ty,p),11,0,7);x.fill();x.restore();
 x.save();x.globalAlpha=p;font(50,900);const w=width(s,50)+56;x.fillStyle=far?'rgba(20,62,98,.94)':'rgba(130,62,10,.94)';x.fillRect(X,Y-46,w,78);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic';x.fillText(s,X+w/2,Y+11);x.restore()}
const D={
async open(f,n){if(f<36){const a=cl(f/10)*cl((36-f)/6);text('打通第一部之后，我们换上了这盘卡',W/2,H/2+20,62,{al:'center',a,skew:0,w:700});return}
 const g=f-36,im=await clip('intro_n',480+g),z=lerp(1,1.12,io(g/252)),end=cl((g-228)/24);
 const h=940*z*(1+end*end*.9),w=h*4/3*(1+end*end*.35),X=W/2-w/2,Y=H/2-h/2;x.save();x.globalAlpha=cl(g/6);x.imageSmoothingEnabled=false;x.drawImage(im,8,8,240,224,X,Y,w,h);
 x.fillStyle='rgba(0,0,0,.26)';for(let y=0;y<224;y++)x.fillRect(X,Y+(y+.62)*h/224,w,h/224*.38);x.restore();vig(.75);
 if(g>30&&g<228)tag('FC 原版画面',96,1000,44,g-30,{o:190});
 if(end>0){x.fillStyle=`rgba(255,240,215,${end*end})`;x.fillRect(0,0,W,H)}},
async hd(f,n){const [a,b]=shake(f,26,20);cam(await clip('intro',732+f),.5,.45,lerp(1.5,1.12,out(f/60)),a,b);vig(.45);grad(560,H,.8);
 slam('第二部，也回来了',W/2,905,150,f-18);tag('画面高清重制 · 关卡与手感以原版为准',W/2,1000,44,f-60,{al:'center'});flash(f,22)},
async logo(f,n){const [a,b]=shake(f-8,f>8?18:0,16);x.save();x.globalAlpha=cl(f/5);art(1.02+.04*f/n,lerp(2.1,1,out(f/10))+.03*f/n,1,a,b);x.restore();vig(.45);grad(720,H,.9);sparks(f,110,3);
 if(f>30)slam('高清重制版',W/2,900,130,f-30,{c:'#fff'});tag('八大关卡 · 电脑与安卓手机',W/2,1000,46,f-58,{al:'center'});flash(f,10)},
async cmp(f,n){const i=Math.floor(f/144),g=f%144,[nm,s,name,cap]=CMP[i],o=await clip(nm+'_n',s+g),h=await clip(nm,s+g);
 const z=lerp(1.03,1.12,g/144),vw=1/z,sx=(1-vw)/2,sy=(1-vw)/2,p=g<20?0:g<62?io((g-20)/42):1,X=W*p;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(h,sx*1920,sy*1080,vw*1920,vw*1080,0,0,W,H);
 if(p<1){x.save();x.beginPath();x.rect(X,0,W-X,H);x.clip();x.imageSmoothingEnabled=false;x.drawImage(o,8+sx*240,8+sy*224,vw*240,vw*224,0,0,W,H);x.restore();if(p>0){x.save();x.shadowColor='#ffb347';x.shadowBlur=50;x.fillStyle='#fff3da';x.fillRect(X-5,0,10,H);x.restore();x.save();x.globalCompositeOperation='lighter';for(let k=0;k<26;k++){x.fillStyle=`rgba(255,${150+rnd(k)*90|0},70,.8)`;x.beginPath();x.arc(X-rnd(k*3+g)*90,rnd(k*5+g*.3)*H,1+rnd(k)*4,0,7);x.fill()}x.restore()}}
 vig(.35);grad(720,H,.88);
 const lab=(s,X,al,c,a)=>{x.save();x.globalAlpha=a;font(40,900);const w=width(s,40)+50;const L=al==='r'?X-w:X;x.fillStyle=c;x.fillRect(L,56,w,66);x.fillStyle='#fff';x.textAlign='center';x.fillText(s,L+w/2,104);x.restore()};
 lab('FC 原版',W-70,'r','rgba(60,66,74,.92)',1-cl((p-.8)/.15));lab('高清版',70,'l',RED,cl((p-.08)/.15));
 text(name,80,965,104,{c:fire(0,104),a:cl(g/6),stroke:6});text(cap,84,1035,46,{w:700,a:cl((g-40)/10)});
 x.save();x.globalAlpha=.85;text('同一帧 · 同一位置',W-80,1035,34,{al:'right',w:700,c:'#c9d6dd',skew:0});x.restore();flash(g,7,undefined,.5)},
async depth(f,n){const i=Math.floor(f/120),g=f%120,[nm,s,name,cap,marks]=DEPTH[i];cam(await clip(nm,s+g),.5,.5,1);vig(.3);grad(700,H,.86);
 if(i===0&&g<54)slam('远景近景，全都会动',W/2,560,140,g-2,{out:50});
 marks.forEach((m,k)=>callout(m,g-(i===0?54:14)-k*10));
 text(name,80,965,92,{c:fire(0,92),a:cl((g-(i===0?50:6))/8),stroke:6});text(cap,84,1035,46,{w:700,a:cl((g-(i===0?60:24))/10)});
 text('可在设置里开关',W-80,1035,34,{al:'right',w:700,c:'#c9d6dd',skew:0,a:.85});flash(g,7,undefined,.45)},
async rush(f,n){const i=Math.floor(f/72),g=f%72,[nm,s,name,en,fx,fy,z0]=RUSH[i],[a,b]=shake(g,16,12);cam(await clip(nm,s+g),fx,fy,lerp(z0,z0-.22,out(g/50)),a,b);vig(.4);grad(650,H,.82);
 const p=out(g/9),L=lerp(-500,80,p);text(String(i+1),L,1000,330,{c:fire(0,330),stroke:14});const w=width(String(i+1),330);text(name,L+w+50,925,128,{stroke:8});text(en,L+w+50,1000,50,{c:GOLD,w:700,sp:8});
 for(let k=0;k<8;k++){x.fillStyle=k<=i?RED:'rgba(255,255,255,.28)';x.fillRect(W-80-(8-k)*62,66,48,10)}if(i===0)tag('八大关卡 高清重制',80,130,52,g-4);flash(g,6,undefined,.6)},
async story(f,n){const r=BOX; // title 0-72, launch 72-120, stage picker 120-264, fighters 264-432
 if(f<72){const im=await ui('title'),b=r.title['#story'],[cx,cy]=mid(b),t=io((f-8)/42);page(im,lerp(960,cx,t),lerp(540,cy-60,t),lerp(1,1.5,t),()=>{if(f>26)box(b,f-26);click(f,1700,900,cx+230,cy+12,6,52,60)});flash(f,8)}
 else if(f<120){const g=f-72,im=await ui('story'),b=r.story['#stage-choice'],[cx,cy]=mid(b);page(im,cx,cy-120,1.5,()=>{box(b,g-4);click(g,cx+230,cy-110,cx+300,cy+12,0,26,34)})}
 else if(f<264){const g=f-120,im=await ui('picker'),q=k=>r.picker[`#cards button:nth-child(${k})`],k=cl(1+Math.floor((g-10)/15),1,5),b=q(k),[cx,cy]=mid(q(5));x.fillStyle='#04070b';x.fillRect(0,0,W,H);page(im,960,620,1.05,()=>{box(b,g<10?g:((g-10)%15)+4);click(g,1500,950,cx+60,cy+10,20,62,70)});flash(g,7,undefined,.35)}
 else{const g=f-264,bill=g<84,im=await ui('fighters'),b=r.fighters[bill?'.fighter.bill':'.fighter.lance'],[cx,cy]=mid(b);page(im,960,600,1.02+.03*g/168,()=>{box(b,bill?g-8:g-84,bill?'#5fa8ff':'#ff5540');click(g,1700,980,cx+120,cy+120,bill?20:84,bill?70:118,bill?999:128)});flash(g,7,undefined,.4)}
 if(f<120){grad(760,H,.96);slam('剧情模式',90,1015,140,f-6,{al:'left'});tag('打到哪，记到哪',800,1005,50,f-30)}
 else{grad(700,860,.97);x.fillStyle='rgba(2,5,9,.97)';x.fillRect(0,860,W,H-860);const g=f<264?f-120:f-264,L=f<264?['八关任选，想打哪关打哪关','自动记录关卡，随时继续']:['比尔，还是兰斯？','单人任选，双人一起上'];text(L[0],80,960,88,{c:fire(0,88),a:cl(g/6),stroke:6});text(L[1],84,1035,46,{w:700,a:cl((g-18)/10)})}},
async chal(f,n){const r=BOX;if(f<48){const im=await ui('title'),b=r.title['#challenge'],[cx,cy]=mid(b),t=io(f/30);page(im,lerp(960,cx,t),lerp(540,cy-110,t),lerp(1,1.5,t),()=>{if(f>14)box(b,f-14,'#ff6a3c');click(f,1700,900,cx+230,cy+12,2,32,40)});flash(f,8);grad(760,H,.96);slam('闯关模式',90,1015,140,f-4,{al:'left'})}
 else if(f<96){const g=f-48,im=await ui('challenge'),b=r.challenge['#route-note'],[cx,cy]=mid(b);page(im,cx,cy-180,lerp(1.5,1.75,io(g/48)),()=>box([b[0]+230,b[1],b[2]-460,b[3]],g-4,'#ff6a3c'));x.fillStyle='#050a0f';x.fillRect(0,900,W,180);text('每人 3 条命，从第一关开始',80,1015,92,{c:fire(0,92),a:cl(g/6),stroke:6})}
 else{const g=f-96,[a,b]=shake(g,14);cam(await clip('x1',50800+g),.5,.5,lerp(1.3,1.1,g/96),a,b);vig(.45);grad(700,H,.95);slam('八关连闯',W/2,900,150,g-2);tag('三条命打光，从头再来',W/2,1000,50,g-30,{al:'center'});flash(g,8)}},
async thirty(f,n){const r=BOX;
 if(f<96){await bg('x2',16950+f,22,.82);slam('还记得',W/2,470,120,f-4,{c:'#fff'});slam('30 条命 吗？',W/2,690,210,f-34);flash(f,6,undefined,.4);return}
 if(f<240){const g=f-96,on=g>=96,im=await ui(on?'set1':'set0'),b=r.set0['#lives'],[cx,cy]=mid(b),t=io((g-12)/60),[a,c]=on?shake(g-96,16,14):[0,0];x.save();x.translate(a,c);page(im,lerp(960,cx-260,t),lerp(540,cy+60,t),lerp(1,1.9,t),()=>{if(g>44)box(b,g-44,on?'#7dff8a':GOLD);click(g,1800,980,cx+40,cy+12,14,74,92)});x.restore();x.fillStyle='#050a0f';x.fillRect(0,868,W,H-868);grad(760,868,1);if(g<96)text('不用背秘籍',80,1000,120,{c:fire(0,120),a:cl((g-4)/6),stroke:6});else slam('设置里，直接选 30 命',80,1000,110,g-97,{al:'left'});if(on)flash(g-96,8,'170,255,180',.4);return}
 if(f<340){const g=f-240,k=Math.min(30,1+Math.floor(g/3.2));await bg('x2',17040+Math.min(89,g),18,.72);for(let i=0;i<k;i++){const px=W/2+(i%10-4.5)*128,py=130+Math.floor(i/10)*170,e=back((g-i*3.2)/9);x.save();x.translate(px,py);x.scale(e,e);x.drawImage(MED,-70*MED.width/MED.height*MX,-70,140*MED.width/MED.height*MX,140);x.restore()}
  const p=1+.16*Math.pow(1-((g/3.2)%1),2)*(k<30);x.save();x.translate(W/2,960);x.scale(p,p);text('×'+k,0,0,330,{al:'center',c:fire(0,330),stroke:14});x.restore();return}
 const g=f-340,im=await ui('story30'),b=r.story30['#route-note'],[cx,cy]=mid(b);page(im,cx,cy+60,2.1,()=>box([b[0]+300,b[1],b[2]-600,b[3]],g-6,'#7dff8a'));x.fillStyle='#050a0f';x.fillRect(0,700,W,H-700);slam('30 条命，开打！',W/2,900,160,g-2);tag('剧情模式 · 新开局生效',W/2,1005,46,g-18,{al:'center'});flash(g,10)},
async boss(f,n){let t=f,i=0;while(t>=BOSS[i][2]*B){t-=BOSS[i][2]*B;i++}const [nm,s,bt,fx,fy,z,sp]=BOSS[i],len=bt*B,[a,b]=shake(nm==='b1'&&t>91?t-92:t,nm==='b1'&&t>91?34:20,nm==='b1'?24:14);
 cam(await clip(nm,s+Math.min(Math.floor(t*sp),len*sp-1)),fx,fy,lerp(z*1.14,z,out(t/40))+(t/len)*.05,a,b);vig(.5);
 if(i===0){grad(700,H,.85);slam('关关有首领',W/2,980,170,t-6)}if(i===2){grad(760,H,.75);tag('每一关，都是一场硬仗',W/2,1000,56,t-10,{al:'center'})}
 if(nm==='w8'){grad(760,H,.8);tag('墙体崩塌——它出来了',W/2,1000,60,t-12,{al:'center'})}if(nm==='b8'){grad(700,H,.8);slam('直捣异形核心',W/2,960,160,t-18)}flash(t,7,undefined,.7)},
async phone(f,n){await bg('x1',50800+Math.min(Math.floor(f/2),100),26,.66);sparks(f,30,9);const im=await clip('x1',50800+Math.min(f,189)),e=out(f/18);
 const mx=lerp(-900,110,e),my=150,mw=1010,mh=568;x.save();x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=50;x.fillStyle='#10161c';rr(mx-18,my-18,mw+36,mh+46,18);x.fill();x.restore();x.drawImage(im,mx,my,mw,mh);x.fillStyle='#1a222a';x.fillRect(mx+mw/2-70,my+mh+28,140,60);rr(mx+mw/2-190,my+mh+84,380,18,9);x.fill();
 const e2=out((f-10)/18),px=lerp(2000,960,e2),py=372,pw=840,ph=472;x.save();x.shadowColor='rgba(0,0,0,.9)';x.shadowBlur=60;x.fillStyle='#0b0e12';rr(px-34,py-20,pw+68,ph+40,52);x.fill();x.lineWidth=3;x.strokeStyle='#56636e';x.stroke();x.restore();x.save();rr(px,py,pw,ph,26);x.clip();x.drawImage(im,px,py,pw,ph);x.drawImage(await ui('pad'),px,py,pw,ph);x.restore();
 slam('电脑、安卓，都能打',W/2,1000,104,f-24);flash(f,7,undefined,.5)},
async end(f,n){const [a,b]=shake(f-8,f>8?16:0,16);x.save();x.globalAlpha=cl(f/5);art(1.02+.05*f/n,lerp(1.8,1,out(f/10))+.03*f/n,1,a,b);x.restore();grad(700,H,.92);vig(.5);sparks(f,120,5);
 slam('拿起枪，再冲一次',W/2,880,118,f-34);text('Windows 电脑  ·  安卓手机',W/2,962,44,{al:'center',w:700,a:cl((f-70)/14),skew:0});text('个人爱好，非商用。原版归 Konami 所有。游戏画面为程序回放的实机录制。',W/2,1034,28,{al:'center',w:500,c:'#b4c0c7',a:cl((f-90)/14),skew:0});flash(f,12);const o=cl((f-(n-30))/28);x.fillStyle=`rgba(0,0,0,${o})`;x.fillRect(0,0,W,H)}};
function rr(X,Y,w,h,r){x.beginPath();x.roundRect(X,Y,w,h,r)}
window.ready=(async()=>{const ff=new FontFace('NSC','url(/font/NotoSansSC-VF.ttf)',{weight:'100 900'});await ff.load();document.fonts.add(ff);BOX=await (await fetch('/tr/ui/box.json')).json();BG=await img('/hdpack/ui/v2/title-background.png');LOGO=await img('/hdpack/ui/title-logo-v1.png');
 // one life medal from the game's own HUD art
 const m=await img('/hdpack/hud/medals-v1.png');MED=document.createElement('canvas');MED.width=875;MED.height=858;MED.getContext('2d').drawImage(m,-0,-11)})();
async function cover(){const k=CMP[2],o=await clip('c7_n',k[1]+60),h=await clip('c7',k[1]+60);x.drawImage(h,0,0,W,H);x.save();x.beginPath();x.moveTo(0,0);x.lineTo(1010,0);x.lineTo(830,H);x.lineTo(0,H);x.clip();x.imageSmoothingEnabled=false;x.drawImage(o,8,8,240,224,0,0,W,H);x.restore();x.save();x.shadowColor='#ffb347';x.shadowBlur=40;x.strokeStyle='#fff3da';x.lineWidth=12;x.beginPath();x.moveTo(1010,-10);x.lineTo(830,H+10);x.stroke();x.restore();grad(470,H,.97);vig(.4);text('FC 原版',70,250,64,{c:'#dfe6ea',stroke:8});text('高清版',W-70,250,64,{al:'right',c:'#ffd9a0',stroke:8});text('超级魂斗罗 高清重制版',W/2,880,170,{al:'center',c:fire(0,170),stroke:12});text('剧情模式 · 闯关模式 · 30 条命 · 电脑和安卓',W/2,1000,66,{al:'center',stroke:6})}
window.frameAt=async f=>{clear();if(f<0){await cover();return cv.toDataURL('image/jpeg',.94).split(',')[1]}const s=SC.find(s=>f<s[2]*B)||SC.at(-1);await D[s[0]](f-s[1]*B,(s[2]-s[1])*B);x.setTransform(1,0,0,1,0,0);return cv.toDataURL('image/jpeg',.96).split(',')[1]};
}
