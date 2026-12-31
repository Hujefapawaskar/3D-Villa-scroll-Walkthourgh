"use client";

import { useRef } from "react";
import { BRAND } from "@/data/brand";
import { gsap, prefersStill, useGSAP } from "@/lib/gsap";
import { cue } from "@/lib/opening";
import { useStore } from "@/lib/store";
import Go from "./Go";
import Roll from "./Roll";

// Each path counts as 100 long: GSAP rounds pixel values, so a length of 1 would only jump
const drawn = { strokeDasharray: 100, strokeDashoffset: 0 }, undrawn = { strokeDasharray: 100, strokeDashoffset: 100 };

/**
 * The mark is a plan of one room, with the gold line entering through its door.
 * It is drawn as the site opens, and its line is drawn again when pointed at.
 * The name beside it arrives from the opening screen (see Preloader).
 */
export default function Logo({ className = "" }) {
  const root = useRef(null);
  const entered = useStore((s) => s.entered);

  const { contextSafe } = useGSAP(
    () => {
      if (!entered || prefersStill()) return;
      gsap
        .timeline({ delay: cue("mark") })
        .fromTo("[data-walls]", undrawn, { ...drawn, duration: 1, ease: "vida" }, 0)
        .fromTo("[data-line]", undrawn, { ...drawn, duration: 0.8, ease: "vida" }, 0.55);
    },
    { scope: root, dependencies: [entered] },
  );
  const redraw = contextSafe(() => {
    if (!prefersStill()) gsap.fromTo("[data-line]", undrawn, { ...drawn, duration: 0.9, ease: "vida", overwrite: true });
  });

  return (
    <div ref={root} className="pointer-events-auto">
      <Go href="/" aria-label={`${BRAND.name}, home`} onPointerEnter={redraw} className={`group flex items-center gap-3.5 transition-colors duration-700 ${className}`}>
        <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0 fill-none" strokeWidth="1.6">
          <path data-walls pathLength="100" d="M13 29H3V3h26v26H19" stroke="currentColor" />
          <path data-line pathLength="100" d="M16 31V17l7-7" className="stroke-gold" strokeWidth="2.2" />
        </svg>
        <span data-name className="font-display text-[1.02rem] tracking-[0.16em] uppercase max-[22rem]:hidden">
          <Roll>{BRAND.name}</Roll>
        </span>
      </Go>
    </div>
  );
}
