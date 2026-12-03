const usedColors=new Map<string,number[]>();
function colors(signature:string):number[]{
 let used=usedColors.get(signature);if(!used){used=[1,2,3].filter(i=>signature.includes(String(i)));usedColors.set(signature,used);}return used;
}
/** PPU color zero is transparent; unused palette entries cannot change the
 * visible CHR material. Never compare screen RGB or infer geometry here. */
export function nativeTileKey(signature:string,palette:number[]):string{
 return signature+':'+colors(signature).map(i=>palette[i]).join(',');
}
export function nativePaletteMatches(signature:string,a:number[],b:number[]):boolean{
 return !!a&&!!b&&a.length===4&&b.length===4&&colors(signature).every(i=>a[i]===b[i]);
}
