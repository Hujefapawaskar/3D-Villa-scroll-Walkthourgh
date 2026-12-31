import { gsap, LIFTED, prefersStill, SplitText, SWING, useGSAP } from "./gsap";
import { cue } from "./opening";
import { useStore } from "./store";

/**
 * How the words of a page come in: the letters of [data-title] swing up, the
 * lines of [data-text] rise after them and everything marked data-enter
 * follows. It waits for the opening, or else `wait` seconds for the page
 * transition to clear. `when` holds it back; it plays again when `again` changes.
 */
export function useEntrance(root, { when = true, wait, again }) {
  const go = useStore((s) => s.entered) && when;
  useGSAP(
    () => {
      if (!go || prefersStill()) return;
      const title = SplitText.create("[data-title]", { type: "lines,words,chars", mask: "lines" });
      const text = SplitText.create("[data-text]", { type: "lines", mask: "lines", aria: "none" });
      const whole = () => [title, text].forEach((split) => split.revert()); // whole again, the words can rewrap
      const timeline = gsap.timeline({ delay: cue("title", wait), onComplete: whole });
      timeline.from(title.chars, { ...SWING, ...LIFTED, stagger: 0.018, duration: 1.2 }, 0);
      if (text.lines.length) timeline.from(text.lines, { yPercent: 118, ...LIFTED, stagger: 0.09, duration: 1.1 }, 0.3);
      timeline.from("[data-enter]", { autoAlpha: 0, y: 20, stagger: 0.06, duration: 0.85 }, 0.25);
      return whole;
    },
    { scope: root, dependencies: [go, again], revertOnUpdate: true },
  );
}
