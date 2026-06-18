import { FRAME_COUNT, frameUrl, type Variant } from "./frames";

/**
 * Loads a WebP frame sequence into GPU-ready ImageBitmaps and draws any frame
 * to a <canvas> with object-fit: cover math. Decoupled from scroll logic so it
 * can be driven by GSAP, requestAnimationFrame, or anything else.
 */
export class FrameSequence {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private frames: (ImageBitmap | undefined)[] = [];
  private currentIndex = -1;
  private dpr = Math.min(window.devicePixelRatio || 1, 2);
  readonly count = FRAME_COUNT;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.ctx = ctx;
    this.frames = new Array(FRAME_COUNT);
  }

  /**
   * Preload every frame for the given variant. Resolves once all are decoded.
   * `onProgress` fires 0..1 as frames arrive; the first decoded frame is drawn
   * immediately so the canvas is never blank.
   */
  async load(variant: Variant, onProgress?: (ratio: number) => void): Promise<void> {
    if ((FRAME_COUNT as number) === 0) {
      throw new Error("No frames found. Run `npm run extract-frames` first.");
    }
    let loaded = 0;

    const fetchFrame = async (i: number, attempt = 0): Promise<void> => {
      try {
        const res = await fetch(frameUrl(variant, i + 1), { cache: "force-cache" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const bitmap = await createImageBitmap(blob);
        this.frames[i] = bitmap;
        if (this.currentIndex === -1) this.draw(0); // paint the first available frame ASAP
      } catch (err) {
        if (attempt < 3) return fetchFrame(i, attempt + 1);
        console.warn(`Frame ${i + 1} failed to load:`, err);
      } finally {
        loaded++;
        onProgress?.(loaded / FRAME_COUNT);
      }
    };

    await Promise.all(Array.from({ length: FRAME_COUNT }, (_, i) => fetchFrame(i)));
    this.resize();
  }

  /** Match the backing store to the displayed size * DPR, then redraw. */
  resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const bw = Math.round(w * this.dpr);
    const bh = Math.round(h * this.dpr);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    if (this.currentIndex >= 0) this.paint(this.currentIndex);
  }

  /** Draw a frame by index (clamped). Skips redundant redraws of the same frame. */
  draw(index: number): void {
    const clamped = Math.max(0, Math.min(this.count - 1, Math.round(index)));
    if (clamped === this.currentIndex && this.frames[clamped]) return;
    this.currentIndex = clamped;
    this.paint(clamped);
  }

  private paint(index: number): void {
    const bitmap = this.frames[index] ?? this.nearestLoaded(index);
    if (!bitmap) return;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const scale = Math.max(cw / bitmap.width, ch / bitmap.height); // cover
    const dw = bitmap.width * scale;
    const dh = bitmap.height * scale;
    const dx = Math.round((cw - dw) / 2);
    const dy = Math.round((ch - dh) / 2);
    this.ctx.drawImage(bitmap, dx, dy, Math.round(dw), Math.round(dh));
  }

  /** If a specific frame hasn't decoded yet, fall back to the closest one that has. */
  private nearestLoaded(index: number): ImageBitmap | undefined {
    for (let d = 1; d < this.count; d++) {
      if (this.frames[index - d]) return this.frames[index - d];
      if (this.frames[index + d]) return this.frames[index + d];
    }
    return undefined;
  }
}
