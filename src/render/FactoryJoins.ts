type Tile={rect:{x:number;y:number;w:number;h:number};image:HTMLCanvasElement|HTMLImageElement};

// Restore complete spans of the approved paintings before making the sky mask.
// dx/dy are world coordinates, source coordinates are local to each 5x master.
export async function restoreFactoryJoins(tiles:Tile[]){
 const masters=new Map<number,HTMLImageElement>();
 await Promise.all([6,7,8,9,13,14].map(async id=>{
  const img=new Image();img.src='/hdpack/scenes/stage13-depth/join-'+String(id).padStart(3,'0')+'.png';
  await img.decode();masters.set(id,img);
 }));
 for(const tile of tiles){
  const r=tile.rect;
  let c:CanvasRenderingContext2D|undefined;
  function paint(id:number,sx:number,sy:number,x:number,y:number,w:number,h:number){
   if(x>=r.x+r.w||x+w<=r.x||y>=r.y+r.h||y+h<=r.y)return;
   if(!c){
    const a=document.createElement('canvas');a.width=tile.image.width;a.height=tile.image.height;
    c=a.getContext('2d')!;c.drawImage(tile.image,0,0);tile.image=a;
    c.scale(5,5);c.translate(-r.x,-r.y);
   }
   c.drawImage(masters.get(id)!,sx*5,sy*5,w*5,h*5,x,y,w,h);
  }
  // Join the flat at the toe of the ramp, away from the angled outline.
  paint(7,73,139,1251,735,135,73);
  // The drop below the registered strip needs a complete service wall.
  paint(9,0,182,1439,745,160,42);
  paint(9,0,182,1439,787,160,20);
  // One roof and one cross brace owner at the overlap.
  paint(9,0,0,1606,472,206,224);
  paint(6,97,10,1559,473,47,13);
  paint(8,158,0,1560,485,46,22);
  paint(8,158,0,1560,507,46,22);
  paint(8,158,0,1560,529,46,16);
  paint(8,158,23,1560,545,46,11);
  paint(8,160,40,1560,556,46,69);
  paint(9,134,150,1560,622,46,74);
  // Suppress static vent illustrations. Live modules remain in the object pass.
  paint(13,110,142,2449,486,16,34);
  paint(13,97,142,2569,486,21,34);
  // Adjust the ramp toe only. Keep the rooftop and the lower wall level.
  if(r.x<2691&&r.x+r.w>2590&&r.y<542&&r.y+r.h>432){
   paint(14,0,114,2590,432,101,110);
   const ctx=c!,master=masters.get(14)!;
   for(let i=0;i<101;i++){
    const lift=12*Math.pow(1-i/101,2),mid=507-i*.5;
    const sx=i*5;
    ctx.drawImage(master,sx,570,5,(mid-432)*5,2590+i,432,1,mid-432-lift);
    ctx.drawImage(master,sx,(mid-318)*5,5,(538-mid)*5,2590+i,mid-lift,1,538-mid);
    if(i<23)ctx.drawImage(masters.get(13)!,500+sx,925,5,(4+lift)*5,2590+i,538-lift,1,4+lift);
    else ctx.drawImage(master,sx,1100,5,20,2590+i,538-lift,1,4+lift);
   }
  }
 }
}
