"use client";

import Image from "next/image";
import { STOPS } from "@/data/story";
import { playTo } from "@/lib/scroll";
import { useStore } from "@/lib/store";

/** Four stops along the film. Each one plays through everything on the way. */
export default function Dock() {
  const stop = useStore((s) => s.stop);
  return (
    <nav aria-label="Jump to a scene" className="pointer-events-none absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-10 flex justify-center px-4 squat:bottom-3 short:bottom-[max(0.75rem,env(safe-area-inset-bottom))]">
      <ul data-dock data-tone="light" className="pointer-events-auto flex items-center gap-1 max-[24rem]:gap-0 rounded-2xl border border-white/10 bg-coal/82 p-1.5 text-mist">
        {STOPS.map(({ label, at, image }, i) => {
          const current = i === stop;
          return (
            <li key={label}>
              <button
                type="button"
                aria-current={current ? "true" : undefined}
                onClick={() => playTo(at)}
                className={`group flex items-center rounded-xl p-1 transition-colors duration-500 md:pr-3.5 ${current ? "bg-white/14 min-[22.5rem]:pr-3.5" : "hover:bg-white/8"}`}
              >
                <span className={`relative block h-9 w-12 overflow-hidden rounded-lg ring-1 transition-shadow duration-500 ${current ? "ring-gold" : "ring-white/15"}`}>
                  <Image src={image} alt="" fill sizes="96px" className={`object-cover transition-[scale,opacity] duration-700 ease-glide group-hover:scale-110 ${current ? "" : "opacity-65 group-hover:opacity-100"}`} />
                </span>
                <span className={`label ml-2.5 text-[0.62rem]! max-md:sr-only ${current ? "min-[22.5rem]:max-md:not-sr-only min-[22.5rem]:max-md:ml-2.5" : "text-mist/65"}`}>{label}</span>
              </button>
            </li>
          );
        })}
        <li aria-hidden="true" className="flex items-center gap-1 px-2.5 max-md:hidden">
          {STOPS.map(({ label }, i) => (
            <span key={label} className={`h-[3px] rounded-full transition-[width,background-color] duration-600 ease-vida ${i === stop ? "w-4 bg-gold" : "w-1.5 bg-white/30"}`} />
          ))}
        </li>
      </ul>
    </nav>
  );
}
