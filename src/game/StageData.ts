export type WeaponType = 'R' | 'M' | 'S' | 'F' | 'L';

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'bridge';
}

export interface ObstacleDef {
  x: number;
  y: number;
  w: number;
  h: number;
  tileIdx: 0 | 1 | 2;
}

export interface EnemySpawnDef {
  x: number;
  y: number;
  type: 'runner' | 'turret' | 'heavy';
  hp: number;
  fireRate: number;
}

export interface CapsuleSpawnDef {
  triggerDist: number;
  weapon: WeaponType;
}

export interface StageConfig {
  index: number;
  name: string;
  subtitle: string;
  bossName: string;
  topdown: boolean;
  length: number; // world width (side-view) or world height (top-down)
  bossHp: number;
  platforms: PlatformDef[];
  obstacles: ObstacleDef[]; // used in top-down stages (Stage 2 & 6)
  enemies: EnemySpawnDef[];
  capsules: CapsuleSpawnDef[];
}

function buildSideStage(
  index: number,
  name: string,
  subtitle: string,
  bossName: string,
  length: number,
  bossHp: number,
  pitOffsets: number[],
  bridgePattern: { x: number; y: number; w: number }[],
  capsules: CapsuleSpawnDef[],
): StageConfig {
  const groundY = 582;
  const platforms: PlatformDef[] = [];

  // Build continuous ground segments with clean pits
  let cursor = 0;
  for (const pitX of pitOffsets) {
    if (pitX > cursor) {
      platforms.push({ x: cursor, y: groundY, w: pitX - cursor, h: 140, kind: 'ground' });
    }
    cursor = pitX + 130;
  }
  platforms.push({ x: cursor, y: groundY, w: length + 400 - cursor, h: 140, kind: 'ground' });

  // Add elevated walkable platforms/bridges + guaranteed Boss Arena tactical platform
  for (const b of bridgePattern) {
    platforms.push({ x: b.x, y: b.y, w: b.w, h: 28, kind: 'bridge' });
  }
  platforms.push({ x: length - 760, y: 440, w: 260, h: 28, kind: 'bridge' });
  platforms.push({ x: length - 470, y: 345, w: 190, h: 28, kind: 'bridge' });

  // Generate well-paced Contra enemy waves (runners, grounded turrets, elevated heavies)
  const enemies: EnemySpawnDef[] = [];
  for (let x = 580; x < length - 320; x += 260) {
    const slot = Math.floor(x / 260) % 3;
    if (slot === 0) {
      enemies.push({ x, y: groundY, type: 'runner', hp: 1 + Math.floor(index / 3), fireRate: 110 });
      enemies.push({ x: x + 90, y: groundY, type: 'runner', hp: 1 + Math.floor(index / 3), fireRate: 130 });
    } else if (slot === 1) {
      // Grounded turret seated cleanly on solid ground (skip if over pit)
      const overPit = pitOffsets.some((p) => x >= p - 40 && x <= p + 170);
      if (!overPit) {
        enemies.push({ x, y: groundY, type: 'turret', hp: 4 + index, fireRate: 85 });
      }
    } else {
      // Heavy grenadier/sniper on nearest bridge or ground
      const bridge = bridgePattern.find((b) => x >= b.x + 20 && x <= b.x + b.w - 20);
      enemies.push({
        x,
        y: bridge ? bridge.y : groundY,
        type: 'heavy',
        hp: 3 + Math.floor(index / 2),
        fireRate: 78,
      });
    }
  }

  return {
    index,
    name,
    subtitle,
    bossName,
    topdown: false,
    length,
    bossHp,
    platforms,
    obstacles: [],
    enemies,
    capsules,
  };
}

function buildTopdownStage(
  index: number,
  name: string,
  subtitle: string,
  bossName: string,
  length: number,
  bossHp: number,
  capsules: CapsuleSpawnDef[],
): StageConfig {
  const obstacles: ObstacleDef[] = [];
  const enemies: EnemySpawnDef[] = [];

  // Build symmetrical tactical cover barriers & lanes (world Y runs from length down to 0)
  for (let wy = length - 520; wy > 460; wy -= 320) {
    const pattern = Math.floor(wy / 320) % 3;
    if (pattern === 0) {
      obstacles.push({ x: 110, y: wy, w: 150, h: 64, tileIdx: 0 });
      obstacles.push({ x: 760, y: wy, w: 150, h: 64, tileIdx: 0 });
      enemies.push({ x: 512, y: wy + 20, type: 'turret', hp: 4 + index, fireRate: 80 });
    } else if (pattern === 1) {
      obstacles.push({ x: 410, y: wy, w: 204, h: 68, tileIdx: 1 });
      enemies.push({ x: 240, y: wy + 30, type: 'runner', hp: 2 + Math.floor(index / 2), fireRate: 95 });
      enemies.push({ x: 780, y: wy + 30, type: 'runner', hp: 2 + Math.floor(index / 2), fireRate: 95 });
    } else {
      obstacles.push({ x: 200, y: wy, w: 140, h: 64, tileIdx: 2 });
      obstacles.push({ x: 680, y: wy, w: 140, h: 64, tileIdx: 2 });
      enemies.push({ x: 512, y: wy - 10, type: 'heavy', hp: 5 + index, fireRate: 75 });
    }
  }

  return {
    index,
    name,
    subtitle,
    bossName,
    topdown: true,
    length,
    bossHp,
    platforms: [],
    obstacles,
    enemies,
    capsules,
  };
}

export const ALL_STAGES: StageConfig[] = [
  buildSideStage(
    0,
    'STAGE 01 · OUTPOST',
    'GATES OF FORT FIRESTORM',
    'ARMORED ASSAULT GUNSHIP',
    3600,
    38,
    [1180, 2240],
    [
      { x: 420, y: 455, w: 260 },
      { x: 820, y: 375, w: 220 },
      { x: 1150, y: 470, w: 200 },
      { x: 1540, y: 430, w: 280 },
      { x: 1960, y: 350, w: 210 },
      { x: 2210, y: 465, w: 200 },
      { x: 2660, y: 430, w: 280 },
    ],
    [
      { triggerDist: 520, weapon: 'M' },
      { triggerDist: 1450, weapon: 'S' },
      { triggerDist: 2550, weapon: 'F' },
    ],
  ),
  buildTopdownStage(
    1,
    'STAGE 02 · BASE ALPHA',
    'COMMAND CENTER (TOP-DOWN)',
    'HEAVY LASER HOVER-TANK',
    2800,
    46,
    [
      { triggerDist: 500, weapon: 'S' },
      { triggerDist: 1500, weapon: 'L' },
    ],
  ),
  buildSideStage(
    2,
    'STAGE 03 · JUNGLE',
    'WATERFALL & EARTHQUAKE',
    'MECHANICAL SPIDER WALKER',
    3800,
    52,
    [980, 1860, 2720],
    [
      { x: 380, y: 460, w: 240 },
      { x: 940, y: 475, w: 220 },
      { x: 1380, y: 380, w: 260 },
      { x: 1820, y: 470, w: 220 },
      { x: 2300, y: 410, w: 260 },
      { x: 2690, y: 475, w: 220 },
    ],
    [
      { triggerDist: 650, weapon: 'S' },
      { triggerDist: 1900, weapon: 'F' },
    ],
  ),
  buildSideStage(
    3,
    'STAGE 04 · ELEVATOR',
    'HIGH-RISE DEFENSE TOWER',
    'TWIN-ARM LASER CORE',
    3600,
    58,
    [1350, 2450],
    [
      { x: 320, y: 465, w: 280 },
      { x: 700, y: 360, w: 260 },
      { x: 1080, y: 270, w: 220 },
      { x: 1320, y: 455, w: 220 },
      { x: 1740, y: 370, w: 280 },
      { x: 2140, y: 280, w: 220 },
      { x: 2420, y: 460, w: 220 },
    ],
    [
      { triggerDist: 600, weapon: 'L' },
      { triggerDist: 1800, weapon: 'S' },
    ],
  ),
  buildSideStage(
    4,
    'STAGE 05 · CLIFFSIDE',
    'STORM MOUNTAIN RIDGE',
    'ALIEN SKULL WARSHIP',
    3800,
    64,
    [920, 1740, 2600],
    [
      { x: 400, y: 450, w: 240 },
      { x: 890, y: 465, w: 210 },
      { x: 1320, y: 365, w: 250 },
      { x: 1710, y: 465, w: 210 },
      { x: 2150, y: 390, w: 260 },
      { x: 2570, y: 465, w: 210 },
    ],
    [
      { triggerDist: 550, weapon: 'S' },
      { triggerDist: 2000, weapon: 'M' },
    ],
  ),
  buildTopdownStage(
    5,
    'STAGE 06 · ALIEN LAIR',
    'BIOMECHANICAL NEST (TOP-DOWN)',
    'TWIN-HEADED ALIEN SERPENT',
    2900,
    70,
    [
      { triggerDist: 600, weapon: 'S' },
      { triggerDist: 1650, weapon: 'F' },
    ],
  ),
  buildSideStage(
    6,
    'STAGE 07 · CAVERN',
    'SUBTERRANEAN BIO-ABYSS',
    'ALIEN WALL GUARDIAN',
    3800,
    76,
    [1100, 2150],
    [
      { x: 360, y: 460, w: 260 },
      { x: 740, y: 350, w: 240 },
      { x: 1070, y: 465, w: 210 },
      { x: 1480, y: 395, w: 280 },
      { x: 1880, y: 300, w: 220 },
      { x: 2120, y: 465, w: 210 },
      { x: 2580, y: 410, w: 280 },
    ],
    [
      { triggerDist: 700, weapon: 'S' },
      { triggerDist: 2100, weapon: 'L' },
    ],
  ),
  buildSideStage(
    7,
    'STAGE 08 · RED FALCON',
    'FINAL ALIEN CORE SANCTUARY',
    'RED FALCON ALIEN EMPRESS',
    4000,
    95,
    [1050, 2000, 2900],
    [
      { x: 400, y: 455, w: 260 },
      { x: 1020, y: 465, w: 210 },
      { x: 1460, y: 375, w: 280 },
      { x: 1970, y: 465, w: 210 },
      { x: 2420, y: 390, w: 260 },
      { x: 2870, y: 465, w: 210 },
    ],
    [
      { triggerDist: 500, weapon: 'S' },
      { triggerDist: 1600, weapon: 'F' },
      { triggerDist: 2700, weapon: 'S' },
    ],
  ),
];
