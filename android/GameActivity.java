package local.superchd.game;
import android.app.Activity;
import android.media.AudioManager;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.Collections;
public final class GameActivity extends Activity {
 private WebView web;
 private GameSound sound;
 private static final String HOST="game.invalid";
 private void immersive(){
  getWindow().getDecorView().setSystemUiVisibility(5894);
 }
 public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)immersive();}
 protected void onCreate(Bundle state){
  super.onCreate(state);
  setVolumeControlStream(AudioManager.STREAM_MUSIC);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  immersive();
  web=new WebView(this);setContentView(web);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setMediaPlaybackRequiresUserGesture(false);
  sound=new GameSound(getAssets());
  web.addJavascriptInterface(sound,"SuperCSound");
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String p=r.getUrl().getPath();
    if(HOST.equals(r.getUrl().getHost())&&p!=null&&p.startsWith("/")&&!p.contains("..")){
     p=p.substring(1);
     String ext=p.substring(p.lastIndexOf('.')+1);
     String type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
     if(ext.equals("webp"))type="image/webp";
     if(ext.equals("js"))type="text/javascript";
     if(ext.equals("json"))type="application/json";
     if(ext.equals("css"))type="text/css";
     if(type==null)type="application/octet-stream";
     try{
      InputStream stream;
      try{stream=getAssets().open(p);}catch(FileNotFoundException ex){
       if(!ext.equals("png"))throw ex;
       stream=getAssets().open(p+".webp");type="image/webp";
      }
      return new WebResourceResponse(type,null,stream);
     }catch(IOException ex){}
    }
    return new WebResourceResponse("text/plain","UTF-8",404,"Missing",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
   }
  });
  web.loadUrl("https://"+HOST+"/index.html?mobile=1");
 }
 public void onBackPressed(){web.evaluateJavascript("window.mobileBack?.()",new ValueCallback<String>(){ public void onReceiveValue(String v){if("false".equals(v))moveTaskToBack(true);}});}
 protected void onPause(){web.evaluateJavascript("window.mobilePause?.()",null);web.onPause();sound.pause();super.onPause();}
 protected void onResume(){super.onResume();sound.resume();web.onResume();
  AudioManager audio=(AudioManager)getSystemService(AUDIO_SERVICE);
  if(audio!=null&&audio.getStreamVolume(AudioManager.STREAM_MUSIC)==0)Toast.makeText(this,"手机媒体音量为 0，请按音量键调大",Toast.LENGTH_LONG).show();
 }
 protected void onDestroy(){sound.close();web.destroy();super.onDestroy();}
}
