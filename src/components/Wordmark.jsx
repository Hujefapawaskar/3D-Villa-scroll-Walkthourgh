"use client";

import { useRef } from "react";
import { BRAND } from "@/data/brand";
import { gsap, LIFTED, prefersStill, useGSAP } from "@/lib/gsap";

const REACH = 1.6; // how many letters to each side the pointer empties

/**
 * The name across the foot of the page. The scroll raises it as a drawing in
 * gold line, at the end of the page it fills with stone, and wherever the
 * pointer goes the letters empty back to the drawing.
 */
export default function Wordmark() {
  const root = useRef(null);
  const empty = useRef(null);

  const { contextSafe } = useGSAP(
    () => {
      if (prefersStill()) return;
      gsap.from("[data-giant]", {
        yPercent: 112,
        rotate: 7,
        transformOrigin: "0% 100%",
        ...LIFTED,
        stagger: 0.05,
        ease: "power2.out",
        scrollTrigger: { trigger: root.current, start: "top bottom", end: "clamp(bottom bottom+=30)", scrub: 0.5 },
      });
      gsap.fromTo(
        "[data-fill]",
        { "--hollow": 100 },
        { "--hollow": 0, duration: 1.3, stagger: 0.055, ease: "vida", scrollTrigger: { trigger: root.current, start: "clamp(bottom bottom+=60)", toggleActions: "play none none reverse" } },
      );
      empty.current = gsap.utils.toArray("[data-fill]").map((letter) => ({ letter, to: gsap.quickTo(letter, "--near", { duration: 0.7, ease: "power3.out" }) }));
    },
    { scope: root },
  );

  const follow = contextSafe((event) => {
    if (event.pointerType !== "mouse") return;
    empty.current?.forEach(({ letter, to }) => {
      const { left, width } = letter.getBoundingClientRect();
      const away = Math.abs(event.clientX - left - width / 2) / (window.innerWidth / BRAND.name.length);
      to(100 * Math.max(0, 1 - away / REACH));
    });
  });
  const leave = () => empty.current?.forEach(({ to }) => to(0));

  return (
    <p ref={root} aria-hidden="true" onPointerMove={follow} onPointerLeave={leave} className="relative flex justify-between overflow-clip px-gutter pt-[max(0.3em,9svh)] font-display text-colossal leading-[0.8] uppercase">
      {[...BRAND.name].map((letter, i) =>
        letter === " " ? (
          <span key={i} className="w-[0.12em]" />
        ) : (
          <span key={i} data-giant className="relative block pb-[0.06em]">
            <span className="text-transparent [-webkit-text-stroke:1px_var(--color-gold)]">{letter}</span>
            <span data-fill className="absolute inset-0 will-change-transform [clip-path:inset(calc(max(var(--hollow),var(--near))*1%)_-10%_-10%_-10%)]" style={{ "--hollow": 0, "--near": 0 }}>
              {letter}
            </span>
          </span>
        ),
      )}
    </p>
  );
}
