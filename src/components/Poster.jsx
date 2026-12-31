"use client";

import { useRef } from "react";
import { usePick } from "@/lib/store";

const HOUSE = ["arrival", "arrival", "lounge", "pool", "dusk"]; // by chapter

/** Stills of the scene, composed for wide and for tall screens, for browsers that cannot draw it. */
export default function Poster() {
  const { chapter, stop, paper } = usePick("chapter", "stop", "paper");
  const recent = useRef(1);
  if (chapter > 0) recent.current = chapter;
  const shown = paper ? (stop === 3 ? "floors" : "hero") : HOUSE[recent.current];
  return ["hero", "arrival", "lounge", "pool", "dusk", "floors"].map((name) => (
    <picture key={name}>
      <source media="(min-aspect-ratio: 11/10)" srcSet={`/stills/${name}.webp`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/stills/tall/${name}.webp`} alt="" className={`absolute inset-0 size-full object-cover transition-opacity duration-900 ${name === shown ? "" : "opacity-0"}`} />
    </picture>
  ));
}
