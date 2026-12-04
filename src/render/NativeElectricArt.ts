import type {NativeSprite} from './NativeMetasprites';
/** Native CHR supplies the disconnected components and phase. Smooth plasma
 * follows each component's luminous centre; no raster enlargement or clock. */
export function createElectricArt(sprite:NativeSprite,pattern:{tile:number;signature:string}[],bounds:{x:number;y:number;width:number;height:number}):HTMLCanvasElement {
 const canvas=document.createElement('canvas'),scale=12;
 canvas.width=bounds.width*scale;canvas.height=bounds.height*scale;
 const c=canvas.getContext('2d')!;c.scale(scale,scale);c.translate(-bounds.x,-bounds.y);
 for(const tile of sprite.tiles){
  const signature=pattern.find(p=>p.tile===tile.tile)?.signature;if(!signature)throw Error('Missing electrode CHR');
  const points:[number,number][]=[];
  for(let row=0;row<16;row++){
   let sum=0,weight=0;
   for(let x=0;x<8;x++){const v=Number(signature[row*8+x]);if(!v)continue;const q=v===1?4:v===2?2:1;sum+=(x+.5)*q;weight+=q;}
   if(weight){let x=sum/weight,y=row+.5;if(tile.attr&64)x=8-x;if(tile.attr&128)y=16-y;points.push([tile.x+x,tile.y+1+y]);}
  }
  if(points.length<2)continue;
  const path=new Path2D();path.moveTo(...points[0]);
  for(let i=1;i<points.length-1;i++)path.quadraticCurveTo(...points[i],(points[i][0]+points[i+1][0])/2,(points[i][1]+points[i+1][1])/2);
  path.lineTo(...points[points.length-1]);c.lineJoin='round';c.lineCap='round';
  for(const [width,color]of [[5,'rgba(0,64,77,.15)'],[3,'rgba(21,95,217,.45)'],[1.5,'#159bff'],[.55,'#fff0d6']] as const){c.lineWidth=width;c.strokeStyle=color;c.stroke(path);}
  // Three native star clusters keep their own isolated centres and extents.
  if(new Set(points.map(p=>Math.floor(p[0]))).size>2){
   const mid=points[Math.floor(points.length/2)],g=c.createRadialGradient(mid[0],mid[1],0,mid[0],mid[1],3.3);
   g.addColorStop(0,'#fff6e6');g.addColorStop(.2,'#87d5ff');g.addColorStop(.55,'rgba(21,95,217,.6)');g.addColorStop(1,'rgba(0,64,77,0)');
   c.fillStyle=g;c.fillRect(mid[0]-3.3,mid[1]-3.3,6.6,6.6);
  }
 }
 return canvas;
}
