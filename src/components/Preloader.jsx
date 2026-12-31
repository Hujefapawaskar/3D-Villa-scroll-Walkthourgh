"use client";

import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/data/brand";
import { gsap, LIFTED, prefersStill, useGSAP } from "@/lib/gsap";
import { fillScreen, useFullscreen } from "@/lib/fullscreen";
import { startOpening } from "@/lib/opening";
import { usePick } from "@/lib/store";
import { cover, stage } from "@/three/stage";
import { FillGlyph } from "./FillScreen";

const COLUMNS = [31, 69];
const ROWS = [27, 51, 57, 84];
const PATIENCE = 30000; // after this long the site opens on a still instead

/**
 * The opening. A drawn grid, a loading rule and a choice: full screen, or as the
 * window is. Nothing on the site moves until it is made. Then two black panels
 * part to a slit, and through it the blueprint is inked and the house comes
 * together. Choosing before everything has loaded is fine; the rule finishes first.
 * What animates is held back until it can, so it is never seen before its entrance.
 *
 * The name does not leave with the panels: it flies up and becomes the header's.
 * From there lib/opening.js times the rest of the first view.
 */
export default function Preloader() {
  const root = useRef(null);
  const { loaded, ready, set } = usePick("loaded", "ready", "set");
  const [late, setLate] = useState(false);
  const [full, setFull] = useState(false); //     the rule has reached its end
  const [woken, setWoken] = useState(false); //   someone is about to choose
  const [chosen, setChosen] = useState(false);
  const [gone, setGone] = useState(false);
  const shown = useRef({ value: 0 });

  const { contextSafe } = useGSAP(
    () => {
      gsap.set("[data-held]", { visibility: "visible" });
      if (prefersStill()) return;
      gsap
        .timeline()
        .from("[data-column]", { scaleY: 0, duration: 1.3, ease: "vida", stagger: 0.12 }, 0)
        .from("[data-row]", { scaleX: 0, duration: 1.3, ease: "vida", stagger: 0.08 }, 0)
        .from("[data-letter]", { yPercent: 115, ...LIFTED, duration: 1.1, stagger: 0.035 }, 0.25)
        .from("[data-tagline]", { yPercent: 115, duration: 1 }, 0.7);
    },
    { scope: root },
  );

  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const count = element.querySelector("[data-count]"), bar = element.querySelector("[data-bar]");
    const done = ready || late;
    const tween = gsap.to(shown.current, {
      value: done ? 100 : loaded * 100,
      duration: done ? 0.7 : 1.4,
      ease: done ? "power2.inOut" : "power2.out",
      onUpdate() {
        const { value } = shown.current;
        count.textContent = Math.round(value);
        bar.style.transform = `scaleX(${value / 100})`;
      },
      onComplete: () => done && setFull(true),
    });
    return () => tween.kill();
  }, [loaded, ready, late]);

  // The scene rests while the choice is open, and wakes when a hand comes near it
  useEffect(() => {
    cover("opening", full && !woken);
    return () => cover("opening", false);
  }, [full, woken]);

  useEffect(() => {
    if (!full || !chosen) return;
    let live = true;
    const open = contextSafe(() => {
      const opening = gsap.timeline({ defaults: { ease: "swift" }, onComplete: () => setGone(true) });
      opening
        .timeScale(prefersStill() ? 20 : 1)
        // The page renders now, before anything stirs, because that takes a frame or two
        .call(() => {
          startOpening();
          set({ entered: true });
        })
        .to("[data-progress]", { autoAlpha: 0, duration: 0.4, ease: "power1.out" }, 0.1)
        .to("[data-grid]", { autoAlpha: 0, duration: 0.6, ease: "power1.out" }, 0.1)
        .to("[data-panel=top]", { yPercent: -21, duration: 1.1 }, 0.25)
        .to("[data-panel=bottom]", { yPercent: 21, duration: 1.1 }, 0.25)
        .to(stage, { ink: 1, duration: 3, ease: "power2.inOut" }, 0.2)
        .to(stage, { assembled: 1, duration: 2.5, ease: "vida" }, 0.75)
        .to("[data-panel=top]", { yPercent: -101, duration: 1.25 }, 1.75)
        .to("[data-panel=bottom]", { yPercent: 101, duration: 1.25 }, 1.75)
        .call(() => opening.add(flyToHeader(root.current), 1.6), null, 1.6) // measured only now, in the window as it is
        .call(() => set({ opened: true }), null, 3);
    });
    // After a rest the first frame can take a third of a second to come through; the panels wait for it
    Promise.race([stage.drawn(), new Promise((done) => setTimeout(done, 900))]).then(() => live && open());
    return () => (live = false);
  }, [full, chosen, set, contextSafe]);

  const wake = () => setWoken(true);
  const enter = async (filling) => {
    wake();
    // The window changes size here, so the opening waits until it has
    if (filling) await Promise.race([fillScreen(true), new Promise((done) => setTimeout(done, 1500))]);
    setChosen(true);
  };

  if (gone) return null;
  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={`Welcome to ${BRAND.name}`} data-tone="light" className="fixed inset-0 z-60 overflow-hidden text-mist">
      <div data-panel="top" className="absolute inset-x-0 top-0 h-[calc(50%+1px)] bg-black" />
      <div data-panel="bottom" className="absolute inset-x-0 bottom-0 h-1/2 bg-black">
        <p data-held aria-hidden="true" className="rise-mask invisible absolute inset-x-0 bottom-[16%] text-center text-sm text-mist/80">
          <span data-tagline className="inline-block">One line. An entire home.</span>
        </p>
      </div>
      <p data-held aria-hidden="true" className="invisible absolute inset-x-0 top-[13.5%] z-10 text-center font-display text-[clamp(1.6rem,3.6vw,3.6rem)] uppercase">
        {/* Pale on the panel, and below its edge in the ink of the header it flies to */}
        <span data-brand className="relative inline-block leading-[1.35] tracking-[0.16em] whitespace-pre" style={{ "--edge": "100%" }}>
          <span className="rise-mask block [clip-path:inset(0_0_calc(100%-var(--edge))_0)]">
            {[...BRAND.name].map((letter, i) => (
              <span key={i} data-letter className="inline-block">
                {letter}
              </span>
            ))}
          </span>
          <span className="absolute inset-0 text-(--landing) [clip-path:inset(var(--edge)_0_0_0)]">
            {[...BRAND.name].map((letter, i) => (
              <span key={i} className="inline-block">
                {letter}
              </span>
            ))}
          </span>
        </span>
      </p>
      <div data-grid data-held aria-hidden="true" className="invisible">
        {COLUMNS.map((x) => (
          <span key={x} data-column className="absolute inset-y-0 w-px origin-top bg-white/14" style={{ left: `${x}%` }} />
        ))}
        {ROWS.map((y) => (
          <span key={y} data-row className="absolute inset-x-0 h-px origin-left bg-white/14" style={{ top: `${y}%` }} />
        ))}
      </div>
      <div data-progress data-held aria-hidden="true" className="invisible absolute top-[54%] left-1/2 w-[33%] -translate-x-1/2 -translate-y-1/2">
        <span className="block h-[3px] bg-white/16">
          <span data-bar className="block h-full origin-left bg-gold" style={{ transform: "scaleX(0)" }} />
        </span>
        <span data-count className="absolute inset-x-0 bottom-[calc(3dvh+0.7rem)] text-center text-[0.68rem] tabular-nums text-mist/60">
          0
        </span>
      </div>

      <Choice made={chosen} onNear={wake} onMake={enter} />
    </div>
  );
}

/** The big name shrinks into the one in the header, letter for letter, and hands over as it lands. */
function flyToHeader(screen) {
  const name = screen.querySelector("[data-brand]"), panel = screen.querySelector("[data-panel=top]");
  const home = document.querySelector("header [data-name]");
  const to = home?.getBoundingClientRect(), from = name.getBoundingClientRect();
  if (!to?.width || prefersStill()) return gsap.to(name, { autoAlpha: 0, duration: 0.4 });

  name.style.setProperty("--landing", getComputedStyle(home).color);
  gsap.set(home, { visibility: "hidden" });
  return gsap.to(name, {
    x: to.left - from.left,
    y: to.top - from.top,
    scale: to.width / from.width,
    transformOrigin: "0 0",
    duration: 1.2,
    ease: "vida",
    onUpdate() {
      const { top, height } = name.getBoundingClientRect();
      const edge = gsap.utils.clamp(0, 1, (panel.getBoundingClientRect().bottom - top) / height);
      name.style.setProperty("--edge", `${edge * 100}%`);
    },
    onComplete() {
      gsap.set(name, { visibility: "hidden" });
      gsap.set(home, { clearProps: "visibility" });
    },
  });
}

const BUTTON = "label inline-flex h-12 items-center justify-center gap-3 rounded-full px-7 whitespace-nowrap transition-colors duration-500 squat:h-11";

/** Full screen or not. Where a page cannot fill the screen, as on iPhones, there is one way in. */
function Choice({ made, onNear, onMake }) {
  const { possible } = useFullscreen();
  if (possible === null) return null;
  return (
    <div inert={made} onPointerEnter={onNear} onFocus={onNear} className={`absolute inset-x-gutter top-[57%] flex h-[27%] flex-col items-center justify-center gap-4 text-center transition-opacity duration-400 squat:gap-2.5 ${made ? "opacity-0" : ""}`}>
      {possible && (
        <p className="animate-[arrive_0.9s_var(--ease-glide)_1s_both] text-sm text-mist/80">
          <span className="bg-black px-3">For the best experience, view it full screen</span>
        </p>
      )}
      <div className="flex gap-3 stacked:max-md:w-full stacked:max-md:max-w-72 stacked:max-md:flex-col">
        {possible && (
          <button type="button" onClick={() => onMake(true)} className={`${BUTTON} animate-[arrive_0.9s_var(--ease-glide)_1.1s_both] bg-gold text-burgundy shadow-glow hover:bg-[#ffbd5c]`}>
            <FillGlyph className="size-3.5" />
            Enter full screen
          </button>
        )}
        <button type="button" onClick={() => onMake(false)} className={`${BUTTON} animate-[arrive_0.9s_var(--ease-glide)_1.2s_both] border border-white/28 bg-black text-mist hover:border-gold hover:text-gold`}>
          {possible ? "Continue normally" : "Enter the residence"}
        </button>
      </div>
    </div>
  );
}
