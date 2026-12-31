"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { stillOf } from "@/data/tour";
import { prefersStill } from "@/lib/gsap";

/** Every room of the home as a strip of frames, in the order one would walk them. */
export default function Strip({ home, scene, onPick, onPoint }) {
  const list = useRef(null);

  // The room one is standing in stays in view
  useEffect(() => {
    const strip = list.current, frame = strip.querySelector("[aria-current]");
    const centre = () => strip.scrollTo({ left: frame.offsetLeft - (strip.clientWidth - frame.offsetWidth) / 2, behavior: prefersStill() ? "auto" : "smooth" });
    centre();
    const settled = setTimeout(centre, 520); // once its name has opened out
    return () => clearTimeout(settled);
  }, [home.id, scene]);

  return (
    <nav aria-label="Rooms" data-tone="light" className="pointer-events-auto max-w-full overflow-hidden rounded-2xl border border-white/10 bg-coal/82">
      <ul ref={list} data-lenis-prevent className="relative flex gap-1 overflow-x-auto overscroll-x-contain p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {home.scenes.map(({ id, name }) => {
          const current = id === scene;
          return (
            <li key={id} className="shrink-0">
              <button
                type="button"
                title={current ? undefined : name}
                aria-label={name}
                aria-current={current ? "true" : undefined}
                onClick={() => onPick(id)}
                onPointerEnter={() => onPoint(id)}
                onFocus={() => onPoint(id)}
                className={`group flex items-center rounded-xl p-1 transition-colors duration-500 ${current ? "bg-white/14" : "hover:bg-white/8"}`}
              >
                <span className={`relative block h-9 w-13 overflow-hidden rounded-lg ring-1 transition-shadow duration-500 ${current ? "ring-gold" : "ring-white/15"}`}>
                  <Image src={stillOf(home.id, id)} alt="" fill sizes="104px" className={`object-cover transition-[scale,opacity] duration-700 ease-glide group-hover:scale-110 ${current ? "" : "opacity-70 group-hover:opacity-100"}`} />
                </span>
                <span className={`grid transition-[grid-template-columns] duration-500 ease-vida ${current ? "grid-cols-[1fr]" : "grid-cols-[0fr]"}`}>
                  <span className="label min-w-0 overflow-hidden text-[0.62rem]! whitespace-nowrap text-mist">
                    <span className="block px-2.5">{name}</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
