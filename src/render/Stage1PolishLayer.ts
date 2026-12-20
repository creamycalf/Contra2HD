import type { NesCore } from '../emu/NesCore';

/**
 * Isolated Stage 1 & Stage 4 16:9 seamless world master renderer + clean readability polish.
 * - Loads our isolated slices of audit23-world-final.png (Stage 1: 36 tiles, Stage 4: 40 tiles)
 * - ZERO edits to any Codex/Claude files
 * - ZERO black edge / black shadow halo around characters (clean brightness/contrast separation only!)
 */

export interface PolishOptions {
  enabled: boolean;
  actorPop: boolean;
  bgDim: number; // 0.65 .. 1.00 (default 0.84)
  bgSat: number; // 0.65 .. 1.00 (default 0.88)
  atmosphere: boolean;
  grayscaleCheck: boolean;
}

interface AtlasTile {
  rect: { x: number; y: number; w: number; h: number };
  image: HTMLImageElement;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

export class Stage1PolishLayer {
  private atlases = new Map<number, AtlasTile[]>();
  private loadingStages = new Set<number>();
  private sparks: Spark[] = [];
  private lastClock = -1;

  public options: PolishOptions = {
    enabled: true,
    actorPop: true,
    bgDim: 0.84,
    bgSat: 0.88,
    atmosphere: true,
    grayscaleCheck: false,
  };

  constructor() {
    this.initSparks();
  }

  private initSparks(): void {
    this.sparks = [];
    for (let i = 0; i < 32; i++) {
      this.sparks.push({
        x: Math.random(),
        y: Math.random(),
        vx: -0.0005 - Math.random() * 0.0008,
        vy: -0.0004 - Math.random() * 0.0008,
        size: 1.3 + Math.random() * 2.0,
        alpha: 0.25 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public async ensureSeamlessStage(stage: number): Promise<void> {
    if (stage !== 1 && stage !== 4) return;
    if (this.atlases.has(stage) || this.loadingStages.has(stage)) return;
    this.loadingStages.add(stage);

    try {
      const base = `/hdpack/gemini-stage${stage}-audit23`;
      const res = await fetch(`${base}/manifest.json`);
      if (!res.ok) return;
      const manifest: { tiles: { image: string; rect: { x: number; y: number; w: number; h: number } }[] } = await res.json();

      const loaded: AtlasTile[] = [];
      for (let i = 0; i < manifest.tiles.length; i += 6) {
        const batch = await Promise.all(
          manifest.tiles.slice(i, i + 6).map(async (t) => {
            const img = new Image();
            img.src = `${base}/${t.image}`;
            await img.decode();
            return { rect: t.rect, image: img };
          }),
        );
        loaded.push(...batch);
      }
      this.atlases.set(stage, loaded);
    } finally {
      this.loadingStages.delete(stage);
    }
  }

  /**
   * Renders Stage 1 or Stage 4 directly from our isolated audit23 16:9 world master tiles.
   * Zero seams, full 16:9 coverage (including Stage 4's dark-cyan factory side walls!).
   */
  public renderSeamlessWorld(
    ctx: CanvasRenderingContext2D,
    core: NesCore,
    stage: number,
    width: number,
    height: number,
  ): boolean {
    if (!this.options.enabled) return false;
    const tiles = this.atlases.get(stage);
    if (!tiles || tiles.length === 0) {
      if (stage === 1 || stage === 4) void this.ensureSeamlessStage(stage);
      return false;
    }

    const cam = core.nativeScene.scene!.camera;
    const cx = cam.screenX * 256 + cam.x;
    const cy = cam.screenY * 240 + cam.y;
    const scale = height / 224;
    const viewW = width / scale;
    const left = cx + 128 - viewW / 2;
    const top = cy + 8;

    ctx.fillStyle = stage === 4 ? '#071419' : '#120c1a';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (const t of tiles) {
      const r = t.rect;
      if (r.x + r.w <= left || r.x >= left + viewW || r.y + r.h <= top || r.y >= top + 224) continue;
      // Draw with 0.15 native-px overlap to prevent subpixel hairline gaps between tiles
      ctx.drawImage(t.image, r.x - left, r.y - top, r.w + 0.15, r.h + 0.15);
    }
    ctx.restore();
    return true;
  }

  public syncClock(romFrame: number): void {
    if (this.lastClock === romFrame) return;
    const delta = this.lastClock < 0 ? 1 : Math.min(4, Math.max(0, romFrame - this.lastClock));
    this.lastClock = romFrame;

    for (let step = 0; step < delta; step++) {
      for (const s of this.sparks) {
        s.phase += 0.05;
        s.x += s.vx;
        s.y += s.vy;
        if (s.x < -0.02) s.x = 1.02;
        if (s.y < -0.02) {
          s.y = 1.02;
          s.x = Math.random();
        }
      }
    }
  }

  /**
   * Gentle value separation on the backdrop so bright foreground characters & bullets read cleanly
   * WITHOUT needing any black outline or black halo around sprites.
   */
  public applyBackdropGrade(ctx: CanvasRenderingContext2D, width: number, height: number, stage: number): void {
    if (!this.options.enabled) return;

    const dimAlpha = Math.max(0, Math.min(0.4, 1 - this.options.bgDim));
    if (dimAlpha > 0.005) {
      ctx.save();
      ctx.fillStyle = stage === 4 ? `rgba(4, 12, 18, ${dimAlpha.toFixed(3)})` : `rgba(8, 10, 20, ${dimAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    const desatAlpha = Math.max(0, Math.min(0.4, 1 - this.options.bgSat));
    if (desatAlpha > 0.005) {
      ctx.save();
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = `rgba(128, 128, 128, ${desatAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  /**
   * Tasteful, non-distorting stage atmosphere (strictly driven by ROM clock, paused when game pauses).
   */
  public renderAtmosphere(ctx: CanvasRenderingContext2D, width: number, height: number, romFrame: number, stage: number): void {
    if (!this.options.enabled || !this.options.atmosphere) return;

    ctx.save();
    if (stage === 4) {
      // Stage 4 Elevator Tower: subtle cool-cyan industrial energy pulse + rising metallic sparks
      const pulse = 0.03 + Math.sin(romFrame * 0.05) * 0.025;
      ctx.globalCompositeOperation = 'screen';
      const g = ctx.createRadialGradient(width * 0.5, height * 0.45, height * 0.1, width * 0.5, height * 0.45, width * 0.55);
      g.addColorStop(0, `rgba(56, 189, 248, ${pulse.toFixed(3)})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = 'lighter';
      for (const s of this.sparks) {
        const px = s.x * width;
        const py = s.y * height;
        const a = s.alpha * (0.6 + 0.4 * Math.sin(s.phase));
        ctx.fillStyle = s.phase % 2 > 1 ? `rgba(125, 211, 252, ${a})` : `rgba(251, 191, 36, ${a * 0.8})`;
        ctx.beginPath();
        ctx.arc(px, py, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Stage 1 Outpost: crisp rising warm sunset embers (zero blurry oval cloud blobs!)
      ctx.globalCompositeOperation = 'lighter';
      for (const s of this.sparks) {
        const px = s.x * width;
        const py = s.y * height;
        const a = s.alpha * (0.65 + 0.35 * Math.sin(s.phase));
        ctx.fillStyle = `rgba(255, 190, 96, ${a})`;
        ctx.beginPath();
        ctx.arc(px, py, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Clean actor readability lift — ZERO black edge, ZERO shadowBlur halo, ZERO dark circles!
   */
  public drawCleanActors(
    ctx: CanvasRenderingContext2D,
    actorCanvas: HTMLCanvasElement,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void {
    if (!this.options.enabled || !this.options.actorPop) {
      ctx.drawImage(actorCanvas, sx, sy, sw, sh, dx, dy, dw, dh);
      return;
    }

    ctx.save();
    ctx.filter = 'brightness(1.16) contrast(1.08) saturate(1.10)';
    ctx.drawImage(actorCanvas, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();
  }
}
