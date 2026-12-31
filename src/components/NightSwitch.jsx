"use client";

import { usePick } from "@/lib/store";

const Sun = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current short:size-4 squat:size-4" strokeWidth="1.4" strokeLinecap="round">
    <path d="M1 12.5h14M4 12.5a4 4 0 0 1 8 0M8 3v2M2.8 6.2l1.3 1.3M13.2 6.2l-1.3 1.3" />
  </svg>
);
const Moon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-current short:size-4 squat:size-4">
    <path d="M13.6 10.2A6 6 0 0 1 5.8 2.4a6 6 0 1 0 7.8 7.8Z" />
  </svg>
);

/** Sunset or midnight. It relights the whole scene. On small screens only the sun and the moon are left, unless `named`. */
export default function NightSwitch({ named, className = "" }) {
  const { night, set } = usePick("night", "set");
  return (
    <div role="radiogroup" data-tone="light" aria-label="Time of day" className={`relative grid grid-cols-2 rounded-full border border-white/12 bg-coal/80 p-1 text-mist ${className}`}>
      <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-gold transition-transform duration-700 ease-vida ${night ? "translate-x-full" : ""}`} />
      {[
        ["Sunset", false, Sun],
        ["Midnight", true, Moon],
      ].map(([label, value, Icon]) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={night === value}
          onClick={() => set({ night: value })}
          className={`label relative flex h-9 items-center justify-center gap-2 px-4 text-[0.64rem]! short:px-3.5 squat:px-3.5 transition-colors duration-500 ${night === value ? "text-burgundy" : "text-mist/75 hover:text-mist"}`}
        >
          <Icon />
          <span className={named ? "" : "short:sr-only squat:sr-only"}>{label}</span>
        </button>
      ))}
    </div>
  );
}
