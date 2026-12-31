"use client";

import { useEffect, useState } from "react";
import { FLOORS, getFloor } from "@/data/residence";
import { gsap } from "@/lib/gsap";
import { opensElsewhere, useNavigate } from "@/lib/navigation";
import { useStore } from "@/lib/store";
import { overlay, stage } from "@/three/stage";
import PointerTag from "../PointerTag";

const RISING = [...FLOORS].reverse(); // painted from the ground up, as the camera looks down

/**
 * The building as a picture you can point at. Each floor is one SVG shape,
 * projected from the model every time the camera moves.
 */
export default function FloorOverlay() {
  const navigate = useNavigate();
  const floor = useStore((s) => s.floor);
  const open = useStore((s) => s.open && s.opened && !s.menu && !s.failed);
  const exploded = useStore((s) => s.stop === 3);
  const set = useStore((s) => s.set);
  const picked = floor && getFloor(floor);
  const [pointed, setPointed] = useState(false); // at the model itself, rather than at its name in the list

  useEffect(() => {
    stage.overlay = open;
    overlay.version += 1;
    if (!open) set({ floor: null });
    return () => {
      stage.overlay = false;
    };
  }, [open, set]);

  // The chosen floor lifts slightly and its lights come up
  useEffect(() => {
    for (const { id } of FLOORS) gsap.to(stage.hover, { [id]: id === floor ? 1 : 0, duration: 0.7, ease: "vida", overwrite: "auto" });
  }, [floor]);
  useEffect(() => () => void Object.assign(stage.hover, { terrace: 0, upper: 0, ground: 0 }), []);

  const register = (id) => (group) => {
    if (!group) return void overlay.floors.delete(id);
    overlay.floors.set(id, { ...overlay.floors.get(id), shapes: [...group.querySelectorAll("path")] });
    overlay.version += 1;
  };
  const registerPin = (id) => (anchor) => {
    if (anchor) overlay.floors.set(id, { ...overlay.floors.get(id), anchor });
  };

  return (
    <>
      <svg className={`absolute inset-x-0 top-0 h-lvh w-full transition-opacity duration-500 ${open ? "" : "pointer-events-none opacity-0"}`} role="group" aria-label="Pick a floor of the building">
        <defs>
          <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="9" height="9" fill="#f0a93c" fillOpacity="0.2" />
            <line x1="0" y1="0" x2="0" y2="9" stroke="#f0a93c" strokeOpacity="0.55" strokeWidth="1.4" />
          </pattern>
        </defs>
        {RISING.map(({ id, name, level, area }) => (
          <a
            key={id}
            ref={register(id)}
            href={`/residence/${id}`}
            tabIndex={open ? 0 : -1}
            aria-label={`${level}: ${name}, ${area}. Step inside`}
            onClick={(event) => {
              if (opensElsewhere(event)) return;
              event.preventDefault();
              // On touch the first tap shows the floor and the second opens it
              if (event.nativeEvent.pointerType === "touch" && floor !== id) return set({ floor: id });
              navigate(`/residence/${id}`, { flight: true });
            }}
            onPointerEnter={(event) => {
              if (event.pointerType === "touch") return;
              setPointed(true);
              set({ floor: id });
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "touch") return;
              setPointed(false);
              set({ floor: null });
            }}
            onFocus={(event) => event.currentTarget.matches(":focus-visible") && set({ floor: id })}
            onBlur={() => set({ floor: null })}
            className="outline-none"
          >
            <path fill="transparent" pointerEvents={open ? "all" : "none"} />
            <path fill="url(#hatch)" stroke="#f0a93c" strokeWidth="2" strokeLinejoin="round" pointerEvents="none" className={`transition-opacity duration-400 ${floor === id ? "opacity-100" : "opacity-0"}`} />
          </a>
        ))}
      </svg>

      {/* A pin on each floor once the model is apart */}
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${open && exploded ? "" : "opacity-0"}`}>
        {FLOORS.map(({ id }) => (
          <div key={id} ref={registerPin(id)} className="absolute top-0 left-0">
            <span className={`absolute grid size-8 -translate-1/2 place-items-center rounded-full border-2 text-lg leading-none shadow-lg transition-[background-color,color,scale] duration-400 ${floor === id ? "scale-125 border-burgundy bg-gold text-burgundy" : "border-gold bg-burgundy text-gold"}`}>+</span>
          </div>
        ))}
      </div>

      <PointerTag shown={open && Boolean(picked) && pointed}>
        {picked && (
          <>
            <p className="flex justify-between text-[0.7rem] text-mist/65">
              <span>{picked.level}</span>
              <span>{picked.area}</span>
            </p>
            <p className="display mt-1.5 text-xl">{picked.name}</p>
            <p className="label mt-3 border-t border-white/15 pt-3 text-[0.62rem]! text-gold">Step inside</p>
          </>
        )}
      </PointerTag>
    </>
  );
}
