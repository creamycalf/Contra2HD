type Job=()=>void;
const waiting:Job[]=[];let free=3;
const pause=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
function settled(image:HTMLImageElement):Promise<void>{
 if(image.complete)return image.naturalWidth?Promise.resolve():Promise.reject(new Error('无法读取'));
 return new Promise((resolve,reject)=>{
  const done=()=>{image.removeEventListener('load',done);image.removeEventListener('error',done);image.naturalWidth?resolve():reject(new Error('无法读取'));};
  image.addEventListener('load',done);image.addEventListener('error',done);
 });
}
/** Android WebView sometimes rejects decode() for an intact image, mostly when
 * many are requested at once. Bound the decodes and retry every caller here,
 * so one refusal cannot stop the game. A missing file still rejects. */
export function installMobileDecode():void{
 const native=HTMLImageElement.prototype.decode;if(!native)return;
 HTMLImageElement.prototype.decode=async function(this:HTMLImageElement){
  if(free)free--;else await new Promise<void>(resolve=>waiting.push(resolve));
  try{
   for(const delay of [0,80,250]){
    if(delay)await pause(delay);
    try{await settled(this);await native.call(this);return;}catch{/* Try again. */}
   }
   const source=this.src;let blobUrl='';
   try{
    const response=await fetch(source,{cache:'no-store'});
    if(!response.ok)throw Error('HTTP '+response.status);
    blobUrl=URL.createObjectURL(await response.blob());
    this.dataset.source=source;this.src=blobUrl;
    await settled(this);
    // Loaded with a valid size is enough: drawing decodes it on demand.
    await native.call(this).catch(()=>{});
   }catch(error){throw Error('图片加载失败 '+decodeURIComponent(source.split('/').slice(-3).join('/'))+' · '+String(error));}
   finally{if(blobUrl)URL.revokeObjectURL(blobUrl);}
  }finally{const next=waiting.shift();if(next)next();else free++;}
 };
}
