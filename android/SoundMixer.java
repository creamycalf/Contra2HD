package local.superchd.game;
/** Mixes remastered music with the game's own sound. The music follows the
 * output clock, so a slow game frame can never interrupt it. Plain Java, with
 * no Android classes, so it can be tested on a computer. */
final class SoundMixer {
 static final int RATE=48000;
 /** Decoded 44.1 kHz stereo. Playable from the first decoded part. */
 static final class Song {
  final String name;final int loopStart,loopEnd,length;final short[] pcm;
  volatile int decoded;volatile boolean done,started;
  Song(String name,int loopStart,int loopEnd,int length){this.name=name;this.loopStart=loopStart;this.loopEnd=loopEnd;this.length=length;pcm=new short[length*2];}
 }
 private static final int SIZE=1<<15,MASK=SIZE-1; // stereo frames, 0.68 s
 private final float[] ring=new float[SIZE*2];
 private long head;       // frames written by the game
 private double tail;     // frames read by the output
 private boolean flowing;
 private float gate,lastL,lastR;
 /** Frames to keep queued. Grows when this phone needs more. */
 private int target=RATE*60/1000;
 volatile int gaps;
 private long clock,starved=-1; // output frames

 private Song song,next;private boolean change;
 private double position;private boolean playing;
 private float wanted,gain;

 synchronized void effects(byte[] pcm){
  int n=pcm.length/4;
  if(head-(long)tail+n>SIZE-8)return;
  // Sound that resumes at once was a stutter; after a longer rest, a pause.
  if(starved>=0){
   if(clock-starved<RATE*3/10){gaps++;target=Math.min(RATE*160/1000,target*5/4);}
   starved=-1;
  }
  for(int i=0;i<n;i++){
   int at=(int)((head+i)&MASK)*2,o=i*4;
   ring[at]=(short)((pcm[o]&255)|pcm[o+1]<<8)/32768f;
   ring[at+1]=(short)((pcm[o+2]&255)|pcm[o+3]<<8)/32768f;
  }
  head+=n;
 }
 /** A new cue starts at its beginning; null is silence. */
 synchronized void cue(Song s){next=s;change=true;}
 synchronized void music(boolean play,float volume){playing=play;wanted=volume;}
 synchronized void clear(){head=0;tail=0;flowing=false;starved=-1;gate=0;lastL=lastR=0;}
 synchronized int queued(){return (int)(head-(long)tail);}

 synchronized void render(float[] out,int n){
  for(int i=0;i<n*2;i++)out[i]=0;
  renderMusic(out,n);
  renderEffects(out,n);
  clock+=n;
  for(int i=0;i<n*2;i++){
   // Straight up to 0.8, then bend smoothly instead of clipping harshly.
   float v=out[i],a=Math.abs(v);
   if(a>.8f){a=.8f+.2f*(1-1/(1+(a-.8f)*5));out[i]=v<0?-a:a;}
  }
 }
 private void renderMusic(float[] out,int n){
  final double step=44100.0/RATE;
  for(int i=0;i<n;i++){
   boolean ready=song!=null&&(int)position+3<(song.done?song.length+3:song.decoded);
   float aim=change||!playing||!ready?0:wanted;
   // About 5 ms from silent to full, so starts, stops and pauses never click.
   float ramp=1f/240;
   gain=gain<aim?Math.min(aim,gain+ramp):Math.max(aim,gain-ramp);
   if(change&&gain==0){song=next;next=null;position=0;change=false;continue;}
   if(!ready||gain==0&&!playing)continue;
   int j=(int)position;
   if(j>=song.length){song=null;continue;}
   float f=(float)(position-j);
   for(int c=0;c<2;c++){
    float a=at(song,j-1,c),b=at(song,j,c),d=at(song,j+1,c),e=at(song,j+2,c);
    out[i*2+c]+=gain*(b+.5f*f*(d-a+f*(2*a-5*b+4*d-e+f*(3*(b-d)+e-a))));
   }
   position+=step;
   if(song.loopEnd>0&&position>=song.loopEnd)position-=song.loopEnd-song.loopStart;
  }
 }
 private static float at(Song s,int i,int c){
  if(i<0)i=0;
  if(s.loopEnd>0&&i>=s.loopEnd)i-=s.loopEnd-s.loopStart;
  return i<s.length?s.pcm[i*2+c]/32768f:0;
 }
 private void renderEffects(float[] out,int n){
  if(!flowing){
   if(head-tail>=target)flowing=true;
  }
  double left=head-tail;
  // The game and the speaker run on different clocks: follow gently.
  double ratio=1+Math.max(-.03,Math.min(.03,(left-n/2-target)/target*.03));
  if(left>target*4){tail=head-target;ratio=1;gate=0;}
  for(int i=0;i<n;i++){
   if(flowing&&head-tail<3){
    flowing=false;starved=clock+i;
   }
   if(flowing){
    long j=(long)tail;float f=(float)(tail-j);
    int a=(int)(j&MASK)*2,b=(int)((j+1)&MASK)*2;
    gate=Math.min(1,gate+1f/240);
    float l=ring[a]*(1-f)+ring[b]*f,r=ring[a+1]*(1-f)+ring[b+1]*f;
    lastL=lastL+(l-lastL)*gate;lastR=lastR+(r-lastR)*gate;
    tail+=ratio;
   }else{gate=0;lastL*=.985f;lastR*=.985f;}
   out[i*2]+=lastL;out[i*2+1]+=lastR;
  }
 }
}
