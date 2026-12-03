export interface OamSprite {
  index: number;
  x: number;
  y: number;
  tile: number;
  palette: number;
  flipH: boolean;
  flipV: boolean;
  behindBg: boolean;
}

export interface SpriteCluster {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  palette: number;
  flipH: boolean;
  spriteCount: number;
  kind: 'player' | 'player2' | 'bullet' | 'enemy' | 'boss' | 'pickup' | 'fx';
  pickupKind?: 'capsule' | 'badge';
}

export interface PlayerInputState {
  right: boolean;
  left: boolean;
  down: boolean;
  up: boolean;
  fire: boolean;
  jump: boolean;
}

export interface DestroyedEntityEvent {
  x: number;
  y: number;
  radius: number;
  isBoss: boolean;
}

export interface SuperCState {
  stage: number;
  livesP1: number;
  livesP2: number;
  p2Active: boolean;
  weaponP1: string;
  weaponRaw: number;
  scrollX: number;
  scrollY: number;
  totalScrollX: number;
  inGameplay: boolean;
  isEnding: boolean;
  oamCount: number;
  /** Exact P1 facing read from RAM $00AF (true = left, false = right) */
  p1FacingLeft: boolean;
  /** Exact P1 8-way aim angle in radians (0 = right, -PI/2 = up, PI = left) */
  p1AimAngle: number;
  /** Exact P1 live controller state read from RAM $00F7 */
  p1Input: PlayerInputState;
  p1Crouching: boolean;
  p1Running: boolean;
  /** Exact P2 facing & live controller state read from RAM $00F8 */
  p2FacingLeft: boolean;
  p2AimAngle: number;
  p2Input: PlayerInputState;
  p2Crouching: boolean;
  p2Running: boolean;
  clusters: SpriteCluster[];
  playerCluster: SpriteCluster | null;
  player2Cluster: SpriteCluster | null;
  pickupClusters: SpriteCluster[];
  bulletClusters: SpriteCluster[];
  enemyClusters: SpriteCluster[];
  bossCluster: SpriteCluster | null;
  /** Newly destroyed enemies this frame (triggers 2.5D volumetric explosions!) */
  destroyedEvents: DestroyedEntityEvent[];
}

const WEAPON_NAMES: Record<number, string> = {
  0: 'R',
  1: 'M',
  2: 'S',
  3: 'F',
  4: 'L',
  5: 'S+',
};

const STAGE_TITLES: Record<number, string> = {
  0: 'STAGE 01 · OUTPOST',
  1: 'STAGE 02 · BASE ALPHA',
  2: 'STAGE 03 · JUNGLE',
  3: 'STAGE 04 · ELEVATOR',
  4: 'STAGE 05 · CLIFFSIDE',
  5: 'STAGE 06 · ALIEN LAIR',
  6: 'STAGE 07 · CAVERN',
  7: 'STAGE 08 · RED FALCON',
};

export function getStageTitle(stageIndex: number): string {
  return STAGE_TITLES[stageIndex] ?? `STAGE 0${(stageIndex % 8) + 1} · COMBAT ZONE`;
}

interface PrevEnemyPos {
  cx: number;
  cy: number;
  size: number;
  isBoss: boolean;
}

function decodeInput(mask: number): PlayerInputState {
  return {
    right: (mask & 0x01) !== 0,
    left: (mask & 0x02) !== 0,
    down: (mask & 0x04) !== 0,
    up: (mask & 0x08) !== 0,
    fire: (mask & 0x40) !== 0,
    jump: (mask & 0x80) !== 0,
  };
}

function computeAimAngle(input: PlayerInputState, facingLeft: boolean): number {
  if (input.up && input.right) return -Math.PI * 0.25;
  if (input.up && input.left) return -Math.PI * 0.75;
  if (input.up) return -Math.PI * 0.5;
  if (input.down && input.right) return Math.PI * 0.22;
  if (input.down && input.left) return Math.PI * 0.78;
  return facingLeft ? Math.PI : 0;
}

export class SuperCRamReader {
  private prevScrollX = 0;
  private totalScrollX = 0;
  private prevEnemies: PrevEnemyPos[] = [];
  private lastFacingLeftP1 = false;
  private lastFacingLeftP2 = false;
  private selectedTwoPlayer = false;
  private reachedFinalStage = false;
  private endingLatch = false;

  public reset(): void {
    this.prevScrollX = 0;
    this.totalScrollX = 0;
    this.prevEnemies = [];
    this.lastFacingLeftP1 = false;
    this.lastFacingLeftP2 = false;
    this.selectedTwoPlayer = false;
    this.reachedFinalStage = false;
    this.endingLatch = false;
  }

  public read(ram: number[], oamMem: number[], ppuScrollX: number, ppuScrollY: number): SuperCState {
    // Verified Super C (MMC3) RAM addresses on superc.nes:
    // $0019 = Title screen player count selector (1 = 1P, 2 = 2P)
    // $0050 = Current Stage index (0..7)
    // $0053 = P1 reserve lives, $0054 = P2 reserve lives (only valid when 2P selected)
    // $0079 = Horizontal camera scroll
    // $00AF = P1 sprite facing bit (0 = Right, 0x40 = Left)
    // $00F7 = P1 live controller bitmask, $00F8 = P2 live controller bitmask
    const titleMode = ram[0x0019] ?? 0;
    if (titleMode === 1) this.selectedTwoPlayer = false;
    else if (titleMode === 2) this.selectedTwoPlayer = true;

    const livesRawP1 = ram[0x0053] ?? 3;
    const livesP1 = livesRawP1 > 99 ? 3 : livesRawP1;

    const livesRawP2 = ram[0x0054] ?? 0;
    const livesP2 = this.selectedTwoPlayer ? (livesRawP2 > 99 ? 3 : livesRawP2) : 0;

    const stageRaw = ram[0x0050] ?? 0;
    const stage = stageRaw < 8 ? stageRaw : 0;

    const weaponRaw = (ram[0x00b8] ?? ram[0x00aa] ?? 0) & 0x07;
    const weaponP1 = WEAPON_NAMES[weaponRaw] ?? 'R';

    const p1Input = decodeInput(ram[0x00f7] ?? 0);
    const p2Input = decodeInput(ram[0x00f8] ?? 0);

    if (p1Input.left) this.lastFacingLeftP1 = true;
    else if (p1Input.right) this.lastFacingLeftP1 = false;
    const ramFlipP1 = ((ram[0x00af] ?? 0) & 0x40) !== 0;
    const p1FacingLeft = p1Input.left || p1Input.right ? this.lastFacingLeftP1 : ramFlipP1;

    if (p2Input.left) this.lastFacingLeftP2 = true;
    else if (p2Input.right) this.lastFacingLeftP2 = false;
    const p2FacingLeft = this.lastFacingLeftP2;

    const p1AimAngle = computeAimAngle(p1Input, p1FacingLeft);
    const p2AimAngle = computeAimAngle(p2Input, p2FacingLeft);

    const p1Crouching = p1Input.down && !p1Input.left && !p1Input.right;
    const p1Running = p1Input.left || p1Input.right;
    const p2Crouching = p2Input.down && !p2Input.left && !p2Input.right;
    const p2Running = p2Input.left || p2Input.right;

    // 2P is active ONLY when 2P mode was selected on title screen ($0019 === 2) or P2 input is pressed
    const p2Active = this.selectedTwoPlayer || (ram[0x00f8] ?? 0) !== 0;

    // Track continuous horizontal camera scroll delta from Super C RAM ($0079)
    const scrollSource = (ram[0x0079] ?? ppuScrollX) & 0xff;
    let dx = scrollSource - this.prevScrollX;
    if (dx < -128) dx += 256;
    if (dx > 128) dx -= 256;
    if (Math.abs(dx) < 24) {
      this.totalScrollX += dx;
    }
    this.prevScrollX = scrollSource;

    // Parse active OAM hardware sprites (64 sprites x 4 bytes)
    const sprites: OamSprite[] = [];
    for (let i = 0; i < 64; i++) {
      const base = i * 4;
      const y = oamMem[base];
      const tile = oamMem[base + 1];
      const attr = oamMem[base + 2];
      const x = oamMem[base + 3];
      if (y > 4 && y < 236 && x > 0 && x < 252) {
        sprites.push({
          index: i,
          x,
          y: y + 1,
          tile,
          palette: attr & 0x03,
          flipH: (attr & 0x40) !== 0,
          flipV: (attr & 0x80) !== 0,
          behindBg: (attr & 0x20) !== 0,
        });
      }
    }

    // Cluster nearby OAM sprites into coherent gameplay entities
    const clusters = this.clusterSprites(sprites, stage === 1 || stage === 5);

    let playerCluster: SpriteCluster | null = null;
    let player2Cluster: SpriteCluster | null = null;
    const pickupClusters: SpriteCluster[] = [];
    const bulletClusters: SpriteCluster[] = [];
    const enemyClusters: SpriteCluster[] = [];
    let bossCluster: SpriteCluster | null = null;

    const isTopdown = stage === 1 || stage === 5;

    for (const c of clusters) {
      if (c.spriteCount <= 2 && c.width <= 14 && c.height <= 14) {
        c.kind = 'bullet';
        bulletClusters.push(c);
      } else if (c.spriteCount >= 10 && (c.width >= 40 || c.height >= 40)) {
        c.kind = 'boss';
        bossCluster = c;
      } else if (!playerCluster && c.palette === 0 && c.spriteCount >= 3 && c.spriteCount <= 10 && c.x < 196 && c.y > 32) {
        c.kind = 'player';
        playerCluster = c;
      } else if (
        p2Active &&
        !player2Cluster &&
        c.palette === 1 &&
        c.spriteCount >= 3 &&
        c.spriteCount <= 10 &&
        c.x < 196 &&
        c.y > 48 &&
        c.height >= 20
      ) {
        c.kind = 'player2';
        player2Cluster = c;
      } else if (
        !isTopdown &&
        c.spriteCount >= 2 &&
        c.spriteCount <= 4 &&
        c.width >= 14 &&
        c.width <= 24 &&
        c.height >= 12 &&
        c.height <= 20 &&
        (c.palette === 1 || c.palette === 2)
      ) {
        // Distinguish airborne weapon supply capsule (upper half) vs dropped Falcon weapon badge
        c.kind = 'pickup';
        c.pickupKind = c.y < 100 ? 'capsule' : 'badge';
        pickupClusters.push(c);
      } else {
        c.kind = 'enemy';
        enemyClusters.push(c);
      }
    }

    const inGameplay = sprites.length >= 4 && (playerCluster !== null || enemyClusters.length > 0 || Math.abs(this.totalScrollX) > 4);

    // Reliable Ending detection: only after genuinely reaching Stage 8 (index 7) and finishing combat with lives remaining
    if (inGameplay && stage === 7) {
      this.reachedFinalStage = true;
      this.endingLatch = false;
    } else if (this.reachedFinalStage && !inGameplay && livesP1 > 0 && stage === 7) {
      this.endingLatch = true;
    } else if (inGameplay && stage === 0) {
      this.reachedFinalStage = false;
      this.endingLatch = false;
    }

    // Detect destroyed enemies (disappeared while well inside screen bounds, not scrolled off edge)
    const destroyedEvents: DestroyedEntityEvent[] = [];
    if (inGameplay && this.prevEnemies.length > 0) {
      for (const prev of this.prevEnemies) {
        if (prev.cx < 20 || prev.cx > 236 || prev.cy < 20 || prev.cy > 220) continue;
        const stillPresent =
          enemyClusters.some((e) => Math.hypot(e.cx - prev.cx, e.cy - prev.cy) < 28) ||
          (bossCluster !== null && Math.hypot(bossCluster.cx - prev.cx, bossCluster.cy - prev.cy) < 48);
        if (!stillPresent) {
          destroyedEvents.push({
            x: prev.cx,
            y: prev.cy,
            radius: prev.isBoss ? 56 : Math.max(22, prev.size * 0.9),
            isBoss: prev.isBoss,
          });
        }
      }
    }

    this.prevEnemies = enemyClusters.map((e) => ({
      cx: e.cx,
      cy: e.cy,
      size: Math.max(e.width, e.height),
      isBoss: false,
    }));
    if (bossCluster) {
      this.prevEnemies.push({
        cx: bossCluster.cx,
        cy: bossCluster.cy,
        size: Math.max(bossCluster.width, bossCluster.height),
        isBoss: true,
      });
    }

    return {
      stage,
      livesP1,
      livesP2,
      p2Active,
      weaponP1,
      weaponRaw,
      scrollX: ppuScrollX,
      scrollY: ppuScrollY,
      totalScrollX: this.totalScrollX,
      inGameplay,
      isEnding: this.endingLatch,
      oamCount: sprites.length,
      p1FacingLeft,
      p1AimAngle,
      p1Input,
      p1Crouching,
      p1Running,
      p2FacingLeft,
      p2AimAngle,
      p2Input,
      p2Crouching,
      p2Running,
      clusters,
      playerCluster,
      player2Cluster,
      pickupClusters,
      bulletClusters,
      enemyClusters,
      bossCluster,
      destroyedEvents,
    };
  }

  private clusterSprites(sprites: OamSprite[], isTopdown: boolean): SpriteCluster[] {
    const visited = new Uint8Array(sprites.length);
    const clusters: SpriteCluster[] = [];
    let nextId = 1;

    for (let i = 0; i < sprites.length; i++) {
      if (visited[i]) continue;
      visited[i] = 1;
      const queue: OamSprite[] = [sprites[i]];
      let minX = sprites[i].x;
      let minY = sprites[i].y;
      let maxX = sprites[i].x + 8;
      let maxY = sprites[i].y + 8;
      let flipVotes = sprites[i].flipH ? 1 : -1;
      const pal = sprites[i].palette;
      let count = 0;

      while (queue.length > 0) {
        const cur = queue.shift()!;
        count++;
        if (cur.x < minX) minX = cur.x;
        if (cur.y < minY) minY = cur.y;
        if (cur.x + 8 > maxX) maxX = cur.x + 8;
        if (cur.y + 8 > maxY) maxY = cur.y + 8;

        for (let j = 0; j < sprites.length; j++) {
          if (visited[j]) continue;
          const other = sprites[j];
          // In side-view stages, large upper-sky aircraft/helicopters (y < 105) span multiple palettes:
          // merge across palettes when tightly adjacent so helicopters never shatter into floating turrets.
          const isSkyAircraft = !isTopdown && cur.y < 105 && other.y < 105;
          const samePal = other.palette === pal;
          const dx = Math.abs(other.x - cur.x);
          const dy = Math.abs(other.y - cur.y);

          if ((samePal && dx <= 12 && dy <= 12) || (isSkyAircraft && dx <= 18 && dy <= 18)) {
            visited[j] = 1;
            flipVotes += other.flipH ? 1 : -1;
            queue.push(other);
          }
        }
      }

      const width = maxX - minX;
      const height = maxY - minY;
      clusters.push({
        id: nextId++,
        x: minX,
        y: minY,
        width,
        height,
        cx: minX + width * 0.5,
        cy: minY + height * 0.5,
        palette: pal,
        flipH: flipVotes > 0,
        spriteCount: count,
        kind: 'enemy',
      });
    }

    return clusters;
  }
}
