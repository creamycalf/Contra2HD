import type {NativeBackgroundRow} from './NativeBackgroundObserver';
export interface QuakePiece{id:number;x:number;width:number;columns:number;endRow:number;indices:number[];staticIndices:number[]}
export interface QuakeState{piece:QuakePiece;top:number;hidden?:boolean}
/** Identifies original PPU column writes, including partial camera clipping.
 * Does not calculate gameplay, elapsed collapse time or collision surfaces. */
export function resolveJungleQuake(pieces:QuakePiece[],ram:ArrayLike<number>,rows:(NativeBackgroundRow|null)[]):QuakeState[]{
 if(ram[0x50]!==2||ram[0x38]!==3||ram[0x61]!==0||ram[0x82]!==0||![0,2].includes(ram[0xfc])||ram[0x27]!==0)return[];
 const cx=ram[0x63]*256+ram[0xfd],cy=ram[0xfc],result:QuakeState[]=[];
 for(const piece of pieces){if(piece.x+piece.width<=cx+8||piece.x>=cx+248)continue;const matches:number[]=[];
  // Native repeat-mode first clears the row at VAR3; block-mode writes the
  // grass on the following row. Thus the final top is (endRow+1)*8.
  for(let top=160;top<=(piece.endRow+1)*8;top+=8){let checked=0,valid=true;
   for(const r of rows){if(!r||r.y<8||r.y>=232||r.y+cy<160)continue;const wy=r.y+cy;
    if(r.fineX!==(ram[0xfd]&7)||r.coarseX!==(ram[0xfd]>>3)||r.fineY!==(wy&7)||r.coarseY!==(wy>>3)){valid=false;break;}
    for(let col=0;col<32;col++){const wx=cx+col*8-r.fineX;if(wx<piece.x||wx>=piece.x+piece.width||col*8-r.fineX+8<=8||col*8-r.fineX>=248)continue;
     const column=(wx-piece.x)/8,i=Math.floor((wy-top)/8)*piece.columns+column;
     // Native block mode ends at row27. Rows28/29 keep their original map
     // pattern until repeat-mode reaches and clears them on a deeper fall.
     const expected=top===160||wy>=224&&wy>=top?piece.staticIndices[Math.floor((wy-160)/8)*piece.columns+column]:wy<top?0:piece.indices[i];if(expected===undefined||r.indices[col]!==expected){valid=false;break;}checked++;
    }if(!valid)break;
   }if(valid&&checked>=32)matches.push(top);
  }if(matches.length===1)result.push({piece,top:matches[0]});
  else if(matches.length>1&&matches.every(top=>top>=232+cy))result.push({piece,top:Math.max(...matches),hidden:true});
 }return result;
}
