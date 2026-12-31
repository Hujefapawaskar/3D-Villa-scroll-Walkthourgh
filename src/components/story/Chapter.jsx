"use client";

import { Fragment, useEffect, useRef } from "react";
import { gsap, LIFTED, prefersStill, SplitText, SWING, useGSAP } from "@/lib/gsap";
import { cue } from "@/lib/opening";
import { onProgress } from "@/three/stage";

// Where each kind of piece waits before it enters, and where it goes when it leaves
const PIECES = {
  label: { below: { opacity: 0, x: 18, y: 0 }, above: { opacity: 0, x: 0, y: -8 }, rest: { opacity: 1, x: 0, y: 0 } },
  title: { below: SWING, above: { yPercent: -118, rotate: -4 }, rest: { yPercent: 0, rotate: 0 } },
  text: { below: { yPercent: SWING.yPercent }, above: { yPercent: -118 }, rest: { yPercent: 0 } },
};
const isUp = (piece) => gsap.getProperty(piece, "yPercent") < SWING.yPercent; // it has at least begun to rise
const drift = () => Math.min(64, window.innerHeight * 0.06); // pixels the words travel while their chapter is on screen

const LEAVE = 0.6; // seconds in which a letter is gone
/** The chapter that left last, and when it will be gone. The next one waits for that, so that their words never cross. */
const former = { chapter: null, gone: 0 };

/** Starts a timeline in place of the last one, so that a fast scroll can interrupt words half way in. */
function begin(motion, moving, at, delay = 0) {
  motion.current?.kill();
  motion.current = gsap
    .timeline({ delay, onComplete: () => gsap.set(moving, { clearProps: "willChange" }) })
    .timeScale(prefersStill() ? 50 : 1)
    .set(moving, { ...LIFTED }, at);
  return motion.current;
}

/**
 * One set of words over the film. The label closes up behind a gold line, the
 * letters of the title swing up out of a mask and the text follows line by
 * line; all of it leaves upwards. In between, the words drift with the scroll.
 */
export default function Chapter({ eyebrow, title, text, from, to, active, first, last }) {
  const root = useRef(null);
  const pieces = useRef({});
  const motion = useRef(null);
  const Heading = first ? "h1" : "h2";

  const { contextSafe } = useGSAP(
    () => {
      const split = (name, options, take) =>
        SplitText.create(`[data-${name}]`, {
          ...options,
          autoSplit: true,
          onSplit(self) {
            pieces.current[name] = self[take];
            gsap.set(self[take], { ...PIECES[name][root.current.dataset.active === "true" ? "rest" : "below"] });
          },
        });
      const splits = [split("label", { type: "chars", aria: "none" }, "chars"), split("title", { type: "lines,words,chars", mask: "lines" }, "chars"), split("text", { type: "lines", mask: "lines", aria: "none" }, "lines")];
      gsap.set("[data-tick]", { scaleX: 0 });
      return () => splits.forEach((one) => one.revert());
    },
    { scope: root },
  );

  useEffect(() => {
    if (prefersStill()) return;
    const drifting = root.current.querySelector("[data-drift]");
    return onProgress((p) => {
      if (p < from - 0.05 || p > to + 0.05) return;
      const through = first ? p / to : (p - from) / (to - from);
      drifting.style.transform = `translate3d(0, ${((first ? 0 : 0.5) - through * (last ? 0.5 : 1)) * drift()}px, 0)`;
    });
  }, [from, to, first, last]);

  // Leaving is a layout effect: it comes before whoever enters in the same moment, and has to wait
  useGSAP(
    () => {
      if (active) return;
      const { label, title, text } = pieces.current;
      // What has not come up yet stays below, rather than cross the lines on its way out
      const letters = title.filter(isUp), lines = text.filter(isUp);
      const timeline = begin(motion, [...label, ...letters, ...lines], 0)
        .to(label, { ...PIECES.label.above, duration: 0.3, stagger: 0.006, ease: "power2.in" }, 0)
        .to("[data-tick]", { scaleX: 0, duration: 0.4, ease: "power2.in" }, 0);
      if (lines.length) timeline.to(lines, { ...PIECES.text.above, duration: 0.5, stagger: 0.05, ease: "power3.in" }, 0);
      if (!letters.length) return;
      timeline.to(letters, { ...PIECES.title.above, duration: LEAVE, stagger: 0.007, ease: "power3.in" }, 0);
      Object.assign(former, { chapter: root.current, gone: gsap.ticker.time + LEAVE });
    },
    { scope: root, dependencies: [active] },
  );

  useEffect(() => {
    if (!active) return;
    contextSafe(() => {
      const { label, title, text } = pieces.current;
      const wait = former.chapter === root.current || prefersStill() ? 0 : Math.max(0, former.gone - gsap.ticker.time);
      begin(motion, [...label, ...title, ...text], cue("label"), wait)
        .to("[data-tick]", { scaleX: 1, duration: 0.8, ease: "vida" }, cue("label"))
        .fromTo(label, PIECES.label.below, { ...PIECES.label.rest, duration: 0.7, stagger: 0.02, ease: "glide" }, cue("label") + 0.15)
        .fromTo(title, PIECES.title.below, { ...PIECES.title.rest, duration: 1.2, stagger: 0.018, ease: "glide" }, cue("title", 0.05))
        .fromTo(text, PIECES.text.below, { ...PIECES.text.rest, duration: 1.1, stagger: 0.1, ease: "glide" }, cue("text", 0.4));
    })();
  }, [active, contextSafe]);

  return (
    <div
      ref={root}
      data-active={active}
      className={`pointer-events-none absolute inset-x-gutter max-w-[46rem] ${active ? "transition-colors duration-700" : ""} text-(--ink) beside:left-[calc(var(--spacing-gutter)+4.5rem)] ${last ? "stacked:top-36 beside:top-[17%] squat:top-21 short:top-24" : "stacked:bottom-29 beside:top-1/2 beside:-translate-y-[58%] squat:top-21 squat:translate-y-0 short:bottom-23"} squat:left-gutter`}
    >
      <div data-drift>
        <p className="label mb-4 flex items-center gap-3 text-(--accent) md:mb-6 squat:hidden short:hidden">
          <span data-tick aria-hidden="true" className="h-px w-7 shrink-0 origin-left bg-gold" />
          <span className="sr-only">{eyebrow}</span>
          <span data-label aria-hidden="true">
            {eyebrow}
          </span>
        </p>
        <Heading data-title className={`display ${last ? "text-title max-[22.5rem]:text-[1.6rem]" : first ? "text-headline" : "max-w-[12ch] text-headline"}`}>
          {title.split("\n").map((line, i) => (
            <Fragment key={line}>
              {i > 0 && <br />}
              {line}
            </Fragment>
          ))}
        </Heading>
        <p data-text className={`mt-4 max-w-[30ch] text-lead leading-snug md:mt-7 squat:mt-3 squat:text-base ${last ? "short:hidden" : ""}`}>
          {text}
        </p>
      </div>
    </div>
  );
}
