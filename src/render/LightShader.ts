// One shared GPU pass for the small overhead light map. Never read back pixels.
type Surface={deep:Float32Array;rim:Float32Array;cos:Float32Array;sin:Float32Array;light:ImageData};
const vs=`#version 300 es
void main(){
 vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
 gl_Position=vec4(p,0.,1.);
}`;
const fs=`#version 300 es
precision highp float;
uniform highp sampler2D field;
uniform highp sampler2D palette;
uniform vec2 phase;
uniform bool steel;
out vec4 color;
float spec(float f,vec2 cs){
 float x=max(0.,dot(vec2(cos(f),-sin(f)),cs));x*=x;x*=x;return x*x;
}
void main(){
 ivec2 p=ivec2(int(gl_FragCoord.x),223-int(gl_FragCoord.y));
 vec4 m=texelFetch(field,p,0);
 float s=phase.x+float(p.y)*(steel?.058:.038);
 float f=phase.y+float(p.y)*(steel?.046:.075);
 float a=.5+.5*dot(vec2(cos(s),-sin(s)),m.ba);
 float h=spec(f,m.ba)+(steel?0.:.46*spec(f-1.65,m.ba));
 float opacity=((steel?66.:92.)*m.r*a*a+(steel?62.:104.)*m.g*h)/255.;
 color=vec4(texelFetch(palette,p,0).rgb,opacity);
}`;

class LightPass{
 canvas=document.createElement('canvas');
 gl:WebGL2RenderingContext;
 private maps=new Map<Surface,WebGLTexture[]>();
 private phase:WebGLUniformLocation|null;
 private steel:WebGLUniformLocation|null;
 constructor(){
  this.canvas.width=240;this.canvas.height=224;
  const g=this.canvas.getContext('webgl2',{antialias:false,depth:false,stencil:false,premultipliedAlpha:false,failIfMajorPerformanceCaveat:true});
  if(!g)throw Error('WebGL2 unavailable');
  this.gl=g;
  const program=g.createProgram()!;
  for(const [type,src] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]] as const){
   const shader=g.createShader(type)!;g.shaderSource(shader,src);g.compileShader(shader);
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader)||'shader');
   g.attachShader(program,shader);g.deleteShader(shader);
  }
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error('light program');
  g.useProgram(program);g.disable(g.DITHER);
  g.uniform1i(g.getUniformLocation(program,'palette'),1);
  this.phase=g.getUniformLocation(program,'phase');this.steel=g.getUniformLocation(program,'steel');
 }
 draw(m:Surface,metal:boolean,y:number,t:number){
  const g=this.gl;
  if(g.isContextLost())throw Error('lost');
  let pair=this.maps.get(m);
  if(!pair){
   if(this.maps.size>=4){
    const first=this.maps.keys().next().value!;
    for(const tex of this.maps.get(first)!)g.deleteTexture(tex);
    this.maps.delete(first);
   }
   const data=new Float32Array(m.deep.length*4);
   for(let i=0,j=0;i<m.deep.length;i++){
    data[j++]=m.deep[i];data[j++]=m.rim[i];data[j++]=m.cos[i];data[j++]=m.sin[i];
   }
   pair=[g.createTexture()!,g.createTexture()!];
   pair.forEach((tex,i)=>{
    g.bindTexture(g.TEXTURE_2D,tex);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
    g.texImage2D(g.TEXTURE_2D,0,i?g.RGBA8:g.RGBA32F,240,224,0,g.RGBA,i?g.UNSIGNED_BYTE:g.FLOAT,i?m.light.data:data);
   });
   if(g.getError()!==g.NO_ERROR)throw Error('texture');
   this.maps.set(m,pair);
  }
  pair.forEach((tex,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,tex)});
  g.uniform1i(this.steel,metal?1:0);
  g.uniform2f(this.phase,metal?y*.058+t*2.2:y*.038+t*1.85,metal?y*.046+t*3.9:y*.075+t*3.7);
  g.drawArrays(g.TRIANGLES,0,3);
  return this.canvas;
 }
}
let pass:LightPass|null|undefined;
export function lightTexture(surface:Surface,metal:boolean,y:number,t:number){
 if(pass===null)return;
 try{
  if(!pass)pass=new LightPass();
  return pass.draw(surface,metal,y,t);
 }catch{pass=null;return}
}
