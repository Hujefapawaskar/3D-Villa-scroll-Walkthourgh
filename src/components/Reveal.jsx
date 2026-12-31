"use client";

import { useRef } from "react";
import { gsap, LIFTED, prefersStill, SplitText, SWING, useGSAP } from "@/lib/gsap";

/**
 * How each kind of text arrives. With `scrub` the scroll itself moves it, there
 * and back; without, it plays when it comes into view and rewinds on the way up.
 */
const MOTIONS = {
  // Display type: letters swing up out of a mask
  letters: {
    split: { type: "lines,words,chars", mask: "lines" },
    from: { ...SWING, ...LIFTED },
    stagger: 0.18,
    scrub: 0.6,
    start: "top 96%",
    end: "clamp(top 60%)",
  },
  // Reading text: a faint draft, inked word by word
  ink: {
    split: { type: "words", aria: "none" },
    from: { opacity: 0.13 },
    stagger: 0.25,
    scrub: 0.4,
    start: "top 90%",
    end: "clamp(bottom 62%)",
  },
  // Labels: the letters close up behind a short gold line
  track: { split: { type: "chars", aria: "none" }, from: { opacity: 0, x: 18, ...LIFTED }, stagger: 0.03, duration: 0.8, start: "clamp(top 92%)" },
};

/**
 * Text that arrives with the scroll. The words themselves stay whole for screen
 * readers. `within` names a parent whose place on screen is what counts instead.
 */
export default function Reveal({ as: Tag = "p", by, within, start, end, className = "", children, ...rest }) {
  const root = useRef(null);

  useGSAP(
    () => {
      if (prefersStill()) return;
      const { split: options, from, stagger, duration = 1, scrub, ...range } = MOTIONS[by];
      const text = root.current.querySelector("[data-text]") ?? root.current;
      const split = SplitText.create(text, {
        ...options,
        autoSplit: true,
        onSplit(self) {
          const pieces = by === "ink" ? self.words : self.chars;
          const scrollTrigger = { trigger: within ? root.current.closest(within) : root.current, start: start ?? range.start, end: end ?? range.end, ...(scrub ? { scrub } : { toggleActions: "play none none reverse" }) };
          if (scrub) return gsap.from(pieces, { ...from, duration, stagger, ease: by === "ink" ? "none" : "power2.out", scrollTrigger });
          return gsap
            .timeline({ scrollTrigger })
            .from("[data-tick]", { scaleX: 0, duration: 0.9, ease: "vida" }, 0)
            .from(pieces, { ...from, duration, stagger }, 0.2);
        },
      });
      return () => split.revert();
    },
    { scope: root },
  );

  // Loose letters would be spelled out, so a label carries a whole copy for screen readers
  if (by === "track")
    return (
      <Tag ref={root} className={`flex items-center gap-3 ${className}`} {...rest}>
        <span data-tick aria-hidden="true" className="h-px w-7 shrink-0 origin-left bg-gold" />
        <span className="sr-only">{children}</span>
        <span data-text aria-hidden="true">
          {children}
        </span>
      </Tag>
    );
  return (
    <Tag ref={root} className={className} {...rest}>
      {children}
    </Tag>
  );
}
