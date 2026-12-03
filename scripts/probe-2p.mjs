import fs from 'node:fs';
import jsnes from 'jsnes';
const { NES, Controller } = jsnes;

const b = fs.readFileSync(new URL('../public/roms/superc.nes', import.meta.url));
let s = '';
for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);

const n = new NES({ onFrame: () => {}, onAudioSample: () => {} });
n.loadROM(s);
for (let i = 0; i < 90; i++) n.frame();

// Press SELECT to pick 2P mode on title screen, then START
n.buttonDown(1, Controller.BUTTON_SELECT);
for (let i = 0; i < 8; i++) n.frame();
n.buttonUp(1, Controller.BUTTON_SELECT);
for (let i = 0; i < 15; i++) n.frame();
n.buttonDown(1, Controller.BUTTON_START);
for (let i = 0; i < 10; i++) n.frame();
n.buttonUp(1, Controller.BUTTON_START);
for (let i = 0; i < 360; i++) n.frame();

const s0 = [...n.cpu.mem.slice(0, 0x100)];
n.buttonDown(2, Controller.BUTTON_RIGHT);
for (let i = 0; i < 15; i++) n.frame();
const sR = [...n.cpu.mem.slice(0, 0x100)];
n.buttonUp(2, Controller.BUTTON_RIGHT);

n.buttonDown(2, Controller.BUTTON_LEFT);
for (let i = 0; i < 15; i++) n.frame();
const sL = [...n.cpu.mem.slice(0, 0x100)];
n.buttonUp(2, Controller.BUTTON_LEFT);

console.log('P1/P2 lives 0x53/0x54:', s0[0x53], s0[0x54]);
console.log('P1/P2 input 0xF7/0xF8 right:', sR[0xf7], sR[0xf8], 'left:', sL[0xf7], sL[0xf8]);
console.log('P1/P2 facing 0xAF/0xB0 right:', sR[0xaf], sR[0xb0], 'left:', sL[0xaf], sL[0xb0]);

const byPal = [0, 0, 0, 0];
for (let i = 0; i < 64; i++) {
  const y = n.ppu.spriteMem[i * 4];
  const a = n.ppu.spriteMem[i * 4 + 2];
  if (y > 4 && y < 236) byPal[a & 3]++;
}
console.log('2P active OAM by palette:', byPal);
for (let i = 0; i < 0x100; i++) {
  if (sR[i] !== sL[i] && (sR[i] === 1 || sL[i] === 2 || sL[i] === 64 || sR[i] === 64)) {
    console.log('P2 diff 0x' + i.toString(16).padStart(2, '0'), 'idle=' + s0[i], 'R=' + sR[i], 'L=' + sL[i]);
  }
}
