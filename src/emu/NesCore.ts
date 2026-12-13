import { BackgroundObserver } from './BackgroundObserver';
import { NativeBackgroundObserver } from './NativeBackgroundObserver';
import { NativeSceneObserver } from './NativeSceneObserver';
import { NativePresentationObserver } from './NativePresentationObserver';
import { NES, Controller } from 'jsnes';

export const NES_WIDTH = 256;
export const NES_HEIGHT = 240;

export type NesButtonName = 'A' | 'B' | 'SELECT' | 'START' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const BUTTON_MAP: Record<NesButtonName, number> = {
  A: Controller.BUTTON_A,
  B: Controller.BUTTON_B,
  SELECT: Controller.BUTTON_SELECT,
  START: Controller.BUTTON_START,
  UP: Controller.BUTTON_UP,
  DOWN: Controller.BUTTON_DOWN,
  LEFT: Controller.BUTTON_LEFT,
  RIGHT: Controller.BUTTON_RIGHT,
};

export interface PpuSnapshot {
  scrollX: number;
  scrollY: number;
  baseNameTable: number;
  bgColor: number;
}

export class NesCore {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private nes: any;
  private backgroundObserver: BackgroundObserver;
  public readonly nativeScene: NativeSceneObserver;
  public readonly presentation: NativePresentationObserver;
  public readonly nativeBackground: NativeBackgroundObserver;
  public backgroundMask = new Uint8Array(NES_WIDTH * NES_HEIGHT);
  private lastRomBinary = '';
  public frameBuffer = new Uint32Array(NES_WIDTH * NES_HEIGHT);
  public loaded = false;

  // Audio ring buffer
  private audioCtx: AudioContext | null = null;
  private scriptNode: ScriptProcessorNode | null = null;
  private audioBufferL = new Float32Array(8192);
  private audioBufferR = new Float32Array(8192);
  private audioWriteIdx = 0;
  private audioReadIdx = 0;
  public muted = false;
  public mixAmbience?: (left:Float32Array,right:Float32Array)=>void;

  constructor() {
    this.nes = new NES({
      onFrame: (fb24: number[]) => {
        for (let i = 0; i < NES_WIDTH * NES_HEIGHT; i++) {
          // jsnes outputs 0x00BBGGRR; convert to ABGR little-endian for ImageData
          this.frameBuffer[i] = 0xff000000 | fb24[i];
        }
      },
      onAudioSample: (left: number, right: number) => {
        if (this.muted) return;
        const nextIdx = (this.audioWriteIdx + 1) & 8191;
        if (nextIdx !== this.audioReadIdx) {
          this.audioBufferL[this.audioWriteIdx] = left;
          this.audioBufferR[this.audioWriteIdx] = right;
          this.audioWriteIdx = nextIdx;
        }
      },
    });
    this.backgroundObserver = new BackgroundObserver(this.nes.ppu);
    // Enable when a scene pack or source diagnostic consumes these records.
    this.nativeBackground = new NativeBackgroundObserver(this.nes.ppu, false);
    this.nativeScene = new NativeSceneObserver(this.nes);
    this.presentation = new NativePresentationObserver(this.nes.ppu, this.nativeScene);
  }

  public loadRomBuffer(buffer: ArrayBuffer): void {
    this.nativeScene.verified = false;
    this.nativeScene.reset();
    this.nativeBackground.reset();
    this.presentation.reset();
    this.audioReadIdx = this.audioWriteIdx = 0;
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    this.lastRomBinary = binary;
    this.nes.loadROM(binary);
    this.loaded = true;
  }

  public reset(): void {
    if (this.loaded && this.lastRomBinary) {
      this.nativeScene.reset();
      this.nativeBackground.reset();
      this.presentation.reset();
      this.audioReadIdx = this.audioWriteIdx = 0;
      this.nes.loadROM(this.lastRomBinary);
    }
  }

  public stepFrame(): void {
    if (!this.loaded) return;
    this.nes.frame();
    this.backgroundMask.set(this.backgroundObserver.finish());
    this.presentation.finish();
  }

  public buttonDown(player: 1 | 2, btn: NesButtonName): void {
    this.nes.buttonDown(player, BUTTON_MAP[btn]);
  }

  public buttonUp(player: 1 | 2, btn: NesButtonName): void {
    this.nes.buttonUp(player, BUTTON_MAP[btn]);
  }

  public getRam(): number[] {
    return this.nes.cpu.mem;
  }

  public getOam(): number[] {
    return this.nes.ppu.spriteMem;
  }

  public getPpuSnapshot(): PpuSnapshot {
    const ppu = this.nes.ppu;
    // jsnes PPU scroll registers
    const scrollX = ((ppu.regHT || 0) << 3) | (ppu.regFH || 0);
    const scrollY = ((ppu.regVT || 0) << 3) | (ppu.regFV || 0);
    const baseNameTable = (ppu.regH || 0) | ((ppu.regV || 0) << 1);
    const bgColor = ppu.imgPalette ? (0xff000000 | ppu.imgPalette[0]) : 0xff000000;
    return { scrollX, scrollY, baseNameTable, bgColor };
  }

  public initAudio(): void {
    if (this.audioCtx) {
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioCtx = new AudioCtx({ sampleRate: 44100 });
    this.scriptNode = this.audioCtx.createScriptProcessor(1024, 0, 2);
    this.scriptNode.onaudioprocess = (e) => {
      const outL = e.outputBuffer.getChannelData(0);
      const outR = e.outputBuffer.getChannelData(1);
      for (let i = 0; i < outL.length; i++) {
        if (this.audioReadIdx !== this.audioWriteIdx && !this.muted) {
          outL[i] = this.audioBufferL[this.audioReadIdx];
          outR[i] = this.audioBufferR[this.audioReadIdx];
          this.audioReadIdx = (this.audioReadIdx + 1) & 8191;
        } else {
          outL[i] = 0;
          outR[i] = 0;
        }
      }
      if(!this.muted)this.mixAmbience?.(outL,outR);
    };
    this.scriptNode.connect(this.audioCtx.destination);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }
}



