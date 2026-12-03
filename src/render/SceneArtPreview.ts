interface ArtManifest {
  layers: { image: string; parallax: number }[];
  characters: { p1: { image: string; grid: { columns: number; rows: number }; anchor: { x: number; y: number }; displayCellHeight: number } };
}
/** Fixed-cell animation: no per-frame tight crop or scale changes. Art preview only. */
export class SceneArtPreview {
  private ctx: CanvasRenderingContext2D;
  private far!: HTMLImageElement;
  private foreground!: HTMLImageElement;
  private hero!: HTMLImageElement;
  public frame = 0;
  public readonly ready: Promise<void>;
  public manifest!: ArtManifest;
  public mode: 'scene' | 'actor' | 'layers' = 'scene';
  constructor(private canvas: HTMLCanvasElement) {this.ctx=canvas.getContext('2d')!;this.ready=this.load();}
  private async load(){
    const root='/art-direction/v2/production/';
    const res=await fetch(root+'manifest.json');if(!res.ok)throw Error('素材清单加载失败');this.manifest=await res.json();
    const load=async(src:string)=>{const image=new Image();image.src=root+src;await image.decode();return image;};
    [this.far,this.foreground,this.hero]=await Promise.all([load(this.manifest.layers[0].image),load(this.manifest.layers[1].image),load(this.manifest.characters.p1.image)]);
    this.draw(0);
  }
  public draw(time:number){
    const ctx=this.ctx,w=this.canvas.width,h=this.canvas.height;
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#17222d';ctx.fillRect(0,0,w,h);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    if(this.mode!=='actor'){
      // A bounded camera study, not invented level scrolling. Never tile a one-screen map.
      const pan=Math.sin(time/5000)*8;
      ctx.drawImage(this.far,-12-pan*0.18,-8,w+24,h+16);
      ctx.drawImage(this.foreground,-pan,0,w,h);
    }else{
      ctx.strokeStyle='#2c3a46';ctx.lineWidth=1;for(let x=0;x<w;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=0;y<h;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    }
    if(this.mode==='layers')return;
    const p=this.manifest.characters.p1,cols=p.grid.columns,rows=p.grid.rows;
    const cellW=this.hero.naturalWidth/cols,cellH=this.hero.naturalHeight/rows;
    const dh=this.mode==='actor'?h*0.65:p.displayCellHeight*h/240,dw=dh*cellW/cellH;
    const footX=w*0.58,footY=this.mode==='actor'?h*0.83:h*0.734;
    ctx.drawImage(this.hero,(this.frame%cols)*cellW,Math.floor(this.frame/cols)*cellH,cellW,cellH,footX-p.anchor.x*dw,footY-p.anchor.y*dh,dw,dh);
    if(this.mode==='actor'){
      ctx.strokeStyle='#d8ac73';ctx.beginPath();ctx.moveTo(w*0.1,footY);ctx.lineTo(w*0.9,footY);ctx.stroke();ctx.fillStyle='#d8ac73';ctx.beginPath();ctx.arc(footX,footY,4,0,Math.PI*2);ctx.fill();
    }
  }
}

