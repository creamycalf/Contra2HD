export interface SceneWind {rootY:number;amplitude:number}
interface Rect{x:number;y:number;w:number;h:number}
type Point=[number,number];
/** Small continuous deformation of an authored vegetation plane. The rooted
 * ground stays fixed. Coordinates affect only image sampling, never gameplay;
 * the owning scene applies original source, sprite and border permission. */
export function drawWorldSceneBitmap(ctx:CanvasRenderingContext2D,image:HTMLImageElement|HTMLCanvasElement,a:Rect,cameraX:number,cameraY:number,w:number,h:number,frame:number,wind?:SceneWind):void{
 if(!wind){ctx.drawImage(image,(a.x-cameraX)*w/256,(a.y-cameraY)*h/240,a.w*w/256,a.h*h/240);return;}
 const root=Math.max(0,Math.min(a.h,wind.rootY)),cols=Math.max(1,Math.ceil(a.w/128)),ys=[0,root/3,root*2/3,root],iw=image.width,ih=image.height;
 ctx.save();ctx.scale(w/256,h/240);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 if(root<a.h)ctx.drawImage(image,0,root/a.h*ih,iw,(a.h-root)/a.h*ih,a.x-cameraX,a.y+root-cameraY,a.w,a.h-root);
 const source=(x:number,y:number):Point=>[x/a.w*iw,y/a.h*ih];
 const target=(x:number,y:number):Point=>{const bend=(1-y/root)**2,worldX=a.x+x,dx=Math.sin(frame*.018+worldX/170)*wind.amplitude*bend,dy=Math.sin(frame*.013+worldX/130)*wind.amplitude*.16*bend;return [worldX-cameraX+dx,a.y+y-cameraY+dy];};
 const draw=(s:Point[],d:Point[])=>{const [p,q,r]=s,[u,v,z]=d,det=(q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1]);if(Math.abs(det)<1e-8)return;
  const aa=((v[0]-u[0])*(r[1]-p[1])-(z[0]-u[0])*(q[1]-p[1]))/det,bb=((v[1]-u[1])*(r[1]-p[1])-(z[1]-u[1])*(q[1]-p[1]))/det,cc=((z[0]-u[0])*(q[0]-p[0])-(v[0]-u[0])*(r[0]-p[0]))/det,dd=((z[1]-u[1])*(q[0]-p[0])-(v[1]-u[1])*(r[0]-p[0]))/det;
  const center=[(u[0]+v[0]+z[0])/3,(u[1]+v[1]+z[1])/3];ctx.save();ctx.beginPath();d.forEach((point,i)=>{const dx=point[0]-center[0],dy=point[1]-center[1],length=Math.hypot(dx,dy),x=point[0]+dx/length*.07,y=point[1]+dy/length*.07;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();ctx.clip();ctx.transform(aa,bb,cc,dd,u[0]-aa*p[0]-cc*p[1],u[1]-bb*p[0]-dd*p[1]);ctx.drawImage(image,0,0);ctx.restore();
 };
 for(let ix=0;ix<cols;ix++)for(let iy=0;iy<3;iy++){const x0=ix*a.w/cols,x1=(ix+1)*a.w/cols,y0=ys[iy],y1=ys[iy+1];for(const triangle of [[[x0,y0],[x1,y0],[x1,y1]],[[x0,y0],[x1,y1],[x0,y1]]])draw(triangle.map(([x,y])=>source(x,y)),triangle.map(([x,y])=>target(x,y)));}
 ctx.restore();
}
