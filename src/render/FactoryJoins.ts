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
  // The original flat extends under the entire sandbag pose. Keep the
  // rigid diagonal and blend back on the plain span above the next brace.
  // Preserve the concrete elevation at the last red column, then join the
  // inclined master at its first expansion joint.
  // Carry the paving across the colour change without covering the pillar.
  for(let i=0;i<23;i++)paint(7,28+i,160,1228+i,756,1,26,(i+1)/23);
  for(let i=0;i<119;i++){
   const u=Math.min(1,Math.max(0,(i-61)/50));
   paint(7,51+i,109-6*(1-u),1251+i,699,1,109);

  }
  for(let i=0;i<24;i++)paint(7,170+i,109,1370+i,699,1,109,1-i/24);
  paint(7,46,184,1246,780,9,28);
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
  // The original bevel already meets the upright at x=1560. Keep its
  // diagonal expansion joint intact all the way through the fascia.
  for(let i=0;i<32;i++){
   const rise=5*i/31;
   paint(8,126+i,101+rise,1528+i,622,1,74);
  }
  // Use the continuation of that same diagonal until it reaches the
  // straight pavement seam, away from the bases of the red columns.
  for(let i=0;i<16;i++)paint(8,158+i,106,1560+i,622,1,36,1-i/16);
  // Set the landing on the ROM foot line (world y=552). Extend the wall
  // above it; moving the actor independently would detach the throw.
  if(c&&r.x<=1560&&r.x+r.w>=1737&&r.y<=532&&r.y+r.h>565){
   const sx=(1560-r.x)*5,sy=(532-r.y)*5;
   c.drawImage(c.canvas,sx,sy,177*5,23*5,1560,532,177,30);
  }
  // Suppress static vent illustrations. Live modules remain in the object pass.
  paint(13,110,142,2449,486,16,34);
  paint(13,97,132.6,2569,476,21,43);
  paint(13,104,164,2568,514,6,6);
  // Align the upper guard-post walkway with boots at world y=425.
  // Leave the doorway, the soldiers and the moving objects in ROM space.
  if(c&&r.x<=2356&&r.x+r.w>=2542&&r.y<=407&&r.y+r.h>434){
   const ctx=c;
   ctx.drawImage(ctx.canvas,(2356-r.x)*5,(407-r.y)*5,186*5,21*5,2356,407,186,26);
  }
  // Remove the static grille from the last retractable module. Take a plain
  // strip from the centre of the concrete panel, between its expansion joints.
  paint(13,100,139,3057,377,16,35);
  paint(13,101,176,3057,412,16,4);
  // Preserve the vertical supports below the last guard post.
  for(const x of [2829,2954]){
   for(let j=0;j<10;j++)paint(13,95,193+j,x,457+j,125,1,(j+1)/10);
   paint(13,95,203,x,467,125,20);
  }
  if(c&&r.y<508&&r.y+r.h>487&&r.x<3079&&r.x+r.w>2829){
   for(const x of [2829,2954])c.drawImage(masters.get(13)!,475,1030,625,90,x,470,125,38);
  }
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
  for(const x of [2616,2717])paint(13,114,192,x,538,101,30);
  paint(13,114,192,2818,538,11,30);
  // The camera can still see below the last guard post when it first
  // enters from the right. Finish the recessed wall behind that corner.
  for(const x of [2829,2954]){
   paint(13,95,192,x,508,125,30);
   paint(13,95,192,x,538,125,30);
  }
 }
}
