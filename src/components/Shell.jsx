"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { memo, useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { arrival, goToSection, watchHistory } from "@/lib/navigation";
import { holdScroll, scrollTo, startScroll } from "@/lib/scroll";
import { usePick, useStore } from "@/lib/store";
import { revealPage } from "@/lib/veil";
import { cutTo, stage } from "@/three/stage";
import { aim, FLOOR_POSES } from "@/three/timeline";
import Header from "./Header";
import Cursor from "./Cursor";
import Menu from "./Menu";
import Poster from "./Poster";
import Preloader from "./Preloader";
import Ruler from "./Ruler";
import Veil from "./Veil";

// A handle for testing and for rendering stills; it is not in the production build
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") window.__br = { stage, cutTo, aim, FLOOR_POSES, store: useStore };

const nextFrame = () => new Promise(requestAnimationFrame);

const Experience = memo(dynamic(() => import("@/three/Experience"), { ssr: false }));

// Made once, so that a change in the shell does not render them again
const above = (
  <>
    <Header />
    <Menu />
  </>
);
const beyond = (
  <>
    <Ruler />
    <Preloader />
    <Veil />
    <Cursor />
  </>
);

/** Everything that outlives a page: the 3D scene, the scroll, the header and the transitions. */
export default function Shell({ children }) {
  const pathname = usePathname();
  const { entered, opened, menu, night, failed, ready, set } = usePick("entered", "opened", "menu", "night", "failed", "ready", "set");

  useEffect(() => startScroll(), []);
  useEffect(() => holdScroll(menu || !opened), [menu, opened]);

  useEffect(() => {
    gsap.to(stage, { night: night ? 1 : 0, duration: 1.6, ease: "vida", overwrite: "auto" });
  }, [night]);

  // The model leans a little towards the pointer
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const heading = gsap.quickTo(stage.orbit, "heading", { duration: 1.4, ease: "power3.out" });
    const pitch = gsap.quickTo(stage.orbit, "pitch", { duration: 1.4, ease: "power3.out" });
    const move = (event) => {
      if (stage.dragging) return;
      heading((event.clientX / innerWidth - 0.5) * 0.07);
      pitch((event.clientY / innerHeight - 0.5) * -0.025);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  // Once and for all, so that it hears of a change before the router does, which renders the new page in the same event
  useEffect(() => watchHistory(), []);

  // A page has just been swapped in: put the scroll where it belongs, then unveil it
  useEffect(() => {
    const { kind, hash, popped } = arrival;
    const direct = kind ? hash : window.location.hash;
    let live = true;
    arrival.from = pathname;
    document.documentElement.removeAttribute("data-leaving");
    set({ room: null });
    const arrive = async () => {
      await nextFrame();
      if (!live) return;
      ScrollTrigger.refresh();
      if (popped) {
        // The browser puts the scroll back by itself, now that the page is as tall as it was
        await nextFrame();
        await nextFrame();
        if (!live) return;
        if (kind === "veil") cutTo(stage.target);
        set({ returning: false });
      } else if (direct) goToSection(direct, { instant: true });
      else if (kind) scrollTo(0, { instant: true });
      await revealPage();
      if (live) Object.assign(arrival, { hash: "", kind: null, popped: false });
    };
    arrive();
    return () => (live = false);
  }, [pathname, set]);

  return (
    <>
      <a href="#content" inert={!entered} className="label sr-only z-80 rounded-full bg-gold px-5 py-3 text-burgundy focus:not-sr-only focus:fixed focus:top-4 focus:left-4">
        Skip to content
      </a>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-lvh">
        <Experience />
        {(failed || (entered && !ready)) && <Poster />}
      </div>
      {above}
      <main id="content" inert={menu || !entered} className="relative">
        {children}
      </main>
      {beyond}
    </>
  );
}
