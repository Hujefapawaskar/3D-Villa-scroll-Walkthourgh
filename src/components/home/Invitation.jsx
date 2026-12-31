"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, prefersStill, useGSAP } from "@/lib/gsap";
import Band from "../Band";
import Pill from "../Pill";
import Reveal from "../Reveal";

// The words are complete at the moment the picture is fully open
const WORDS = { within: "[data-place]", end: "top top" };

/** The opening slit once more, now parted by the scroll. */
export default function Invitation() {
  const root = useRef(null);
  useGSAP(
    () => {
      if (prefersStill()) return;
      const scrollTrigger = { trigger: root.current, start: "top 78%", end: "top top", scrub: true };
      gsap.fromTo("[data-slit]", { clipPath: "inset(44% 12% 44% 12%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger });
      gsap.fromTo("[data-slit] img", { scale: 1.22 }, { scale: 1, ease: "none", scrollTrigger });
      gsap.from("[data-action]", { opacity: 0, y: 22, duration: 0.9, scrollTrigger: { trigger: "[data-action]", start: "top 92%", toggleActions: "play none none reverse" } });
    },
    { scope: root },
  );

  return (
    <Band data-place="Invitation" tone="light" className="bg-black text-mist">
      <div ref={root} className="relative h-[110svh] overflow-hidden">
        <div data-slit className="absolute inset-0">
          <Image src="/stills/midnight.webp" alt="Villa 07 after dark, its pool lit from below" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-linear-to-t from-black via-black/25 to-black/35" />
        </div>
        <div className="absolute inset-x-gutter bottom-[14svh] flex flex-wrap items-end justify-between gap-8">
          <Reveal as="h2" by="letters" {...WORDS} start="top 36%" className="display max-w-[11ch] text-headline">
            Stand where the line ends.
          </Reveal>
          <div className="max-w-xs">
            <Reveal by="ink" {...WORDS} start="top 26%" className="mb-6 text-lead leading-snug text-mist/90">
              Visits are private, one party at a time. Choose the hour and we will open the doors.
            </Reveal>
            <div data-action>
              <Pill href="/viewing">Book a private viewing</Pill>
            </div>
          </div>
        </div>
      </div>
    </Band>
  );
}
