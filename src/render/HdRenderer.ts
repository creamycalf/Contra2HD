import { NES_HEIGHT, NES_WIDTH } from '../emu/NesCore';
import { SuperCState } from '../emu/SuperCRamReader';
import { loadImage, ProcessedSprite, sliceChromaKeyGrid2x2 } from './SpriteProcessor';
import { drawBossGunship25D, drawEnemy25D, drawHero25D } from './Procedural25DEntities';

export type RenderMode = 'hd' | 'split' | 'classic';

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hue: number;
}

interface BulletTrail {
  x: number;
  y: number;
  life: number;
  color: string;
}

interface ExplosionFx {
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  sparks: { dx: number; dy: number; speed: number }[];
}

interface PlatformSpan {
  colStart: number;
  colEnd: number;
  row: number;
  isGround: boolean;
}

interface StageAssets {
  bg: HTMLImageElement | null;
  tiles: ProcessedSprite[];
  enemies: ProcessedSprite[];
}

export class HdRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  // Offscreen NES native buffer (256x240) — used ONLY for Classic/Split-Left & collision tile analysis
  private nesCanvas: HTMLCanvasElement;
  private nesCtx: CanvasRenderingContext2D;
  private nesImageData: ImageData;

  // AI-generated 2.5D Realistic Military Assets
  private stageAssets: StageAssets[] = Array.from({ length: 8 }, () => ({ bg: null, tiles: [], enemies: [] }));
  private titleBg: HTMLImageElement | null = null;
  private endingBg: HTMLImageElement | null = null;
  private portraitP1: HTMLImageElement | null = null;
  private portraitP2: HTMLImageElement | null = null;
  private heroSprites: ProcessedSprite[] = [];
  private heroP2Sprites: ProcessedSprite[] = [];
  private heroTopdownSprites: ProcessedSprite[] = [];
  private itemsFxSprites: ProcessedSprite[] = [];
  private activeStage = -1;
  private previousScrollY = 0;
  private verticalScroll = 0;
  public readonly assetsReady: Promise<void>;

  // Procedural 2.5D VFX & player motion tracking
  private embers: EmberParticle[] = [];
  private trails: BulletTrail[] = [];
  private explosions: ExplosionFx[] = [];
  private shakeFrames = 0;
  private shakeIntensity = 0;
  private frameTick = 0;
  private prevPlayerX = 0;
  private prevPlayerY = 0;
  private prevPlayer2X = 0;
  private prevPlayer2Y = 0;
  private lastTopdownRotP1 = 0;
  private lastTopdownRotP2 = 0;

  public mode: RenderMode = 'hd';

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    this.nesCanvas = document.createElement('canvas');
    this.nesCanvas.width = NES_WIDTH;
    this.nesCanvas.height = NES_HEIGHT;
    this.nesCtx = this.nesCanvas.getContext('2d')!;
    this.nesImageData = this.nesCtx.createImageData(NES_WIDTH, NES_HEIGHT);

    this.initEmbers();
    this.assetsReady = this.loadAssets();
  }

  private initEmbers(): void {
    this.embers = [];
    for (let i = 0; i < 48; i++) {
      this.embers.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        vx: -0.4 - Math.random() * 1.0,
        vy: -0.25 - Math.random() * 0.75,
        size: 1.2 + Math.random() * 2.6,
        alpha: 0.25 + Math.random() * 0.65,
        hue: 18 + Math.random() * 26,
      });
    }
  }

  private async loadAssets(): Promise<void> {
    const sheet = async (file: string): Promise<ProcessedSprite[]> => {
      const img = await loadImage(`/assets/${file}`);
      return img ? sliceChromaKeyGrid2x2(img) : [];
    };
    await Promise.all([
      ...this.stageAssets.map(async (_, stage) => {
        const [bg, tiles, enemies] = await Promise.all([
          loadImage(`/assets/stage${stage + 1}_bg.jpg`),
          sheet(`stage${stage + 1}_tileset.png`),
          sheet(stage === 0 ? 'enemy_sprites.jpg' : `stage${stage + 1}_enemies.png`),
        ]);
        this.stageAssets[stage] = { bg, tiles, enemies };
      }),
      loadImage('/assets/title_bg.jpg').then(img => { this.titleBg = img; }),
      loadImage('/assets/ending_bg.jpg').then(img => { this.endingBg = img; }),
      loadImage('/assets/portrait_p1.jpg').then(img => { this.portraitP1 = img; }),
      loadImage('/assets/portrait_p2.jpg').then(img => { this.portraitP2 = img; }),
      sheet('hero_sprites.jpg').then(s => { this.heroSprites = s; }),
      sheet('hero_p2_sprites.png').then(s => { this.heroP2Sprites = s; }),
      sheet('hero_topdown_sprites.png').then(s => { this.heroTopdownSprites = s; }),
      sheet('items_fx_sprites.png').then(s => { this.itemsFxSprites = s; }),
    ]);
  }

  public render(frameBuffer: Uint32Array, bgColor: number, state: SuperCState): void {
    this.frameTick++;

    // Keep NES native buffer updated for Classic / Split-Left view & tile collision sampling
    const dst32 = new Uint32Array(this.nesImageData.data.buffer);
    dst32.set(frameBuffer);
    this.nesCtx.putImageData(this.nesImageData, 0, 0);

    const W = this.canvas.width;
    const H = this.canvas.height;

    if (this.mode === 'classic') {
      this.renderClassic(W, H);
      return;
    }

    if (this.mode === 'hd') {
      this.renderHd25D(frameBuffer, bgColor, state, W, H);
      return;
    }

    // Split-screen comparison: Left = FC 8-bit Original, Right = 100% Native HD 2.5D Remaster
    const splitX = Math.floor(W * 0.5);

    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(0, 0, splitX, H);
    this.ctx.clip();
    this.renderClassic(W, H);
    this.ctx.restore();

    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(splitX, 0, W - splitX, H);
    this.ctx.clip();
    this.renderHd25D(frameBuffer, bgColor, state, W, H);
    this.ctx.restore();

    // Tactical divider line + labels
    this.ctx.save();
    this.ctx.strokeStyle = '#22d3ee';
    this.ctx.lineWidth = 2;
    this.ctx.shadowColor = '#22d3ee';
    this.ctx.shadowBlur = 12;
    this.ctx.beginPath();
    this.ctx.moveTo(splitX, 0);
    this.ctx.lineTo(splitX, H);
    this.ctx.stroke();

    this.drawSplitTag(splitX - 118, H - 36, 'FC ORIGINAL', '#64748b');
    this.drawSplitTag(splitX + 12, H - 36, '2.5D HD REMASTER', '#f59e0b');
    this.ctx.restore();
  }

  private drawSplitTag(x: number, y: number, label: string, accent: string): void {
    this.ctx.save();
    this.ctx.fillStyle = 'rgba(10, 15, 24, 0.88)';
    this.ctx.strokeStyle = accent;
    this.ctx.lineWidth = 1;
    this.ctx.fillRect(x, y, 108, 22);
    this.ctx.strokeRect(x, y, 108, 22);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.font = 'bold 10px system-ui, sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(label, x + 54, y + 11);
    this.ctx.restore();
  }

  private renderClassic(W: number, H: number): void {
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.nesCanvas, 0, 0, NES_WIDTH, NES_HEIGHT, 0, 0, W, H);
  }

  /**
   * 100% Native HD 2.5D Render Pipeline — ZERO raw 8-bit NES pixels drawn on screen!
   */
  private renderHd25D(frameBuffer: Uint32Array, bgColor: number, state: SuperCState, W: number, H: number): void {
    const stage = Math.max(0, Math.min(7, state.stage));
    const assets = this.stageAssets[stage];
    const topdown = stage === 1 || stage === 5;
    if (this.activeStage !== stage || !state.inGameplay) {
      this.activeStage = stage;
      this.previousScrollY = state.scrollY;
      this.verticalScroll = 0;
      this.explosions = [];
      this.trails = [];
      this.shakeFrames = 0;
      this.prevPlayerX = state.playerCluster?.x ?? 0;
      this.prevPlayerY = state.playerCluster?.y ?? 0;
      this.prevPlayer2X = state.player2Cluster?.x ?? 0;
      this.prevPlayer2Y = state.player2Cluster?.y ?? 0;
      this.lastTopdownRotP1 = 0;
      this.lastTopdownRotP2 = 0;
    }
    // Unwrap the PPU's 240-pixel vertical scroll without a seam jump.
    let dy = state.scrollY - this.previousScrollY;
    if (dy > 120) dy -= 240;
    if (dy < -120) dy += 240;
    if (Math.abs(dy) < 24) this.verticalScroll += dy;
    this.previousScrollY = state.scrollY;
    if (state.isEnding) {
      this.renderHdEndingScreen(W, H);
      return;
    }
    if (!state.inGameplay) {
      this.renderHdTitleScreen(W, H);
      return;
    }

    const ctx = this.ctx;
    const scaleX = W / NES_WIDTH;
    const scaleY = H / NES_HEIGHT;

    // Spawn 2.5D volumetric explosions for any destroyed enemies/boss parts
    for (const ev of state.destroyedEvents) {
      const sparks: { dx: number; dy: number; speed: number }[] = [];
      for (let i = 0; i < (ev.isBoss ? 18 : 10); i++) {
        const ang = (Math.PI * 2 * i) / (ev.isBoss ? 18 : 10) + Math.random() * 0.3;
        sparks.push({ dx: Math.cos(ang), dy: Math.sin(ang), speed: 1.5 + Math.random() * 3.5 });
      }
      this.explosions.push({
        x: ev.x * scaleX,
        y: ev.y * scaleY,
        maxRadius: ev.radius * scaleX * 0.85,
        life: 1.0,
        sparks,
      });
      this.shakeFrames = ev.isBoss ? 16 : 6;
      this.shakeIntensity = ev.isBoss ? 7 : 3;
    }

    ctx.save();
    if (this.shakeFrames > 0) {
      this.shakeFrames--;
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    // ---------------------------------------------------------
    // LAYER 1: 2.5D Realistic Military Parallax Backdrop (UE5 art)
    // ---------------------------------------------------------
    this.renderParallaxBackdrop(W, H, topdown ? this.verticalScroll * scaleY : state.totalScrollX * scaleX, assets.bg, topdown);

    // ---------------------------------------------------------
    // LAYER 2: 100% Native HD 2.5D Tactical Terrain & Platforms
    // Extracted from exact NES tile geometry (zero 8-bit pixels!)
    // ---------------------------------------------------------
    const spans = topdown ? [] : this.extractPlatformSpans(frameBuffer, bgColor, state);
    this.renderHdTerrain(spans, frameBuffer, bgColor, state, W, H, scaleX, scaleY, state.totalScrollX, assets.tiles, topdown);

    // ---------------------------------------------------------
    // LAYER 3: 100% Native HD 2.5D Entities (Hero, Enemies, Turrets, Boss)
    // ---------------------------------------------------------
    // 3a. Enemies & Turrets (auto-matched to 2.5D pre-rendered enemy_sprites.jpg!)
    for (const e of state.enemyClusters) {
      const footX = e.cx * scaleX;
      const footY = (e.y + e.height) * scaleY;
      const w = e.width * scaleX;
      const h = e.height * scaleY;

      if (assets.enemies.length >= 3) {
        // Prevent grounded bunker turrets from spawning in upper sky on Stage 1;
        // large airborne objects in Stage 1 upper sky are transport/gunship helicopters.
        const isAirborneAircraft = !topdown && stage === 0 && e.y < 96 && e.width >= 24 && assets.enemies[3];
        if (isAirborneAircraft) {
          this.drawEntitySprite(assets.enemies[3], footX, footY, Math.max(h * 1.4, 96), false);
          continue;
        }
        const isTurret = (topdown || e.y >= 100) && (e.width > e.height * 1.1 || (e.height <= 18 && e.width >= 16));
        const idx = isTurret ? 1 : e.height <= 22 ? 2 : 0;
        const sp = assets.enemies[idx];
        // In enemy_sprites.jpg: [0] & [2] face RIGHT natively, [1] turret faces LEFT natively
        const nativeFacesRight = stage === 0 && (idx === 0 || idx === 2);
        const facingRight = !e.flipH;
        const shouldFlip = !topdown && (nativeFacesRight ? !facingRight : facingRight);
        if (topdown) this.drawOverheadSprite(sp, e.cx * scaleX, e.cy * scaleY, h * 1.35, 0);
        else this.drawEntitySprite(sp, footX, footY, isTurret ? h * 1.35 : h * 1.45, shouldFlip);
      } else {
        drawEnemy25D(ctx, footX, footY, w, h, e.palette, e.flipH, this.frameTick);
      }
    }

    // 3b. Stage Boss (Assault Helicopter Gunship)
    if (state.bossCluster) {
      const b = state.bossCluster;
      const cx = b.cx * scaleX;
      const cy = b.cy * scaleY;
      const w = b.width * scaleX;
      const h = b.height * scaleY;

      if (assets.enemies[3]) {
        if (topdown) this.drawOverheadSprite(assets.enemies[3], cx, cy, h * 1.35, 0);
        else this.drawEntitySprite(assets.enemies[3], cx, (b.y + b.height) * scaleY, h * 1.45, false);
      } else {
        drawBossGunship25D(ctx, cx, cy, w, h, this.frameTick);
      }
    }

    // 3c. Player 1 (Bill Rizer — driven by exact RAM facing, 8-way aim, crouch & fire state!)
    if (state.playerCluster) {
      const p = state.playerCluster;
      const footX = p.cx * scaleX;
      const footY = (p.y + p.height) * scaleY;
      const h = p.height * scaleY;

      const isMoving = state.p1Running || Math.abs(p.x - this.prevPlayerX) > 0.3;
      const isCrouching = state.p1Crouching || p.height <= 19;
      const isJumping = p.width <= 18 && p.height <= 22 && Math.abs(p.y - this.prevPlayerY) > 0.8;

      this.prevPlayerX = p.x;
      this.prevPlayerY = p.y;

      if (topdown && this.heroTopdownSprites.length >= 2) {
        const moving = state.p1Input.up || state.p1Input.down || isMoving;
        const idx = moving || state.p1Input.fire ? Math.floor(this.frameTick / 7) % 2 : 0;
        const dx = Number(state.p1Input.right) - Number(state.p1Input.left);
        const dy = Number(state.p1Input.down) - Number(state.p1Input.up);
        if (dx || dy) this.lastTopdownRotP1 = Math.atan2(dy, dx) + Math.PI / 2;
        this.drawOverheadSprite(this.heroTopdownSprites[idx], p.cx * scaleX, p.cy * scaleY, h * 1.35, this.lastTopdownRotP1);
      } else if (this.heroSprites.length >= 4) {
        const spriteIdx = isJumping ? 3 : isCrouching ? 2 : isMoving ? Math.floor(this.frameTick / 7) % 2 : 0;
        const sp = this.heroSprites[spriteIdx];
        const drawH = isCrouching ? h * 1.3 : h * 1.45;
        this.drawEntitySprite(sp, footX, footY, drawH, state.p1FacingLeft);

        if (state.p1Input.fire && (this.frameTick % 4) < 2) {
          this.drawMuzzleFlash(footX, footY, drawH, state.p1FacingLeft, isCrouching);
        }
      } else {
        drawHero25D(
          ctx,
          footX,
          footY,
          h,
          state.p1FacingLeft,
          this.frameTick,
          isCrouching,
          isJumping,
          isMoving,
          state.p1AimAngle,
          state.p1Input.fire,
        );
      }
    }

    // 3d. Player 2 (Lance Bean — rendered when 2P is active!)
    if (state.player2Cluster) {
      const p2 = state.player2Cluster;
      const footX = p2.cx * scaleX;
      const footY = (p2.y + p2.height) * scaleY;
      const h = p2.height * scaleY;

      const isMoving = state.p2Running || Math.abs(p2.x - this.prevPlayer2X) > 0.3;
      const isCrouching = state.p2Crouching || p2.height <= 19;
      const isJumping = p2.width <= 18 && p2.height <= 22 && Math.abs(p2.y - this.prevPlayer2Y) > 0.8;

      this.prevPlayer2X = p2.x;
      this.prevPlayer2Y = p2.y;

      if (topdown && this.heroTopdownSprites.length >= 4) {
        const moving = state.p2Input.up || state.p2Input.down || isMoving;
        const idx = 2 + (moving || state.p2Input.fire ? Math.floor(this.frameTick / 7) % 2 : 0);
        const dx = Number(state.p2Input.right) - Number(state.p2Input.left);
        const dy = Number(state.p2Input.down) - Number(state.p2Input.up);
        if (dx || dy) this.lastTopdownRotP2 = Math.atan2(dy, dx) + Math.PI / 2;
        this.drawOverheadSprite(this.heroTopdownSprites[idx], p2.cx * scaleX, p2.cy * scaleY, h * 1.35, this.lastTopdownRotP2);
      } else if (this.heroP2Sprites.length >= 4) {
        const spriteIdx = isJumping ? 3 : isCrouching ? 2 : isMoving ? Math.floor(this.frameTick / 7) % 2 : 0;
        const sp = this.heroP2Sprites[spriteIdx];
        const drawH = isCrouching ? h * 1.3 : h * 1.45;
        this.drawEntitySprite(sp, footX, footY, drawH, state.p2FacingLeft);

        if (state.p2Input.fire && (this.frameTick % 4) < 2) {
          this.drawMuzzleFlash(footX, footY, drawH, state.p2FacingLeft, isCrouching);
        }
      }
    }

    // 3e. Weapon Supply Capsules & Falcon Power-Up Badges (itemsFxSprites[0] & [1])
    for (const pk of state.pickupClusters) {
      const px = pk.cx * scaleX;
      const py = pk.cy * scaleY;
      const sp = pk.pickupKind === 'capsule' ? this.itemsFxSprites[0] : this.itemsFxSprites[1];
      if (!sp) continue;

      const bob = Math.sin(this.frameTick * 0.14 + pk.id) * 4;
      const drawH = pk.pickupKind === 'capsule' ? 54 : 44;
      const drawW = (drawH * sp.width) / sp.height;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(px, py + bob, 4, px, py + bob, drawH * 0.75);
      glow.addColorStop(0, pk.pickupKind === 'capsule' ? 'rgba(239, 68, 68, 0.55)' : 'rgba(251, 191, 36, 0.65)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py + bob, drawH * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.drawImage(sp.canvas, px - drawW * 0.5, py + bob - drawH * 0.5, drawW, drawH);
    }

    // ---------------------------------------------------------
    // LAYER 4: 2.5D Combat VFX (Tracer Bullets, Volumetric Explosions, Embers)
    // ---------------------------------------------------------
    this.renderCombatVfx(state, scaleX, scaleY);
    this.renderExplosions();
    if (!topdown) this.renderTerrainDecor(assets.tiles[3], W, H, state.totalScrollX * scaleX, true);
    this.renderEmbers(W, H, true);
    ctx.restore();
    this.renderCinematicGrade(W, H);
  }

  /**
   * Full-HD 2.5D Tactical Title / Briefing Screen (Zero 8-bit NES title pixels)
   */
  private renderHdTitleScreen(W: number, H: number): void {
    const ctx = this.ctx;
    const bg = this.titleBg || this.stageAssets[0].bg;

    // Subtle cinematic zoom & pan on 2.5D military base artwork
    if (bg) {
      const zoom = 1.04 + Math.sin(this.frameTick * 0.008) * 0.03;
      const drawW = W * zoom;
      const drawH = H * zoom;
      const ox = (W - drawW) * 0.5;
      const oy = (H - drawH) * 0.5;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bg, ox, oy, drawW, drawH);
    } else {
      ctx.fillStyle = '#090d14';
      ctx.fillRect(0, 0, W, H);
    }

    // Dark tactical gradient overlay
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, 'rgba(6, 11, 20, 0.82)');
    grad.addColorStop(0.55, 'rgba(10, 16, 26, 0.45)');
    grad.addColorStop(1, 'rgba(5, 8, 14, 0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Floating battle embers
    this.renderEmbers(W, H, false);

    // Right-side Hero Portrait Dossier Card (2.5D Bill Rizer)
    const showP2 = Math.floor(this.frameTick / 300) % 2 === 1;
    const portrait = showP2 ? this.portraitP2 : this.portraitP1;
    if (portrait) {
      const cardW = 240;
      const cardH = 290;
      const cx = W - cardW - 58;
      const cy = H * 0.5 - cardH * 0.5 + 10;

      ctx.save();
      ctx.fillStyle = 'rgba(12, 19, 30, 0.85)';
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, cardH, 10);
      ctx.fill();
      ctx.stroke();

      // Portrait image
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx + 10, cy + 10, cardW - 20, cardW - 20, 6);
      ctx.clip();
      ctx.drawImage(portrait, cx + 10, cy + 10, cardW - 20, cardW - 20);
      ctx.restore();

      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(showP2 ? 'OPERATOR: LANCE BEAN' : 'OPERATOR: BILL RIZER', cx + 14, cy + cardW + 14);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px monospace';
      ctx.fillText('CLASS: ELITE COMMANDO · READY', cx + 14, cy + cardW + 34);
      ctx.restore();
    }

    // Left-side Metallic 3D Title Emblem
    ctx.save();
    const tx = 64;
    const ty = H * 0.34;

    ctx.fillStyle = '#f59e0b';
    ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('OPERATION RED FALCON · 2.5D REMASTERED EDITION', tx, ty - 42);

    // 3D metallic title gradient
    const titleGrad = ctx.createLinearGradient(tx, ty - 20, tx, ty + 70);
    titleGrad.addColorStop(0, '#ffffff');
    titleGrad.addColorStop(0.45, '#fde68a');
    titleGrad.addColorStop(0.55, '#f59e0b');
    titleGrad.addColorStop(1, '#b91c1c');

    ctx.shadowColor = 'rgba(239, 68, 68, 0.65)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = titleGrad;
    ctx.font = '900 72px "Segoe UI", Impact, sans-serif';
    ctx.fillText('SUPER C', tx, ty + 34);

    ctx.shadowBlur = 12;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('超级魂斗罗 · 2.5D 高清重制版', tx, ty + 82);
    ctx.shadowBlur = 0;

    // Animated Press Start CTA
    const pulse = 0.6 + Math.sin(this.frameTick * 0.1) * 0.4;
    ctx.fillStyle = `rgba(34, 211, 238, ${pulse})`;
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('▶ 按 ENTER 键立即空降第 1 关', tx, ty + 148);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('100% 保留 FC 原作规则与判定 · 全画面 2.5D 高清重绘', tx, ty + 182);
    ctx.restore();

    this.renderCinematicGrade(W, H);
  }

  /**
   * Full-HD 2.5D Victory Ending Screen using ending_bg.jpg
   */
  private renderHdEndingScreen(W: number, H: number): void {
    const ctx = this.ctx;
    const bg = this.endingBg || this.titleBg;

    if (bg) {
      const zoom = 1.05 + Math.sin(this.frameTick * 0.006) * 0.03;
      const drawW = W * zoom;
      const drawH = H * zoom;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bg, (W - drawW) * 0.5, (H - drawH) * 0.5, drawW, drawH);
    } else {
      ctx.fillStyle = '#090d14';
      ctx.fillRect(0, 0, W, H);
    }

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(10, 16, 26, 0.35)');
    grad.addColorStop(0.65, 'rgba(12, 14, 18, 0.25)');
    grad.addColorStop(1, 'rgba(5, 8, 14, 0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    this.renderEmbers(W, H, false);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('OPERATION RED FALCON · TERMINATED', W * 0.5, H - 142);

    ctx.shadowColor = 'rgba(245, 158, 11, 0.65)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px "Segoe UI", Impact, sans-serif';
    ctx.fillText('MISSION ACCOMPLISHED', W * 0.5, H - 92);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('超级魂斗罗 2.5D 高清重制版 · 全 8 关通关达成', W * 0.5, H - 52);
    ctx.restore();

    this.renderCinematicGrade(W, H);
  }

  private drawMuzzleFlash(footX: number, footY: number, drawH: number, facingLeft: boolean, isCrouching: boolean): void {
    const ctx = this.ctx;
    const dir = facingLeft ? -1 : 1;
    const mx = footX + dir * (drawH * 0.52);
    const my = footY - (isCrouching ? drawH * 0.55 : drawH * 0.68);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createRadialGradient(mx, my, 2, mx, my, 26);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.35, 'rgba(253, 224, 71, 0.9)');
    fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderParallaxBackdrop(W: number, H: number, scrollPx: number, bg: HTMLImageElement | null, topdown: boolean): void {
    const ctx = this.ctx;
    if (bg && topdown) {
      const drawW = W;
      const drawH = Math.max(H, W * bg.naturalHeight / bg.naturalWidth);
      const offset = ((scrollPx * 0.45) % drawH + drawH) % drawH;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(bg, 0, offset - drawH, drawW, drawH);
      ctx.drawImage(bg, 0, offset, drawW, drawH);
    } else if (bg) {
      const bgAspect = bg.naturalWidth / bg.naturalHeight;
      const drawH = H;
      const drawW = Math.max(W, Math.round(drawH * bgAspect));
      const rawOffset = (scrollPx * 0.45) % drawW;
      const offsetX = rawOffset < 0 ? rawOffset + drawW : rawOffset;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bg, -offsetX, 0, drawW, drawH);
      ctx.drawImage(bg, drawW - offsetX, 0, drawW, drawH);

      // Atmospheric depth grade
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, 'rgba(6, 12, 22, 0.18)');
      grad.addColorStop(0.6, 'rgba(15, 12, 10, 0.12)');
      grad.addColorStop(1, 'rgba(4, 7, 12, 0.55)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#0d131d';
      ctx.fillRect(0, 0, W, H);
    }
  }

  /**
   * Analyzes the NES 256x240 frame in 8x8 tile cells (excluding OAM sprites)
   * to find exact walkable ground & elevated platform top edges.
   */
  private extractPlatformSpans(frameBuffer: Uint32Array, bgColor: number, state: SuperCState): PlatformSpan[] {
    const COLS = 32; // 256 / 8
    const ROWS = 30; // 240 / 8
    const solid = new Uint8Array(COLS * ROWS);

    const bgR = bgColor & 0xff;
    const bgG = (bgColor >> 8) & 0xff;
    const bgB = (bgColor >> 16) & 0xff;

    // Scan from row 5 (skipping top HUD rows) so Stage 4 Elevator & Stage 7 Cavern upper platforms are captured!
    for (let row = 5; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        // Sample center 4 pixels of each 8x8 tile
        let nonSky = 0;
        let brightTerrain = 0;
        for (let dy = 2; dy <= 5; dy += 3) {
          for (let dx = 2; dx <= 5; dx += 3) {
            const px = frameBuffer[(row * 8 + dy) * NES_WIDTH + (col * 8 + dx)];
            const r = px & 0xff;
            const g = (px >> 8) & 0xff;
            const b = (px >> 16) & 0xff;
            const isBg = Math.abs(r - bgR) <= 5 && Math.abs(g - bgG) <= 5 && Math.abs(b - bgB) <= 5;
            const isBlack = r < 12 && g < 12 && b < 12;
            if (!isBg && !isBlack) {
              nonSky++;
              if (r + g + b > 90) brightTerrain++;
            }
          }
        }
        // Ground rows (row >= 21) can have darker shaded earth/concrete tiles; require fewer bright pixels
        if ((row >= 21 && nonSky >= 2) || (nonSky >= 3 && brightTerrain >= 2)) {
          solid[row * COLS + col] = 1;
        }
      }
    }

    // Clear OAM sprite rectangles so characters/enemies aren't misread as static platforms
    for (const c of state.clusters) {
      const c0 = Math.max(0, Math.floor(c.x / 8));
      const c1 = Math.min(COLS - 1, Math.floor((c.x + c.width) / 8));
      const r0 = Math.max(5, Math.floor(c.y / 8));
      const r1 = Math.min(ROWS - 1, Math.floor((c.y + c.height) / 8));
      for (let r = r0; r <= r1; r++) {
        for (let col = c0; col <= c1; col++) {
          solid[r * COLS + col] = 0;
        }
      }
    }

    // Extract contiguous horizontal top-edge ledges
    const spans: PlatformSpan[] = [];
    for (let row = 6; row < ROWS - 1; row++) {
      let col = 0;
      while (col < COLS) {
        const isEdge = solid[row * COLS + col] === 1 && solid[(row - 1) * COLS + col] === 0;
        if (!isEdge) {
          col++;
          continue;
        }
        const start = col;
        while (col < COLS && solid[row * COLS + col] === 1 && solid[(row - 1) * COLS + col] === 0) {
          col++;
        }
        // Only keep real walkable ledges (width >= 3 tiles)
        if (col - start >= 3) {
          spans.push({
            colStart: start,
            colEnd: col,
            row,
            isGround: row >= 22,
          });
        }
      }
    }

    return spans;
  }

  /**
   * Renders crisp 1024x720 2.5D concrete/steel tactical decks & jungle base foreground
   * aligned 1:1 with the NES collision ledges.
   */
  private renderHdTerrain(
    spans: PlatformSpan[],
    frameBuffer: Uint32Array,
    bgColor: number,
    state: SuperCState,
    W: number,
    H: number,
    scaleX: number,
    scaleY: number,
    totalScrollX: number,
    tiles: ProcessedSprite[],
    topdown: boolean,
  ): void {
    const ctx = this.ctx;
    if (topdown) {
      // Sample actual high-contrast overhead walls/barriers from NES 16x16 blocks (excluding OAM sprites)
      const BCOLS = 16;
      const BROWS = 15;
      const bgR = bgColor & 0xff;
      const bgG = (bgColor >> 8) & 0xff;
      const bgB = (bgColor >> 16) & 0xff;
      let drawnBlocks = 0;

      for (let br = 1; br < BROWS - 1; br++) {
        for (let bc = 0; bc < BCOLS; bc++) {
          const bx = bc * 16;
          const by = br * 16;
          // Skip blocks occupied by active sprites
          if (state.clusters.some((c) => c.x < bx + 16 && c.x + c.width > bx && c.y < by + 16 && c.y + c.height > by)) {
            continue;
          }
          // Measure brightness contrast to identify raised walls/barricades vs flat walkable floor
          let brightCount = 0;
          let darkCount = 0;
          for (let dy = 3; dy < 14; dy += 4) {
            for (let dx = 3; dx < 14; dx += 4) {
              const px = frameBuffer[(by + dy) * NES_WIDTH + (bx + dx)];
              const r = px & 0xff;
              const g = (px >> 8) & 0xff;
              const b = (px >> 16) & 0xff;
              const lum = r + g + b;
              const isBg = Math.abs(r - bgR) <= 6 && Math.abs(g - bgG) <= 6 && Math.abs(b - bgB) <= 6;
              if (!isBg && lum > 290) brightCount++;
              if (lum < 35) darkCount++;
            }
          }
          if (brightCount >= 4 && darkCount >= 1) {
            const sp = tiles[(bc + br) % 3];
            if (sp) {
              ctx.drawImage(sp.canvas, bx * scaleX, by * scaleY, 16 * scaleX, 16 * scaleY);
              drawnBlocks++;
            }
          }
        }
      }

      // Subtle edge framing fallback if frame has no high-contrast wall blocks (e.g. smoke test)
      if (drawnBlocks === 0) {
        const step = H * 0.45;
        const offset = ((this.verticalScroll * scaleY) % step + step) % step;
        for (let row = -1; row < 3; row++) {
          for (let side = 0; side < 2; side++) {
            const sp = tiles[((row + 4) * 2 + side) % 4];
            if (!sp) continue;
            const w = W * 0.13, h = (w * sp.height) / sp.width;
            ctx.drawImage(sp.canvas, side === 0 ? -w * 0.2 : W - w * 0.8, row * step + offset, w, h);
          }
        }
      }
      return;
    }
    this.renderTerrainDecor(tiles[2], W, H, totalScrollX * scaleX, false);
    const tileW = 8 * scaleX, tileH = 8 * scaleY;
    // Draw only detected spans, including ground gaps; the artwork starts exactly at the sampled top edge.
    for (const s of spans) {
      const x = s.colStart * tileW, y = s.row * tileH;
      const width = (s.colEnd - s.colStart) * tileW;
      const sp = tiles[s.isGround ? 0 : 1];
      const height = s.isGround ? Math.max(tileH * 2, H - y) : tileH * 1.5;
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, width, height); ctx.clip();
      if (sp) {
        const segmentW = Math.max(tileW * 3, height * sp.width / sp.height);
        const offset = ((totalScrollX * scaleX + x) % segmentW + segmentW) % segmentW;
        for (let sx = x - offset; sx < x + width; sx += segmentW) {
          ctx.drawImage(sp.canvas, sx, y, segmentW, height);
        }
      } else {
        ctx.fillStyle = '#334155'; ctx.fillRect(x, y, width, height);
      }
      ctx.restore();
    }
  }

  private renderTerrainDecor(sp: ProcessedSprite | undefined, W: number, H: number, scroll: number, foreground: boolean): void {
    if (!sp) return;
    const height = H * (foreground ? 0.24 : 0.3);
    const width = height * sp.width / sp.height;
    const step = Math.max(width * 2.5, W * 0.65);
    const offset = ((scroll * (foreground ? 1.1 : 0.65)) % step + step) % step;
    this.ctx.save();
    this.ctx.globalAlpha = foreground ? 0.55 : 0.45;
    for (let x = -offset; x < W + width; x += step) {
      this.ctx.drawImage(sp.canvas, x, H - height, width, height);
    }
    this.ctx.restore();
  }

  private drawOverheadSprite(sp: ProcessedSprite, x: number, y: number, height: number, rotation: number): void {
    const width = height * sp.width / sp.height;
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(rotation);
    this.ctx.drawImage(sp.canvas, -width / 2, -height / 2, width, height);
    this.ctx.restore();
  }

  private drawEntitySprite(sp: ProcessedSprite, footX: number, footY: number, targetH: number, flipH: boolean): void {
    const aspect = sp.width / sp.height;
    const drawH = Math.max(64, targetH);
    const drawW = drawH * aspect;

    this.ctx.save();
    this.ctx.translate(footX, footY);
    if (flipH) {
      this.ctx.scale(-1, 1);
    }

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.ctx.beginPath();
    this.ctx.ellipse(0, -2, drawW * 0.34, 6, 0, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.drawImage(sp.canvas, -drawW * 0.5, -drawH, drawW, drawH);
    this.ctx.restore();
  }

  private renderCombatVfx(state: SuperCState, scaleX: number, scaleY: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const b of state.bulletClusters) {
      const bx = b.cx * scaleX;
      const by = b.cy * scaleY;
      const isPlayerShot = b.palette === 0 || b.palette === 1;
      const color = isPlayerShot ? '#fbbf24' : '#f87171';

      this.trails.push({ x: bx, y: by, life: 1.0, color });
      const plasma = this.itemsFxSprites[3];
      if (plasma && isPlayerShot) ctx.drawImage(plasma.canvas, bx - 12, by - 12, 24, 24);

      const r = isPlayerShot ? 20 : 15;
      const grad = ctx.createRadialGradient(bx, by, 1, bx, by, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.3, isPlayerShot ? 'rgba(251, 191, 36, 0.9)' : 'rgba(248, 113, 113, 0.9)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i];
      t.life -= 0.16;
      if (t.life <= 0) {
        this.trails.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = t.life * 0.55;
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 5 * t.life, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderExplosions(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.life -= 0.055;
      if (ex.life <= 0) {
        this.explosions.splice(i, 1);
        continue;
      }

      const progress = 1 - ex.life;
      const r = ex.maxRadius * (0.35 + progress * 0.9);

      const fireball = this.itemsFxSprites[2];
      if (fireball) {
        ctx.save();
        ctx.globalAlpha = ex.life;
        ctx.drawImage(fireball.canvas, ex.x - r, ex.y - r, r * 2, r * 2);
        ctx.restore();
      }

      // Expanding shockwave ring
      ctx.strokeStyle = `rgba(251, 191, 36, ${ex.life * 0.7})`;
      ctx.lineWidth = 3 * ex.life;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r * 1.15, 0, Math.PI * 2);
      ctx.stroke();

      // Volumetric multi-stop fireball
      const grad = ctx.createRadialGradient(ex.x, ex.y, 2, ex.x, ex.y, r);
      grad.addColorStop(0, `rgba(255, 255, 240, ${ex.life})`);
      grad.addColorStop(0.3, `rgba(251, 191, 36, ${ex.life * 0.9})`);
      grad.addColorStop(0.65, `rgba(239, 68, 68, ${ex.life * 0.65})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Flying metal debris sparks
      ctx.fillStyle = `rgba(253, 224, 71, ${ex.life})`;
      for (const sp of ex.sparks) {
        const sx = ex.x + sp.dx * sp.speed * progress * 38;
        const sy = ex.y + sp.dy * sp.speed * progress * 38 + progress * progress * 24;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5 * ex.life, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private renderEmbers(W: number, H: number, inGameplay: boolean): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const e of this.embers) {
      e.x += e.vx * (inGameplay ? 1.5 : 0.75);
      e.y += e.vy;
      if (e.x < -10) e.x = W + 10;
      if (e.y < -10) {
        e.y = H + 10;
        e.x = Math.random() * W;
      }

      ctx.fillStyle = `hsla(${e.hue}, 95%, 62%, ${e.alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderCinematicGrade(W: number, H: number): void {
    const ctx = this.ctx;
    ctx.save();
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.65);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(4, 7, 12, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
