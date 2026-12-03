/** Presentation pixels only. Keep original256:240 geometry at every DPR. */
export function nativeRenderResolution(cssWidth:number,cssHeight:number,dpr:number):{width:number;height:number;scale:number}{
 const density=Number.isFinite(dpr)&&dpr>0?dpr:1;
 const scale=Math.max(2,Math.min(12,Math.ceil(Math.max(cssWidth*density/256,cssHeight*density/240))));
 return{width:256*scale,height:240*scale,scale};
}
