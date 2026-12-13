type Tile={rect:{x:number;y:number;w:number;h:number};image:HTMLCanvasElement|HTMLImageElement};

// Restore complete spans of the source paintings before making the sky mask.
// x/y are world coordinates, source coordinates are local to each 5x master.
export async function restoreFactoryJoins(tiles:Tile[]){
 const masters=new Map<number,HTMLImageElement>();
 await Promise.all([7,8,9,13,14].map(async id=>{
  const img=new Image();img.src='/hdpack/scenes/stage13-depth/join-'+String(id).padStart(3,'0')+'.png';
  await img.decode();masters.set(id,img);
 }));
 for(const tile of tiles){
  const r=tile.rect;
  let c:CanvasRenderingContext2D|undefined;
  function paint(id:number,sx:number,sy:number,x:number,y:number,w:number,h:number,opacity=1){
   if(x>=r.x+r.w||x+w<=r.x||y>=r.y+r.h||y+h<=r.y)return;
   if(!c){
    const a=document.createElement('canvas');a.width=tile.image.width;a.height=tile.image.height;
    c=a.getContext('2d')!;c.drawImage(tile.image,0,0);tile.image=a;
    c.scale(5,5);c.translate(-r.x,-r.y);
   }
   c.globalAlpha=opacity;
   c.drawImage(masters.get(id)!,sx*5,sy*5,w*5,h*5,x,y,w,h);
   c.globalAlpha=1;
  }
  // Join the flat at the toe of the ramp, away from the angled outline.
  paint(7,73,105,1251,701,102,107);
  // Feather the join before the next expansion joint, on plain concrete.
  for(let i=0;i<17;i++)paint(7,175+i,105,1353+i,701,1,107,1-i/17);
  paint(7,175,169,1353,765,33,43);
  // The drop below the registered strip needs a complete service wall.
  paint(9,0,182,1439,745,160,42);
  paint(9,0,182,1439,787,160,20);
  // One roof and one cross brace owner at the overlap.
  paint(9,0,0,1606,472,206,224);
  // Continue the same roof, wall and sill across the left edge.
  paint(9,0,0,1560,472,46,84);
  if(r.x<1606&&r.x+r.w>1560&&r.y<556&&r.y+r.h>472){
   const ctx=c!;
   ctx.save();ctx.translate(1691,472);ctx.scale(-1,1);
   ctx.drawImage(masters.get(9)!,425,0,230,420,85,0,46,84);
   ctx.restore();
  }
  paint(9,19,20,1601,492,7,53);
  paint(8,160,40,1560,556,46,69);
  paint(9,130,150,1560,622,46,74);
  paint(9,74,184,1557,656,6,40);
  // Ease the last section of the incline into the higher factory deck.
  for(let i=0;i<32;i++){
   const u=i/31;
   paint(8,126+i,105+6*u,1528+i,626,1,17);
   paint(8,126+i,101+6*u,1528+i,622,1,4);
  }
  // Suppress static vent illustrations. Live modules remain in the object pass.
  paint(13,110,142,2449,486,16,34);
  paint(13,97,132.6,2569,476,21,43);
  paint(13,104,164,2568,514,6,6);
  // Adjust the ramp toe only. Keep the rooftop and the lower wall level.
  if(r.x<2691&&r.x+r.w>2590&&r.y<542&&r.y+r.h>432){
   paint(14,0,114,2590,432,101,110);
   const ctx=c!,master=masters.get(14)!;
   for(let i=0;i<101;i++){
    const lift=12*Math.pow(1-i/101,2),mid=507-i*.5;
    const sx=i*5;
    ctx.drawImage(master,sx,570,5,(mid-432)*5,2590+i,432,1,mid-432-lift);
    ctx.drawImage(master,sx,(mid-318)*5,5,(538-mid)*5,2590+i,mid-lift,1,538-mid);
    // Continue unscaled wall panels under the visible lip of the ramp.
    const bottom=538-lift;
    if(i>=26&&lift>0)ctx.drawImage(master,sx,1100,5,20,2590+i,bottom,1,lift);
   }
   ctx.save();ctx.beginPath();ctx.moveTo(2590,522);ctx.lineTo(2616,530);
   ctx.lineTo(2616,544);ctx.lineTo(2590,544);ctx.closePath();ctx.clip();
   ctx.drawImage(masters.get(13)!,1020,890,130,110,2590,522,26,22);
   ctx.restore();
  }
  // Reuse the vertical wall below the deck, excluding the horizontal walkway.
  paint(13,114,192,2616,538,101,30);
 }
}
