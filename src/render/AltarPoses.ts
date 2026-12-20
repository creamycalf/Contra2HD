/** Stage-7 altar: the painting already holds a whole skull and ring. Each moving pose edits only
 * the skull or the gate inside the ring, so no rectangle is ever pasted over ropes and bones. */
const REGION=88;
export class AltarPoses{
 private canvases=new Map<string,HTMLCanvasElement>();
 constructor(private body:HTMLImageElement|HTMLCanvasElement,parts:CanvasImageSource&{width:number}){
  const kx=body.width/240,ky=body.height/208,cell=parts.width/3;
  for(const kind of ['head','core'])for(const frame of [0,1,2,100]){
   const top=kind==='head'?0:64,canvas=document.createElement('canvas');canvas.width=Math.ceil(72*kx);canvas.height=Math.ceil(72*ky);
   const c=canvas.getContext('2d')!;c.imageSmoothingQuality='high';c.setTransform(kx,0,0,ky,-(REGION-4)*kx,-(top-4)*ky);
   const paint=()=>c.drawImage(body,0,0,240,208);paint();
   const pose=Math.min(frame,2);
   if(kind==='head'&&pose>0){
    // Feathered skull outline: cranium, cheekbones, then the dropped jaw.
    const skull=document.createElement('canvas');skull.width=canvas.width;skull.height=canvas.height;const s=skull.getContext('2d')!;s.setTransform(c.getTransform());
    const path=new Path2D('M120 -2C131 -2 138.5 6 139 17L137.5 25L139 33L137 39L132 43L130 53C128 61 124 63.5 120 63.5C116 63.5 112 61 110 53L108 43L103 39L101 33L102.5 25L101 17C101.5 6 109 -2 120 -2Z');
    s.lineJoin='round';s.globalAlpha=.3;for(const w of [2.4,1.6,.8]){s.lineWidth=w;s.stroke(path);}s.globalAlpha=1;s.fill(path);
    c.globalCompositeOperation='destination-out';c.setTransform(1,0,0,1,0,0);c.drawImage(skull,0,0);
    s.globalCompositeOperation='source-in';s.drawImage(parts,pose*cell,0,cell,cell,REGION+.4,0,64,67.2);
    c.globalCompositeOperation='lighter';c.drawImage(skull,0,0);c.globalCompositeOperation='source-over';
   }
   if(kind==='core'&&pose<2){
    c.save();c.beginPath();c.ellipse(119.6,95.6,21.4,21.2,0,0,Math.PI*2);c.clip();
    const r=155*64/512,z=22/r;c.drawImage(parts,pose*cell,cell,cell,cell,119.6-254/8*z,95.6-240/8*z,64*z,64*z);
    const rim=c.createRadialGradient(119.6,95.6,16,119.6,95.6,21.6);rim.addColorStop(0,'rgba(16,10,8,0)');rim.addColorStop(1,'rgba(16,10,8,.6)');c.globalCompositeOperation='source-atop';c.fillStyle=rim;c.fillRect(96,72,48,48);c.restore();
   }
   if(frame===100){
    // Defeated pieces go dead grey, fading into the untouched side bones.
    const shade=c.createLinearGradient(REGION,0,REGION+64,0);shade.addColorStop(0,'rgba(22,22,25,0)');shade.addColorStop(.16,'rgba(22,22,25,.72)');shade.addColorStop(.84,'rgba(22,22,25,.72)');shade.addColorStop(1,'rgba(22,22,25,0)');
    c.globalCompositeOperation='source-atop';c.fillStyle=shade;c.fillRect(REGION-4,top-4,72,72);
   }
   this.canvases.set(kind+frame,canvas);
  }
 }
 /** Drawn in the body's own coordinates, so it meets the painting exactly at the region edge. */
 draw(c:CanvasRenderingContext2D,kind:string,frame:number,x:number,y:number):boolean{
  const im=this.canvases.get(kind+frame);if(!im)return false;
  const kx=this.body.width/240,ky=this.body.height/208;
  c.drawImage(im,x+REGION-4,y+(kind==='head'?-4:60),im.width/kx,im.height/ky);return true;
 }
}
