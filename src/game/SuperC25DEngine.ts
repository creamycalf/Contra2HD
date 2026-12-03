import { AssetBank } from './AssetBank';
import { SoundFx } from './SoundFx';
import { ALL_STAGES, StageConfig, WeaponType } from './StageData';
import { ProcessedSprite } from '../render/SpriteProcessor';

export interface PlayerInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  fire: boolean;
  jump: boolean;
}

export interface HudSnapshot {
  screen: 'title' | 'playing' | 'stage_clear' | 'gameover' | 'ending';
  stageIndex: number;
  stageName: string;
  p1Lives: number;
  p1Weapon: WeaponType;
  p2Active: boolean;
  p2Lives: number;
  score: number;
  twoPlayerSelected: boolean;
}

interface PlayerEntity {
  id: 1 | 2;
  active: boolean;
  x: number;
  y: number; // feet Y in side-view, center Y in top-down
  vx: number;
  vy: number;
  facingLeft: boolean;
  topdownAngle: number;
  onGround: boolean;
  crouching: boolean;
  dropThroughTimer: number;
  fireCooldown: number;
  invulnTimer: number;
  lives: number;
  weapon: WeaponType;
  animTick: number;
  prevJump: boolean;
}

interface EnemyEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  type: 'runner' | 'turret' | 'heavy';
  hp: number;
  maxHp: number;
  fireTimer: number;
  fireRate: number;
  facingLeft: boolean;
  hitFlash: number;
}

interface BossEntity {
  active: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  phaseTick: number;
  fireTimer: number;
  hitFlash: number;
}

interface BulletEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  weapon: WeaponType;
  damage: number;
  life: number;
}

interface CapsuleEntity {
  x: number;
  y: number;
  baseY: number;
  vx: number;
  phase: number;
  weapon: WeaponType;
  hp: number;
}

interface PickupEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  weapon: WeaponType;
  life: number;
}

interface ExplosionEntity {
  x: number;
  y: number;
  radius: number;
  life: number;
  sparks: { dx: number; dy: number; speed: number }[];
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hue: number;
}

const W = 1024;
const H = 720;
const GRAVITY = 0.62;
const JUMP_VY = -14.2;
const RUN_SPEED = 4.9;
const TOPDOWN_SPEED = 4.4;

export class SuperC25DEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public readonly assets: AssetBank;
  public readonly sfx: SoundFx;

  public screen: 'title' | 'playing' | 'stage_clear' | 'gameover' | 'ending' = 'title';
  public twoPlayerSelected = false;
  public stageIndex = 0;
  public score = 0;

  private stage: StageConfig = ALL_STAGES[0];
  private cameraX = 0;
  private cameraY = 0;
  private tick = 0;
  private bannerTimer = 0;
  private transitionTimer = 0;
  private shakeTimer = 0;
  private shakeMag = 0;

  private p1!: PlayerEntity;
  private p2!: PlayerEntity;
  private enemies: EnemyEntity[] = [];
  private spawnedEnemyIndices = new Set<number>();
  private spawnedCapsuleIndices = new Set<number>();
  private boss: BossEntity | null = null;
  private bullets: BulletEntity[] = [];
  private capsules: CapsuleEntity[] = [];
  private pickups: PickupEntity[] = [];
  private explosions: ExplosionEntity[] = [];
  private embers: Ember[] = [];

  public inputP1: PlayerInput = { up: false, down: false, left: false, right: false, fire: false, jump: false };
  public inputP2: PlayerInput = { up: false, down: false, left: false, right: false, fire: false, jump: false };

  constructor(canvas: HTMLCanvasElement, assets: AssetBank, sfx: SoundFx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.assets = assets;
    this.sfx = sfx;

    this.initEmbers();
    this.resetPlayers(false);
  }

  private initEmbers(): void {
    this.embers = [];
    for (let i = 0; i < 40; i++) {
      this.embers.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: -0.4 - Math.random() * 0.9,
        vy: -0.25 - Math.random() * 0.65,
        size: 1.2 + Math.random() * 2.4,
        alpha: 0.25 + Math.random() * 0.55,
        hue: 18 + Math.random() * 24,
      });
    }
  }

  private resetPlayers(twoPlayer: boolean): void {
    this.p1 = {
      id: 1,
      active: true,
      x: 160,
      y: 520,
      vx: 0,
      vy: 0,
      facingLeft: false,
      topdownAngle: 0,
      onGround: false,
      crouching: false,
      dropThroughTimer: 0,
      fireCooldown: 0,
      invulnTimer: 120,
      lives: 5,
      weapon: 'R',
      animTick: 0,
      prevJump: false,
    };
    this.p2 = {
      id: 2,
      active: twoPlayer,
      x: 110,
      y: 520,
      vx: 0,
      vy: 0,
      facingLeft: false,
      topdownAngle: 0,
      onGround: false,
      crouching: false,
      dropThroughTimer: 0,
      fireCooldown: 0,
      invulnTimer: 120,
      lives: twoPlayer ? 5 : 0,
      weapon: 'R',
      animTick: 0,
      prevJump: false,
    };
  }

  public startNewGame(twoPlayer = this.twoPlayerSelected, startStage = 0): void {
    this.sfx.unlock();
    this.score = 0;
    this.twoPlayerSelected = twoPlayer;
    this.resetPlayers(twoPlayer);
    this.loadStage(startStage);
    this.screen = 'playing';
  }

  public jumpToStage(stageIdx: number): void {
    this.sfx.unlock();
    if (stageIdx >= 8) {
      this.screen = 'ending';
      return;
    }
    if (!this.p1.active || this.p1.lives <= 0) {
      this.resetPlayers(this.twoPlayerSelected);
    }
    this.loadStage(Math.max(0, Math.min(7, stageIdx)));
    this.screen = 'playing';
  }

  public toggleTitlePlayers(): void {
    if (this.screen === 'title') {
      this.twoPlayerSelected = !this.twoPlayerSelected;
      this.sfx.playHit();
    }
  }

  public pressStart(): void {
    this.sfx.unlock();
    if (this.screen === 'title' || this.screen === 'gameover' || this.screen === 'ending') {
      this.startNewGame(this.twoPlayerSelected, 0);
    }
  }

  public joinP2(): void {
    if (this.screen === 'playing' && !this.p2.active) {
      this.p2.active = true;
      this.p2.lives = 5;
      this.p2.weapon = 'R';
      this.p2.invulnTimer = 150;
      this.p2.x = this.p1.x - 48;
      this.p2.y = this.p1.y;
      this.sfx.playPickup();
    }
  }

  private loadStage(idx: number): void {
    this.stageIndex = idx;
    this.stage = ALL_STAGES[idx];
    this.enemies = [];
    this.spawnedEnemyIndices.clear();
    this.spawnedCapsuleIndices.clear();
    this.bullets = [];
    this.capsules = [];
    this.pickups = [];
    this.explosions = [];
    this.boss = null;
    this.bannerTimer = 110;
    this.transitionTimer = 0;

    if (this.stage.topdown) {
      this.cameraX = 0;
      this.cameraY = this.stage.length - H;
      this.p1.x = 460;
      this.p1.y = this.stage.length - 130;
      this.p1.topdownAngle = 0;
      this.p2.x = 564;
      this.p2.y = this.stage.length - 130;
      this.p2.topdownAngle = 0;
    } else {
      this.cameraX = 0;
      this.cameraY = 0;
      this.p1.x = 180;
      this.p1.y = 320; // heroic drop-in!
      this.p1.vx = 0;
      this.p1.vy = 0;
      this.p2.x = 120;
      this.p2.y = 320;
      this.p2.vx = 0;
      this.p2.vy = 0;
    }
    this.p1.invulnTimer = 120;
    this.p2.invulnTimer = 120;
  }

  public getHudSnapshot(): HudSnapshot {
    return {
      screen: this.screen,
      stageIndex: this.stageIndex,
      stageName: this.screen === 'ending' ? 'MISSION ACCOMPLISHED' : this.stage.name,
      p1Lives: Math.max(0, this.p1.lives),
      p1Weapon: this.p1.weapon,
      p2Active: this.p2.active,
      p2Lives: Math.max(0, this.p2.lives),
      score: this.score,
      twoPlayerSelected: this.twoPlayerSelected,
    };
  }

  public step(): void {
    this.tick++;
    this.updateEmbers();

    if (this.screen === 'title' || this.screen === 'ending' || this.screen === 'gameover') {
      return;
    }

    if (this.bannerTimer > 0) this.bannerTimer--;
    if (this.shakeTimer > 0) this.shakeTimer--;

    if (this.screen === 'stage_clear') {
      this.updateExplosions();
      this.transitionTimer--;
      if (this.transitionTimer <= 0) {
        if (this.stageIndex + 1 < ALL_STAGES.length) {
          this.loadStage(this.stageIndex + 1);
          this.screen = 'playing';
        } else {
          this.screen = 'ending';
        }
      }
      return;
    }

    // Active gameplay update
    this.updatePlayer(this.p1, this.inputP1);
    if (this.p2.active) {
      this.updatePlayer(this.p2, this.inputP2);
    }

    this.updateCamera();
    this.spawnWaves();
    this.updateEnemies();
    this.updateBoss();
    this.updateCapsulesAndPickups();
    this.updateBullets();
    this.updateExplosions();

    // Check Game Over
    const alive = (this.p1.active && this.p1.lives > 0) || (this.p2.active && this.p2.lives > 0);
    if (!alive) {
      this.screen = 'gameover';
    }
  }

  private updatePlayer(p: PlayerEntity, inp: PlayerInput): void {
    if (!p.active || p.lives <= 0) return;
    if (p.invulnTimer > 0) p.invulnTimer--;
    if (p.fireCooldown > 0) p.fireCooldown--;
    if (p.dropThroughTimer > 0) p.dropThroughTimer--;

    if (this.stage.topdown) {
      const dx = Number(inp.right) - Number(inp.left);
      const dy = Number(inp.down) - Number(inp.up);
      const len = Math.hypot(dx, dy) || 1;
      const nx = p.x + (dx / len) * TOPDOWN_SPEED;
      const ny = p.y + (dy / len) * TOPDOWN_SPEED;

      if (dx || dy) {
        p.topdownAngle = Math.atan2(dy, dx) + Math.PI / 2;
        p.animTick++;
      }

      // Clamp to screen/arena & collide cleanly with solid obstacles
      const clampedX = Math.max(48, Math.min(W - 48, nx));
      const clampedY = Math.max(this.cameraY + 60, Math.min(this.cameraY + H - 56, ny));
      if (!this.hitsTopdownObstacle(clampedX, p.y, 24)) p.x = clampedX;
      if (!this.hitsTopdownObstacle(p.x, clampedY, 24)) p.y = clampedY;

      if (inp.fire && p.fireCooldown <= 0) {
        this.firePlayerWeapon(p, p.topdownAngle - Math.PI / 2, p.x, p.y - 10);
      }
      return;
    }

    // Side-scroller authentic Contra movement
    const moveDir = Number(inp.right) - Number(inp.left);
    p.crouching = inp.down && moveDir === 0 && p.onGround;

    if (moveDir !== 0) {
      p.vx = moveDir * RUN_SPEED;
      p.facingLeft = moveDir < 0;
      p.animTick++;
    } else {
      p.vx = 0;
    }

    // Jump & Drop-down through elevated bridge (Down + Jump)
    const jumpPressed = inp.jump && !p.prevJump;
    p.prevJump = inp.jump;
    if (jumpPressed && p.onGround) {
      const standingOnBridge = this.stage.platforms.some(
        (pl) => pl.kind === 'bridge' && p.x >= pl.x - 12 && p.x <= pl.x + pl.w + 12 && Math.abs(p.y - pl.y) <= 6,
      );
      if (inp.down && standingOnBridge) {
        p.dropThroughTimer = 14;
        p.onGround = false;
        p.y += 8;
      } else {
        p.vy = JUMP_VY;
        p.onGround = false;
        this.sfx.playJump();
      }
    }

    // Apply horizontal movement clamped to camera bounds
    p.x = Math.max(this.cameraX + 36, Math.min(this.cameraX + W - 36, p.x + p.vx));

    // Apply gravity & one-way platform landing
    const prevY = p.y;
    p.vy = Math.min(16, p.vy + GRAVITY);
    p.y += p.vy;
    p.onGround = false;

    if (p.vy >= 0) {
      for (const pl of this.stage.platforms) {
        if (pl.kind === 'bridge' && p.dropThroughTimer > 0) continue;
        if (p.x >= pl.x - 14 && p.x <= pl.x + pl.w + 14) {
          if (prevY <= pl.y + 8 && p.y >= pl.y) {
            p.y = pl.y;
            p.vy = 0;
            p.onGround = true;
            break;
          }
        }
      }
    }

    // Fell into pit
    if (p.y > H + 80) {
      this.damagePlayer(p);
      return;
    }

    // 8-direction Contra aiming & firing
    if (inp.fire && p.fireCooldown <= 0) {
      let aim = p.facingLeft ? Math.PI : 0;
      if (inp.up && inp.right) aim = -Math.PI * 0.25;
      else if (inp.up && inp.left) aim = -Math.PI * 0.75;
      else if (inp.up) aim = -Math.PI * 0.5;
      else if (inp.down && inp.right) aim = Math.PI * 0.22;
      else if (inp.down && inp.left) aim = Math.PI * 0.78;

      const muzzleX = p.x + Math.cos(aim) * 34;
      const muzzleY = p.y - (p.crouching ? 32 : 58) + Math.sin(aim) * 20;
      this.firePlayerWeapon(p, aim, muzzleX, muzzleY);
    }
  }

  private hitsTopdownObstacle(x: number, y: number, r: number): boolean {
    for (const ob of this.stage.obstacles) {
      if (x + r > ob.x && x - r < ob.x + ob.w && y + r > ob.y && y - r < ob.y + ob.h) {
        return true;
      }
    }
    return false;
  }

  private firePlayerWeapon(p: PlayerEntity, angle: number, mx: number, my: number): void {
    const w = p.weapon;
    this.sfx.playShot(w);

    if (w === 'S') {
      // Iconic 5-way Spread Gun!
      p.fireCooldown = 14;
      const offsets = [-0.3, -0.15, 0, 0.15, 0.3];
      for (const off of offsets) {
        const a = angle + off;
        this.bullets.push({
          x: mx, y: my, vx: Math.cos(a) * 12.5, vy: Math.sin(a) * 12.5,
          fromPlayer: true, weapon: 'S', damage: 1.5, life: 70,
        });
      }
    } else if (w === 'M') {
      p.fireCooldown = 6;
      this.bullets.push({
        x: mx, y: my, vx: Math.cos(angle) * 15, vy: Math.sin(angle) * 15,
        fromPlayer: true, weapon: 'M', damage: 1.2, life: 75,
      });
    } else if (w === 'F') {
      p.fireCooldown = 12;
      this.bullets.push({
        x: mx, y: my, vx: Math.cos(angle) * 11.5, vy: Math.sin(angle) * 11.5,
        fromPlayer: true, weapon: 'F', damage: 3.0, life: 80,
      });
    } else if (w === 'L') {
      p.fireCooldown = 13;
      this.bullets.push({
        x: mx, y: my, vx: Math.cos(angle) * 19, vy: Math.sin(angle) * 19,
        fromPlayer: true, weapon: 'L', damage: 4.0, life: 65,
      });
    } else {
      p.fireCooldown = 10;
      this.bullets.push({
        x: mx, y: my, vx: Math.cos(angle) * 13.5, vy: Math.sin(angle) * 13.5,
        fromPlayer: true, weapon: 'R', damage: 1.0, life: 75,
      });
    }
  }

  private damagePlayer(p: PlayerEntity): void {
    if (p.invulnTimer > 0) return;
    this.spawnExplosion(p.x, p.y - 40, 48, false);
    this.sfx.playExplosion(false);
    p.lives--;
    p.weapon = 'R';
    if (p.lives > 0) {
      p.invulnTimer = 150;
      if (this.stage.topdown) {
        p.x = W * 0.5;
        p.y = this.cameraY + H - 110;
      } else {
        p.x = this.cameraX + 160;
        p.y = 240;
        p.vx = 0;
        p.vy = 0;
      }
    }
  }

  private updateCamera(): void {
    if (this.stage.topdown) {
      const leadY = this.p2.active && this.p2.lives > 0 ? Math.min(this.p1.y, this.p2.y) : this.p1.y;
      const targetY = Math.max(0, Math.min(this.stage.length - H, leadY - H * 0.58));
      if (targetY < this.cameraY) {
        this.cameraY = targetY;
      }
      if (this.cameraY <= 10 && !this.boss) {
        this.spawnBoss();
      }
    } else {
      const leadX = this.p2.active && this.p2.lives > 0 ? Math.max(this.p1.x, this.p2.x) : this.p1.x;
      const maxCam = this.stage.length - W;
      const targetX = Math.max(0, Math.min(maxCam, leadX - W * 0.42));
      if (targetX > this.cameraX) {
        this.cameraX = targetX;
      }
      if (this.cameraX >= maxCam - 20 && !this.boss) {
        this.spawnBoss();
      }
    }
  }

  private spawnWaves(): void {
    const progress = this.stage.topdown ? this.stage.length - H - this.cameraY : this.cameraX;

    // Spawn stage enemies as camera approaches
    this.stage.enemies.forEach((def, idx) => {
      if (this.spawnedEnemyIndices.has(idx)) return;
      const shouldSpawn = this.stage.topdown
        ? def.y >= this.cameraY - 80 && def.y <= this.cameraY + 120
        : def.x <= this.cameraX + W + 60;

      if (shouldSpawn) {
        this.spawnedEnemyIndices.add(idx);
        this.enemies.push({
          x: def.x,
          y: def.y,
          vx: def.type === 'runner' && !this.stage.topdown ? -2.3 : 0,
          vy: def.type === 'runner' && this.stage.topdown ? 1.8 : 0,
          w: def.type === 'turret' ? 68 : 54,
          h: def.type === 'turret' ? 64 : 84,
          type: def.type,
          hp: def.hp,
          maxHp: def.hp,
          fireTimer: 35 + Math.floor(Math.random() * 45),
          fireRate: def.fireRate,
          facingLeft: true,
          hitFlash: 0,
        });
      }
    });

    // Spawn flying weapon capsules
    this.stage.capsules.forEach((cap, idx) => {
      if (this.spawnedCapsuleIndices.has(idx)) return;
      if (progress >= cap.triggerDist) {
        this.spawnedCapsuleIndices.add(idx);
        this.capsules.push({
          x: this.stage.topdown ? 120 : this.cameraX - 30,
          y: this.stage.topdown ? this.cameraY + 140 : 145,
          baseY: this.stage.topdown ? this.cameraY + 140 : 145,
          vx: 3.4,
          phase: 0,
          weapon: cap.weapon,
          hp: 1,
        });
      }
    });
  }

  private spawnBoss(): void {
    this.boss = {
      active: true,
      x: this.stage.topdown ? W * 0.5 : this.cameraX + W - 180,
      y: this.stage.topdown ? 175 : 270,
      w: 230,
      h: 175,
      hp: this.stage.bossHp,
      maxHp: this.stage.bossHp,
      phaseTick: 0,
      fireTimer: 50,
      hitFlash: 0,
    };
    this.shakeTimer = 16;
    this.shakeMag = 5;
  }

  private updateEnemies(): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash--;

      if (this.stage.topdown) {
        e.y += e.vy;
        if (e.y > this.cameraY + H + 120) {
          this.enemies.splice(i, 1);
          continue;
        }
      } else {
        e.x += e.vx;
        if (e.type === 'runner') {
          // Keep runner on ground level or turn back before pit
          const overGround = this.stage.platforms.some(
            (pl) => pl.kind === 'ground' && e.x >= pl.x && e.x <= pl.x + pl.w,
          );
          if (!overGround) e.vx = -e.vx;
          e.facingLeft = e.vx <= 0;
        } else {
          e.facingLeft = this.p1.x < e.x;
        }
        if (e.x < this.cameraX - 160) {
          this.enemies.splice(i, 1);
          continue;
        }
      }

      // Enemy firing
      e.fireTimer--;
      if (e.fireTimer <= 0) {
        e.fireTimer = e.fireRate;
        const target = this.p1.lives > 0 ? this.p1 : this.p2;
        const tx = target.x;
        const ty = this.stage.topdown ? target.y : target.y - 45;
        const ey = this.stage.topdown ? e.y : e.y - e.h * 0.55;
        const ang = Math.atan2(ty - ey, tx - e.x);
        const speed = 5.2 + this.stageIndex * 0.25;
        this.bullets.push({
          x: e.x, y: ey, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
          fromPlayer: false, weapon: 'R', damage: 1, life: 140,
        });
      }

      // Body collision with players
      for (const p of [this.p1, this.p2]) {
        if (!p.active || p.lives <= 0) continue;
        const py = this.stage.topdown ? p.y : p.y - 42;
        const ey = this.stage.topdown ? e.y : e.y - e.h * 0.5;
        if (Math.abs(p.x - e.x) < 34 && Math.abs(py - ey) < 42) {
          this.damagePlayer(p);
        }
      }
    }
  }

  private updateBoss(): void {
    const b = this.boss;
    if (!b || !b.active) return;
    b.phaseTick++;
    if (b.hitFlash > 0) b.hitFlash--;

    if (this.stage.topdown) {
      b.x = W * 0.5 + Math.sin(b.phaseTick * 0.025) * 260;
      b.y = 175 + Math.cos(b.phaseTick * 0.04) * 32;
    } else {
      b.x = this.cameraX + W - 210 + Math.sin(b.phaseTick * 0.02) * 75;
      b.y = 315 + Math.sin(b.phaseTick * 0.042) * 78;
    }

    b.fireTimer--;
    if (b.fireTimer <= 0) {
      b.fireTimer = Math.max(32, 62 - this.stageIndex * 3);
      const target = this.p1.lives > 0 ? this.p1 : this.p2;
      const baseAng = Math.atan2((this.stage.topdown ? target.y : target.y - 45) - b.y, target.x - b.x);
      // 3-way boss spread attack
      for (const off of [-0.26, 0, 0.26]) {
        const a = baseAng + off;
        this.bullets.push({
          x: b.x - (this.stage.topdown ? 0 : 60),
          y: b.y + 20,
          vx: Math.cos(a) * (5.6 + this.stageIndex * 0.25),
          vy: Math.sin(a) * (5.6 + this.stageIndex * 0.25),
          fromPlayer: false,
          weapon: 'F',
          damage: 1,
          life: 160,
        });
      }
    }
  }

  private updateCapsulesAndPickups(): void {
    for (let i = this.capsules.length - 1; i >= 0; i--) {
      const c = this.capsules[i];
      c.x += c.vx;
      c.phase += 0.08;
      c.y = c.baseY + Math.sin(c.phase) * 32;
      if (c.x > this.cameraX + W + 120) {
        this.capsules.splice(i, 1);
      }
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life--;
      if (!this.stage.topdown) {
        pk.x += pk.vx;
        pk.vy = Math.min(10, pk.vy + 0.38);
        pk.y += pk.vy;
        for (const pl of this.stage.platforms) {
          if (pk.x >= pl.x && pk.x <= pl.x + pl.w && pk.y >= pl.y - 20 && pk.y <= pl.y + 12 && pk.vy > 0) {
            pk.y = pl.y - 20;
            pk.vy = 0;
            pk.vx *= 0.8;
          }
        }
      }

      // Check player pickup
      let collected = false;
      for (const p of [this.p1, this.p2]) {
        if (!p.active || p.lives <= 0) continue;
        const py = this.stage.topdown ? p.y : p.y - 42;
        if (Math.hypot(p.x - pk.x, py - pk.y) < 48) {
          p.weapon = pk.weapon;
          this.score += 1000;
          this.sfx.playPickup();
          collected = true;
          break;
        }
      }

      if (collected || pk.life <= 0) {
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateBullets(): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx;
      b.y += b.vy;
      b.life--;

      if (
        b.life <= 0 ||
        b.x < this.cameraX - 60 ||
        b.x > this.cameraX + W + 60 ||
        b.y < this.cameraY - 60 ||
        b.y > this.cameraY + H + 60 ||
        (this.stage.topdown && b.weapon !== 'L' && this.hitsTopdownObstacle(b.x, b.y, 4))
      ) {
        this.bullets.splice(i, 1);
        continue;
      }

      if (b.fromPlayer) {
        // Check capsules
        let hit = false;
        for (let ci = this.capsules.length - 1; ci >= 0; ci--) {
          const c = this.capsules[ci];
          if (Math.hypot(b.x - c.x, b.y - c.y) < 38) {
            this.spawnExplosion(c.x, c.y, 44, false);
            this.sfx.playExplosion(false);
            this.pickups.push({ x: c.x, y: c.y, vx: 1.2, vy: -6, weapon: c.weapon, life: 600 });
            this.capsules.splice(ci, 1);
            hit = true;
            break;
          }
        }
        if (hit) {
          if (b.weapon !== 'L') this.bullets.splice(i, 1);
          continue;
        }

        // Check enemies
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const e = this.enemies[ei];
          const ey = this.stage.topdown ? e.y : e.y - e.h * 0.5;
          if (Math.abs(b.x - e.x) < e.w * 0.55 && Math.abs(b.y - ey) < e.h * 0.55) {
            e.hp -= b.damage;
            e.hitFlash = 5;
            hit = true;
            if (e.hp <= 0) {
              this.score += e.type === 'turret' ? 500 : 300;
              this.spawnExplosion(e.x, ey, 54, false);
              this.sfx.playExplosion(false);
              this.enemies.splice(ei, 1);
            } else {
              this.sfx.playHit();
            }
            break;
          }
        }
        if (hit) {
          if (b.weapon !== 'L') this.bullets.splice(i, 1);
          continue;
        }

        // Check Boss
        if (this.boss && this.boss.active) {
          const bo = this.boss;
          if (Math.abs(b.x - bo.x) < bo.w * 0.48 && Math.abs(b.y - bo.y) < bo.h * 0.48) {
            bo.hp -= b.damage;
            bo.hitFlash = 5;
            if (b.weapon !== 'L') this.bullets.splice(i, 1);
            if (bo.hp <= 0) {
              this.score += 5000 + this.stageIndex * 1000;
              bo.active = false;
              this.sfx.playExplosion(true);
              this.shakeTimer = 30;
              this.shakeMag = 9;
              for (let k = 0; k < 5; k++) {
                this.spawnExplosion(bo.x + (Math.random() - 0.5) * 140, bo.y + (Math.random() - 0.5) * 100, 95, true);
              }
              this.bullets = [];
              this.enemies = [];
              this.screen = 'stage_clear';
              this.transitionTimer = 135;
            } else {
              this.sfx.playHit();
            }
          }
        }
      } else {
        // Enemy bullet hits player
        for (const p of [this.p1, this.p2]) {
          if (!p.active || p.lives <= 0) continue;
          const py = this.stage.topdown ? p.y : p.y - (p.crouching ? 26 : 46);
          if (Math.hypot(b.x - p.x, b.y - py) < 26) {
            this.damagePlayer(p);
            this.bullets.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  private spawnExplosion(x: number, y: number, radius: number, big: boolean): void {
    const sparks: { dx: number; dy: number; speed: number }[] = [];
    const count = big ? 18 : 10;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      sparks.push({ dx: Math.cos(a), dy: Math.sin(a), speed: 1.8 + Math.random() * 3.5 });
    }
    this.explosions.push({ x, y, radius, life: 1.0, sparks });
    if (big) {
      this.shakeTimer = Math.max(this.shakeTimer, 16);
      this.shakeMag = Math.max(this.shakeMag, 7);
    }
  }

  private updateExplosions(): void {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      this.explosions[i].life -= 0.048;
      if (this.explosions[i].life <= 0) {
        this.explosions.splice(i, 1);
      }
    }
  }

  private updateEmbers(): void {
    for (const e of this.embers) {
      e.x += e.vx;
      e.y += e.vy;
      if (e.x < -10) e.x = W + 10;
      if (e.y < -10) {
        e.y = H + 10;
        e.x = Math.random() * W;
      }
    }
  }

  // =========================================================================
  // 100% NATIVE 1024x720 HD 2.5D RENDERER (ALL 32 ASSETS, ZERO GLITCHES)
  // =========================================================================
  public render(): void {
    const ctx = this.ctx;

    if (this.screen === 'title') {
      this.renderTitleScreen();
      return;
    }
    if (this.screen === 'ending') {
      this.renderEndingScreen();
      return;
    }

    const pack = this.assets.stages[this.stageIndex];
    const topdown = this.stage.topdown;

    ctx.save();
    if (this.shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * this.shakeMag * 2, (Math.random() - 0.5) * this.shakeMag * 2);
    }

    // 1. Parallax 2.5D Background
    this.renderBackground(pack.bg, topdown);

    // 2. Real Solid Terrain / Obstacles (100% matched to physics!)
    if (topdown) {
      this.renderTopdownObstacles(pack.tiles);
    } else {
      this.renderSideTerrain(pack.tiles);
    }

    // 3. Flying Weapon Capsules & Bouncing Badges
    this.renderCapsulesAndPickups();

    // 4. Real Enemies
    this.renderEnemies(pack.enemies, topdown);

    // 5. Stage Boss
    if (this.boss && this.boss.active) {
      this.renderBoss(pack.enemies[3], topdown);
    }

    // 6. Players (P1 Bill & P2 Lance)
    this.renderPlayer(this.p1, this.inputP1, topdown);
    if (this.p2.active) {
      this.renderPlayer(this.p2, this.inputP2, topdown);
    }

    // 7. Bullets, Explosions, Foreground Foliage & Embers
    this.renderBullets();
    this.renderExplosions();
    if (!topdown && pack.tiles[3]) {
      this.renderForegroundFoliage(pack.tiles[3]);
    }
    this.renderEmbers();
    ctx.restore();

    // 8. Boss HP Bar & Stage Intro / Clear / Game Over Banners
    if (this.boss && this.boss.active) {
      this.renderBossBar();
    }
    if (this.bannerTimer > 0) {
      this.renderStageBanner();
    }
    if (this.screen === 'stage_clear') {
      this.renderCenterNotice('STAGE CLEAR!', `准备进入下一战区 · SCORE ${this.score}`, '#22d3ee');
    }
    if (this.screen === 'gameover') {
      this.renderCenterNotice('MISSION FAILED', '按 ENTER 键重新部署任务', '#ef4444');
    }
  }

  private renderBackground(bg: HTMLImageElement | null, topdown: boolean): void {
    const ctx = this.ctx;
    if (!bg) {
      ctx.fillStyle = '#0b1018';
      ctx.fillRect(0, 0, W, H);
      return;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (topdown) {
      const drawW = W;
      const drawH = Math.max(H, (W * bg.naturalHeight) / bg.naturalWidth);
      const offset = ((-this.cameraY * 0.7) % drawH + drawH) % drawH;
      ctx.drawImage(bg, 0, offset - drawH, drawW, drawH);
      ctx.drawImage(bg, 0, offset, drawW, drawH);
    } else {
      const drawH = H;
      const drawW = Math.max(W, Math.round((drawH * bg.naturalWidth) / bg.naturalHeight));
      const offset = ((this.cameraX * 0.35) % drawW + drawW) % drawW;
      ctx.drawImage(bg, -offset, 0, drawW, drawH);
      ctx.drawImage(bg, drawW - offset, 0, drawW, drawH);

      // Subtle atmospheric depth vignette so foreground pops
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, 'rgba(6, 12, 22, 0.22)');
      grad.addColorStop(0.7, 'rgba(10, 12, 16, 0.14)');
      grad.addColorStop(1, 'rgba(5, 8, 14, 0.55)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
  }

  private renderSideTerrain(tiles: ProcessedSprite[]): void {
    const ctx = this.ctx;

    // Mid-ground sandbag/bunker props along solid ground
    const decor = tiles[2];
    if (decor) {
      const dh = 135;
      const dw = (dh * decor.width) / decor.height;
      const step = 560;
      const off = ((this.cameraX * 0.75) % step + step) % step;
      ctx.save();
      ctx.globalAlpha = 0.78;
      for (let x = -off; x < W + dw; x += step) {
        ctx.drawImage(decor.canvas, x, 582 - dh + 10, dw, dh);
      }
      ctx.restore();
    }

    // Draw every real walkable platform 1:1 with physics!
    for (const pl of this.stage.platforms) {
      const sx = pl.x - this.cameraX;
      if (sx + pl.w < -40 || sx > W + 40) continue;

      if (pl.kind === 'ground') {
        const sp = tiles[0];
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, pl.y, pl.w, pl.h);
        ctx.clip();
        if (sp) {
          const segH = 92;
          const segW = Math.max(140, (segH * sp.width) / sp.height);
          // Fill dark foundation below top deck
          ctx.fillStyle = '#0d131c';
          ctx.fillRect(sx, pl.y + 50, pl.w, pl.h);
          for (let x = sx; x < sx + pl.w; x += segW) {
            ctx.drawImage(sp.canvas, x, pl.y - 4, segW, segH);
          }
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(sx, pl.y, pl.w, pl.h);
        }
        ctx.restore();
      } else {
        const sp = tiles[1];
        ctx.save();
        // Drop shadow under bridge
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(sx + 4, pl.y + 8, pl.w, 28);
        ctx.beginPath();
        ctx.rect(sx, pl.y, pl.w, 42);
        ctx.clip();
        if (sp) {
          const segH = 42;
          const segW = Math.max(96, (segH * sp.width) / sp.height);
          for (let x = sx; x < sx + pl.w; x += segW) {
            ctx.drawImage(sp.canvas, x, pl.y, segW, segH);
          }
        } else {
          ctx.fillStyle = '#475569';
          ctx.fillRect(sx, pl.y, pl.w, 28);
        }
        ctx.restore();
      }
    }
  }

  private renderTopdownObstacles(tiles: ProcessedSprite[]): void {
    const ctx = this.ctx;
    for (const ob of this.stage.obstacles) {
      const sy = ob.y - this.cameraY;
      if (sy + ob.h < -60 || sy > H + 60) continue;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(ob.x + 6, sy + 8, ob.w, ob.h);

      const sp = tiles[ob.tileIdx] || tiles[0];
      if (sp) {
        ctx.drawImage(sp.canvas, ob.x, sy, ob.w, ob.h);
      } else {
        ctx.fillStyle = '#334155';
        ctx.fillRect(ob.x, sy, ob.w, ob.h);
      }
    }
  }

  private renderForegroundFoliage(sp: ProcessedSprite): void {
    const ctx = this.ctx;
    const fh = 110;
    const fw = (fh * sp.width) / sp.height;
    const step = 640;
    const off = ((this.cameraX * 1.15) % step + step) % step;
    ctx.save();
    ctx.globalAlpha = 0.65;
    for (let x = -off; x < W + fw; x += step) {
      ctx.drawImage(sp.canvas, x, H - fh + 16, fw, fh);
    }
    ctx.restore();
  }

  private renderCapsulesAndPickups(): void {
    const ctx = this.ctx;
    const capSp = this.assets.itemsFx[0];
    const badgeSp = this.assets.itemsFx[1];

    for (const c of this.capsules) {
      const sx = c.x - this.cameraX;
      const sy = c.y - this.cameraY;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 42);
      g.addColorStop(0, 'rgba(239, 68, 68, 0.7)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (capSp) {
        const h = 58;
        const w = (h * capSp.width) / capSp.height;
        ctx.drawImage(capSp.canvas, sx - w * 0.5, sy - h * 0.5, w, h);
      }
    }

    for (const pk of this.pickups) {
      const sx = pk.x - this.cameraX;
      const sy = pk.y - this.cameraY + Math.sin(this.tick * 0.16) * 4;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 36);
      g.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (badgeSp) {
        const h = 48;
        const w = (h * badgeSp.width) / badgeSp.height;
        ctx.drawImage(badgeSp.canvas, sx - w * 0.5, sy - h * 0.5, w, h);
      }
      // Crisp weapon letter overlay
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = 4;
      ctx.font = '900 18px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(pk.weapon, sx, sy);
      ctx.fillText(pk.weapon, sx, sy);
      ctx.restore();
    }
  }

  private renderEnemies(enemySheet: ProcessedSprite[], topdown: boolean): void {
    const ctx = this.ctx;
    for (const e of this.enemies) {
      const sx = e.x - this.cameraX;
      const sy = e.y - this.cameraY;
      if (sx < -120 || sx > W + 120 || sy < -120 || sy > H + 120) continue;

      const idx = e.type === 'turret' ? 1 : e.type === 'heavy' ? 2 : 0;
      const sp = enemySheet[idx];
      if (!sp) continue;

      ctx.save();
      if (e.hitFlash > 0) ctx.filter = 'brightness(2.4)';

      if (topdown) {
        const drawH = e.type === 'heavy' ? 88 : 74;
        const drawW = (drawH * sp.width) / sp.height;
        ctx.drawImage(sp.canvas, sx - drawW * 0.5, sy - drawH * 0.5, drawW, drawH);
      } else {
        const drawH = e.type === 'turret' ? 76 : 96;
        const drawW = (drawH * sp.width) / sp.height;
        const nativeFacesRight = this.stageIndex === 0 && (idx === 0 || idx === 2);
        const flip = nativeFacesRight ? e.facingLeft : !e.facingLeft;

        ctx.translate(sx, sy);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, -2, drawW * 0.34, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(sp.canvas, -drawW * 0.5, -drawH, drawW, drawH);
      }
      ctx.restore();
    }
  }

  private renderBoss(bossSp: ProcessedSprite | undefined, topdown: boolean): void {
    const b = this.boss!;
    const ctx = this.ctx;
    const sx = b.x - this.cameraX;
    const sy = b.y - this.cameraY;

    ctx.save();
    if (b.hitFlash > 0) ctx.filter = 'brightness(2.2)';
    if (bossSp) {
      const drawH = topdown ? 210 : 195;
      const drawW = (drawH * bossSp.width) / bossSp.height;
      ctx.drawImage(bossSp.canvas, sx - drawW * 0.5, sy - drawH * 0.5, drawW, drawH);
    } else {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(sx - 90, sy - 60, 180, 120);
    }
    ctx.restore();
  }

  private renderPlayer(p: PlayerEntity, inp: PlayerInput, topdown: boolean): void {
    if (!p.active || p.lives <= 0) return;
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer / 4) % 2 === 0) return;

    const ctx = this.ctx;
    const sx = p.x - this.cameraX;
    const sy = p.y - this.cameraY;

    if (topdown) {
      const baseIdx = p.id === 1 ? 0 : 2;
      const frame = (inp.up || inp.down || inp.left || inp.right || inp.fire) ? Math.floor(this.tick / 7) % 2 : 0;
      const sp = this.assets.heroTopdown[baseIdx + frame];
      if (!sp) return;
      const drawH = 82;
      const drawW = (drawH * sp.width) / sp.height;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.topdownAngle);
      ctx.drawImage(sp.canvas, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
      return;
    }

    const sheet = p.id === 1 ? this.assets.heroP1 : this.assets.heroP2;
    if (sheet.length < 4) return;
    const moving = Math.abs(p.vx) > 0.2;
    const idx = !p.onGround ? 3 : p.crouching ? 2 : moving ? Math.floor(p.animTick / 7) % 2 : 0;
    const sp = sheet[idx];
    const drawH = p.crouching ? 80 : 102;
    const drawW = (drawH * sp.width) / sp.height;

    ctx.save();
    ctx.translate(sx, sy);
    if (p.onGround) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(0, -2, drawW * 0.34, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.facingLeft) ctx.scale(-1, 1);
    ctx.drawImage(sp.canvas, -drawW * 0.5, -drawH, drawW, drawH);
    ctx.restore();

    // Muzzle flash glow aligned to 8-direction Contra aiming
    if (inp.fire && (this.tick % 4) < 2) {
      let aim = p.facingLeft ? Math.PI : 0;
      if (inp.up && inp.right) aim = -Math.PI * 0.25;
      else if (inp.up && inp.left) aim = -Math.PI * 0.75;
      else if (inp.up) aim = -Math.PI * 0.5;
      else if (inp.down && inp.right) aim = Math.PI * 0.22;
      else if (inp.down && inp.left) aim = Math.PI * 0.78;
      const mx = sx + Math.cos(aim) * 46;
      const my = sy - (p.crouching ? 36 : 62) + Math.sin(aim) * 28;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(mx, my, 2, mx, my, 24);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.4, 'rgba(253, 224, 71, 0.9)');
      fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(mx, my, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderBullets(): void {
    const ctx = this.ctx;
    const orb = this.assets.itemsFx[3];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const b of this.bullets) {
      const sx = b.x - this.cameraX;
      const sy = b.y - this.cameraY;

      if (b.fromPlayer && b.weapon === 'L') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(sx - b.vx * 1.4, sy - b.vy * 1.4);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      } else if (b.fromPlayer && orb && (b.weapon === 'S' || b.weapon === 'F')) {
        ctx.drawImage(orb.canvas, sx - 14, sy - 14, 28, 28);
      } else {
        const r = b.fromPlayer ? 12 : 11;
        const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, b.fromPlayer ? 'rgba(251, 191, 36, 0.95)' : 'rgba(239, 68, 68, 0.95)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private renderExplosions(): void {
    const ctx = this.ctx;
    const fireball = this.assets.itemsFx[2];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const ex of this.explosions) {
      const sx = ex.x - this.cameraX;
      const sy = ex.y - this.cameraY;
      const prog = 1 - ex.life;
      const r = ex.radius * (0.4 + prog * 0.9);

      if (fireball) {
        ctx.globalAlpha = ex.life;
        ctx.drawImage(fireball.canvas, sx - r, sy - r, r * 2, r * 2);
      }
      ctx.globalAlpha = ex.life * 0.7;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3 * ex.life;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 1.1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      for (const sp of ex.sparks) {
        const px = sx + sp.dx * sp.speed * prog * 40;
        const py = sy + sp.dy * sp.speed * prog * 40 + prog * prog * 24;
        ctx.beginPath();
        ctx.arc(px, py, 2.5 * ex.life, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private renderEmbers(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.embers) {
      ctx.fillStyle = `hsla(${e.hue}, 95%, 62%, ${e.alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderBossBar(): void {
    const b = this.boss!;
    const ctx = this.ctx;
    const bw = 460;
    const bh = 14;
    const bx = (W - bw) * 0.5;
    const by = H - 38;
    const ratio = Math.max(0, b.hp / b.maxHp);

    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx - 6, by - 22, bw + 12, bh + 30, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fca5a5';
    ctx.font = '800 11px "Segoe UI", sans-serif';
    ctx.fillText(`BOSS · ${this.stage.bossName}`, bx, by - 8);

    ctx.fillStyle = '#1f2937';
    ctx.fillRect(bx, by, bw, bh);
    const barGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
    barGrad.addColorStop(0, '#ef4444');
    barGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = barGrad;
    ctx.fillRect(bx, by, bw * ratio, bh);
    ctx.restore();
  }

  private renderStageBanner(): void {
    const ctx = this.ctx;
    const alpha = Math.min(1, this.bannerTimer / 25);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(8, 13, 22, 0.82)';
    ctx.fillRect(0, H * 0.38, W, 112);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.38);
    ctx.lineTo(W, H * 0.38);
    ctx.moveTo(0, H * 0.38 + 112);
    ctx.lineTo(W, H * 0.38 + 112);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 32px "Segoe UI", Impact, sans-serif';
    ctx.fillText(this.stage.name, W * 0.5, H * 0.38 + 48);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 16px "Segoe UI", sans-serif';
    ctx.fillText(this.stage.subtitle, W * 0.5, H * 0.38 + 84);
    ctx.restore();
  }

  private renderCenterNotice(title: string, sub: string, color: string): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 10, 18, 0.82)';
    ctx.fillRect(0, H * 0.38, W, 126);
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = '900 42px "Segoe UI", Impact, sans-serif';
    ctx.fillText(title, W * 0.5, H * 0.38 + 56);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 16px "Segoe UI", sans-serif';
    ctx.fillText(sub, W * 0.5, H * 0.38 + 96);
    ctx.restore();
  }

  private renderTitleScreen(): void {
    const ctx = this.ctx;
    const bg = this.assets.titleBg || this.assets.stages[0].bg;
    if (bg) {
      const zoom = 1.04 + Math.sin(this.tick * 0.008) * 0.03;
      const dw = W * zoom;
      const dh = H * zoom;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(bg, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh);
    } else {
      ctx.fillStyle = '#090d14';
      ctx.fillRect(0, 0, W, H);
    }

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, 'rgba(6, 11, 20, 0.85)');
    grad.addColorStop(0.55, 'rgba(10, 16, 26, 0.45)');
    grad.addColorStop(1, 'rgba(5, 8, 14, 0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    this.renderEmbers();

    // Right dossier card alternating P1 / P2
    const showP2 = this.twoPlayerSelected || Math.floor(this.tick / 240) % 2 === 1;
    const portrait = showP2 ? this.assets.portraitP2 : this.assets.portraitP1;
    if (portrait) {
      const cw = 236;
      const ch = 286;
      const cx = W - cw - 54;
      const cy = H * 0.5 - ch * 0.5;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 19, 30, 0.88)';
      ctx.strokeStyle = showP2 ? 'rgba(239, 68, 68, 0.7)' : 'rgba(34, 211, 238, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 10);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx + 10, cy + 10, cw - 20, cw - 20, 6);
      ctx.clip();
      ctx.drawImage(portrait, cx + 10, cy + 10, cw - 20, cw - 20);
      ctx.restore();

      ctx.fillStyle = showP2 ? '#f87171' : '#38bdf8';
      ctx.font = '800 13px "Segoe UI", sans-serif';
      ctx.fillText(showP2 ? 'OPERATOR: LANCE BEAN (P2)' : 'OPERATOR: BILL RIZER (P1)', cx + 14, cy + cw + 14);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px monospace';
      ctx.fillText('ALL 8 STAGES · 2.5D NATIVE ENGINE', cx + 14, cy + cw + 34);
      ctx.restore();
    }

    // Left Metallic Title & Mode Selector
    ctx.save();
    const tx = 64;
    const ty = H * 0.3;
    ctx.fillStyle = '#f59e0b';
    ctx.font = '800 13px "Segoe UI", sans-serif';
    ctx.fillText('OPERATION RED FALCON · 2.5D REMASTERED EDITION', tx, ty - 38);

    const tg = ctx.createLinearGradient(tx, ty - 20, tx, ty + 70);
    tg.addColorStop(0, '#ffffff');
    tg.addColorStop(0.45, '#fde68a');
    tg.addColorStop(0.55, '#f59e0b');
    tg.addColorStop(1, '#b91c1c');
    ctx.shadowColor = 'rgba(239, 68, 68, 0.65)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = tg;
    ctx.font = '900 72px "Segoe UI", Impact, sans-serif';
    ctx.fillText('SUPER C', tx, ty + 34);

    ctx.shadowBlur = 10;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 26px "Segoe UI", sans-serif';
    ctx.fillText('超级魂斗罗 · 2.5D 高清重制版', tx, ty + 80);
    ctx.shadowBlur = 0;

    // 1P / 2P selector
    ctx.font = '800 18px "Segoe UI", sans-serif';
    ctx.fillStyle = !this.twoPlayerSelected ? '#22d3ee' : '#64748b';
    ctx.fillText(`${!this.twoPlayerSelected ? '▶ ' : '   '}1 PLAYER (单人任务)`, tx, ty + 142);
    ctx.fillStyle = this.twoPlayerSelected ? '#f87171' : '#64748b';
    ctx.fillText(`${this.twoPlayerSelected ? '▶ ' : '   '}2 PLAYERS CO-OP (双人同屏)`, tx, ty + 174);

    const pulse = 0.6 + Math.sin(this.tick * 0.1) * 0.4;
    ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
    ctx.font = '800 16px "Segoe UI", sans-serif';
    ctx.fillText('按 SHIFT 切换人数 · 按 ENTER 立即开战', tx, ty + 224);
    ctx.restore();
  }

  private renderEndingScreen(): void {
    const ctx = this.ctx;
    const bg = this.assets.endingBg || this.assets.titleBg;
    if (bg) {
      const zoom = 1.04 + Math.sin(this.tick * 0.006) * 0.03;
      const dw = W * zoom;
      const dh = H * zoom;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(bg, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh);
    }
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(10, 16, 26, 0.28)');
    grad.addColorStop(0.65, 'rgba(12, 14, 18, 0.2)');
    grad.addColorStop(1, 'rgba(5, 8, 14, 0.9)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    this.renderEmbers();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 14px "Segoe UI", sans-serif';
    ctx.fillText('OPERATION RED FALCON · TERMINATED', W * 0.5, H - 150);
    ctx.shadowColor = 'rgba(245, 158, 11, 0.65)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 46px "Segoe UI", Impact, sans-serif';
    ctx.fillText('MISSION ACCOMPLISHED', W * 0.5, H - 96);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillText(`全 8 关通关达成 · FINAL SCORE ${this.score} · 按 ENTER 再玩一次`, W * 0.5, H - 52);
    ctx.restore();
  }
}
