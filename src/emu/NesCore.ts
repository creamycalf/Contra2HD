import { AlbumMusic,type NativeMusic } from './AlbumMusic';
import { NativeBackgroundObserver } from './NativeBackgroundObserver';
import { NativeSceneObserver } from './NativeSceneObserver';
import { NativePresentationObserver } from './NativePresentationObserver';
import { NES, Controller } from 'jsnes';
import { skipRepeatedBanks } from './FastPaths';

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

/** Supplied by the Android shell. WebView's own audio output stays silent on
 * some phones, so the finished mix goes to the system player instead. */
interface NativeSound extends NativeMusic {samples(data:string,rate:number):void;status():string}
const nativeSound=typeof window==='undefined'?undefined:(window as unknown as {SuperCSound?:NativeSound}).SuperCSound;

export interface PpuSnapshot {
  scrollX: number;
  scrollY: number;
  baseNameTable: number;
  bgColor: number;
}

export class NesCore {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private nes: any;
  public readonly nativeScene: NativeSceneObserver;
  public readonly presentation: NativePresentationObserver;
  public readonly nativeBackground: NativeBackgroundObserver;
  private lastRomBinary = '';
  public frameBuffer = new Uint32Array(NES_WIDTH * NES_HEIGHT);
  public loaded = false;

  readonly music=new AlbumMusic();
  private frameL=new Float32Array(2048);
  private frameR=new Float32Array(2048);
  private sampleCount=0;
  public onMixedFrame?: (l:Float32Array,r:Float32Array,n:number)=>void;
  // Audio ring buffer
  private audioCtx: AudioContext | null = null;
  private scriptNode: ScriptProcessorNode | null = null;
  private audioBufferL = new Float32Array(8192);
  private audioBufferR = new Float32Array(8192);
  private audioWriteIdx = 0;
  private audioReadIdx = 0;
  public volume=1;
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
        this.frameL[this.sampleCount]=left;
        this.frameR[this.sampleCount++]=right;
      },
    });
    this.music.host=nativeSound;
    this.music.attach(this.nes);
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
    this.music.reset();this.audioReadIdx = this.audioWriteIdx = 0;
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    this.lastRomBinary = binary;
    this.nes.loadROM(binary);
    skipRepeatedBanks(this.nes);
    this.loaded = true;
  }

  public reset(): void {
    if (this.loaded && this.lastRomBinary) {
      this.nativeScene.reset();
      this.nativeBackground.reset();
      this.presentation.reset();
      this.music.reset();this.audioReadIdx = this.audioWriteIdx = 0;
      this.nes.loadROM(this.lastRomBinary);
      skipRepeatedBanks(this.nes);
    }
  }

  public endingFrames=0;
  public stepFrame(): void {
    if (!this.loaded) return;
    this.sampleCount=0;
    this.music.begin(this.nativeScene.verified);
    this.nes.frame();
    const r=this.nes.cpu.mem;
    this.endingFrames=r[0x18]===4&&r[0x38]===8&&r[0x51]===1?this.endingFrames+1:0;
    this.music.frame(r,this.frameL,this.frameR,this.sampleCount);
    this.onMixedFrame?.(this.frameL,this.frameR,this.sampleCount);
    if(nativeSound)this.playNative(nativeSound);
    else for(let i=0;i<this.sampleCount;i++){
      const next=(this.audioWriteIdx+1)&8191;
      if(next===this.audioReadIdx)break;
      this.audioBufferL[this.audioWriteIdx]=this.frameL[i];
      this.audioBufferR[this.audioWriteIdx]=this.frameR[i];
      this.audioWriteIdx=next;
    }
    this.presentation.finish();
  }

  private nativeBytes=new Uint8Array(0);
  private playNative(sound:NativeSound):void {
    const n=this.sampleCount;if(!n||this.muted)return;
    const left=this.frameL.subarray(0,n),right=this.frameR.subarray(0,n);
    this.mixAmbience?.(left,right);
    if(this.nativeBytes.length!==n*4)this.nativeBytes=new Uint8Array(n*4);
    const bytes=this.nativeBytes,view=new DataView(bytes.buffer);let peak=0;
    for(let i=0;i<n;i++){
      const l=Math.max(-1,Math.min(1,left[i]*this.volume)),r=Math.max(-1,Math.min(1,right[i]*this.volume));
      view.setInt16(i*4,l*32767,true);view.setInt16(i*4+2,r*32767,true);
      if(l>peak)peak=l;
    }
    this.audioPeak=Math.max(peak,this.audioPeak*.97);
    this.music.sendHost(this.volume);
    sound.samples(btoa(String.fromCharCode.apply(null,bytes as unknown as number[])),48000);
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
    if(nativeSound)return;
    if (this.audioCtx) {
      this.checkAudio();
      return;
    }
    this.openAudio('interactive');
  }

  private audioTime=-1;
  private audioStalled=0;
  private audioRebuilds=0;
  private audioPeak=0;
  /** Phones suspend or drop the output without telling the page. Call about
   * once a second during play: resume it, and replace it when it stays dead. */
  public checkAudio(): void {
    const ctx=this.audioCtx;if(!ctx)return;
    if(ctx.state!=='running'&&ctx.state!=='closed')void ctx.resume().catch(()=>{});
    if(ctx.state==='running'&&ctx.currentTime!==this.audioTime){
      this.audioTime=ctx.currentTime;this.audioStalled=0;return;
    }
    // Wait longer after every failed replacement.
    if(++this.audioStalled<3*Math.min(10,1+this.audioRebuilds))return;
    this.audioStalled=0;this.audioTime=-1;this.audioRebuilds++;
    if(this.scriptNode){this.scriptNode.onaudioprocess=null;this.scriptNode.disconnect();}
    if(ctx.state!=='closed')void ctx.close().catch(()=>{});
    this.audioReadIdx=this.audioWriteIdx;
    this.openAudio(this.audioRebuilds%2?'playback':'interactive');
  }
  public audioStatus(): string {
    if(nativeSound)return this.muted?'已关闭':this.volume===0?'总音量为 0':'安卓原生 · '+nativeSound.status()+' · '+this.music.summary();
    const ctx=this.audioCtx;
    if(!ctx)return '未启动（进入游戏后启动）';
    if(this.muted)return '已关闭';
    if(this.volume===0)return '总音量为 0';
    if(ctx.state!=='running')return '被系统暂停，正在恢复';
    return (this.audioPeak>.004?'正在输出':'运行中，当前无声')+(this.audioRebuilds?' · 已重连 '+this.audioRebuilds+' 次':'');
  }

  private openAudio(latencyHint: AudioContextLatencyCategory): void {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioCtx = new AudioCtx({ sampleRate: 48000, latencyHint });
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
      if(this.volume!==1)for(let i=0;i<outL.length;i++){outL[i]*=this.volume;outR[i]*=this.volume;}
      let peak=0;for(let i=0;i<outL.length;i+=8)peak=Math.max(peak,Math.abs(outL[i]));
      this.audioPeak=Math.max(peak,this.audioPeak*.97);
    };
    this.scriptNode.connect(this.audioCtx.destination);
    if(this.audioCtx.state!=='running')void this.audioCtx.resume().catch(()=>{});
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }
}



