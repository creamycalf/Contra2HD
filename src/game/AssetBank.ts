import { loadImage, ProcessedSprite, sliceChromaKeyGrid2x2 } from '../render/SpriteProcessor';

export interface StageAssetPack {
  bg: HTMLImageElement | null;
  tiles: ProcessedSprite[];
  enemies: ProcessedSprite[];
}

export class AssetBank {
  public stages: StageAssetPack[] = Array.from({ length: 8 }, () => ({ bg: null, tiles: [], enemies: [] }));
  public titleBg: HTMLImageElement | null = null;
  public endingBg: HTMLImageElement | null = null;
  public portraitP1: HTMLImageElement | null = null;
  public portraitP2: HTMLImageElement | null = null;
  public heroP1: ProcessedSprite[] = [];
  public heroP2: ProcessedSprite[] = [];
  public heroTopdown: ProcessedSprite[] = [];
  public itemsFx: ProcessedSprite[] = [];
  public loaded = false;

  public readonly ready: Promise<void>;

  constructor() {
    this.ready = this.loadAll();
  }

  private async loadSheet(file: string): Promise<ProcessedSprite[]> {
    const img = await loadImage(`/assets/${file}`);
    return img ? sliceChromaKeyGrid2x2(img) : [];
  }

  private async loadAll(): Promise<void> {
    await Promise.all([
      ...this.stages.map(async (_, idx) => {
        const [bg, tiles, enemies] = await Promise.all([
          loadImage(`/assets/stage${idx + 1}_bg.jpg`),
          this.loadSheet(`stage${idx + 1}_tileset.png`),
          this.loadSheet(idx === 0 ? 'enemy_sprites.jpg' : `stage${idx + 1}_enemies.png`),
        ]);
        this.stages[idx] = { bg, tiles, enemies };
      }),
      loadImage('/assets/title_bg.jpg').then((img) => { this.titleBg = img; }),
      loadImage('/assets/ending_bg.jpg').then((img) => { this.endingBg = img; }),
      loadImage('/assets/portrait_p1.jpg').then((img) => { this.portraitP1 = img; }),
      loadImage('/assets/portrait_p2.jpg').then((img) => { this.portraitP2 = img; }),
      this.loadSheet('hero_sprites.jpg').then((s) => { this.heroP1 = s; }),
      this.loadSheet('hero_p2_sprites.png').then((s) => { this.heroP2 = s; }),
      this.loadSheet('hero_topdown_sprites.png').then((s) => { this.heroTopdown = s; }),
      this.loadSheet('items_fx_sprites.png').then((s) => { this.itemsFx = s; }),
    ]);
    this.loaded = true;
  }
}
