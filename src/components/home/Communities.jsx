"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { COMMUNITIES } from "@/data/brand";
import { gsap, LIFTED, prefersStill, ScrollTrigger, SplitText, SWING, useGSAP } from "@/lib/gsap";
import Band from "../Band";

const COUNT = COMMUNITIES.length;

/**
 * Four coastlines on one strip of film. The scroll runs the strip through the
 * gate in the middle, where each frame opens up and then closes again.
 */
export default function Communities() {
  const root = useRef(null);
  const [current, setCurrent] = useState(0);

  useGSAP(
    () => {
      const frames = gsap.utils.toArray("[data-film]");
      const fills = gsap.utils.toArray("[data-fill]");
      if (!prefersStill()) {
        const words = SplitText.create("[data-word]", { type: "chars", mask: "chars" });
        gsap.from(words.chars, { ...SWING, ...LIFTED, stagger: { each: 0.18, from: "center" }, ease: "power2.out", scrollTrigger: { trigger: root.current, start: "top 62%", end: "top top", scrub: 0.6 } });
        gsap.from("[data-line]", { yPercent: 118, stagger: 0.045, duration: 1.1, scrollTrigger: { trigger: root.current, start: "top 34%", toggleActions: "play none none reverse" } });
      }

      const place = (progress) => {
        const at = progress * (COUNT - 1);
        frames.forEach((frame, i) => {
          const away = i - at;
          const near = Math.max(0, 1 - Math.abs(away));
          const size = 0.3 + 0.7 * near * near * (3 - 2 * near);
          // Neighbours wait close to the gate at a third of the size
          const shift = Math.sign(away) * (Math.min(1, Math.abs(away)) * 68 + Math.max(0, Math.abs(away) - 1) * 36);
          fills[i].style.transform = `scaleX(${gsap.utils.clamp(0, 1, 1 - away)})`; // the four lines fill up in turn
          gsap.set(frame, { yPercent: shift, scale: size, opacity: Math.abs(away) > 2.2 ? 0 : 0.35 + 0.65 * near, zIndex: Math.round(near * 10) });
        });
      };
      place(0);
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: ({ progress }) => {
          place(progress);
          setCurrent(Math.round(progress * (COUNT - 1)));
        },
      });
    },
    { scope: root },
  );

  return (
    <Band id="communities" data-place="Communities" tone="light" className="bg-black text-mist">
      <div ref={root} className="relative" style={{ height: `${COUNT * 75 + 50}svh` }}>
        {/* The moments at which each coast stands in the gate, for links that lead to one of them */}
        {COMMUNITIES.map(({ id }, i) => (
          <span key={id} id={id} aria-hidden="true" className="absolute" style={{ top: `calc((100% - 100dvh) * ${i / (COUNT - 1)})` }} />
        ))}
        <h2 className="sr-only">Four coastlines</h2>
        <div className="sticky top-0 flex h-svh items-center overflow-hidden">
          <div aria-hidden="true" className="display pointer-events-none absolute inset-x-gutter z-20 flex whitespace-nowrap stacked:top-[max(13%,6.5rem)] stacked:gap-[0.3em] stacked:text-[clamp(1.9rem,10vw,5.4rem)] beside:top-1/2 beside:-translate-y-1/2 beside:justify-between beside:text-[clamp(1.9rem,4.3vw,5.4rem)] squat:top-[47%]">
            <span data-word>Four</span>
            <span data-word>Coastlines</span>
          </div>

          <div className="absolute top-1/2 left-1/2 aspect-[16/11] -translate-1/2 stacked:w-[min(84vw,72svh)] beside:w-[min(40vw,86svh)] squat:top-[47%] squat:w-[min(38vw,72svh)] short:top-[46%] short:w-[min(80vw,54svh)]">
            {COMMUNITIES.map(({ name, image }) => (
              <div key={name} data-film className="absolute inset-0 overflow-hidden will-change-transform">
                <Image src={image} alt="" fill sizes="(min-aspect-ratio: 11/10) 42vw, 84vw" className="object-cover" />
              </div>
            ))}
          </div>

          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 h-[38svh] bg-linear-to-t from-black via-black/85 to-transparent" />
          <ol className="absolute inset-x-gutter bottom-[max(2rem,5svh)] z-20 grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4 squat:bottom-5 squat:grid-cols-4 squat:gap-x-4">
            {COMMUNITIES.map(({ name, country, at, status }, i) => (
              <li key={name} aria-current={i === current ? "true" : undefined} className={`relative border-t border-white/20 pt-3 transition-opacity duration-700 ${i === current ? "" : "opacity-60"}`}>
                <span data-fill aria-hidden="true" className="absolute inset-x-0 -top-px h-px origin-left bg-gold" />
                <p className="rise-mask">
                  <span data-line className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-semibold md:text-lg squat:text-base">{name}</span>
                    <span className="text-xs text-mist/80 max-lg:hidden">{country}</span>
                  </span>
                </p>
                <p className="rise-mask mt-1 text-xs text-mist/80 tabular-nums">
                  <span data-line className="block">{at}</span>
                </p>
                <p className={`rise-mask mt-0.5 text-xs ${i === 0 ? "text-gold" : "text-mist/80"}`}>
                  <span data-line className="block">{status}</span>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Band>
  );
}
