import {loadNativeEffectAtlas} from './NativeEffectAtlas';
/** Small shorts and condensation in the authored distant machinery. Positions
 * follow that plate's parallax, never the player or a collision surface. */
export class NativeIndustrialEffects{
 public enabled=true;
 private arcs:HTMLCanvasElement[]=[];private steam:HTMLCanvasElement[]=[];
 async load():Promise<void>{[this.arcs,this.steam]=await Promise.all([loadNativeEffectAtlas('/hdpack/environments/fx/industrial-arc-eight-frames-v1.png',4,2),loadNativeEffectAtlas('/hdpack/environments/fx/steam-burst-v1.png',4,2)]);}
 render(c:CanvasRenderingContext2D,stage:number,clock:number,x:number,y:number,w:number,h:number):void{
  if(!this.enabled||stage!==4||this.arcs.length!==8||this.steam.length!==8)return;c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  for(const e of [{u:.462,v:.397,period:997,offset:137,size:.055,alpha:.55},{u:.742,v:.283,period:1481,offset:517,size:.038,alpha:.4}]){
   const phase=(clock+e.offset)%e.period,index=[5,8,11,15,19,28,38,48].findIndex(end=>phase<end);if(index<0)continue;
   const size=w*e.size;c.globalAlpha=e.alpha;c.drawImage(this.arcs[index],x+w*e.u-size*.5,y+h*e.v-size*.35,size,size);
  }
  for(const e of [{u:.457,v:.604,period:797,offset:93,size:.11},{u:.627,v:.622,period:1103,offset:601,size:.085}]){
   const phase=(clock+e.offset)%e.period;if(phase>=176)continue;const t=phase/176,index=t*7,a=Math.floor(index),mix=index-a,size=w*e.size,opacity=.14*Math.sin(t*Math.PI);
   c.globalAlpha=opacity*(1-mix);c.drawImage(this.steam[a],x+w*e.u-size*.5,y+h*e.v-size*.87,size,size);
   if(mix){c.globalAlpha=opacity*mix;c.drawImage(this.steam[Math.min(7,a+1)],x+w*e.u-size*.5,y+h*e.v-size*.87,size,size);}
  }c.restore();
 }
}
