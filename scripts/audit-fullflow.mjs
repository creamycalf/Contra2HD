import fs from 'node:fs';
import jsnes from 'jsnes';
const { NES, Controller } = jsnes;

const b = fs.readFileSync(new URL('../public/roms/superc.nes', import.meta.url));
let romStr = '';
for (let i = 0; i < b.length; i++) romStr += String.fromCharCode(b[i]);

function makeNes() {
  const nes = new NES({ onFrame: () => {}, onAudioSample: () => {} });
  nes.loadROM(romStr);
  return nes;
}

// 1. Audit 1P boot -> Title -> Stage 1 gameplay
console.log('=== AUDIT 1: 1P Title -> Stage 1 ===');
const n1 = makeNes();
for (let i = 0; i < 90; i++) n1.frame();
console.log('Title $48/$49/$4A/$50/$52/$53/$54/$B8/$AA:',
  [0x48, 0x49, 0x4a, 0x50, 0x52, 0x53, 0x54, 0xb8, 0xaa].map(a => `${a.toString(16)}=${n1.cpu.mem[a]}`).join(' '));

n1.buttonDown(1, Controller.BUTTON_START);
for (let i = 0; i < 10; i++) n1.frame();
n1.buttonUp(1, Controller.BUTTON_START);

// Sample at frame 120 (stage intro), 300 (drop), 480 (running & fighting)
for (const target of [120, 300, 480]) {
  for (let i = 0; i < 150; i++) {
    if (target === 480) {
      n1.buttonDown(1, Controller.BUTTON_RIGHT);
      if (i % 12 === 0) n1.buttonDown(1, Controller.BUTTON_B);
      if (i % 12 === 6) n1.buttonUp(1, Controller.BUTTON_B);
    }
    n1.frame();
  }
  n1.buttonUp(1, Controller.BUTTON_RIGHT);
  n1.buttonUp(1, Controller.BUTTON_B);
  let active = 0;
  const palCounts = [0, 0, 0, 0];
  for (let i = 0; i < 64; i++) {
    const y = n1.ppu.spriteMem[i * 4];
    const a = n1.ppu.spriteMem[i * 4 + 2];
    if (y > 4 && y < 236) { active++; palCounts[a & 3]++; }
  }
  console.log(`After +${target}f | OAM=${active} pals=${JSON.stringify(palCounts)} | ` +
    [0x30, 0x31, 0x32, 0x33, 0x48, 0x50, 0x52, 0x53, 0x54, 0x79, 0xaf, 0xb8, 0xaa].map(a => `${a.toString(16)}=${n1.cpu.mem[a]}`).join(' '));
}

// 2. Audit 2P mode selection (press SELECT on title screen then START)
console.log('\n=== AUDIT 2: 2P Mode Selection ===');
const n2 = makeNes();
for (let i = 0; i < 150; i++) n2.frame(); // wait for title menu cursor to appear
n2.buttonDown(1, Controller.BUTTON_SELECT);
for (let i = 0; i < 8; i++) n2.frame();
n2.buttonUp(1, Controller.BUTTON_SELECT);
for (let i = 0; i < 15; i++) n2.frame();
n2.buttonDown(1, Controller.BUTTON_START);
for (let i = 0; i < 10; i++) n2.frame();
n2.buttonUp(1, Controller.BUTTON_START);
for (let i = 0; i < 420; i++) n2.frame();

const diffs1v2 = [];
for (let i = 0; i < 0x100; i++) {
  if (n1.cpu.mem[i] !== n2.cpu.mem[i] && n2.cpu.mem[i] < 20 && n1.cpu.mem[i] < 20) {
    diffs1v2.push(`0x${i.toString(16).padStart(2, '0')}:1P=${n1.cpu.mem[i]}/2P=${n2.cpu.mem[i]}`);
  }
}
console.log('1P vs 2P small zero-page diffs:', diffs1v2.slice(0, 20).join(', '));
console.log('2P $53/$54/$32/$33/$48:', [0x53, 0x54, 0x32, 0x33, 0x48].map(a => `${a.toString(16)}=${n2.cpu.mem[a]}`).join(' '));
