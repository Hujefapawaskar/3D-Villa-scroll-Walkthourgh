"use client";

import { useEffect, useRef } from "react";
import { CHAPTERS, floorsOpen, HOLD, LENGTH, PAPER, STOPS } from "@/data/story";
import { FOREVER, gsap, prefersStill, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cue } from "@/lib/opening";
import { between, HEADER, watchSize } from "@/lib/screen";
import { destination, setStoryRange } from "@/lib/scroll";
import { getStore, sceneTone, useStore } from "@/lib/store";
import { arrival } from "@/lib/navigation";
import { cover, cutTo, onProgress, stage } from "@/three/stage";
import NightSwitch from "../NightSwitch";
import Pill from "../Pill";
import Chapter from "./Chapter";
import Comet from "./Comet";
import Dock from "./Dock";
import FloorOverlay from "./FloorOverlay";
import Rail from "./Rail";
import ResidenceCard from "./ResidenceCard";
import ScrollCue from "./ScrollCue";

const chapterAt = (p) => CHAPTERS.findIndex((c) => p >= c.from && p < c.to);

/** Turns the running progress into the few facts React needs. */
function tell(p = stage.progress) {
  const { chapter, stop, paper, open, set } = getStore();
  const here = chapterAt(p), end = destination();
  // On a journey the film plays by itself, without words, until it comes to those it is bound for
  const passing = end !== null && chapterAt(end) !== here;
  const next = {
    chapter: passing ? -1 : here,
    stop: STOPS.findLastIndex((s) => p >= s.from - 1e-6),
    paper: p < PAPER[0] || p > PAPER[1],
    open: !passing && floorsOpen(p),
  };
  if (next.chapter !== chapter || next.stop !== stop || next.paper !== paper || next.open !== open) set(next);
}

/**
 * The scroll film. This section only supplies height; the scene is fixed behind
 * it and the words are fixed in front, until the next section slides over both.
 */
export default function Story() {
  const root = useRef(null);
  const tone = useStore(sceneTone);
  const chapter = useStore((s) => s.chapter);
  const stop = useStore((s) => s.stop);
  const entered = useStore((s) => s.entered);
  const settled = useStore((s) => s.entered && !s.returning); // the film is where it should be
  const begun = useStore((s) => s.begun);
  const last = chapter === CHAPTERS.length - 1 && stop === STOPS.length - 1;

  useGSAP(
    () => {
      const follow = ({ progress }) => (stage.target = stage.bookmark = Math.min(1, progress * (1 + HOLD)));
      const film = ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: follow, onRefresh: follow });
      setStoryRange(() => ({ start: film.start, end: film.start + (film.end - film.start) / (1 + HOLD) }));
      // Once the next section has slid all the way over, the scene can rest
      ScrollTrigger.create({
        trigger: root.current,
        start: "bottom top",
        end: FOREVER,
        onToggle({ isActive }) {
          cover("sections", isActive);
          stage.bookmark = isActive ? 2 : 1;
        },
      });
      // Below its end the film stands still, but its words have to hear of a journey that starts there
      ScrollTrigger.create({ trigger: root.current, start: "top top", end: FOREVER, onUpdate: () => tell() });
      return () => {
        setStoryRange(null);
        cover("sections", false);
      };
    },
    { scope: root },
  );

  // The controls come last: the rail is drawn down, the dock comes up, its frames follow, then the call to scroll
  useGSAP(
    () => {
      if (!entered || prefersStill()) return;
      gsap
        .timeline()
        .fromTo("[data-rail]", { clipPath: "inset(0% -20px 100% -20px)" }, { clipPath: "inset(0% -20px 0% -20px)", duration: 1.1, ease: "vida", clearProps: "clipPath" }, cue("rail"))
        .from("[data-dock]", { y: 110, duration: 1.1 }, cue("dock"))
        .from("[data-dock] > li", { y: 34, autoAlpha: 0, duration: 0.9, stagger: 0.07, clearProps: "all" }, cue("dock") + 0.2)
        .from("[data-cue]", { y: 40, scale: 0.8, autoAlpha: 0, duration: 1.1, clearProps: "all" }, cue("scroll", 0.6));
    },
    { scope: root, dependencies: [entered] },
  );

  // On tall screens the camera fits the house between the header, the words and the controls
  useEffect(() => {
    const words = root.current.querySelectorAll("[data-active]"), card = root.current.querySelector("aside");
    const first = words[0], last = words[words.length - 1];
    return watchSize([root.current.firstElementChild, first, last, card], () => {
      stage.free.first = between(HEADER, first.offsetTop);
      stage.free.last = between(last.offsetTop + last.offsetHeight, card.offsetTop);
    });
  }, []);

  // Coming back from a floor, the camera flies home; behind the veil it simply cuts
  useEffect(() => {
    const flying = arrival.kind === "flight";
    if (!flying) stage.focus = 0;
    cutTo(flying ? 1 : stage.target);
    gsap.to(stage, { focus: 0, duration: flying ? 2.2 : 0, ease: "vida", overwrite: "auto" });
  }, []);

  useEffect(
    () =>
      onProgress((p) => {
        const { begun, set } = getStore();
        if (p > 0.004 && !begun) set({ begun: true });
        tell(p);
      }),
    [],
  );

  return (
    <section ref={root} data-tone={tone} data-hint={begun ? undefined : "Scroll to begin"} aria-label="Villa 07, from blueprint to horizon" style={{ height: `${LENGTH * 100}svh` }}>
      <div className={`scene-ui fixed inset-x-0 top-0 h-svh ${entered ? "" : "opacity-0"}`}>
        {/* Scrims keep the words readable over the finished house */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${tone === "dark" ? "opacity-0" : "opacity-100"}`}>
          <div className="absolute inset-y-0 left-0 w-3/5 bg-linear-to-r from-coal/72 via-coal/52 via-55% to-transparent stacked:hidden" />
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-coal/75 to-transparent stacked:h-3/5 beside:h-2/5" />
          <div className="absolute inset-x-0 top-0 bg-linear-to-b from-coal/60 to-transparent stacked:h-2/5 beside:h-40" />
        </div>

        {/* On tall screens the opening words stand over the plan, which fades out beneath them */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-linear-to-t from-[#d3cabd] from-30% to-transparent transition-opacity duration-1000 beside:hidden ${tone === "dark" && chapter === 0 ? "opacity-85" : "opacity-0"}`} />

        <FloorOverlay />
        <Comet />
        <Rail />
        {CHAPTERS.map((data, i) => (
          <Chapter key={data.id} {...data} first={i === 0} last={i === CHAPTERS.length - 1} active={settled && chapter === i} />
        ))}

        <div inert={stop < 2} className={`absolute top-22 right-gutter z-10 transition-[opacity,translate] duration-700 ease-vida md:top-26 ${stop < 2 ? "translate-y-3 opacity-0" : ""}`}>
          <NightSwitch />
        </div>

        <ScrollCue shown={settled && !begun} />
        <ResidenceCard shown={last} />
        <div inert={!last} className={`pointer-events-none absolute inset-x-0 bottom-26 z-10 flex justify-center transition-[opacity,translate] duration-700 ease-vida compact:hidden ${last ? "" : "translate-y-4 opacity-0"}`}>
          <Pill href="/viewing" className="pointer-events-auto">
            Book a private viewing
          </Pill>
        </div>
        <Dock />
      </div>
    </section>
  );
}
