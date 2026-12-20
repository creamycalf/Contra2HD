type Voice={samples:Int16Array;at:number;rate:number;gain:number;pan:number;slot:number;release:boolean;low:number;dc:number};

// Read the four music slots after the ROM updates its sound driver. Slots 4
// and 5 are effects. They must never trigger the kit or retune the guitars.
export class RockMix {
 enabled=true;
 private bank:Record<string,Int16Array>={};
 private voices:Voice[]=[];
 private last=[0,0,0,0];
 private beat=0;
 private track=0;
 private wet=0;
 left=0;
 right=0;
 readonly ready=this.load();
 private async load(){
  try{
   const json=await (await fetch('/hdpack/music/rock-i.json')).json();
   for(const [name,data] of Object.entries(json.bank as Record<string,string>)){
    this.bank[name]=new Int16Array(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
   }
   return true;
  }catch{return false;}
 }
 reset(){
  this.voices.length=0;this.last.fill(0);this.track=this.beat=this.wet=0;
 }
 private play(name:string,slot:number,gain:number,pan:number,rate=1){
  const samples=this.bank[name];if(!samples)return;
  this.voices.push({samples,slot,gain,pan,rate:rate*.5,at:0,release:false,low:0,dc:0});
 }
 frame(r:ArrayLike<number>){
  if(!this.enabled||!this.bank.low||r[0x16c]||r[0x39]){this.reset();return;}
  let song=0;
  for(let i=0;i<4;i++){
   const id=r[0x10a+i];
   if(id>=0x28&&id<=0x36&&!(r[0x116+i]&1)){song=id;break;}
  }
  if(song!==this.track){this.reset();this.track=song;}
  if(!song)return;
  for(let i=0;i<=3;i++){
   const ptr=r[0x128+i]+256*r[0x12e+i];
   const event=ptr!==this.last[i];
   this.last[i]=ptr;
   if(!event)continue;
   if(i<3)for(const voice of this.voices)if(voice.slot===i)voice.release=true;
   if(r[0x10a+i]!==song||r[0x116+i]&1||r[0x104+i]<2)continue;
   if(i===3){
    const beat=this.beat++;
    // Follow the percussion commands, including pickups and fills.
    const step=beat%16;
    this.play(step===7?'open':'hat',3,beat%2 ? .094:.128,.24,beat%2?1.045:.985);
    if(step%4===0||[3,9,11].includes(step))this.play('kick',3,step%4 ? .39:.54,0);
    if(step%4===2){
     const tune=step===14?1.03:.99;
     this.play('snare',3,.40,-.08,tune);
     this.play('bottom',3,.18,.12,tune);
    }
    if(beat%32>=29)this.play('tom',3,.31,(step-14)*.35,1.18-(step-13)*.18);
    if(beat%16===0)this.play('crash',3,.16,beat%32 ? .39:-.39);
    continue;
   }
   const period=r[0x194+i]+256*(r[0x197+i]&7);
   if(period<15||period>1900)continue;
   let hz=1789773/((i===2?32:16)*(period+1));
   while(hz<77)hz*=2;
   while(hz>(i===2?180:620))hz/=2;
   const root=hz<156?110:hz<311?220:440;
   const sample=root===110?'low':root===220?'mid':'high';
   if(i===2){
    // Two different takes, with a palm-muted fifth and octave bass.
    this.play('low',i,.096,-.72,hz/110);
    this.play('double',i,.097,.72,hz/110);
    this.play('mid',i,.056,-.18,hz*1.498/220);
    this.play('bass',i,.19,0,hz/164.81);
   }else this.play(sample,i,i===0 ? .076:.132,i===0?-.18:.12,hz/root);
  }
 }
 sample(left:number,right:number){
  let l=0,r=0;
  for(let i=this.voices.length-1;i>=0;i--){
   const v=this.voices[i],j=Math.floor(v.at),a=v.samples;
   if(j+1>=a.length||v.gain<.0002){this.voices.splice(i,1);continue;}
   const input=(a[j]+(a[j+1]-a[j])*(v.at-j))/32768;
   v.at+=v.rate;
   if(v.release)v.gain*=.994;
   // Soft drive followed by a cabinet roll-off. Keep cymbal transients dry.
   if(v.slot!==3){
    const bass=a===this.bank.bass;
    v.dc+=(input-v.dc)*(bass ? .003:.014);
    const driven=Math.tanh((input-v.dc)*(bass?4:v.slot===2?10:7));
    v.low+=(driven-v.low)*(bass ? .061:v.slot===2 ? .31:.39);
    if(v.slot===2&&!bass&&v.at>1600)v.gain*=.99974;
   }
   const out=v.gain*(v.slot===3?input:v.low);
   l+=out*(1-v.pan);r+=out*(1+v.pan);
  }
  this.wet+=((this.track?1:0)-this.wet)*.004;
  const dry=1-.30*this.wet;
  this.left=this.track ? .96*Math.tanh((left*dry+l*this.wet)*1.23):left;
  this.right=this.track ? .96*Math.tanh((right*dry+r*this.wet)*1.23):right;
 }
}
