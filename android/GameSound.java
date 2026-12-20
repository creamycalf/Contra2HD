package local.superchd.game;
import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.media.*;
import android.os.*;
import android.util.Base64;
import android.util.Log;
import android.webkit.JavascriptInterface;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.*;
import java.util.concurrent.*;
/** System audio output. The page sends its effects and names the current cue;
 * the remastered music is decoded and played here. WebView's own output stays
 * silent on some phones, and decoding whole songs there took too long. */
final class GameSound {
 private static final String MUSIC="hdpack/music/album-v2/";
 private final AssetManager assets;
 private final SoundMixer mixer=new SoundMixer();
 private final LinkedHashMap<String,SoundMixer.Song> songs=new LinkedHashMap<String,SoundMixer.Song>(16,.75f,true);
 private final Set<String> failed=Collections.synchronizedSet(new HashSet<String>());
 private final ThreadPoolExecutor decoder=new ThreadPoolExecutor(1,1,1,TimeUnit.SECONDS,new LinkedBlockingDeque<Runnable>());
 private volatile boolean active=true,closed;
 private volatile String status="等待游戏声音",current="";
 private volatile long heard;
 private boolean play;private float volume;
 private Thread output;

 GameSound(AssetManager a){assets=a;start();}
 @JavascriptInterface public String status(){return status+(mixer.gaps>0?" · 断续 "+mixer.gaps:"")+(failed.isEmpty()?"":" · 音乐解码失败 "+failed.size());}
 /** 1 playable, 0 still decoding, -1 cannot be played. */
 @JavascriptInterface public int ready(String file){
  if(failed.contains(file))return -1;
  synchronized(songs){SoundMixer.Song s=songs.get(file);return s!=null&&(s.done||s.decoded>8820)?1:0;}
 }
 /** Start decoding. The song about to play goes ahead of the preloads. */
 @JavascriptInterface public void prepare(final String file,final int loopStart,final int loopEnd,final int length,boolean now){
  if(closed||!file.matches("[a-z0-9-]{1,20}\\.ogg")||length<1||length>44100*200||failed.contains(file))return;
  final SoundMixer.Song song;
  synchronized(songs){
   SoundMixer.Song have=songs.get(file);
   if(have!=null){
    // Queued behind other preloads but needed now: jump the queue.
    if(now&&!have.started)new Thread(job(have),"GameMusic").start();
    return;
   }
   // Keep about a minute of music each for the stage, its boss and the jingles.
   for(Iterator<Map.Entry<String,SoundMixer.Song>> i=songs.entrySet().iterator();songs.size()>6&&i.hasNext();)if(!i.next().getKey().equals(current))i.remove();
   try{song=new SoundMixer.Song(file,loopStart,loopEnd,length);}
   catch(OutOfMemoryError e){failed.add(file);return;}
   songs.put(file,song);
  }
  if(now)new Thread(job(song),"GameMusic").start();else decoder.execute(job(song));
 }
 private Runnable job(final SoundMixer.Song song){
  return new Runnable(){public void run(){
   synchronized(song){if(song.started)return;song.started=true;}
   android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_DEFAULT+2);
   try{decode(song);}
   catch(Throwable e){Log.e("GameSound",song.name,e);failed.add(song.name);synchronized(songs){songs.remove(song.name);}}
  }};
 }
 private void decode(SoundMixer.Song song) throws Exception {
  long began=SystemClock.elapsedRealtime();
  MediaExtractor source=new MediaExtractor();MediaCodec codec=null;
  try(AssetFileDescriptor fd=assets.openFd(MUSIC+song.name)){
   source.setDataSource(fd.getFileDescriptor(),fd.getStartOffset(),fd.getLength());
   source.selectTrack(0);
   MediaFormat format=source.getTrackFormat(0);
   if(format.getInteger(MediaFormat.KEY_SAMPLE_RATE)!=44100||format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)!=2)throw new IllegalStateException("format "+format);
   codec=MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME));
   codec.configure(format,null,null,0);codec.start();
   MediaCodec.BufferInfo info=new MediaCodec.BufferInfo();boolean fed=false;int at=0;
   while(!closed){
    if(!fed){
     int i=codec.dequeueInputBuffer(5000);
     if(i>=0){
      int n=source.readSampleData(codec.getInputBuffer(i),0);
      if(n<0){codec.queueInputBuffer(i,0,0,0,MediaCodec.BUFFER_FLAG_END_OF_STREAM);fed=true;}
      else{codec.queueInputBuffer(i,0,n,source.getSampleTime(),0);source.advance();}
     }
    }
    int o=codec.dequeueOutputBuffer(info,5000);
    if(o<0)continue;
    ByteBuffer b=codec.getOutputBuffer(o);
    b.position(info.offset);b.limit(info.offset+info.size);
    int n=Math.min(info.size/4,song.length-at);
    if(n>0){b.order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(song.pcm,at*2,n*2);at+=n;song.decoded=at;}
    codec.releaseOutputBuffer(o,false);
    if((info.flags&MediaCodec.BUFFER_FLAG_END_OF_STREAM)!=0)break;
   }
   if(at<song.length-44100)throw new IllegalStateException("decoded "+at+" of "+song.length);
   song.done=true;
   Log.i("GameSound",song.name+" "+at+"/"+song.length+" in "+(SystemClock.elapsedRealtime()-began)+" ms");
  }finally{
   if(codec!=null)codec.release();
   source.release();
  }
 }
 /** Play this song from its beginning; an empty name is silence. */
 @JavascriptInterface public void cue(String file){
  current=file;
  synchronized(songs){mixer.cue(file.length()==0?null:songs.get(file));}
 }
 @JavascriptInterface public void music(boolean playing,float gain){play=playing;volume=gain;mixer.music(playing,gain);}
 /** Base64 of interleaved little-endian 16-bit stereo effects, one game frame. */
 @JavascriptInterface public void samples(String data,int hz){
  if(!active||data.length()>32768||hz!=SoundMixer.RATE)return;
  heard=SystemClock.elapsedRealtime();
  mixer.effects(Base64.decode(data,Base64.DEFAULT));
 }
 private void start(){
  output=new Thread(new Runnable(){public void run(){output();}},"GameSound");output.start();
 }
 private void output(){
  android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_URGENT_AUDIO);
  final int block=480;float[] mix=new float[block*2];short[] pcm=new short[block*2];
  AudioTrack track=null;boolean held=false;
  while(!closed){
   try{
    if(!active){
     if(track!=null){track.release();track=null;mixer.clear();}
     Thread.sleep(40);continue;
    }
    if(track==null){
     int mask=AudioFormat.CHANNEL_OUT_STEREO,fmt=AudioFormat.ENCODING_PCM_16BIT;
     track=new AudioTrack.Builder()
      .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
      .setAudioFormat(new AudioFormat.Builder().setSampleRate(SoundMixer.RATE).setEncoding(fmt).setChannelMask(mask).build())
      .setTransferMode(AudioTrack.MODE_STREAM)
      .setBufferSizeInBytes(Math.max(AudioTrack.getMinBufferSize(SoundMixer.RATE,mask,fmt),block*4*5)).build();
     track.play();
    }
    // The page went quiet (paused, menu, loading): hold the music in place.
    boolean stalled=SystemClock.elapsedRealtime()-heard>300;
    if(stalled!=held){held=stalled;mixer.music(!stalled&&play,volume);}
    mixer.render(mix,block);
    for(int i=0;i<mix.length;i++)pcm[i]=(short)(mix[i]*32767);
    int n=track.write(pcm,0,pcm.length,AudioTrack.WRITE_BLOCKING);
    if(n<0)throw new IllegalStateException("write "+n);
    status="正在播放";
   }catch(InterruptedException e){break;}
   catch(Exception e){
    status="播放器重连 "+e.getMessage();Log.e("GameSound","output",e);
    if(track!=null){track.release();track=null;}
    SystemClock.sleep(300);
   }
  }
  if(track!=null)track.release();
 }
 void pause(){active=false;}
 void resume(){active=true;}
 void close(){closed=true;active=false;decoder.shutdownNow();}
}
