import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { FrameSequence } from "./sequence";

gsap.registerPlugin(ScrollTrigger);

interface CaptionRange {
  el: HTMLElement;
  start: number; // progress fraction [0,1] where it becomes fully visible
  end: number; // progress fraction where it starts leaving
}

/**
 * Wires scroll progress to (a) the canvas frame index and (b) caption reveals.
 * A single pinned ScrollTrigger with `scrub` drives everything so frames and
 * text stay perfectly in sync. matchMedia handles responsive/reduced-motion.
 */
export function initScroll(sequence: FrameSequence): void {
  const scrolly = document.querySelector<HTMLElement>("#scrolly")!;
  const stage = document.querySelector<HTMLElement>("#stage")!;
  const nav = document.querySelector<HTMLElement>("#nav")!;
  const hint = document.querySelector<HTMLElement>("#scrollHint")!;

  const captions: CaptionRange[] = Array.from(
    document.querySelectorAll<HTMLElement>(".caption")
  ).map((el) => ({
    el,
    start: parseFloat(el.dataset.start ?? "0"),
    end: parseFloat(el.dataset.end ?? "1"),
  }));

  // Fade each caption in over the first 6% of its window and out over the last 6%.
  const FADE = 0.05;
  const captionOpacity = (c: CaptionRange, p: number): number => {
    if (p < c.start - FADE || p > c.end + FADE) return 0;
    if (p < c.start) return (p - (c.start - FADE)) / FADE; // fading in
    if (p > c.end) return 1 - (p - c.end) / FADE; // fading out
    return 1; // fully visible
  };

  const proxy = { frame: 0 };
  const lastFrame = Math.max(0, sequence.count - 1);

  const render = (progress: number) => {
    sequence.draw(proxy.frame);
    for (const c of captions) {
      const o = Math.max(0, Math.min(1, captionOpacity(c, progress)));
      c.el.style.opacity = String(o);
      // slight upward drift as it appears, for a "slide-up" feel
      c.el.style.transform = `translateY(${(1 - o) * 28}px)`;
    }
    // hide the scroll hint as soon as we move
    hint.style.opacity = progress > 0.02 ? "0" : "";
    // darken the nav once past the hero
    nav.classList.toggle("nav--solid", progress > 0.04);
  };

  const mm = gsap.matchMedia();

  // Shared setup for both breakpoints; only the scroll length differs.
  const build = (scrub: number, endDistance: string) => {
    const tween = gsap.to(proxy, {
      frame: lastFrame,
      ease: "none",
      scrollTrigger: {
        trigger: scrolly,
        start: "top top",
        end: endDistance,
        scrub,
        pin: stage,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => render(self.progress),
      },
    });
    render(0);
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  };

  mm.add(
    {
      isDesktop: "(min-width: 769px)",
      isMobile: "(max-width: 768px)",
      reduceMotion: "(prefers-reduced-motion: reduce)",
    },
    (ctx) => {
      const { isMobile, reduceMotion } = ctx.conditions as Record<string, boolean>;

      if (reduceMotion) {
        // Accessibility fallback: no pin/scrub. Show a mid still, reveal all captions.
        sequence.draw(Math.floor(lastFrame / 2));
        captions.forEach((c) => {
          c.el.style.opacity = "1";
          c.el.style.transform = "none";
          c.el.style.position = "static";
        });
        stage.classList.add("stage--static");
        hint.style.display = "none";
        return;
      }

      // Longer scroll distance on desktop = slower, smoother scrub.
      const endDistance = isMobile ? "+=420%" : "+=600%";
      const scrub = isMobile ? 0.6 : 1;
      return build(scrub, endDistance);
    }
  );

  // Keep canvas crisp on rotate/resize; ScrollTrigger recalculates pin lengths.
  const onResize = () => {
    sequence.resize();
    ScrollTrigger.refresh();
  };
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", onResize);
}
