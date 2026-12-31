"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, prefersStill, useGSAP } from "@/lib/gsap";
import { fits, STACKED } from "@/lib/screen";
import Band from "../Band";
import Hairline from "../Hairline";
import Reveal from "../Reveal";

const STEPS = [
  { title: "Site", text: "We look for ground that already has a reason to stop: a ridge, a clearing, a change in the wind. The house comes after." },
  { title: "Light", text: "Openings are set by the sun in June and again in December. At Villa 07, the last hour of daylight reaches the front door." },
  { title: "Material", text: "Travertine, limestone and thermowood. Three materials, used thick enough to grow old in." },
  { title: "Water", text: "The pool sits level with the terrace and in line with the hall, so the sea seems to begin at your feet." },
  { title: "Handover", text: "One team from first sketch to keys. The people who drew the house are the people who walk you through it." },
];
// Beside the picture the whole screen is for reading; on a tall one, only what is left below it
const byShape = (below, beside) => () => (fits(STACKED) ? below : beside);
const DRAWN = { start: byShape("top 98%", "top 84%"), end: byShape("top 66%", "top 42%") };
const INKED = { start: byShape("top 99%", "top 88%"), end: byShape("bottom 80%", "bottom 62%") };
const IMAGES = ["/stills/dusk.webp", "/stills/lounge.webp", "/stills/dining.webp", "/stills/pool.webp", "/stills/arrival.webp"];

/** How the houses are made, on paper. The picture stays in view and changes with the step being read. */
export default function About() {
  const root = useRef(null);

  useGSAP(
    () => {
      const frames = gsap.utils.toArray("[data-frame]");
      const steps = gsap.utils.toArray("[data-step]");
      if (!prefersStill())
        gsap.fromTo("[data-window]", { clipPath: "inset(38% 26% 38% 26%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: "[data-window]", start: "top 92%", end: "top 18%", scrub: true } });

      // The scroll itself draws each picture up, and rolls the number over, as its step climbs into place
      steps.forEach((step, i) => {
        if (!i) return;
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: step, ...DRAWN, scrub: true } })
          .fromTo(step.querySelector("[data-roll]"), { yPercent: 0 }, { yPercent: -50 }, 0)
          .fromTo(frames[i], { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)" }, 0)
          .fromTo(frames[i].firstElementChild, { scale: 1.25 }, { scale: 1 }, 0)
          .fromTo(frames[i - 1].firstElementChild, { yPercent: 0 }, { yPercent: -9, immediateRender: false }, 0);
      });
    },
    { scope: root },
  );

  return (
    <Band id="about" data-place="About" tone="dark" className="bg-mist text-burgundy">
      <div ref={root} className="px-gutter pt-28 pb-28 md:pt-44 md:pb-44 squat:pt-28 squat:pb-20">
        <div className="grid gap-8 beside:grid-cols-12">
          <Reveal by="track" className="label self-start pt-3 text-gold-deep beside:col-span-3">
            About
          </Reveal>
          {/* Above the paper that the picture below carries over its head */}
          <Reveal as="h2" by="letters" className="display relative z-20 max-w-[17ch] text-headline beside:col-span-9">
            We start with the view and work back to the door.
          </Reveal>
        </div>

        <div className="mt-20 grid gap-12 md:mt-36 beside:grid-cols-12 squat:mt-16 squat:gap-8">
          {/* On a tall screen the steps pass beneath the picture, so the paper continues above it */}
          <div className="stacked:contents beside:col-span-6 lg:beside:col-span-5">
            <div className="sticky z-10 bg-mist stacked:top-22 stacked:h-[40svh] stacked:shadow-[0_-6rem_0_var(--color-mist)] beside:top-[12svh] beside:h-[76svh] squat:top-20 squat:h-[calc(100svh-6rem)]">
              <div data-window className="absolute inset-0 overflow-hidden">
                {IMAGES.map((src) => (
                  <div key={src} data-frame className="absolute inset-0 overflow-hidden">
                    <Image src={src} alt="" fill sizes="(min-aspect-ratio: 11/10) 45vw, 100vw" className="object-cover" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <ol className="beside:col-span-6 lg:beside:col-start-7">
            {STEPS.map(({ title, text }, i) => (
              <li key={title} data-step className="beside:min-h-[66svh] beside:last:min-h-[76svh]">
                <Hairline />
                <div className="grid grid-cols-[clamp(4rem,9vw,9rem)_1fr] items-baseline pt-5 pb-14">
                  <span aria-hidden="true" className="flex h-[1em] overflow-clip text-[clamp(2.4rem,5vw,5rem)] leading-none font-light tracking-[-0.06em] tabular-nums">
                    0
                    <span data-roll={i > 0 || undefined} className={i ? "block h-[2em] motion-reduce:-translate-y-1/2" : "block"}>
                      {i > 0 && <span className="block">{i}</span>}
                      <span className="block">{i + 1}</span>
                    </span>
                  </span>
                  <div>
                    <Reveal as="h3" by="letters" end={byShape("top 78%", "top 64%")} className="text-title font-light tracking-[-0.035em]">
                      {title}
                    </Reveal>
                    <Reveal by="ink" {...INKED} className="mt-4 max-w-[36ch] text-lead leading-relaxed text-burgundy/85">
                      {text}
                    </Reveal>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Band>
  );
}
