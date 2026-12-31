"use client";

import Image from "next/image";
import { useRef } from "react";

const EDGE = 14; // how far a name reaches past its line when it hangs to one side
const SIDES = {
  centre: { left: "50%", transform: "translateX(-50%)" },
  right: { left: `calc(50% - ${EDGE}px)` },
  left: { right: `calc(50% - ${EDGE}px)` },
};

/**
 * A hotspot: a door standing ajar on a gold ring, with a line rising to the name
 * of the room beyond. Pointing at it swings the door and unfolds a picture of
 * that room. Marzipano places it; its origin is the doorway itself.
 */
export default function Doorway({ name, image, flag: { stem, side }, quiet, chosen, order, onWalk, onPoint }) {
  const pressed = useRef(null);
  return (
    <div className={`transition-opacity duration-300 ${quiet && !chosen ? "opacity-0" : ""}`}>
      <button
        type="button"
        aria-label={`Walk to the ${name}`}
        onPointerEnter={() => onPoint(true)}
        onPointerLeave={() => onPoint(false)}
        onPointerDown={({ clientX, clientY }) => (pressed.current = [clientX, clientY])}
        onClick={({ detail, clientX, clientY }) => {
          // A drag can start and end on a doorway, because the doorway travels with it
          const [x, y] = pressed.current ?? [clientX, clientY];
          if (!detail || Math.hypot(clientX - x, clientY - y) < 7) onWalk();
        }}
        className="group/door absolute grid size-14 -translate-1/2 animate-[appear_0.7s_both] place-items-center rounded-full"
        style={{ animationDelay: `${0.35 + order * 0.09}s` }}
      >
        <span aria-hidden="true" className="absolute inset-1.5 animate-[ripple_2.8s_var(--ease-glide)_infinite] rounded-full border border-gold" />
        <span aria-hidden="true" className={`absolute inset-1.5 rounded-full border-[1.5px] border-gold shadow-[0_4px_18px_rgb(12_5_7/0.45)] transition-[background-color,scale] duration-500 ease-glide group-hover/door:scale-112 group-hover/door:bg-gold group-focus-visible/door:bg-gold ${chosen ? "scale-112 bg-gold" : "bg-burgundy/80"}`} />
        <svg viewBox="0 0 24 24" aria-hidden="true" className={`relative size-7 fill-none stroke-current transition-colors duration-500 group-hover/door:text-burgundy group-focus-visible/door:text-burgundy ${chosen ? "text-burgundy" : "text-gold"}`} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 20h17M6.5 20V4h11v16" />
          <path d="M6.5 4l8 2.2v11.6l-8 2.2z" className={`origin-[6.5px_12px] fill-current transition-transform duration-600 ease-glide group-hover/door:scale-x-45 group-focus-visible/door:scale-x-45 ${chosen ? "scale-x-20!" : ""}`} strokeWidth="1" />
        </svg>

        <span aria-hidden="true" className="absolute bottom-[calc(100%-0.375rem)] left-1/2 w-px origin-bottom animate-[rise_0.8s_var(--ease-glide)_both] bg-gold" style={{ height: stem, animationDelay: `${0.55 + order * 0.09}s` }} />
        <span aria-hidden="true" className="absolute block w-max overflow-hidden rounded-xl bg-burgundy/92 text-mist shadow-xl" style={{ bottom: `calc(100% - 0.375rem + ${stem}px)`, ...SIDES[side] }}>
          <span className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-600 ease-glide mouse:group-hover/door:grid-rows-[1fr] group-focus-visible/door:grid-rows-[1fr]">
            <span className="block min-h-0 overflow-hidden">
              <span className="relative block h-28 w-0 min-w-full overflow-hidden transition-[width] duration-600 ease-glide mouse:group-hover/door:w-44 group-focus-visible/door:w-44">
                <Image src={image} alt="" fill sizes="176px" className="object-cover" />
              </span>
            </span>
          </span>
          <span className="label flex items-center justify-between gap-3 px-3.5 py-2 text-[0.6rem]! compact:px-3 compact:py-1.5">
            {name}
            <svg viewBox="0 0 14 10" className="h-2.5 w-3.5 fill-none stroke-gold" strokeWidth="1.5">
              <path d="M0 5h12.5M8.5 1l4 4-4 4" />
            </svg>
          </span>
        </span>
      </button>
    </div>
  );
}

/**
 * Hangs the names so that none covers another, another's line or another's ring.
 * A name can sit over its line or hang to either side of it, on a line as short
 * as it can be. Of all the ways to do that, the tidiest is taken.
 */
export function hangFlags(doors, scale) {
  const RING = 24, HEIGHT = 30, GAP = 4, SHORTEST = 26, TALLEST = 200;
  const turn = Math.PI * 2 * scale;
  const meet = (a, b) => {
    const round = Math.round((b[0] - a[0]) / turn) * turn; // a room has no left or right end
    return a[0] + round < b[2] + GAP && b[0] < a[2] + round + GAP && a[1] < b[3] + GAP && b[1] < a[3] + GAP;
  };
  const spots = doors
    .map(({ yaw, pitch, name }, index) => ({ index, x: yaw * scale, y: pitch * scale, width: 56 + name.length * 7.3 }))
    .sort((a, b) => b.y - a.y);
  const rings = spots.map(({ x, y }) => [x - RING, y - RING, x + RING, y + RING]);

  let best = { cost: Infinity, flags: spots.map(() => ({ stem: SHORTEST, side: "centre" })) };
  const hang = (n, names, lines, flags, cost) => {
    if (cost >= best.cost) return;
    if (n === spots.length) return void (best = { cost, flags });
    const { index, x, y, width } = spots[n];
    const lefts = { centre: x - width / 2, right: x - EDGE, left: x + EDGE - width };
    for (const [side, left] of Object.entries(lefts)) {
      for (let stem = SHORTEST; stem <= TALLEST; stem += 6) {
        const bottom = y - 22 - stem;
        const name = [left, bottom - HEIGHT, left + width, bottom], line = [x, bottom, x, y - RING];
        const clear = ![...names, ...lines].some((other) => meet(name, other)) && !rings.some((ring, i) => i !== n && meet(name, ring)) && !names.some((other) => meet(line, other));
        if (!clear) continue;
        hang(n + 1, [...names, name], [...lines, line], Object.assign([...flags], { [index]: { stem, side } }), cost + stem - SHORTEST + (side === "centre" ? 0 : 8));
        break;
      }
    }
  };
  hang(0, [], [], [], 0);
  return best.flags;
}
