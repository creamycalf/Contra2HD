import fs from 'node:fs';
import jsnes from 'jsnes';
const { NES, Controller } = jsnes;

const romPath = new URL('../public/roms/superc.nes', import.meta.url);
const buf = fs.readFileSync(romPath);
let binary = '';
for (let i = 0; i < buf.length; i++) binary += String.fromCharCode(buf[i]);

let nonZeroPixels = 0;
const nes = new NES({
  onFrame: (fb) => {
    let nz = 0;
    for (let i = 0; i < fb.length; i++) {
      if ((fb[i] & 0xffffff) !== 0) nz++;
    }
    nonZeroPixels = nz;
  },
  onAudioSample: () => {},
});

nes.loadROM(binary);

// Boot title screen
for (let i = 0; i < 90; i++) nes.frame();
console.log('Title frame non-zero pixels:', nonZeroPixels);

// Press START to enter Stage 1
nes.buttonDown(1, Controller.BUTTON_START);
for (let i = 0; i < 10; i++) nes.frame();
nes.buttonUp(1, Controller.BUTTON_START);

for (let i = 0; i < 360; i++) nes.frame();

// Hold RIGHT + shoot for 90 frames to verify scrolling & combat
nes.buttonDown(1, Controller.BUTTON_RIGHT);
for (let i = 0; i < 90; i++) {
  if (i % 10 === 0) nes.buttonDown(1, Controller.BUTTON_B);
  if (i % 10 === 5) nes.buttonUp(1, Controller.BUTTON_B);
  nes.frame();
}
nes.buttonUp(1, Controller.BUTTON_RIGHT);
nes.buttonUp(1, Controller.BUTTON_B);

let activeSprites = 0;
for (let i = 0; i < 64; i++) {
  const y = nes.ppu.spriteMem[i * 4];
  if (y > 4 && y < 236) activeSprites++;
}

console.log('Gameplay frame non-zero pixels:', nonZeroPixels);
console.log('Active OAM sprites:', activeSprites);
console.log('RAM[$0053] (P1 lives):', nes.cpu.mem[0x0053]);
console.log('RAM[$0048] (stage):', nes.cpu.mem[0x0048]);
console.log('PPU scrollX/scrollY:', ((nes.ppu.regHT || 0) << 3) | (nes.ppu.regFH || 0), ((nes.ppu.regVT || 0) << 3) | (nes.ppu.regFV || 0));
