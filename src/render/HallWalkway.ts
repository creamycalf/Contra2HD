import type {SideAtmosphere} from './SideAtmosphere';
import {fans} from './SideAtmosphere';

type Plate={nearImage:HTMLImageElement;farImage:HTMLImageElement;id:string};

// The entrance is a single horizontal corridor. Nearest-screen ownership
// cuts through the broad bevel on plate 003 at world x=642. Build both
// rails from complete panels and keep the supports on the native grid.
export class HallWalkway {
 private lights=document.createElement('canvas');
 private top=document.createElement('canvas');
 private floor=document.createElement('canvas');
 constructor(private plates:Plate[]){
  const lamps=plates[0].farImage;
  this.lights.width=512;this.lights.height=216;
  const g=this.lights.getContext('2d')!;
  // Cut out the twelve tubes with their end caps, leaving the void between
  // them open to the truss behind. No rectangular patch of the old wall.
  // Two continuous recessed mounting rails connect all four light banks.
  const rail=plates[2].nearImage;
  for(const py of [0,194]){
   g.drawImage(rail,31*rail.width/240,170*rail.height/224,
    128*rail.width/240,6*rail.height/224,0,py,512,22);
  }
  g.beginPath();
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)
   g.roundRect(4*(7.4+i*31.65+j*8.15-2.8),1,22.4,202,9);
  g.clip();
  g.drawImage(lamps,92*lamps.width/240,72*lamps.height/224,
   128*lamps.width/240,54*lamps.height/224,0,0,512,216);
  const im=plates[2].nearImage;
  for(const upper of [true,false]){
   const sheet=upper?this.top:this.floor;
   sheet.width=(upper?768:1008)*4;sheet.height=(upper?40:32)*4;
   const c=sheet.getContext('2d')!;
   for(let i=0;i*256<sheet.width;i++){
    // Use the metal joint as the repeat boundary, including the lamp recess.
    const sx=upper?[95,159,31,159][i%4]:[31,95,159,95][i%4];
    c.drawImage(im,sx*im.width/240,(upper?40:152)*im.height/224,
     64*im.width/240,(upper?40:32)*im.height/224,i*256,0,256,sheet.height);
   }
  }
 }
 draw(c:CanvasRenderingContext2D,x:number,y:number,t:number,side?:SideAtmosphere){
  if(y+232<2888)return;
  c.save();c.translate(-x,2888-y);

  for(let i=0;i<3;i++){
   const base=256*i;

   const p=this.plates[i],im=p.farImage;
   const [u,v]=fans[p.id][0];
   c.save();c.beginPath();c.arc(base+32,120,24,0,Math.PI*2);c.clip();
   c.drawImage(im,base+32-u,120-v,240,224);
   side?.turbines(c,p.id,base+32-u,120-v,t);c.restore();
   // Four uninterrupted triplets. All use the same top and bottom collars.
   c.drawImage(this.lights,base+100,85,128,54);
   const small=this.plates[0].farImage;
   c.save();c.beginPath();c.arc(base+240,104,8,0,2*Math.PI);c.clip();
   c.drawImage(small,base+10,14,240,224);c.restore();
  }
  // Carry both rails beyond the spawn camera on wide displays.
  if(x<160){
   c.drawImage(this.top,256,0,768,160,-192,40,192,40);
   c.drawImage(this.floor,256,0,768,128,-192,152,192,32);
  }
  c.drawImage(this.top,0,40,768,40);
  c.drawImage(this.floor,0,152,1008,32);
  // Bolt the floor into the upright instead of leaving half of the old
  // deeper bevel exposed on the shaft side.
  const shaft=this.plates[4].nearImage;
  c.drawImage(shaft,232*shaft.width/240,122*shaft.height/224,8*shaft.width/240,
   32*shaft.height/224,1008,152,8,32);
  // Keep the return post joining the last ceiling panel to the shaft.
  const end=this.plates[3].nearImage;
  c.drawImage(end,142*end.width/240,0,24*end.width/240,72*end.height/224,768,0,24,72);
  c.restore();
 }
}
