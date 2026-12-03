import { NES_HEIGHT, NES_WIDTH } from '../emu/NesCore';
import { SuperCState } from '../emu/SuperCRamReader';
import { loadImage } from './SpriteProcessor';

export type RenderMode = 'hd' | 'split' | 'classic';

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hue: number;
}

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

/**
 * Real-time 4x HD Remaster Fragment Shader for NES PPU output:
 * 1. Directional diagonal-aware edge smoothing (xBR-inspired) to turn 8-bit stair-steps into crisp HD curves
 * 2. Sky/black-keying in gameplay mode so our 8 UE5 2.5D parallax backgrounds shine behind the world
 * 3. Real-time Sobel 2.5D bevel normal-map lighting (warm dusk key light + cyan rim light)
 * 4. Grounded drop-shadow cast from solid foreground onto the 2.5D backdrop
 * 5. Selective HDR bloom on bright bullets, muzzle flashes, and explosions
 */
const FRAG_SRC = `#version 300 es
precision highp float;

uniform sampler2D u_nesTex;
uniform vec2 u_texSize;
uniform vec3 u_bgColor;
uniform float u_inGameplay;
uniform float u_topdown;

in vec2 v_uv;
out vec4 outColor;

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

bool isSkyPixel(vec3 c, float vCoord) {
  if (u_inGameplay < 0.5 || u_topdown > 0.5) return false;
  // Only key pure black / PPU backdrop color in the sky/upper-mid playfield
  if (vCoord > 0.78) return false;
  float distBg = length(c - u_bgColor);
  bool nearBlack = (c.r < 0.045 && c.g < 0.045 && c.b < 0.045);
  return nearBlack || distBg < 0.05;
}

vec3 sampleNes(vec2 uv) {
  return texture(u_nesTex, clamp(uv, 0.0, 1.0)).rgb;
}

// Diagonal-aware smooth upscaler (eliminates jagged 8-bit staircases while keeping edges razor-sharp)
vec3 hdUpscale(vec2 uv) {
  vec2 px = 1.0 / u_texSize;
  vec2 p = uv * u_texSize;
  vec2 f = fract(p);
  vec2 center = (floor(p) + 0.5) * px;

  vec3 C = sampleNes(center);
  vec3 N = sampleNes(center + vec2(0.0, -px.y));
  vec3 S = sampleNes(center + vec2(0.0,  px.y));
  vec3 W = sampleNes(center + vec2(-px.x, 0.0));
  vec3 E = sampleNes(center + vec2( px.x, 0.0));

  float dNW = length(N - W);
  float dNE = length(N - E);
  float dSW = length(S - W);
  float dSE = length(S - E);
  float dNS = length(N - S);
  float dWE = length(W - E);

  vec3 res = C;

  // Smooth diagonal corners where two orthogonal neighbors match and differ from opposite pair
  if (dNS > 0.08 && dWE > 0.08) {
    if (f.x < 0.5 && f.y < 0.5 && dNW < 0.08 && (f.x + f.y) < 0.65) {
      res = mix(C, (N + W) * 0.5, smoothstep(0.65, 0.25, f.x + f.y));
    } else if (f.x >= 0.5 && f.y < 0.5 && dNE < 0.08 && ((1.0 - f.x) + f.y) < 0.65) {
      res = mix(C, (N + E) * 0.5, smoothstep(0.65, 0.25, (1.0 - f.x) + f.y));
    } else if (f.x < 0.5 && f.y >= 0.5 && dSW < 0.08 && (f.x + (1.0 - f.y)) < 0.65) {
      res = mix(C, (S + W) * 0.5, smoothstep(0.65, 0.25, f.x + (1.0 - f.y)));
    } else if (f.x >= 0.5 && f.y >= 0.5 && dSE < 0.08 && ((1.0 - f.x) + (1.0 - f.y)) < 0.65) {
      res = mix(C, (S + E) * 0.5, smoothstep(0.65, 0.25, (1.0 - f.x) + (1.0 - f.y)));
    }
  }

  // Subtle sub-pixel anti-aliasing blend for organic smoothness
  vec3 bilinear = texture(u_nesTex, uv).rgb;
  return mix(res, bilinear, 0.22);
}

void main() {
  vec2 px = 1.0 / u_texSize;
  vec3 rawCenter = sampleNes(v_uv);

  // Check if this pixel belongs to the keyed-out sky
  if (isSkyPixel(rawCenter, v_uv.y)) {
    // Cast a soft grounded 2.5D drop shadow from nearby solid foreground pixels onto the 2.5D backdrop
    vec3 shadowSample = sampleNes(v_uv - vec2(px.x * 1.4, px.y * 1.6));
    if (!isSkyPixel(shadowSample, v_uv.y - px.y * 1.6)) {
      outColor = vec4(0.02, 0.03, 0.06, 0.58);
      return;
    }
    // Soft bloom halo spilling from bright bullets/explosions into the sky
    vec3 b1 = sampleNes(v_uv + vec2(px.x * 2.0, 0.0));
    vec3 b2 = sampleNes(v_uv - vec2(px.x * 2.0, 0.0));
    vec3 b3 = sampleNes(v_uv + vec2(0.0, px.y * 2.0));
    vec3 b4 = sampleNes(v_uv - vec2(0.0, px.y * 2.0));
    vec3 glow = max(max(b1, b2), max(b3, b4));
    float gLum = luma(glow);
    if (gLum > 0.72) {
      outColor = vec4(glow * 1.15, (gLum - 0.72) * 1.4);
      return;
    }
    outColor = vec4(0.0, 0.0, 0.0, 0.0);
    return;
  }

  // 1. 4x HD edge-smoothed base color
  vec3 col = hdUpscale(v_uv);

  // 2. Real-time 2.5D Sobel normal-map bevel lighting
  float lTL = luma(sampleNes(v_uv + vec2(-px.x, -px.y)));
  float lT  = luma(sampleNes(v_uv + vec2( 0.0,  -px.y)));
  float lTR = luma(sampleNes(v_uv + vec2( px.x, -px.y)));
  float lL  = luma(sampleNes(v_uv + vec2(-px.x,  0.0)));
  float lR  = luma(sampleNes(v_uv + vec2( px.x,  0.0)));
  float lBL = luma(sampleNes(v_uv + vec2(-px.x,  px.y)));
  float lB  = luma(sampleNes(v_uv + vec2( 0.0,   px.y)));
  float lBR = luma(sampleNes(v_uv + vec2( px.x,  px.y)));

  float gx = (lTR + 2.0 * lR + lBR) - (lTL + 2.0 * lL + lBL);
  float gy = (lBL + 2.0 * lB + lBR) - (lTL + 2.0 * lT + lTR);
  vec3 normal = normalize(vec3(-gx * 1.6, -gy * 1.6, 1.0));

  // Warm golden dusk key light from upper-left + cool cyan tactical rim from right
  vec3 keyDir = normalize(vec3(-0.55, -0.65, 0.72));
  vec3 rimDir = normalize(vec3( 0.75, -0.25, 0.55));
  float keyDiff = max(dot(normal, keyDir), 0.0);
  float rimDiff = max(dot(normal, rimDir), 0.0);

  vec3 shaded = col * (0.86 + keyDiff * 0.28);
  shaded += vec3(1.0, 0.82, 0.58) * pow(keyDiff, 5.0) * 0.14;
  shaded += vec3(0.28, 0.75, 1.0) * pow(rimDiff, 4.0) * 0.10;

  // 3. Selective HDR bloom on bright bullets, muzzle flashes & explosions
  float cLum = luma(col);
  if (cLum > 0.78) {
    shaded += col * (cLum - 0.78) * 0.95;
  }

  // 4. Rich modern contrast & saturation grade
  shaded = mix(vec3(luma(shaded)), shaded, 1.14);
  shaded = clamp((shaded - 0.5) * 1.08 + 0.5, 0.0, 1.0);

  // On title/intermission screens, make pure black semi-transparent so 2.5D title art shines through
  float alpha = 1.0;
  if (u_inGameplay < 0.5 && rawCenter.r < 0.04 && rawCenter.g < 0.04 && rawCenter.b < 0.04) {
    alpha = 0.52;
  }

  outColor = vec4(shaded, alpha);
}
`;

export class WebGLHdRemaster {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  // Raw 256x240 NES canvas for Classic mode & upload
  private nesCanvas: HTMLCanvasElement;
  private nesCtx: CanvasRenderingContext2D;
  private nesImageData: ImageData;

  // Dedicated WebGL2 offscreen canvas for 4x HD shader pass (1024x720)
  private glCanvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private glProgram: WebGLProgram | null = null;
  private glTex: WebGLTexture | null = null;
  private uTexSize: WebGLUniformLocation | null = null;
  private uBgColor: WebGLUniformLocation | null = null;
  private uInGameplay: WebGLUniformLocation | null = null;
  private uTopdown: WebGLUniformLocation | null = null;

  // 8-Stage UE5 2.5D Parallax Backgrounds + Title/Ending
  private stageBgs: (HTMLImageElement | null)[] = Array(8).fill(null);
  private titleBg: HTMLImageElement | null = null;
  private endingBg: HTMLImageElement | null = null;

  private embers: EmberParticle[] = [];
  private prevScrollY = 0;
  private verticalScroll = 0;
  private activeStage = -1;
  private frameTick = 0;

  public mode: RenderMode = 'hd';

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    this.nesCanvas = document.createElement('canvas');
    this.nesCanvas.width = NES_WIDTH;
    this.nesCanvas.height = NES_HEIGHT;
    this.nesCtx = this.nesCanvas.getContext('2d')!;
    this.nesImageData = this.nesCtx.createImageData(NES_WIDTH, NES_HEIGHT);

    this.glCanvas = document.createElement('canvas');
    this.glCanvas.width = canvas.width;
    this.glCanvas.height = canvas.height;
    this.initWebGL2();
    this.initEmbers();
    void this.loadBackdrops();
  }

  private initEmbers(): void {
    this.embers = [];
    for (let i = 0; i < 36; i++) {
      this.embers.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        vx: -0.35 - Math.random() * 0.85,
        vy: -0.25 - Math.random() * 0.65,
        size: 1.1 + Math.random() * 2.2,
        alpha: 0.2 + Math.random() * 0.5,
        hue: 18 + Math.random() * 26,
      });
    }
  }

  private async loadBackdrops(): Promise<void> {
    await Promise.all([
      ...this.stageBgs.map(async (_, idx) => {
        this.stageBgs[idx] = await loadImage(`/assets/stage${idx + 1}_bg.jpg`);
      }),
      loadImage('/assets/title_bg.jpg').then((img) => { this.titleBg = img; }),
      loadImage('/assets/ending_bg.jpg').then((img) => { this.endingBg = img; }),
    ]);
  }

  private initWebGL2(): void {
    const gl = this.glCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false });
    if (!gl) return;

    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('Shader error:', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(prog));
      return;
    }

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    this.gl = gl;
    this.glProgram = prog;
    this.glTex = tex;
    this.uTexSize = gl.getUniformLocation(prog, 'u_texSize');
    this.uBgColor = gl.getUniformLocation(prog, 'u_bgColor');
    this.uInGameplay = gl.getUniformLocation(prog, 'u_inGameplay');
    this.uTopdown = gl.getUniformLocation(prog, 'u_topdown');
  }

  public render(frameBuffer: Uint32Array, bgColor: number, state: SuperCState): void {
    this.frameTick++;

    // Copy 256x240 NES output
    const dst32 = new Uint32Array(this.nesImageData.data.buffer);
    dst32.set(frameBuffer);
    this.nesCtx.putImageData(this.nesImageData, 0, 0);

    const W = this.canvas.width;
    const H = this.canvas.height;

    if (this.mode === 'classic') {
      this.ctx.imageSmoothingEnabled = false;
      this.ctx.drawImage(this.nesCanvas, 0, 0, NES_WIDTH, NES_HEIGHT, 0, 0, W, H);
      return;
    }

    if (this.mode === 'hd') {
      this.renderHdComposite(bgColor, state, W, H);
      return;
    }

    // Split comparison: Left = FC Original, Right = 4x HD 2.5D Remaster (100% aligned!)
    const splitX = Math.floor(W * 0.5);

    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(0, 0, splitX, H);
    this.ctx.clip();
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.nesCanvas, 0, 0, NES_WIDTH, NES_HEIGHT, 0, 0, W, H);
    this.ctx.restore();

    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.rect(splitX, 0, W - splitX, H);
    this.ctx.clip();
    this.renderHdComposite(bgColor, state, W, H);
    this.ctx.restore();

    // Divider line & badges
    this.ctx.save();
    this.ctx.strokeStyle = '#22d3ee';
    this.ctx.lineWidth = 2;
    this.ctx.shadowColor = '#22d3ee';
    this.ctx.shadowBlur = 10;
    this.ctx.beginPath();
    this.ctx.moveTo(splitX, 0);
    this.ctx.lineTo(splitX, H);
    this.ctx.stroke();

    this.drawTag(splitX - 116, H - 34, 'FC ORIGINAL', '#64748b');
    this.drawTag(splitX + 12, H - 34, '4X HD REMASTER', '#f59e0b');
    this.ctx.restore();
  }

  private drawTag(x: number, y: number, label: string, accent: string): void {
    this.ctx.save();
    this.ctx.fillStyle = 'rgba(10, 15, 24, 0.88)';
    this.ctx.strokeStyle = accent;
    this.ctx.lineWidth = 1;
    this.ctx.fillRect(x, y, 106, 22);
    this.ctx.strokeRect(x, y, 106, 22);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.font = 'bold 10px system-ui, sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(label, x + 53, y + 11);
    this.ctx.restore();
  }

  private renderHdComposite(bgColor: number, state: SuperCState, W: number, H: number): void {
    const stage = Math.max(0, Math.min(7, state.stage));
    const topdown = stage === 1 || stage === 5;

    if (this.activeStage !== stage || !state.inGameplay) {
      this.activeStage = stage;
      this.prevScrollY = state.scrollY;
      this.verticalScroll = 0;
    }
    let dy = state.scrollY - this.prevScrollY;
    if (dy > 120) dy -= 240;
    if (dy < -120) dy += 240;
    if (Math.abs(dy) < 24) this.verticalScroll += dy;
    this.prevScrollY = state.scrollY;

    // 1. Draw our UE5 2.5D Parallax Sky Backdrop behind keyed-out NES sky
    const bg = state.isEnding
      ? this.endingBg || this.titleBg
      : !state.inGameplay
        ? this.titleBg || this.stageBgs[0]
        : this.stageBgs[stage] || this.stageBgs[0];

    const ctx = this.ctx;
    if (bg) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (state.inGameplay && topdown) {
        const drawW = W;
        const drawH = Math.max(H, (W * bg.naturalHeight) / bg.naturalWidth);
        const off = ((this.verticalScroll * 1.4) % drawH + drawH) % drawH;
        ctx.drawImage(bg, 0, off - drawH, drawW, drawH);
        ctx.drawImage(bg, 0, off, drawW, drawH);
      } else if (state.inGameplay) {
        const drawH = H;
        const drawW = Math.max(W, Math.round((drawH * bg.naturalWidth) / bg.naturalHeight));
        const off = ((state.totalScrollX * 1.6) % drawW + drawW) % drawW;
        ctx.drawImage(bg, -off, 0, drawW, drawH);
        ctx.drawImage(bg, drawW - off, 0, drawW, drawH);
      } else {
        const zoom = 1.03 + Math.sin(this.frameTick * 0.008) * 0.02;
        const drawW = W * zoom;
        const drawH = H * zoom;
        ctx.drawImage(bg, (W - drawW) * 0.5, (H - drawH) * 0.5, drawW, drawH);
      }
    } else {
      ctx.fillStyle = '#090d14';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Run GPU WebGL2 4x HD Edge-Smoothing + 2.5D Bevel Shading Shader on EXACT NES PPU output
    if (this.gl && this.glProgram && this.glTex) {
      const gl = this.gl;
      gl.viewport(0, 0, this.glCanvas.width, this.glCanvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.glProgram);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.glTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NES_WIDTH, NES_HEIGHT, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.nesImageData.data);

      gl.uniform2f(this.uTexSize, NES_WIDTH, NES_HEIGHT);
      gl.uniform3f(
        this.uBgColor,
        (bgColor & 0xff) / 255,
        ((bgColor >> 8) & 0xff) / 255,
        ((bgColor >> 16) & 0xff) / 255,
      );
      gl.uniform1f(this.uInGameplay, state.inGameplay ? 1.0 : 0.0);
      gl.uniform1f(this.uTopdown, topdown ? 1.0 : 0.0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      ctx.drawImage(this.glCanvas, 0, 0, W, H);
    } else {
      // Fallback if WebGL2 unavailable
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.nesCanvas, 0, 0, NES_WIDTH, NES_HEIGHT, 0, 0, W, H);
    }

    // 3. Subtle drifting embers & cinematic vignette
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.embers) {
      e.x += e.vx * (state.inGameplay ? 1.3 : 0.6);
      e.y += e.vy;
      if (e.x < -10) e.x = W + 10;
      if (e.y < -10) {
        e.y = H + 10;
        e.x = Math.random() * W;
      }
      ctx.fillStyle = `hsla(${e.hue}, 95%, 62%, ${e.alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.38, W * 0.5, H * 0.5, W * 0.65);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(4, 7, 12, 0.36)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }
}
