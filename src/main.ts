import "./style.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FrameSequence } from "./sequence";
import { initScroll } from "./scroll";
import type { Variant } from "./frames";

gsap.registerPlugin(ScrollTrigger);

const canvas = document.querySelector<HTMLCanvasElement>("#frames")!;
const loader = document.querySelector<HTMLElement>("#loader")!;
const loaderFill = document.querySelector<HTMLElement>("#loaderFill")!;
const loaderPct = document.querySelector<HTMLElement>("#loaderPct")!;

// Pick the frame set: smaller mobile sequence for narrow / coarse-pointer devices.
const isMobileViewport = window.matchMedia("(max-width: 768px)").matches;
const variant: Variant = isMobileViewport ? "mobile" : "desktop";

// Touch devices: normalize scroll so the mobile address-bar resize doesn't break pinning.
if (window.matchMedia("(pointer: coarse)").matches) {
  ScrollTrigger.normalizeScroll(true);
}

const sequence = new FrameSequence(canvas);
sequence.resize();

async function boot() {
  try {
    await sequence.load(variant, (ratio) => {
      const pct = Math.round(ratio * 100);
      loaderFill.style.transform = `scaleX(${ratio})`;
      loaderPct.textContent = `${pct}%`;
    });
  } catch (err) {
    console.error(err);
    loaderPct.textContent = "Erreur de chargement";
    return;
  }

  // Reveal the page, then start the scroll engine.
  loader.classList.add("loader--done");
  initScroll(sequence);
  // Pin lengths depend on final layout; refresh after the loader collapses.
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

boot();
