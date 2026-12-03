import fs from 'node:fs';
import jsnes from 'jsnes';
const { NES, Controller } = jsnes;

const buf = fs.readFileSync(new URL('../public/roms/superc.nes', import.meta.url));
let binary = '';
for (let i = 0; i < buf.length; i++) binary += String.fromCharCode(buf[i]);

function bootToStage1() {
  const nes = new NES({ onFrame: () => {}, onAudioSample: () => {} });
  nes.loadROM(binary);
  for (let i = 0; i < 90; i++) nes.frame();
  nes.buttonDown(1, Controller.BUTTON_START);
  for (let i = 0; i < 10; i++) nes.frame();
  nes.buttonUp(1, Controller.BUTTON_START);
  for (let i = 0; i < 360; i++) nes.frame();
  return nes;
}

function snap(nes) {
  return Uint8Array.from(nes.cpu.mem.slice(0, 0x800));
}

function diffRange(a, b, pred, limit = 25) {
  const out = [];
  for (let i = 0; i < 0x800; i++) {
    if (i >= 0x100 && i < 0x300) continue; // skip stack & OAM mirror
    if (pred(a[i], b[i], i)) {
      out.push(`0x${i.toString(16).padStart(4, '0')}: ${a[i]}->${b[i]}`);
      if (out.length >= limit) break;
    }
  }
  return out;
}

// 1. Probe P1 X & Facing (Right vs Left)
{
  const nes = bootToStage1();
  const s0 = snap(nes);
  nes.buttonDown(1, Controller.BUTTON_RIGHT);
  for (let i = 0; i < 20; i++) nes.frame();
  const sRight = snap(nes);
  nes.buttonUp(1, Controller.BUTTON_RIGHT);
  for (let i = 0; i < 5; i++) nes.frame();

  nes.buttonDown(1, Controller.BUTTON_LEFT);
  for (let i = 0; i < 20; i++) nes.frame();
  const sLeft = snap(nes);
  nes.buttonUp(1, Controller.BUTTON_LEFT);

  console.log('=== P1 X candidates (increased on RIGHT, decreased on LEFT) ===');
  for (let i = 0; i < 0x800; i++) {
    if (i >= 0x100 && i < 0x300) continue;
    if (sRight[i] > s0[i] + 5 && sRight[i] < s0[i] + 50 && sLeft[i] < sRight[i] - 5 && sLeft[i] > sRight[i] - 50) {
      console.log(`  0x${i.toString(16).padStart(4, '0')}: idle=${s0[i]} right=${sRight[i]} left=${sLeft[i]}`);
    }
  }

  console.log('=== P1 Facing candidates (0/1 or 0/0x40 flip between RIGHT and LEFT) ===');
  for (let i = 0; i < 0x200; i++) {
    if (i >= 0x100) continue;
    if (sRight[i] !== sLeft[i] && sRight[i] === s0[i] && (sLeft[i] === 1 || sLeft[i] === 0x40 || sLeft[i] === 0x80 || sRight[i] === 1 || sRight[i] === 0x40)) {
      console.log(`  0x${i.toString(16).padStart(4, '0')}: idle=${s0[i]} right=${sRight[i]} left=${sLeft[i]}`);
    }
  }
}

// 2. Probe P1 Y & Jump state
{
  const nes = bootToStage1();
  const sIdle = snap(nes);
  nes.buttonDown(1, Controller.BUTTON_A);
  for (let i = 0; i < 12; i++) nes.frame();
  const sJump = snap(nes);
  nes.buttonUp(1, Controller.BUTTON_A);
  for (let i = 0; i < 45; i++) nes.frame();
  const sLand = snap(nes);

  console.log('=== P1 Y candidates (decreased on JUMP, returned on LAND) ===');
  for (let i = 0; i < 0x800; i++) {
    if (i >= 0x100 && i < 0x300) continue;
    if (sJump[i] < sIdle[i] - 10 && sJump[i] > 40 && Math.abs(sLand[i] - sIdle[i]) <= 2) {
      console.log(`  0x${i.toString(16).padStart(4, '0')}: idle=${sIdle[i]} jump=${sJump[i]} land=${sLand[i]}`);
    }
  }

  console.log('=== P1 Jump Flag candidates (0 on idle/land, non-zero in jump) ===');
  for (let i = 0; i < 0x100; i++) {
    if (sIdle[i] === 0 && sLand[i] === 0 && sJump[i] > 0 && sJump[i] < 16) {
      console.log(`  0x${i.toString(16).padStart(4, '0')}: idle=${sIdle[i]} jump=${sJump[i]} land=${sLand[i]}`);
    }
  }
}

// 3. Probe P1 Aim / Crouch (Idle vs UP vs UP+RIGHT vs DOWN)
{
  const nes = bootToStage1();
  const sIdle = snap(nes);

  nes.buttonDown(1, Controller.BUTTON_UP);
  for (let i = 0; i < 6; i++) nes.frame();
  const sUp = snap(nes);

  nes.buttonDown(1, Controller.BUTTON_RIGHT);
  for (let i = 0; i < 6; i++) nes.frame();
  const sUpRight = snap(nes);
  nes.buttonUp(1, Controller.BUTTON_UP);
  nes.buttonUp(1, Controller.BUTTON_RIGHT);
  for (let i = 0; i < 6; i++) nes.frame();

  nes.buttonDown(1, Controller.BUTTON_DOWN);
  for (let i = 0; i < 6; i++) nes.frame();
  const sDown = snap(nes);
  nes.buttonUp(1, Controller.BUTTON_DOWN);

  console.log('=== P1 Aim / Crouch candidates ===');
  for (let i = 0; i < 0x100; i++) {
    if (sIdle[i] !== sUp[i] && sIdle[i] !== sDown[i] && sUp[i] < 20 && sDown[i] < 20) {
      console.log(`  0x${i.toString(16).padStart(4, '0')}: idle=${sIdle[i]} up=${sUp[i]} upRight=${sUpRight[i]} down=${sDown[i]}`);
    }
  }
}

// 4. Inspect $0500-$07FF active enemy / bullet slots after walking forward into combat
{
  const nes = bootToStage1();
  nes.buttonDown(1, Controller.BUTTON_RIGHT);
  for (let i = 0; i < 120; i++) {
    if (i === 110) nes.buttonDown(1, Controller.BUTTON_B);
    if (i === 114) nes.buttonUp(1, Controller.BUTTON_B);
    nes.frame();
  }
  nes.buttonUp(1, Controller.BUTTON_RIGHT);

  console.log('=== Active P1 OAM sprites vs RAM ===');
  const oam = [];
  for (let i = 0; i < 64; i++) {
    const y = nes.ppu.spriteMem[i * 4];
    const t = nes.ppu.spriteMem[i * 4 + 1];
    const a = nes.ppu.spriteMem[i * 4 + 2];
    const x = nes.ppu.spriteMem[i * 4 + 3];
    if (y > 4 && y < 236) oam.push({ i, x, y, t: t.toString(16), p: a & 3, fh: (a & 0x40) ? 1 : 0 });
  }
  console.log('OAM count:', oam.length, 'first 8:', oam.slice(0, 8));
}
