import type {NativeBackgroundObserver} from '../emu/NativeBackgroundObserver';
export interface SceneModuleSource {id:number;signatures:string[];palettes:number[][]}
export interface SceneModulePlacement {x:number;y:number;ids:number[]}
function rowKey(signatures:string[],palettes:number[][]):string {
 return signatures.map((s,i)=>s+':'+palettes[i].join(',')).join('|');
}
/** Identifies complete 32x32 source modules from the actual sixteen CHR tiles.
 * Palette and every scanline must agree; bank changes, split scroll and partial
 * modules fail closed. Ambiguous definitions are reported, never guessed.
 * This is display identity only; it provides no collision or world position. */
export function resolveNativeSceneModules(background:NativeBackgroundObserver,sources:SceneModuleSource[]):SceneModulePlacement[]{
 const byTop=new Map<string,SceneModuleSource[]>();
 for(const source of sources){const key=rowKey(source.signatures.slice(0,4),source.palettes.slice(0,4));const group=byTop.get(key)||[];group.push(source);byTop.set(key,group);}
 const placements:SceneModulePlacement[]=[];
 for(let y=0;y<=208;y++){
  const first=background.rows[y];if(!first||first.fineY!==0)continue;
  for(let col=0;col<=28;col++){
   const x=col*8-first.fineX;if(x<0||x+32>256)continue;
   const top=first.tiles.slice(col,col+4).map(id=>background.tiles[id]?.signature||'');
   const candidates=byTop.get(rowKey(top,first.palettes.slice(col,col+4)));if(!candidates)continue;
   const ids=candidates.filter(source=>{
    for(let dy=0;dy<32;dy++){
     const row=background.rows[y+dy];if(!row||row.fineX!==first.fineX||row.fineY!==dy%8)return false;
     for(let dx=0;dx<4;dx++){
      const i=Math.floor(dy/8)*4+dx;
      if(background.tiles[row.tiles[col+dx]]?.signature!==source.signatures[i]||row.palettes[col+dx].some((v,k)=>v!==source.palettes[i][k]))return false;
     }
    }
    return true;
   }).map(s=>s.id);
   if(ids.length)placements.push({x,y,ids});
  }
 }
 return placements;
}
