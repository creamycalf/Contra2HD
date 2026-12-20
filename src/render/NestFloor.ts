import {terrainTone} from './TerrainTone';
/** Stage six only. Register the two new floor materials in camera-world
 * coordinates so a change of background plate never resets the texture. */
export class NestFloor {
 private ivory=new Image();
 private fold=new Image();
 private cache=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
 private tiles=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
 private mirror(im:HTMLImageElement){
  const cached=this.tiles.get(im);if(cached)return cached;
  const cv=document.createElement('canvas');cv.width=2*im.width;cv.height=2*im.height;
  const c=cv.getContext('2d')!;
  for(const a of [1,-1])for(const b of [1,-1]){
   c.setTransform(a,0,0,b,a<0?cv.width:0,b<0?cv.height:0);
   c.drawImage(im,0,0);
  }
  this.tiles.set(im,cv);return cv;
 }
 async load(){
  const dir='/hdpack/scenes/stage-6-preview-b/';
  this.ivory.src=dir+'ossuary-v3.png';this.fold.src=dir+'fold-v2.png';
  await Promise.all([this.ivory.decode(),this.fold.decode()]);
 }
 plate(im:HTMLImageElement,y:number){
  const old=this.cache.get(im);if(old)return old;
  const out=document.createElement('canvas');out.width=im.width;out.height=im.height;
  const c=out.getContext('2d',{willReadFrequently:true})!;c.drawImage(im,0,0);
  c.scale(im.width/240,im.height/224);c.translate(0,-y);
  if(y<1410){
   // Retain the rib sockets. Fade the old pool into the folded membrane
   // inside the walls, changing from blue to wine at the original threshold.
   const layer=document.createElement('canvas');layer.width=out.width;layer.height=out.height;
   const b=layer.getContext('2d')!;b.scale(out.width/240,out.height/224);b.translate(0,-y);
   const pat=b.createPattern(this.mirror(this.fold),'repeat')!;
   pat.setTransform(new DOMMatrix().scale(200/this.fold.width));
   b.fillStyle=pat;b.fillRect(0,y,240,224);
   const rgba=b.getImageData(0,0,out.width,out.height),d=rgba.data;
   for(let j=0;j<out.height;j++){
    const v=y+j*224/out.height,red=Math.min(1,Math.max(0,(924-v)/44));
    const wall=23+16*Math.min(1,Math.max(0,(v-888)/58))+29*Math.min(1,Math.max(0,(365-v)/46));
    for(let i=0;i<out.width;i++){
     const k=4*(j*out.width+i),u=Math.abs(i*240/out.width-120);
     const edge=Math.min(1,Math.max(0,(120-wall-u)/11));
     const top=Math.min(1,Math.max(0,(1409-v-u*u*.004)/10));
     const r=d[k],g=d[k+1],blue=d[k+2];
     d[k]=r+(blue-r)*red;d[k+1]=g*(1-.43*red);d[k+2]=blue+(r-blue)*red;
     d[k+3]=255*edge*top;
    }
   }
   b.putImageData(rgba,0,0);
   c.drawImage(layer,0,y,240,224);
  }
  if(y+224>1370){
   // Trace the outer road, both forks and the central recesses.
   const road=new Path2D('M31 1382 L32 1378 Q120 1441 208 1378 L209 1382 L209 1472 L264 1518 L264 1530 L210 1530 L210 1558 L248 1564 L248 1658 L205 1658 L205 1687 L214 1687 L214 1750 L248 1750 L248 1811 L211 1820 L211 1861 L248 1866 L265 1866 L265 2385 Q207 2432 207 2460 L207 2570 Q241 2640 232 2770 Q213 2800 165 2853 L157 2880 L157 3130 L83 3130 L83 2880 L75 2853 Q27 2800 8 2770 Q-1 2640 33 2570 L33 2460 Q33 2432 -24 2385 L-24 1913 L24 1913 L24 1856 L32 1856 L32 1774 L-22 1774 L-22 1717 L33 1717 L33 1671 L10 1652 L10 1624 L33 1612 L33 1556 L-22 1556 L-22 1534 L31 1500 L31 1382 Z M120 2399 Q148 2399 148 2455 L148 2562 L120 2595 L92 2562 L92 2455 Q92 2399 120 2399 Z M120 2637 Q151 2650 146 2702 L120 2773 L94 2702 Q89 2650 120 2637 Z');
   const tile=c.createPattern(this.mirror(this.ivory),'repeat')!;
   tile.setTransform(new DOMMatrix().translate(65,0).scale(232/this.ivory.width));
   c.save();c.clip(road,'evenodd');c.fillStyle=tile;c.fillRect(0,y,240,224);
   const light=c.createLinearGradient(0,0,240,0);
   light.addColorStop(0,'#28152d42');light.addColorStop(.5,'#2418310d');light.addColorStop(1,'#23132b42');
   c.fillStyle=light;c.fillRect(0,y,240,224);
   c.lineJoin='round';
   for(let w=24;w>0;w-=2){
    c.strokeStyle='#24142e12';c.lineWidth=w;c.stroke(road);
   }
   c.strokeStyle='#e2bf97';c.lineWidth=2;c.stroke(road);c.restore();
  }
  terrainTone(out,6);this.cache.set(im,out);return out;
 }
}
