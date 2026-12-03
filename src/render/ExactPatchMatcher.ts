export interface NativePatch { width: number; height: number; pixels: number[] }
export interface PatchMatch { x: number; y: number }
/** Exact RGB match against the FINAL native framebuffer. No geometry or entity guesses.
 * Occluded, flashing, or unrecognised patches deliberately retain the original art.
 */
export function findPatch(frame: Uint32Array, width: number, height: number, patch: NativePatch): PatchMatch[] {
  const pw = patch.width, ph = patch.height;
  if (!Number.isInteger(pw) || !Number.isInteger(ph) || pw < 1 || ph < 1 || patch.pixels.length !== pw * ph) throw new Error('Invalid native patch');
  if (frame.length !== width * height) throw new Error('Invalid framebuffer');
  const counts = new Map<number, number>();
  for (const p of patch.pixels) counts.set(p & 0xffffff, (counts.get(p & 0xffffff) ?? 0) + 1);
  // Flat patches are ambiguous and must never replace sky, bullets, or empty space.
  if (counts.size < 3) return [];
  let anchor = 0;
  for (let i = 1; i < patch.pixels.length; i++) if (counts.get(patch.pixels[i] & 0xffffff)! < counts.get(patch.pixels[anchor] & 0xffffff)!) anchor = i;
  const ax = anchor % pw, ay = Math.floor(anchor / pw), color = patch.pixels[anchor] & 0xffffff;
  const matches: PatchMatch[] = [];
  for (let y = 0; y <= height - ph; y++) for (let x = 0; x <= width - pw; x++) {
    if ((frame[(y + ay) * width + x + ax] & 0xffffff) !== color) continue;
    let valid = true;
    for (let j = 0; j < ph && valid; j++) for (let i = 0; i < pw; i++) {
      if ((frame[(y+j)*width+x+i] & 0xffffff) !== (patch.pixels[j*pw+i] & 0xffffff)) { valid = false; break; }
    }
    if (valid) matches.push({x,y});
  }
  return matches;
}
