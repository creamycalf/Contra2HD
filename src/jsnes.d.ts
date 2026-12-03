declare module 'jsnes' {
  export const Controller: {
    BUTTON_A: number;
    BUTTON_B: number;
    BUTTON_SELECT: number;
    BUTTON_START: number;
    BUTTON_UP: number;
    BUTTON_DOWN: number;
    BUTTON_LEFT: number;
    BUTTON_RIGHT: number;
  };

  export class NES {
    constructor(opts?: {
      onFrame?: (frameBuffer: number[]) => void;
      onAudioSample?: (left: number, right: number) => void;
    });
    cpu: { mem: number[] };
    ppu: {
      spriteMem: number[];
      regHT: number;
      regFH: number;
      regVT: number;
      regFV: number;
      regH: number;
      regV: number;
      imgPalette: number[];
    };
    loadROM(romData: string): void;
    reset(): void;
    frame(): void;
    buttonDown(controller: number, button: number): void;
    buttonUp(controller: number, button: number): void;
  }
}
