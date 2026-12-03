export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

/**
 * Loads an image and optionally slices a 2x2 grid with chroma-key magenta (#FF00FF) removal
 * + spill suppression, so AI-generated 2.5D sprite sheets render cleanly with alpha transparency.
 */
export function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function sliceChromaKeyGrid2x2(img: HTMLImageElement): ProcessedSprite[] {
  const halfW = Math.floor(img.naturalWidth / 2);
  const halfH = Math.floor(img.naturalHeight / 2);
  const cells: ProcessedSprite[] = [];

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const c = document.createElement('canvas');
      c.width = halfW;
      c.height = halfH;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, col * halfW, row * halfH, halfW, halfH, 0, 0, halfW, halfH);

      const imgData = ctx.getImageData(0, 0, halfW, halfH);
      const d = imgData.data;

      let minX = halfW;
      let minY = halfH;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < halfH; y++) {
        for (let x = 0; x < halfW; x++) {
          const i = (y * halfW + x) * 4;
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];

          // Magenta chroma-key distance + edge despill
          const magentaStrength = Math.min(r, b) - g;
          if (magentaStrength > 55 && r > 120 && b > 120) {
            d[i + 3] = 0;
          } else if (magentaStrength > 25) {
            // Soft alpha + despill purple fringe
            const alphaFactor = Math.max(0, 1 - (magentaStrength - 25) / 30);
            d[i + 3] = Math.round(d[i + 3] * alphaFactor);
            const avg = (r + b) * 0.5;
            d[i] = Math.min(r, Math.round(g + (r - g) * 0.4));
            d[i + 2] = Math.min(b, Math.round(g + (b - g) * 0.4));
            if (avg > 150) {
              d[i + 1] = Math.min(255, g + 12);
            }
          }

          if (d[i + 3] > 20) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);

      // Tight crop to sprite bounds
      const cropW = Math.max(1, maxX - minX + 1);
      const cropH = Math.max(1, maxY - minY + 1);
      const cropped = document.createElement('canvas');
      cropped.width = cropW;
      cropped.height = cropH;
      cropped.getContext('2d')!.drawImage(c, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
      cells.push({ canvas: cropped, width: cropW, height: cropH });
    }
  }

  return cells;
}
