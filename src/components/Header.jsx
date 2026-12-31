"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MENU } from "@/data/brand";
import { gsap, LIFTED, prefersStill, useGSAP } from "@/lib/gsap";
import { cue } from "@/lib/opening";
import { sceneTone, usePick, useStore } from "@/lib/store";
import Go from "./Go";
import Logo from "./Logo";
import Pill from "./Pill";
import Roll from "./Roll";

export default function Header() {
  const root = useRef(null);
  const { menu, entered, band, set } = usePick("menu", "entered", "band", "set");
  const tone = useStore((state) => state.band ?? sceneTone(state));
  const [top, setTop] = useState(true);
  const pathname = usePathname();
  const home = pathname === "/", booking = pathname === "/viewing", plan = pathname.startsWith("/residence");
  const unfolded = home && top && !menu;

  useEffect(() => {
    const read = () => setTop(window.scrollY < 90);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);

  // The names rise letter by letter, and sink again when the page moves on
  useGSAP(
    () => {
      const letters = "[data-nav] [data-letter]", away = { yPercent: 125 }, moving = { ...LIFTED, clearProps: "willChange", overwrite: true };
      // Folded, the names are out of the layout: a change of ink would restyle every letter
      const show = (shown) => gsap.set("[data-nav] ul", { display: shown ? "flex" : "none" });
      if (unfolded) show(true);
      if (!entered) gsap.set(letters, away);
      else if (prefersStill()) gsap.set(letters, unfolded ? { yPercent: 0 } : away);
      else if (unfolded) gsap.to(letters, { ...moving, yPercent: 0, duration: 1, stagger: 0.012, delay: cue("nav") });
      else gsap.to(letters, { ...moving, ...away, duration: 0.45, stagger: 0.004, ease: "power3.in", onComplete: show, onCompleteParams: [false] });
    },
    { scope: root, dependencies: [entered, unfolded] },
  );

  useGSAP(
    () => {
      if (!entered || prefersStill()) return;
      gsap
        .timeline()
        .fromTo("[data-call]", { clipPath: "inset(0% 50% 0% 50% round 99px)" }, { clipPath: "inset(0% 0% 0% 0% round 99px)", duration: 1, ease: "swift", clearProps: "clipPath" }, cue("call"))
        .from("[data-call] [data-letter]", { yPercent: 125, ...LIFTED, duration: 0.9, stagger: 0.014 }, cue("call") + 0.35)
        .fromTo("[data-bars]", { clipPath: "inset(0% 0% 0% 100%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.8, ease: "swift", clearProps: "clipPath" }, cue("menu"));
    },
    { scope: root, dependencies: [entered] },
  );

  return (
    <header
      ref={root}
      data-tone={tone}
      inert={!entered}
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-6 px-gutter py-5 md:py-6 ${entered ? "" : "invisible"} ${menu ? "text-burgundy md:text-mist" : "text-(--ink)"}`}
    >
      {/* Over an opaque section, whatever scrolls beneath the header fades out first */}
      {["dark", "light"].map((tone) => (
        <span
          key={tone}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-[150%] bg-linear-to-b from-40% to-transparent transition-opacity duration-500 ${tone === "dark" ? "from-mist" : "from-black"} ${band === tone && !menu ? "" : "opacity-0"}`}
        />
      ))}
      {/* On a phone on its side, a floor's panel is beneath the logo and the model beneath the menu */}
      <Logo className={plan && !menu ? "squat:text-burgundy" : ""} />

      {/* The full navigation is there on arrival, then folds into the menu */}
      <nav data-nav aria-label="Main" inert={!unfolded} className={`absolute left-1/2 hidden -translate-x-1/2 transition-colors duration-700 xl:block ${unfolded ? "pointer-events-auto" : ""}`}>
        <ul className="flex gap-8">
          {MENU.slice(0, 5).map(({ label, href }) => (
            <li key={label}>
              <Go href={href} className="label group relative block py-1.5">
                <Roll>{label}</Roll>
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px origin-right scale-x-0 bg-current transition-transform duration-500 ease-vida group-hover:origin-left group-hover:scale-x-100" />
              </Go>
            </li>
          ))}
        </ul>
      </nav>

      <div className="pointer-events-auto flex items-center gap-4 md:gap-6">
        <div data-call className={`max-md:hidden ${menu || booking ? "invisible" : ""}`}>
          <Pill href="/viewing">Book a private viewing</Pill>
        </div>
        <button
          type="button"
          aria-expanded={menu}
          aria-controls="menu"
          aria-label={menu ? "Close menu" : "Open menu"}
          onClick={() => set({ menu: !menu })}
          className={`group relative grid size-11 place-items-center transition-colors duration-700 ${menu ? "text-burgundy" : booking ? "roomy:text-burgundy" : ""}`}
        >
          <span data-bars aria-hidden="true" className="relative block h-4 w-6.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="absolute inset-x-0 h-[2.5px] bg-current transition-[top,rotate,scale,opacity] duration-500 ease-vida"
                style={menu ? { top: 7, rotate: i === 0 ? "45deg" : i === 2 ? "-45deg" : "0deg", opacity: i === 1 ? 0 : 1 } : { top: i * 7 }}
              />
            ))}
          </span>
        </button>
      </div>
    </header>
  );
}
