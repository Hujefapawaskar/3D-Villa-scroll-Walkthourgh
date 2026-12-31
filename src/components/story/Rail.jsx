"use client";

import { useEffect, useRef } from "react";
import { CHAPTERS } from "@/data/story";
import { useStore } from "@/lib/store";
import { onProgress } from "@/three/stage";

const number = (i) => String(i + 1).padStart(2, "0");

/** The rail on the left: where you are, how far through it, and what is next. */
export default function Rail() {
  const fill = useRef(null);
  const at = useRef(0);
  const chapter = useStore((s) => s.chapter);
  if (chapter >= 0) at.current = chapter;
  const current = at.current;

  useEffect(
    () =>
      onProgress((p) => {
        const i = CHAPTERS.findLastIndex((c) => p >= c.from);
        const from = CHAPTERS[i].from, to = CHAPTERS[i + 1]?.from ?? 1;
        if (fill.current) fill.current.style.transform = `scaleY(${Math.min(1, (p - from) / (to - from))})`;
      }),
    [],
  );

  return (
    <div data-rail aria-hidden="true" className="absolute top-1/2 left-gutter flex -translate-y-1/2 flex-col items-center gap-3 text-(--ink) transition-colors duration-700 stacked:hidden squat:hidden">
      <span className="text-[0.68rem] font-semibold tabular-nums text-(--accent)">{number(current)}</span>
      <span className="relative h-32 w-px bg-(--hair)">
        <span ref={fill} className="absolute -inset-x-px inset-y-0 origin-top bg-gold will-change-transform" />
      </span>
      <span className="label text-[0.6rem]! [writing-mode:vertical-rl]">{CHAPTERS[current].rail}</span>
      <span className={`text-[0.68rem] tabular-nums transition-opacity duration-500 ${current + 1 < CHAPTERS.length ? "opacity-65" : "opacity-0"}`}>{number(current + 1)}</span>
    </div>
  );
}
