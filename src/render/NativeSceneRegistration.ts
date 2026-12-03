export interface SceneRegistrationMesh {source:[number,number][];target:[number,number][]}
type Point=[number,number];type Triangle=[number,number,number];
const cross=(a:Point,b:Point,c:Point)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
/** Delaunay triangulation for authored texture-registration landmarks only.
 * These coordinates never participate in gameplay, collision or simulation. */
export function registrationTriangles(input:Point[]):Triangle[]{
 const max=Math.max(...input.flat().map(Math.abs),1)*32,points:Point[]=[...input,[-max,-max],[max*2,-max],[-max,max*2]],n=input.length;
 let triangles:Triangle[]=[[n,n+1,n+2]];
 for(let index=0;index<n;index++){
  const p=points[index],edges=new Map<string,{edge:[number,number];count:number}>(),keep:Triangle[]=[];
  for(const triangle of triangles){
   const [a,b,c]=triangle.map(i=>[points[i][0]-p[0],points[i][1]-p[1]] as Point);
   const det=(a[0]*a[0]+a[1]*a[1])*(b[0]*c[1]-b[1]*c[0])-(b[0]*b[0]+b[1]*b[1])*(a[0]*c[1]-a[1]*c[0])+(c[0]*c[0]+c[1]*c[1])*(a[0]*b[1]-a[1]*b[0]);
   if(det<=1e-7){keep.push(triangle);continue;}
   for(let i=0;i<3;i++){const edge:[number,number]=[triangle[i],triangle[(i+1)%3]],key=[...edge].sort((a,b)=>a-b).join(':');const old=edges.get(key);if(old)old.count++;else edges.set(key,{edge,count:1});}
  }
  for(const {edge,count}of edges.values())if(count===1){let [a,b]=edge;const sign=cross(points[a],points[b],p);if(Math.abs(sign)<1e-8)continue;if(sign<0)[a,b]=[b,a];keep.push([a,b,index]);}
  triangles=keep;
 }
 return triangles.filter(t=>t.every(i=>i<n));
}

/** Register a generated continuous scene to original-map landmarks in memory.
 * The source bitmap is immutable. This is UV placement, not a new physics map.
 * Fail closed on folded/degenerate destination triangles. */
export function registerSceneImage(image:HTMLImageElement,mesh:SceneRegistrationMesh,width:number,height:number):HTMLCanvasElement{
 if(mesh.source.length!==mesh.target.length||mesh.source.length<4)throw Error('Invalid scene registration landmarks');
 const triangles=registrationTriangles(mesh.source),used=new Set(triangles.flat());if(used.size!==mesh.source.length)throw Error('Unresolved scene registration landmark');
 const scale=Math.max(image.width/width,image.height/height),canvas=document.createElement('canvas');canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);
 // Keep the immutable UV raster in CPU storage from its first draw. Browser
 // readback must not migrate a fractional registered texture between GPU and
 // CPU sampling paths halfway through a long scene. No rendered-frame cache.
 const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 for(const triangle of triangles){
  const [s0,s1,s2]=triangle.map(i=>mesh.source[i]),[d0,d1,d2]=triangle.map(i=>mesh.target[i].map(v=>v*scale) as Point);
  const determinant=cross(s0,s1,s2);if(determinant<=1e-8||cross(d0,d1,d2)<=1e-8)throw Error('Folded scene registration triangle');
  const sx1=s1[0]-s0[0],sy1=s1[1]-s0[1],sx2=s2[0]-s0[0],sy2=s2[1]-s0[1],dx1=d1[0]-d0[0],dy1=d1[1]-d0[1],dx2=d2[0]-d0[0],dy2=d2[1]-d0[1];
  const a=(dx1*sy2-dx2*sy1)/determinant,b=(dy1*sy2-dy2*sy1)/determinant,cc=(dx2*sx1-dx1*sx2)/determinant,d=(dy2*sx1-dy1*sx2)/determinant,e=d0[0]-a*s0[0]-cc*s0[1],f=d0[1]-b*s0[0]-d*s0[1];
  const center:Point=[(d0[0]+d1[0]+d2[0])/3,(d0[1]+d1[1]+d2[1])/3];
  c.save();c.beginPath();[d0,d1,d2].forEach((p,i)=>{const dx=p[0]-center[0],dy=p[1]-center[1],length=Math.hypot(dx,dy),x=p[0]+dx/length*.35,y=p[1]+dy/length*.35;if(i)c.lineTo(x,y);else c.moveTo(x,y);});c.closePath();c.clip();c.transform(a,b,cc,d,e,f);c.drawImage(image,0,0);c.restore();
 }
 return canvas;
}
