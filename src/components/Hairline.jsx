"use client";

import { useRef } from "react";
import { gsap, prefersStill, useGSAP } from "@/lib/gsap";

/** A one-pixel rule that draws itself from the left. */
export default function Hairline({ className = "bg-burgundy/20", delay = 0 }) {
  const line = useRef(null);
  useGSAP(() => {
    if (prefersStill()) return;
    gsap.from(line.current, { scaleX: 0, duration: 1.6, delay, ease: "vida", scrollTrigger: { trigger: line.current, start: "clamp(top 94%)", toggleActions: "play none none reverse" } });
  });
  return <span ref={line} aria-hidden="true" className={`block h-px w-full origin-left ${className}`} />;
}
