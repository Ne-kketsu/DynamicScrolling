# Exoria — Scroll-Scrubbed Property Tour

A mobile-first, single-page prototype recreating the luxury real-estate "scroll scrubbing" effect:
scrolling advances an interior walkthrough **frame-by-frame** on a `<canvas>` while French captions
reveal key info (*À vendre Paris 17 → 1 950 000 € / 212 m² → Le séjour → Cuisine ouverte → La suite
parentale*).

## How it works

- **Canvas image-sequence**, not `<video>` scrubbing. Pre-decoded WebP frames drawn to a canvas
  scrub smoothly **both directions** on mobile — `video.currentTime` stutters on mid/low-end
  Android. It also keeps the deployable payload small (~15 MB of frames vs a 161 MB source video
  that exceeds GitHub's 100 MB/file limit).
- **GSAP ScrollTrigger** pins the stage and `scrub`s a proxy `{frame}` from `0 → 179`; the same
  trigger drives caption opacity so text and video stay in sync.
- **Responsive**: `gsap.matchMedia()` loads a 720px frame set on phones / 1280px on desktop, and
  `ScrollTrigger.normalizeScroll()` neutralises the mobile address-bar resize jump.
- **Accessibility**: `prefers-reduced-motion` shows a static still with all captions stacked.

## Project layout

| Path | Purpose |
|------|---------|
| `index.html` | Markup: nav, canvas stage, captions, loader |
| `src/main.ts` | Boot: pick variant → preload frames → start scroll engine |
| `src/sequence.ts` | `FrameSequence`: preload `ImageBitmap`s + cover-draw to canvas |
| `src/scroll.ts` | GSAP ScrollTrigger, matchMedia, caption reveals |
| `src/frames.ts` | **Auto-generated** manifest (frame count + URL builder) |
| `scripts/extract-frames.mjs` | One-shot ffmpeg → WebP pipeline |
| `public/frames/{desktop,mobile}/*.webp` | The committed frame sequences |

## Local development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build to /dist
npm run preview  # serve the built /dist
```

## Regenerating frames

The frames are committed, so you don't need ffmpeg to run the site. To re-extract (e.g. tweak
quality or frame count), put the source video at `ScrollVideo/Gallery des trois bornes.mp4` and:

```bash
# requires ffmpeg + ffprobe on PATH (winget install Gyan.FFmpeg)
npm run extract-frames
```

Tune `TARGET_FRAMES` / `quality` at the top of `scripts/extract-frames.mjs`. The script rewrites
`src/frames.ts` with the new count. The source `.mp4` is gitignored (too large for GitHub).

## Deploying to GitHub Pages

A GitHub Actions workflow (`.github/workflows/deploy.yml`) builds and publishes on every push to
`main`. **One-time setup:**

1. On GitHub: **Settings → Pages → Build and deployment → Source: `GitHub Actions`**.
2. Push to `main` — the workflow builds and deploys automatically.
3. Site goes live at `https://<your-username>.github.io/DynamicScrolling/`.

`vite.config.ts` uses `base: './'` (relative URLs), so it works under the `/DynamicScrolling/`
sub-path without hard-coding the repo name.
