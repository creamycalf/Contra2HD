type Track = {file:string; stage?:number; musicCodes:number[]; loopSamples:[number,number]|null; duration:number};
type Catalog = {tracks:Track[]; cues:Record<string,Track>};
type PCM = {left:Float32Array; right:Float32Array};
/** The Android shell decodes and plays the songs itself; see GameSound.java. */
export interface NativeMusic {
 prepare(file:string,loopStart:number,loopEnd:number,length:number,now:boolean):void;
 /** 1 playable, 0 decoding, -1 cannot be played. */
 ready(file:string):number;
 cue(file:string):void;
 music(playing:boolean,gain:number):void;
}
const root='/hdpack/music/album-v2/';
const samples=735; // 44.1 kHz, 60 driver ticks/s

// The ROM still runs the entire APU. Only gate its final stereo mixer inputs.
// Slots 4/5 override pulse 1/noise. Codes 01..05 on slot 5 are music
// percussion (bank-c percussion_tbl), and B OUT can borrow pulse 2.
export class AlbumMusic {
 enabled=true;
 musicGain=1;
 effectsGain=1;
 private gainKey=-1;
 code=0;
 cursor=0;
 loops=0;
 private decoder?:OfflineAudioContext;
 private tracks=new Map<number,Track>();
 private buffers=new Map<string,PCM>();
 private pending=new Map<string,Promise<void>>();
 private failed=new Set<string>();
 private paused=false;
 private mask=-1;
 private verified=false;
 private pcm?:PCM;
 host?:NativeMusic;
 private hostState=-1;
 private hostSent='';
 readonly ready=this.load();
 private async load(){
  try{
   const data:Catalog=await (await fetch(root+'manifest.json')).json();
   this.decoder=new OfflineAudioContext(2,1,44100);
   for(const t of [...data.tracks,...Object.values(data.cues)])this.tracks.set(t.musicCodes[0],t);
   void this.prepare(40);
   if(this.code){void this.prepare(this.code);this.preload(this.code);}
   return true;
  }catch{return false;}
 }
 summary(){if(this.host)return !this.enabled?'原版音乐（设置里选的）':!this.code?'没有音乐':this.hostState===1?'重制音乐 '+this.code:this.hostState===0?'重制音乐载入中':'重制音乐不可用，改放原版';return '音乐 '+this.buffers.size+' 首已载入'+(this.failed.size?'，'+this.failed.size+' 首失败':'');}
 async prepare(id:number){
  const t=this.tracks.get(id);
  if(t&&this.host){this.host.prepare(t.file,t.loopSamples?.[0]??0,t.loopSamples?.[1]??0,Math.round(t.duration*44100),id===this.code);return;}
  if(!t||this.buffers.has(t.file)||this.failed.has(t.file))return;
  const pending=this.pending.get(t.file);
  if(pending)return pending;
  const job=(async()=>{
   try{
    const res=await fetch(root+t.file);
    if(!res.ok)throw Error(t.file);
    const buf=await this.decoder!.decodeAudioData(await res.arrayBuffer());
    if(buf.numberOfChannels!==2||buf.length!==Math.round(t.duration*44100))throw Error('Unexpected PCM length '+t.file+' '+buf.length);
    this.buffers.set(t.file,{left:buf.getChannelData(0),right:buf.getChannelData(1)});
   }catch(e){this.failed.add(t.file);console.warn('Using native music',e);}
   finally{this.pending.delete(t.file);}
  })();
  this.pending.set(t.file,job);
  return job;
 }
 private preload(id:number){
  const stage=this.tracks.get(id)?.stage;
  if(stage){
   // Preload one stage ahead. Even a short clear cue must not be
   // responsible for hiding the entire OGG fetch and decode latency.
   void this.prepare([43,42,41,44,45,46,47,54][stage-1]);
   const boss=[48,49,50,49,49,50,49,48][stage-1];
   for(const next of [boss,53,stage===8?52:51])void this.prepare(next);
   if(stage===3||stage===6)void this.prepare(stage===3?49:48);
  }
 }
 /** Music state for the frame whose effects are about to be sent. */
 sendHost(volume:number){
  const gain=this.enabled&&this.hostState>=0?this.musicGain*.53*volume:0;
  const key=(this.paused?'0 ':'1 ')+gain;
  if(key!==this.hostSent){this.hostSent=key;this.host!.music(!this.paused,gain);}
 }
 reset(){
  this.host?.cue('');this.hostState=-1;
  this.code=this.cursor=this.loops=0;this.pcm=undefined;this.mask=-1;this.paused=false;
 }
 attach(nes:any){
  const apu=nes.papu, native=apu.sample.bind(apu);
  apu.sample=()=>{
   const r=nes.cpu.mem;
   let mask=0;
   if(this.verified&&this.enabled&&(this.pcm||this.hostState>=0)){
    mask=4|16;
    if(!r[0x10e])mask|=1;
    if(r[0x10b]!==0x26)mask|=2;
    if(r[0x10f]<=5)mask|=8;
   }
   const fx=(r[0x10e]?1:0)|(r[0x10b]===0x26?2:0)|(r[0x10f]>5?8:0);
   const gainKey=fx+16*(Math.round(this.musicGain*100)+101*Math.round(this.effectsGain*100));
   if(this.mask!==mask||this.gainKey!==gainKey){
    this.gainKey=gainKey;
    this.mask=mask;apu.updateStereoPos();
    if(mask&1)apu.stereoPosLSquare1=apu.stereoPosRSquare1=0;
    if(mask&2)apu.stereoPosLSquare2=apu.stereoPosRSquare2=0;
    if(mask&4)apu.stereoPosLTriangle=apu.stereoPosRTriangle=0;
    if(mask&8)apu.stereoPosLNoise=apu.stereoPosRNoise=0;
    if(mask&16)apu.stereoPosLDMC=apu.stereoPosRDMC=0;
    if(this.musicGain!==1||this.effectsGain!==1){
     ['Square1','Square2','Triangle','Noise','DMC'].forEach((name,i)=>{
      const gain=fx&(1<<i)?this.effectsGain:this.musicGain;
      for(const side of ['L','R']){
       const key='stereoPos'+side+name;
       apu[key]=Math.round(apu[key]*gain);
      }
     });
    }
   }
   native();
  };
 }
 begin(verified:boolean){this.verified=verified;}
 frame(r:ArrayLike<number>,left:Float32Array,right:Float32Array,count:number){
  if(!this.verified)return;
  let id=0;
  for(let i=0;i<4;i++){
   const c=r[0x10a+i];
   if(c>=40&&c<=54&&!(r[0x116+i]&1)){id=c;break;}
  }
  const change=id!==this.code;
  if(change){
   this.code=id;this.cursor=0;this.loops=0;
   // Drop previous stage PCM on stage entry, retaining shared cues.
   if(this.tracks.get(id)?.stage){
    for(const [other,track] of this.tracks){
     if(track.stage&&track.file!==this.tracks.get(id)?.file)this.buffers.delete(track.file);
    }
   }
   void this.prepare(id);this.preload(id);
   if(id===51)void this.prepare([40,43,42,41,44,45,46,47][r[0x50]+1]);
   if(id===52)void this.prepare(54);
  }
  const t=this.tracks.get(id);
  const previous=this.pcm;
  this.pcm=t?this.buffers.get(t.file):undefined;
  this.paused=!!(r[0x39]||r[0x16c]);
  if(this.host){
   // Until the first part is decoded stay silent rather than start the
   // original tune and switch over in the middle of it.
   if(change)this.host.cue(t?t.file:'');
   if(!t)this.hostState=-1;
   else if(change||this.hostState===0)this.hostState=this.host.ready(t.file);
   return;
  }
  // The driver initializes a cue before its first note update.
  if(!id||change||this.paused)return;
  const pos=this.cursor;
  const pcm=this.pcm;
  if(this.enabled&&pcm&&previous===pcm&&pos<pcm.left.length){
   // Map the exact source interval onto this JSNES frame's sample count.
   const end=pcm.left.length;
   for(let i=0;i<count;i++){
    const x=pos+i*samples/count,j=Math.floor(x),frac=x-j;
    const k=j+1<end?j+1:(t?.loopSamples?.[0]??j);
    left[i]+=this.musicGain*.53*(pcm.left[j]*(1-frac)+pcm.left[k]*frac);
    right[i]+=this.musicGain*.53*(pcm.right[j]*(1-frac)+pcm.right[k]*frac);
   }
  }
  this.cursor+=samples;
  if(t?.loopSamples&&this.cursor>=t.loopSamples[1]){
   this.cursor=t.loopSamples[0]+(this.cursor-t.loopSamples[1]);this.loops++;
  }
 }
}
