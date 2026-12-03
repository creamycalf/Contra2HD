export interface SceneWater {left:number;right:number;top:number;bottom:number;corner:number;flow?:number}
interface Rect{x:number;y:number;w:number;h:number}
/** Refracts only the authored pool texture inside its original map footprint.
 * Banks fade to a fixed UV position. The original game alone owns swimming,
 * bullets and water collision. The scene subsequently applies native masks. */
export function drawWorldSceneWater(ctx:CanvasRenderingContext2D,image:HTMLImageElement|HTMLCanvasElement,a:Rect,cameraX:number,cameraY:number,w:number,h:number,frame:number,pools?:SceneWater[]):void{
 if(!pools?.length)return;ctx.save();ctx.scale(w/256,h/240);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 for(const p of pools){const center=(p.top+p.bottom)/2,half=(p.bottom-p.top)/2;
  for(let y=Math.max(p.top+2,Math.floor((cameraY+8)/2)*2);y<Math.min(p.bottom-2,cameraY+232);y+=2){
   const inset=p.corner*Math.abs((y+1-center)/half)**3,left=p.left+inset+3,right=p.right-inset-3;
   for(let x=Math.max(left,Math.floor((cameraX+8)/16)*16);x<Math.min(right,cameraX+248);x+=16){
    const dw=Math.min(16,right-x),edge=Math.min(1,(x-left)/10,(right-x-dw)/10,(y-p.top)/8,(p.bottom-y-2)/8),fade=Math.max(0,edge),dx=Math.sin(y*.55-frame*.045+x*.008)*.85*fade,dy=Math.sin(x*.17+frame*.035)*.18*fade;
    const sx=(x-a.x+dx)/a.w*image.width,sy=(y-a.y+dy)/a.h*image.height,sw=dw/a.w*image.width,sh=2/a.h*image.height;
    if(sx<0||sy<0||sx+sw>image.width||sy+sh>image.height)continue;
    ctx.drawImage(image,sx,sy,sw,sh,x-cameraX,y-cameraY,dw,2);
   }
  }
  // World-anchored surface streaks move downstream using the ROM pause clock.
  // Keep the bank and silhouette fixed; these are decoration, never geometry.
  const span=p.right-p.left-12,depth=p.bottom-p.top-12;
  if(span>0&&depth>0){
   const speed=p.flow??.12;
   for(let i=0;i<14;i++){
    const progress=((i*37.713+frame*speed)%span+span)%span;
    const x=p.left+6+progress,y=p.top+6+((i*19.317)%depth);
    const inset=p.corner*Math.abs((y-center)/half)**3;
    const edge=Math.max(0,Math.min(1,(x-p.left-inset-4)/10,(p.right-inset-4-x)/10));
    if(!edge||x<cameraX+8||x>cameraX+248||y<cameraY+8||y>cameraY+232)continue;
    ctx.strokeStyle=`rgba(179,220,213,${.24*edge})`;ctx.lineWidth=.24;
    ctx.beginPath();ctx.moveTo(x-cameraX-1.4,y-cameraY);ctx.quadraticCurveTo(x-cameraX,y-cameraY-.35,x-cameraX+1.4,y-cameraY);ctx.stroke();
   }
  }
 }
 ctx.restore();
}
