/**
 * High-resolution 2.5D shaded tactical character, enemy, turret, and boss renderer.
 * Renders at native 1024x720 HD resolution (zero 8-bit NES pixels) with PBR-like
 * metallic gradients, rim lighting, articulated limbs, and dynamic muzzle/rotor VFX.
 * Automatically yields to AI pre-rendered sprite sheets whenever PNGs are present.
 */

export function drawHero25D(
  ctx: CanvasRenderingContext2D,
  footX: number,
  footY: number,
  height: number,
  facingLeft: boolean,
  tick: number,
  isCrouching: boolean,
  isJumping: boolean,
  isMoving: boolean,
  aimAngle = 0,
  isFiring = false,
): void {
  const h = Math.max(68, height * 1.15);
  const s = h / 88; // normalized scale (~1.0 at standard 88px HD height)

  ctx.save();
  ctx.translate(footX, footY);

  // Grounded contact shadow
  if (!isJumping) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, -2 * s, 22 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (facingLeft) {
    ctx.scale(-1, 1);
  }

  if (isJumping) {
    // Tucked tactical combat somersault
    ctx.translate(0, -36 * s);
    ctx.rotate((tick * 0.32) % (Math.PI * 2));
    // Blue tactical pants tuck
    const bodyGrad = ctx.createRadialGradient(-4 * s, -4 * s, 2 * s, 0, 0, 22 * s);
    bodyGrad.addColorStop(0, '#3b82f6');
    bodyGrad.addColorStop(0.55, '#1e3a8a');
    bodyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 18 * s, 0, Math.PI * 2);
    ctx.fill();

    // Rim light + red headband streak
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5 * s;
    ctx.stroke();

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.arc(0, 0, 15 * s, -0.8, 0.9);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (isCrouching) {
    // Prone / tactical low crouch stance
    // Boots & legs
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-34 * s, -14 * s, 24 * s, 11 * s);
    // Blue tactical pants
    const legGrad = ctx.createLinearGradient(-30 * s, -16 * s, 0, -4 * s);
    legGrad.addColorStop(0, '#2563eb');
    legGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = legGrad;
    ctx.beginPath();
    ctx.roundRect(-24 * s, -18 * s, 26 * s, 14 * s, 5 * s);
    ctx.fill();

    // Muscular torso & vest
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.roundRect(-6 * s, -24 * s, 22 * s, 16 * s, 5 * s);
    ctx.fill();

    // Head + red headband
    drawCommandoHead(ctx, 16 * s, -22 * s, s, tick);

    // Assault rifle extended forward
    drawAssaultRifle(ctx, 10 * s, -17 * s, s, 0, isFiring, tick);
    ctx.restore();
    return;
  }

  // Standing / Running articulated 2.5D commando
  const stride = isMoving ? Math.sin(tick * 0.38) : 0;
  const bob = isMoving ? Math.abs(Math.cos(tick * 0.38)) * 3 * s : Math.sin(tick * 0.08) * 1 * s;

  ctx.translate(0, -bob);

  // Back leg
  drawLeg(ctx, -4 * s - stride * 11 * s, -34 * s, -10 * s - stride * 14 * s, 0, s, '#172554', '#0f172a');
  // Front leg
  drawLeg(ctx, 4 * s + stride * 11 * s, -34 * s, 10 * s + stride * 14 * s, 0, s, '#2563eb', '#1e3a8a');

  // Torso (dark blue tactical vest over muscular chest)
  const vestGrad = ctx.createLinearGradient(-12 * s, -64 * s, 12 * s, -32 * s);
  vestGrad.addColorStop(0, '#334155');
  vestGrad.addColorStop(0.5, '#1e293b');
  vestGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = vestGrad;
  ctx.beginPath();
  ctx.roundRect(-12 * s, -64 * s, 24 * s, 32 * s, 6 * s);
  ctx.fill();

  // Cyan tactical rim highlight on back edge
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.6 * s;
  ctx.stroke();

  // Diagonal brass ammo bandolier
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(-10 * s, -61 * s);
  ctx.lineTo(10 * s, -35 * s);
  ctx.stroke();

  // Head + flowing red headband
  drawCommandoHead(ctx, 1 * s, -74 * s, s, tick);

  // Compute local aim angle in flipped coordinate space (0 = forward, -PI/2 = straight up, +PI/4 = down-forward)
  let localAim = aimAngle;
  if (facingLeft) {
    localAim = Math.PI - aimAngle;
    while (localAim > Math.PI) localAim -= Math.PI * 2;
    while (localAim < -Math.PI) localAim += Math.PI * 2;
    localAim = -localAim;
  }
  const clampedAim = Math.max(-Math.PI * 0.52, Math.min(Math.PI * 0.28, localAim));

  // Articulated muscular arm + heavy 2.5D assault rifle rotated to exact 8-way Contra aim angle
  ctx.save();
  ctx.translate(2 * s, -54 * s);
  ctx.rotate(clampedAim);

  const skinGrad = ctx.createLinearGradient(-2 * s, -4 * s, 18 * s, 6 * s);
  skinGrad.addColorStop(0, '#f1b894');
  skinGrad.addColorStop(0.6, '#c8825b');
  skinGrad.addColorStop(1, '#7c472c');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.roundRect(-3 * s, -4 * s, 20 * s, 9 * s, 4 * s);
  ctx.fill();

  drawAssaultRifle(ctx, 2 * s, 1 * s, s, 0, isFiring, tick);
  ctx.restore();

  ctx.restore();
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  s: number,
  topColor: string,
  botColor: string,
): void {
  const grad = ctx.createLinearGradient(hipX, hipY, footX, footY);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, botColor);
  ctx.strokeStyle = grad;
  ctx.lineWidth = 11 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo((hipX + footX) * 0.5 + 3 * s, (hipY + footY) * 0.5);
  ctx.lineTo(footX, footY - 5 * s);
  ctx.stroke();

  // Combat boot
  ctx.fillStyle = '#090d14';
  ctx.beginPath();
  ctx.roundRect(footX - 6 * s, footY - 9 * s, 16 * s, 9 * s, 3 * s);
  ctx.fill();
}

function drawCommandoHead(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, tick: number): void {
  // Flowing red headband tails behind head
  const wave = Math.sin(tick * 0.25) * 3 * s;
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3.5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y - 3 * s);
  ctx.quadraticCurveTo(x - 18 * s, y - 5 * s + wave, x - 25 * s, y + 2 * s + wave);
  ctx.stroke();

  // Head shape
  const faceGrad = ctx.createRadialGradient(x + 3 * s, y - 2 * s, 2 * s, x, y, 11 * s);
  faceGrad.addColorStop(0, '#f3be9a');
  faceGrad.addColorStop(0.7, '#b9744f');
  faceGrad.addColorStop(1, '#6d3b22');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.arc(x, y, 10 * s, 0, Math.PI * 2);
  ctx.fill();

  // Dark hair
  ctx.fillStyle = '#291a12';
  ctx.beginPath();
  ctx.arc(x - 1 * s, y - 4 * s, 9.5 * s, Math.PI, Math.PI * 2.05);
  ctx.fill();

  // Red headband wrap
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x - 10 * s, y - 6 * s, 20 * s, 4 * s);
}

function drawAssaultRifle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  _angle = 0,
  isFiring = false,
  tick = 0,
): void {
  const recoil = isFiring && (tick & 2) === 0 ? -3 * s : 0;
  const rx = x + recoil;

  // Metallic gun body
  const gunGrad = ctx.createLinearGradient(rx, y - 4 * s, rx, y + 6 * s);
  gunGrad.addColorStop(0, '#94a3b8');
  gunGrad.addColorStop(0.45, '#334155');
  gunGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = gunGrad;
  ctx.beginPath();
  ctx.roundRect(rx - 6 * s, y - 4 * s, 32 * s, 8 * s, 2 * s);
  ctx.fill();

  // Barrel & muzzle brake
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(rx + 26 * s, y - 2.5 * s, 12 * s, 3.5 * s);
  // Magazine
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(rx + 8 * s, y + 3 * s, 5 * s, 9 * s);

  // Dynamic 2.5D directional muzzle flash cone when firing
  if (isFiring && (tick % 4) < 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const mx = rx + 40 * s;
    const my = y - 1 * s;
    const flashGrad = ctx.createRadialGradient(mx, my, 1, mx + 8 * s, my, 24 * s);
    flashGrad.addColorStop(0, '#ffffff');
    flashGrad.addColorStop(0.35, 'rgba(253, 224, 71, 0.92)');
    flashGrad.addColorStop(0.7, 'rgba(249, 115, 22, 0.55)');
    flashGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = flashGrad;
    ctx.beginPath();
    ctx.ellipse(mx + 10 * s, my, 22 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawEnemy25D(
  ctx: CanvasRenderingContext2D,
  footX: number,
  footY: number,
  width: number,
  height: number,
  palette: number,
  facingRight: boolean,
  tick: number,
): void {
  // Detect armored turret / bunker vs infantry trooper by aspect ratio
  const isTurret = width > height * 1.15 || (height < 58 && width > 42);
  if (isTurret) {
    drawTurret25D(ctx, footX, footY - height * 0.5, Math.max(width, height) * 0.58, facingRight, tick);
    return;
  }

  const h = Math.max(64, height * 1.1);
  const s = h / 84;

  ctx.save();
  ctx.translate(footX, footY);

  // Contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(0, -2 * s, 20 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  const stride = Math.sin(tick * 0.34 + footX * 0.05);
  const armorLight = palette === 1 ? '#ef4444' : palette === 2 ? '#22c55e' : '#f97316';
  const armorDark = palette === 1 ? '#7f1d1d' : palette === 2 ? '#14532d' : '#7c2d12';

  // Armored legs
  drawLeg(ctx, -4 * s - stride * 9 * s, -32 * s, -8 * s - stride * 12 * s, 0, s, '#334155', '#0f172a');
  drawLeg(ctx, 4 * s + stride * 9 * s, -32 * s, 8 * s + stride * 12 * s, 0, s, armorLight, armorDark);

  // Red Falcon armored chestplate
  const chestGrad = ctx.createLinearGradient(-11 * s, -62 * s, 11 * s, -30 * s);
  chestGrad.addColorStop(0, armorLight);
  chestGrad.addColorStop(0.6, armorDark);
  chestGrad.addColorStop(1, '#111827');
  ctx.fillStyle = chestGrad;
  ctx.beginPath();
  ctx.roundRect(-11 * s, -62 * s, 22 * s, 32 * s, 5 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 180, 120, 0.4)';
  ctx.lineWidth = 1.4 * s;
  ctx.stroke();

  // Tactical helmet + glowing red visor
  const helmGrad = ctx.createRadialGradient(2 * s, -74 * s, 2 * s, 0, -72 * s, 11 * s);
  helmGrad.addColorStop(0, '#64748b');
  helmGrad.addColorStop(0.6, '#1e293b');
  helmGrad.addColorStop(1, '#090d14');
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.arc(0, -72 * s, 10 * s, 0, Math.PI * 2);
  ctx.fill();

  // Glowing visor slit
  ctx.fillStyle = '#ff3b3b';
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 8;
  ctx.fillRect(3 * s, -74 * s, 8 * s, 3.2 * s);
  ctx.shadowBlur = 0;

  // Rifle
  drawAssaultRifle(ctx, 4 * s, -51 * s, s * 0.92);

  ctx.restore();
}

export function drawTurret25D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  facingRight: boolean,
  tick: number,
): void {
  const r = Math.max(24, radius);
  ctx.save();
  ctx.translate(cx, cy);

  // Heavy metallic bunker base
  const baseGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
  baseGrad.addColorStop(0, '#94a3b8');
  baseGrad.addColorStop(0.5, '#334155');
  baseGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Twin gun barrels
  const dir = facingRight ? 1 : -1;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(dir > 0 ? 0 : -r * 1.25, -7, r * 1.25, 5);
  ctx.fillRect(dir > 0 ? 0 : -r * 1.25, 2, r * 1.25, 5);

  // Pulsing red targeting optic
  const pulse = 0.7 + Math.sin(tick * 0.18) * 0.3;
  ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(dir * r * 0.28, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.restore();
}

export function drawBossGunship25D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  height: number,
  tick: number,
): void {
  const w = Math.max(180, width * 1.15);
  const h = Math.max(110, height * 1.1);

  ctx.save();
  ctx.translate(cx, cy + Math.sin(tick * 0.09) * 4);

  // Spinning rotor motion blur
  const rotorW = w * 1.25 * (0.85 + Math.sin(tick * 0.9) * 0.15);
  const rotorGrad = ctx.createLinearGradient(-rotorW * 0.5, -h * 0.55, rotorW * 0.5, -h * 0.55);
  rotorGrad.addColorStop(0, 'rgba(148, 163, 184, 0)');
  rotorGrad.addColorStop(0.5, 'rgba(226, 232, 240, 0.75)');
  rotorGrad.addColorStop(1, 'rgba(148, 163, 184, 0)');
  ctx.fillStyle = rotorGrad;
  ctx.fillRect(-rotorW * 0.5, -h * 0.56, rotorW, 6);

  // Armored metallic gunship hull
  const hullGrad = ctx.createLinearGradient(0, -h * 0.45, 0, h * 0.45);
  hullGrad.addColorStop(0, '#64748b');
  hullGrad.addColorStop(0.45, '#1e293b');
  hullGrad.addColorStop(1, '#090d14');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.48, h * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Glowing crimson armored cockpit canopy
  const cockpitGrad = ctx.createLinearGradient(-w * 0.42, -h * 0.15, -w * 0.1, h * 0.1);
  cockpitGrad.addColorStop(0, '#fca5a5');
  cockpitGrad.addColorStop(0.4, '#dc2626');
  cockpitGrad.addColorStop(1, '#450a0a');
  ctx.fillStyle = cockpitGrad;
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.ellipse(-w * 0.22, -h * 0.04, w * 0.18, h * 0.16, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Belly heavy gatling cannon & rocket pod
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-w * 0.46, h * 0.18, w * 0.28, 12);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-w * 0.48, h * 0.2, 8, 8);

  ctx.restore();
}
