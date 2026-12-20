import './style.css';
import { NesCore, type NesButtonName } from './emu/NesCore';
import { NATIVE_ROM_SHA256 } from './emu/NativeSceneReader';
import { NativeMenuDriver } from './emu/NativeMenuDriver';
import { TrialAssist } from './emu/TrialAssist';
import { NativeHdRenderer, type RenderMode } from './render/NativeHdRenderer';
import { nativeRenderResolution } from './render/NativeRenderResolution';
import { Stage1PolishLayer } from './render/Stage1PolishLayer';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>('game-canvas');
const overlay = $('start-overlay');
const btnStage1 = $<HTMLButtonElement>('btn-start-stage1');
const btnStage4 = $<HTMLButtonElement>('btn-start-stage4');
const stageSelect = $<HTMLSelectElement>('stage-picker');
const statusEl = $('asset-status');
const btnPause = $<HTMLButtonElement>('btn-pause');
const btnAudio = $<HTMLButtonElement>('btn-audio');
const btnReset = $<HTMLButtonElement>('btn-reset');
const btnCompare = $<HTMLButtonElement>('btn-ab-compare');
const btnActorPop = $<HTMLButtonElement>('btn-actor-pop');
const btnAtmo = $<HTMLButtonElement>('btn-atmo');
const btnGray = $<HTMLButtonElement>('btn-grayscale');
const sliderDim = $<HTMLInputElement>('slider-bg-dim');
const dimVal = $('bg-dim-val');
const viewport = document.querySelector<HTMLElement>('.viewport-frame')!;

const nativeCanvas = document.createElement('canvas');
nativeCanvas.width = 1024;
nativeCanvas.height = 960;

const nes = new NesCore();
const renderer = new NativeHdRenderer(nativeCanvas, nes);
const polish = new Stage1PolishLayer();

const displayAspect = 16 / 9;
let ready = false;
let running = false;
let paused = false;
let booting = false;
let currentStage = 1;
let players: 1 | 2 = 1;
let frame = 0;
let acc = 0;
let last = 0;
let rom: ArrayBuffer;
let verified = false;

function fitViewport(): void {
  const parent = viewport.parentElement!;
  const bounds = parent.getBoundingClientRect();
  const availableW = Math.max(1, bounds.width - 32);
  const availableH = Math.max(1, bounds.height - 24);
  const width = Math.min(availableW, availableH * displayAspect);
  viewport.style.width = `${width}px`;
  viewport.style.height = `${width / displayAspect}px`;
  viewport.style.aspectRatio = String(displayAspect);
}

function present(): void {
  const bounds = canvas.getBoundingClientRect();
  const density = Math.min(2, window.devicePixelRatio || 1);
  const height = Math.max(480, Math.round(bounds.height * density));
  const width = Math.round(height * displayAspect);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const size = nativeRenderResolution((height * 256) / 240, height, 1);
  if (nativeCanvas.width !== size.width || nativeCanvas.height !== size.height) {
    nativeCanvas.width = size.width;
    nativeCanvas.height = size.height;
  }

  const active = nes.nativeScene.scene;
  const inGameplay = !!active && active.gameRoutine === 4 && [3, 4].includes(active.levelRoutine);
  const stageNum = (active?.stage ?? 0) + 1;
  const p = renderer.previewForStage(stageNum);
  const overlayOnly = renderer.artPreviewEnabled && renderer.mode === 'hd' && inGameplay && active.stage !== 4;

  // 1. Render transparent actors/HUD/Boss overlay onto nativeCanvas
  renderer.render(overlayOnly);

  const c = canvas.getContext('2d')!;
  c.fillStyle = '#07141c';
  c.fillRect(0, 0, width, height);

  // 2. Render seamless 16:9 audit23 world master for Stage 1 & Stage 4 (or Codex fallback when A/B toggled OFF)
  if (renderer.mode !== 'classic' && p?.enabled && p.ready && active?.gameRoutine === 4) {
    const usedAudit23 = inGameplay && polish.renderSeamlessWorld(c, nes, stageNum, width, height);
    if (!usedAudit23) {
      p.renderWideBackdrop(c, nes, width, height);
    }
    if (inGameplay) {
      polish.syncClock(nes.nativeScene.atmosphereFrame);
      polish.applyBackdropGrade(c, width, height, stageNum);
      polish.renderAtmosphere(c, width, height, nes.nativeScene.atmosphereFrame, stageNum);
    }
  }

  // 3. Composite clean actors on top (ZERO black edges / ZERO shadow halo!)
  const centralWidth = (height * 240) / 224;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  if (inGameplay) {
    const sx = (nativeCanvas.width * 8) / 256;
    const sy = (nativeCanvas.height * 8) / 240;
    const sw = (nativeCanvas.width * 240) / 256;
    const sh = (nativeCanvas.height * 224) / 240;
    const dx = (width - centralWidth) / 2;

    if (renderer.mode === 'hd' && overlayOnly) {
      polish.drawCleanActors(c, nativeCanvas, sx, sy, sw, sh, dx, 0, centralWidth, height);
    } else {
      c.drawImage(nativeCanvas, sx, sy, sw, sh, dx, 0, centralWidth, height);
    }
  } else {
    c.drawImage(nativeCanvas, (width - (height * 256) / 240) / 2, 0, (height * 256) / 240, height);
  }

  canvas.style.filter = polish.options.grayscaleCheck ? 'grayscale(100%)' : 'none';
}

function syncToolbarLabels(): void {
  btnCompare.textContent = polish.options.enabled ? '✨ 16:9母图精修：开 (Tab)' : '📦 Codex旧预览 (Tab)';
  btnCompare.classList.toggle('active', polish.options.enabled);
  btnActorPop.textContent = polish.options.actorPop ? '人物干净提亮：开' : '人物干净提亮：关';
  btnAtmo.textContent = polish.options.atmosphere ? '环境微动态：开' : '环境微动态：关';
  btnGray.textContent = polish.options.grayscaleCheck ? '灰度自检：开 (G)' : '灰度自检：关 (G)';
  dimVal.textContent = `${Math.round(polish.options.bgDim * 100)}%`;
}

btnCompare.onclick = () => { polish.options.enabled = !polish.options.enabled; syncToolbarLabels(); present(); };
btnActorPop.onclick = () => { polish.options.actorPop = !polish.options.actorPop; syncToolbarLabels(); present(); };
btnAtmo.onclick = () => { polish.options.atmosphere = !polish.options.atmosphere; syncToolbarLabels(); present(); };
btnGray.onclick = () => { polish.options.grayscaleCheck = !polish.options.grayscaleCheck; syncToolbarLabels(); present(); };
sliderDim.oninput = () => { polish.options.bgDim = Number(sliderDim.value) / 100; syncToolbarLabels(); present(); };

function setMode(value: RenderMode): void {
  renderer.mode = value;
  document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === value));
  present();
}
document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((b) => {
  b.onclick = () => setMode(b.dataset.mode as RenderMode);
});

stageSelect.onchange = () => {
  currentStage = Number(stageSelect.value);
  stageSelect.blur();
  if (ready && !booting) {
    nes.initAudio();
    void boot(players, currentStage);
  }
};

const sources = new Map<string, { player: 1 | 2; button: NesButtonName }>();
const p1: Record<string, NesButtonName> = {
  KeyW: 'UP', ArrowUp: 'UP', KeyS: 'DOWN', ArrowDown: 'DOWN',
  KeyA: 'LEFT', ArrowLeft: 'LEFT', KeyD: 'RIGHT', ArrowRight: 'RIGHT',
  KeyJ: 'B', KeyZ: 'B', KeyK: 'A', KeyX: 'A', Enter: 'START', ShiftLeft: 'SELECT',
};
const p2: Record<string, NesButtonName> = {
  KeyT: 'UP', KeyG: 'DOWN', KeyF: 'LEFT', KeyH: 'RIGHT',
  KeyN: 'B', KeyM: 'A', KeyR: 'START', ShiftRight: 'SELECT',
};

function sendInput(source: string, player: 1 | 2, button: NesButtonName, down: boolean): void {
  if (down) {
    if (!running || booting || paused) return;
    sources.set(source, { player, button });
    nes.buttonDown(player, button);
  } else {
    sources.delete(source);
    if (![...sources.values()].some((v) => v.player === player && v.button === button)) {
      nes.buttonUp(player, button);
    }
  }
}

function releaseAll(): void {
  for (const { player, button } of sources.values()) nes.buttonUp(player, button);
  sources.clear();
}

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  if (e.code === 'Tab') { e.preventDefault(); polish.options.enabled = !polish.options.enabled; syncToolbarLabels(); present(); return; }
  if (e.code === 'KeyG') { e.preventDefault(); polish.options.grayscaleCheck = !polish.options.grayscaleCheck; syncToolbarLabels(); present(); return; }
  if (e.code === 'Digit1') setMode('hd');
  if (e.code === 'Digit2') setMode('split');
  if (e.code === 'Digit3') setMode('classic');

  const btn = p1[e.code] || p2[e.code];
  if (btn) { e.preventDefault(); sendInput(e.code, p1[e.code] ? 1 : 2, btn, true); }
});

window.addEventListener('keyup', (e) => {
  const btn = p1[e.code] || p2[e.code];
  if (btn) { e.preventDefault(); sendInput(e.code, p1[e.code] ? 1 : 2, btn, false); }
});

window.addEventListener('blur', releaseAll);

btnAudio.onclick = () => { nes.initAudio(); btnAudio.textContent = nes.toggleMute() ? '🔇 静音' : '🔊 声音'; };
btnPause.onclick = () => { paused = !paused; releaseAll(); acc = 0; btnPause.textContent = paused ? '▶ 继续' : '⏸ 暂停'; };
btnReset.onclick = () => { if (ready && !booting) void boot(players, currentStage); };

async function loadRom(buffer: ArrayBuffer): Promise<void> {
  rom = buffer;
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buffer))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');
  verified = hash === NATIVE_ROM_SHA256;
  nes.loadRomBuffer(buffer);
  nes.nativeScene.verified = verified;
}

async function boot(count: 1 | 2, targetStage: number): Promise<void> {
  if (!ready || booting) return;
  booting = true;
  players = count;
  currentStage = targetStage;
  stageSelect.value = String(targetStage);
  running = false;
  paused = false;
  releaseAll();
  btnStage1.disabled = btnStage4.disabled = stageSelect.disabled = true;

  const muted = nes.muted;
  nes.muted = true;
  nes.loadRomBuffer(rom);
  nes.nativeScene.verified = verified;

  try {
    statusEl.textContent = `正在加载第 ${targetStage} 关 audit23 无缝 16:9 母图…`;
    await Promise.all([
      renderer.previewForStage(targetStage)?.ensureReady(),
      polish.ensureSeamlessStage(targetStage),
    ]);

    const menu = new NativeMenuDriver(count);
    const assist = new TrialAssist(targetStage);
    let frames = 0;
    for (let i = 0; i < (verified ? 2000 : 45); i++) {
      if (verified) {
        assist.beforeFrame(nes.getRam());
        const next = menu.next(nes.getRam());
        nes.buttonUp(1, 'START');
        nes.buttonUp(1, 'SELECT');
        if (next.done) {
          assist.finish(nes.getRam(), count);
          break;
        }
        if (next.button) nes.buttonDown(1, next.button);
      }
      nes.stepFrame();
      frames++;
      if (i % 130 === 0) {
        statusEl.textContent = `正在进入第 ${targetStage} 关…`;
        await new Promise<void>((r) => requestAnimationFrame(() => r()));
      }
    }

    frame = frames;
    acc = 0;
    last = performance.now();
    running = true;
    overlay.classList.add('hidden');
    btnPause.textContent = '⏸ 暂停';
    statusEl.textContent = `第 ${targetStage} 关运行中 · 真16:9 audit23 无缝母图 · 无黑边提亮 · 按 Tab 对比旧预览`;
    present();
  } catch (error) {
    statusEl.textContent = String(error);
    overlay.classList.remove('hidden');
  } finally {
    nes.muted = muted;
    booting = false;
    btnStage1.disabled = btnStage4.disabled = stageSelect.disabled = false;
  }
}

btnStage1.onclick = () => { nes.initAudio(); void boot(1, 1); };
btnStage4.onclick = () => { nes.initAudio(); void boot(1, 4); };

function tick(now: number): void {
  const delta = Math.min(50, now - last);
  last = now;
  if (running && !paused && !booting && !document.hidden) {
    acc += delta;
    let stepped = false;
    while (acc >= 1000 / 60) {
      nes.stepFrame();
      frame++;
      acc -= 1000 / 60;
      stepped = true;
    }
    if (stepped) present();
  }
  requestAnimationFrame(tick);
}

new ResizeObserver(() => { if (ready) present(); }).observe(canvas);
window.addEventListener('resize', () => { fitViewport(); if (ready) present(); });

syncToolbarLabels();
btnStage1.disabled = btnStage4.disabled = stageSelect.disabled = true;

void (async () => {
  try {
    const response = await fetch('/roms/superc.nes');
    if (!response.ok) throw Error('ROM 加载失败');
    await loadRom(await response.arrayBuffer());
    await renderer.assetsReady;
    await renderer.worldScenes.load(nes, true);
    await renderer.setArtPreview(true);
    fitViewport();
    present();
    ready = true;
    btnStage1.disabled = btnStage4.disabled = stageSelect.disabled = false;
    statusEl.textContent = '已就绪 · 请直接选择第 1 关或第 4 关（完整 16:9 无缝 audit23 母图）';
    requestAnimationFrame(tick);
  } catch (error) {
    statusEl.textContent = String(error);
  }
})();
