"use client";

import { useEffect, useRef, useState } from "react";
import { CHAPTERS, STOPS } from "@/data/story";
import { gsap, prefersStill, useGSAP } from "@/lib/gsap";
import { cue } from "@/lib/opening";
import { followTo, scrollTo, storyMoment } from "@/lib/scroll";
import { useStore } from "@/lib/store";

const LENS = 144; // height of the swell, in pixels
const PITCH = 8; //  distance between two marks

// The swell's outline: a bell lying on its side against the edge of the screen
const BELL = `polygon(${Array.from({ length: 33 }, (_, i) => {
  const t = i / 32;
  return `${(100 - 100 * Math.sin(t * Math.PI) ** 2.4).toFixed(1)}% ${(t * 100).toFixed(1)}%`;
}).join(",")})`;
const marks = (colour) => ({ backgroundImage: `linear-gradient(${colour} 1px, transparent 1px)`, backgroundSize: `100% ${PITCH}px` });

/** What stands where along the page: the film's chapters, then each named section. */
function readPlaces(limit) {
  const film = [...CHAPTERS.map(({ rail, from }) => [rail, from]), [STOPS.at(-1).label, STOPS.at(-1).from]]
    .map(([name, at]) => ({ name, y: storyMoment(at) }))
    .filter(({ y }) => y !== null);
  const sections = [...document.querySelectorAll("[data-place]")].map((element) => ({ name: element.dataset.place, y: element.getBoundingClientRect().top + window.scrollY }));
  return [...film, ...sections].map(({ name, y }) => ({ name, at: Math.min(1, y / limit) }));
}

/**
 * The scrollbar, drawn as the scale along the edge of a sheet. The gold line
 * runs down it with the page, and the marks swell where its tip passes. Click
 * to travel, drag to scrub. It sits beside the native scroll, so the wheel,
 * the keyboard and screen readers never notice it.
 */
export default function Ruler() {
  const root = useRef(null);
  const [places, setPlaces] = useState([]);
  const [label, setLabel] = useState("");
  const [held, setHeld] = useState(false);
  const entered = useStore((s) => s.entered);
  const shown = useStore((s) => s.entered && !s.menu);
  const api = useRef(null);

  useEffect(() => {
    const element = root.current;
    const find = (name) => element.querySelector(`[data-${name}]`);
    const [track, fill, tip, lens, swell, sheet, tag] = ["track", "fill", "tip", "lens", "swell", "sheet", "tag"].map(find);
    let limit = 0, length = 0, top = 0, list = [], held = null, resting = 0;

    const nameAt = (at) => list.findLast((place) => at >= place.at - 0.002)?.name ?? `${Math.round(at * 100)}%`;
    const draw = (at) => {
      const y = at * length, box = Math.round(y - LENS / 2);
      fill.style.transform = `scaleY(${at})`;
      tip.style.transform = `translate3d(0, ${y}px, 0)`;
      lens.style.transform = `translate3d(0, ${box}px, 0)`;
      sheet.style.transform = `translate3d(0, ${-box}px, 0)`;
    };
    const breathe = (size, duration = 0.5) => gsap.to(swell, { scaleX: size, duration, ease: "power3.out", overwrite: true });
    const place = (y, at) => {
      tag.style.transform = `translate3d(0, ${y}px, 0)`;
      setLabel(nameAt(at));
    };

    const measure = () => {
      limit = document.documentElement.scrollHeight - window.innerHeight;
      ({ height: length, top } = track.getBoundingClientRect());
      const idle = limit < 8;
      element.style.visibility = idle ? "hidden" : "";
      if (idle) return;
      list = readPlaces(limit);
      setPlaces((before) => (JSON.stringify(before) === JSON.stringify(list) ? before : list));
      draw(Math.min(1, window.scrollY / limit));
    };
    const onScroll = () => {
      if (limit < 8 || held?.dragging) return;
      const at = gsap.utils.clamp(0, 1, window.scrollY / limit);
      draw(at);
      if (held) place(at * length, at);
      if (!resting) breathe(1);
      clearTimeout(resting);
      resting = setTimeout(() => {
        resting = 0;
        if (!element.matches(":hover")) breathe(0.42, 1.1);
      }, 260);
    };

    const share = (event) => gsap.utils.clamp(0, 1, (event.clientY - top) / length);
    api.current = {
      onPointerEnter: () => breathe(1),
      onPointerLeave: () => !held && breathe(0.42, 1.1),
      onPointerDown(event) {
        if (event.button) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        const at = share(event), now = window.scrollY / limit;
        const grabbed = Math.abs(at - now) * length < 16;
        held = { from: event.clientY, grip: grabbed ? at - now : 0, dragging: false };
        setHeld(true);
        if (grabbed) return;
        // A click close to a named mark goes to exactly there
        const near = list.find((mark) => Math.abs(mark.at - at) * length < 7);
        const target = (near?.at ?? at) * limit;
        scrollTo(target, { duration: Math.min(4.5, 1.2 + (Math.abs(target - window.scrollY) / window.innerHeight) * 0.3) });
      },
      onPointerMove(event) {
        const at = share(event);
        if (held && Math.abs(event.clientY - held.from) > 3) held.dragging = true;
        if (!held?.dragging) return void (held || place(at * length, at));
        const to = gsap.utils.clamp(0, 1, at - held.grip);
        draw(to);
        place(to * length, to);
        followTo(to * limit);
      },
      onPointerUp() {
        held = null;
        setHeld(false);
      },
    };
    api.current.onPointerCancel = api.current.onPointerUp;

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    observer.observe(track);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      clearTimeout(resting);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // It is ruled from the top down as the site opens
  useGSAP(
    () => {
      if (!entered || prefersStill()) return;
      gsap.from("[data-track]", { clipPath: "inset(0% -1rem 100% -1rem)", duration: 1.5, ease: "vida", delay: cue("rail"), clearProps: "clipPath" });
    },
    { scope: root, dependencies: [entered] },
  );

  const relay = (name) => (event) => api.current?.[name](event);

  return (
    <div
      ref={root}
      aria-hidden="true"
      data-cursor="bare"
      onPointerEnter={relay("onPointerEnter")}
      onPointerLeave={relay("onPointerLeave")}
      onPointerDown={relay("onPointerDown")}
      onPointerMove={relay("onPointerMove")}
      onPointerUp={relay("onPointerUp")}
      onPointerCancel={relay("onPointerCancel")}
      className={`group fixed inset-y-0 right-0 z-30 hidden w-[max(1.1rem,calc(var(--spacing-gutter)-0.9rem))] touch-none transition-opacity duration-700 select-none mouse:block ${shown ? "" : "pointer-events-none opacity-0"}`}
    >
      <div data-track className="absolute inset-y-6 right-2 left-0">
        {/* A taupe that reads on mist and on black alike */}
        <div className="absolute inset-y-0 right-0 w-1.5 opacity-70" style={marks("#8f7a6b")} />
        {places.map(({ name, at }) => (
          <span key={name + at} className="absolute right-0 h-[1.5px] w-3 bg-[#8f7a6b]" style={{ top: `${at * 100}%` }} />
        ))}
        <span className="absolute inset-y-0 right-0 w-px bg-[#8f7a6b]" />
        <span data-fill className="absolute inset-y-0 right-0 w-0.5 origin-top bg-gold" style={{ transform: "scaleY(0)" }} />

        <div data-lens className="absolute top-0 right-0 w-full max-w-9 will-change-transform" style={{ height: LENS }}>
          <div data-swell className="absolute inset-0 origin-right overflow-hidden" style={{ clipPath: BELL, transform: "scaleX(0.42)" }}>
            <div data-sheet className="absolute inset-x-0 top-0 h-lvh will-change-transform" style={marks("#d9922a")} />
          </div>
        </div>
        <span data-tip className="absolute top-0 right-0 will-change-transform">
          <span className="absolute -top-1.5 -right-[5px] size-3 rounded-full border border-burgundy/40 bg-[#fff3d8] shadow-[0_0_8px_3px_#f0a93c,0_0_24px_8px_rgb(240_169_60/0.4)] transition-[scale] duration-500 ease-glide group-hover:scale-125" />
        </span>

        <span data-tag className="absolute top-0 right-full">
          <span className={`label absolute right-1 -translate-y-1/2 rounded-full bg-burgundy px-3.5 py-2 text-[0.6rem]! whitespace-nowrap text-mist shadow-lg transition-[opacity,translate] duration-400 ease-glide ${held ? "" : "translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"}`}>{label}</span>
        </span>
      </div>
    </div>
  );
}
