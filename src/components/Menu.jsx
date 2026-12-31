"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BRAND, MENU } from "@/data/brand";
import { gsap, prefersStill, useGSAP } from "@/lib/gsap";
import { usePick } from "@/lib/store";
import { cover } from "@/three/stage";
import FillScreen from "./FillScreen";
import Go from "./Go";
import NightSwitch from "./NightSwitch";
import Roll from "./Roll";

/**
 * The full-screen menu: a black drawing sheet on the left that shows where each
 * link leads, and the links themselves on warm stone to the right.
 */
export default function Menu() {
  const root = useRef(null);
  const timeline = useRef(null);
  const { menu, set } = usePick("menu", "set");
  const pathname = usePathname();
  const [shown, setShown] = useState(0);

  useGSAP(
    () => {
      timeline.current = gsap
        .timeline({ paused: true, defaults: { ease: "swift" }, onComplete: () => cover("menu", true), onReverseComplete: () => gsap.set(root.current, { visibility: "hidden" }) })
        .set(root.current, { visibility: "visible" }, 0)
        .fromTo("[data-side=links]", { yPercent: 100 }, { yPercent: 0, duration: 0.95 }, 0)
        .fromTo("[data-side=sheet]", { yPercent: -100 }, { yPercent: 0, duration: 0.95 }, 0)
        .fromTo("[data-rule=y]", { scaleY: 0 }, { scaleY: 1, duration: 0.9, stagger: 0.08, ease: "vida" }, 0.45)
        .fromTo("[data-rule=x]", { scaleX: 0 }, { scaleX: 1, duration: 0.9, stagger: 0.08, ease: "vida" }, 0.45)
        .fromTo("[data-frame]", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.95 }, 0.5)
        .fromTo("[data-link]", { yPercent: 115 }, { yPercent: 0, duration: 1, stagger: 0.06, ease: "glide" }, 0.55)
        .fromTo("[data-late]", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.05, ease: "glide" }, 0.85);
    },
    { scope: root },
  );

  useEffect(() => {
    const pace = prefersStill() ? 40 : 1;
    if (menu) {
      timeline.current.timeScale(pace).play();
      const onKey = (event) => {
        if (event.key !== "Escape") return;
        set({ menu: false });
        document.querySelector("[aria-controls=menu]")?.focus();
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
    cover("menu", false);
    timeline.current.timeScale(1.5 * pace).reverse();
  }, [menu, set]);

  return (
    <div id="menu" ref={root} role="dialog" aria-modal="true" aria-label="Menu" inert={!menu} data-lenis-prevent className="fixed inset-0 z-40 overflow-hidden md:grid md:grid-cols-2" style={{ visibility: "hidden" }}>
      <div data-side="sheet" data-tone="light" className="relative hidden bg-black text-mist md:block">
        <span data-rule="y" aria-hidden="true" className="absolute inset-y-0 left-[20%] w-px origin-top bg-white/14" />
        <span data-rule="y" aria-hidden="true" className="absolute inset-y-0 left-[80%] w-px origin-top bg-white/14" />
        <span data-rule="x" aria-hidden="true" className="absolute inset-x-0 top-[24%] h-px origin-left bg-white/14" />
        <span data-rule="x" aria-hidden="true" className="absolute inset-x-0 top-[76%] h-px origin-left bg-white/14" />
        <div data-frame className="absolute inset-x-[20%] top-[24%] bottom-[24%] overflow-hidden">
          {MENU.map(({ label, image }, i) => (
            <Image
              key={label}
              src={image}
              alt=""
              fill
              sizes="32vw"
              className={`object-cover transition-[opacity,scale] duration-900 ease-glide ${i === shown ? "scale-100 opacity-100" : "scale-110 opacity-0"}`}
            />
          ))}
        </div>
        <p data-late className="absolute bottom-[calc(24%-2.6rem)] left-[20%] font-display text-lg tracking-wide">{MENU[shown].note}</p>
        <p data-late className="absolute right-[20%] bottom-[calc(24%-2.4rem)] text-sm tabular-nums text-mist/60 max-lg:hidden">
          0{shown + 1} / 0{MENU.length}
        </p>
      </div>

      <div data-side="links" data-tone="dark" className="flex h-full flex-col justify-between overflow-y-auto bg-dune px-gutter pt-28 pb-8 text-burgundy md:pt-32 squat:pt-20 squat:pb-5">
        <nav aria-label="Menu">
          <ul className="max-md:squat:columns-2">
            {MENU.map(({ label, href }, i) => (
              <li key={label} className="rise-mask break-inside-avoid">
                <Go
                  data-link
                  href={href}
                  aria-current={href === pathname ? "page" : undefined}
                  onPointerEnter={() => setShown(i)}
                  onFocus={() => setShown(i)}
                  className="group flex w-fit items-baseline gap-4 text-[clamp(min(2.4rem,11.4vw),min(5.6vw,9.2dvh),6.4rem)] leading-[1.08] squat:text-[clamp(1.7rem,8.4dvh,2.4rem)] font-light tracking-[-0.045em] uppercase"
                >
                  <span className="transition-[translate,opacity] duration-600 ease-glide group-hover:translate-x-3 group-focus-visible:translate-x-3">
                    <Roll className="leading-[1.08]!">{label}</Roll>
                  </span>
                  <span aria-hidden="true" className="size-3 self-center rounded-full bg-gold opacity-0 transition-opacity duration-400 group-hover:opacity-100 group-focus-visible:opacity-100" />
                </Go>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-10 flex flex-wrap items-end justify-between gap-6 squat:mt-5">
          <div data-late className="space-y-1.5 text-sm md:squat:hidden">
            <a href={`mailto:${BRAND.email}`} className="reach block underline-offset-4 hover:underline">
              {BRAND.email}
            </a>
            <p className="text-burgundy/65">{BRAND.office.join(", ")}</p>
          </div>
          <div data-late className="flex items-center gap-3">
            <FillScreen />
            <NightSwitch named />
          </div>
        </div>
      </div>
    </div>
  );
}
