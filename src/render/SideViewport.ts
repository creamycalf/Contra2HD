import type {NesCore} from '../emu/NesCore';
import type {NativeHdRenderer} from './NativeHdRenderer';

// Stretch only the original playfield. Compensate individual sprite widths
// about their OAM anchors, without changing camera limits or input coordinates.
export function presentViewport(canvas:HTMLCanvasElement,nativeCanvas:HTMLCanvasElement,
 renderer:NativeHdRenderer,nes:NesCore,stretch:boolean){
 const {width,height}=canvas,active=nes.nativeScene.scene;
 const playing=active?.gameRoutine===4&&[3,4].includes(active.levelRoutine);
 const p=renderer.previewForStage((active?.stage??0)+1);
 const wideFill=!!(stretch&&playing&&renderer.mode==='hd'&&active.supported);
 renderer.actorWidthScale=wideFill?(height*240/224)/width:1;
 // Cards and the ending have their own wide layout; never box or stretch them.
 if(stretch&&renderer.renderWideScreen(canvas.getContext('2d')!,width,height)){
  canvas.dataset.wideEffect='card';return;
 }
 renderer.render();
 const c=canvas.getContext('2d')!;
 c.fillStyle=playing?'#07141c':'#000';c.fillRect(0,0,width,height);
 const centralWidth=wideFill?width:height*240/224;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
 if(playing)c.drawImage(nativeCanvas,nativeCanvas.width*8/256,nativeCanvas.height*8/240,nativeCanvas.width*240/256,nativeCanvas.height*224/240,(width-centralWidth)/2,0,centralWidth,height);
 else c.drawImage(nativeCanvas,(width-height*256/240)/2,0,height*256/240,height);
 canvas.dataset.wideEffect=wideFill?'fill':'native';
 canvas.dataset.newArt=String(!!(renderer.artPreviewEnabled&&p?.ready));
}
