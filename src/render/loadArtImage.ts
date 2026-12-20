declare const __PACKED_WEBP__: string[] | undefined;
const webp = new Set(typeof __PACKED_WEBP__ === 'undefined' ? [] : __PACKED_WEBP__);
const waiting: (()=>void)[] = [];
let free = 3;

function waitForImage(image: HTMLImageElement, url: string) {
 return new Promise<void>((resolve,reject)=>{
  image.onload=()=>resolve();
  image.onerror=()=>reject(new Error('无法读取图片'));
  image.src=url;
 }).finally(()=>{image.onload=image.onerror=null;});
}

// Bound outstanding requests as well as decodes. A WebView can reject decode()
// even after load, so retry from the package via a fresh, uncached blob.
export async function loadArtImage(path:string) {
 const image=new Image();
 if(!new URLSearchParams(location.search).has('mobile')){
  image.src=path;await image.decode();return image;
 }
 if(free)free--;else await new Promise<void>(resolve=>waiting.push(resolve));
 const url=webp.has(path)?path+'.webp':path;
 try{
  try{
   await waitForImage(image,url);
   if(image.decode)await image.decode();
  }catch{
   const res=await fetch(url,{cache:'no-store'});
   if(!res.ok)throw Error('HTTP '+res.status);
   const blobUrl=URL.createObjectURL(await res.blob());
   image.dataset.source=new URL(url,location.href).href;
   try{await waitForImage(image,blobUrl);}finally{URL.revokeObjectURL(blobUrl);}
  }
  if(!image.naturalWidth)throw Error('图片尺寸无效');
  return image;
 }catch(e){throw Error('图片加载失败 '+url+' · '+String(e));}
 finally{
  const next=waiting.shift();
  if(next)next();else free++;
 }
}
