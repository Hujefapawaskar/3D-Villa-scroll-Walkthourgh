"use client";

import { fillScreen, useFullscreen } from "@/lib/fullscreen";

export const FillGlyph = ({ full = false, className = "size-4" }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={`fill-none stroke-current ${className}`} strokeWidth="1.5" strokeLinejoin="round">
    <path d={full ? "M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5" : "M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5"} />
  </svg>
);

/** Fills the screen and leaves it again. Absent where the browser cannot do it. */
export default function FillScreen({ className = "" }) {
  const { possible, full } = useFullscreen();
  if (!possible) return null;
  const label = full ? "Leave full screen" : "Enter full screen";
  return (
    <button type="button" aria-label={label} title={label} onClick={() => fillScreen(!full)} className={`grid size-11 place-items-center rounded-full bg-coal/75 text-mist transition-colors duration-400 hover:bg-gold hover:text-burgundy ${className}`}>
      <FillGlyph full={full} />
    </button>
  );
}
