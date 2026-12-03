// Source texels per native pixel in the weakest direction, including shear.
export function triangleDensity(source,target){
 const edge=p=>[p[1][0]-p[0][0],p[2][0]-p[0][0],p[1][1]-p[0][1],p[2][1]-p[0][1]];
 const [sx,u,sy,v]=edge(source),[dx,a,dy,b]=edge(target),det=dx*b-a*dy;
 if(!Number.isFinite(det)||Math.abs(det)<1e-10)throw Error('Degenerate density triangle');
 const j=[(sx*b-u*dy)/det,(-sx*a+u*dx)/det,(sy*b-v*dy)/det,(-sy*a+v*dx)/det];
 const trace=j.reduce((s,x)=>s+x*x,0),absDet=Math.abs(j[0]*j[3]-j[1]*j[2]);
 const max=Math.sqrt((trace+Math.sqrt(Math.max(0,trace*trace-4*absDet*absDet)))/2);
 return {min:max?absDet/max:0,max,orientation:Math.sign((sx*v-u*sy)*det)};
}
