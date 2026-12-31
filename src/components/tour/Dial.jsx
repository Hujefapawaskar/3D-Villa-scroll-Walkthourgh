"use client";

import { useImperativeHandle, useRef } from "react";

const TICKS = Array.from({ length: 48 }, (_, i) => (i * 360) / 48);
const point = (angle, radius) => [Math.sin(angle) * radius, -Math.cos(angle) * radius].map((n) => n.toFixed(2)).join(" ");

/**
 * The way one is facing, seen from above: the wedge is the picture, each dot a
 * doorway. Pressing it turns to the next doorway round.
 */
export default function Dial({ ref, links, onTurn }) {
  const ring = useRef(null);
  const wedge = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      look({ yaw, across }) {
        ring.current?.setAttribute("transform", `rotate(${((-yaw * 180) / Math.PI).toFixed(2)})`);
        wedge.current?.setAttribute("d", `M0 0L${point(-across / 2, 31)}A31 31 0 0 1 ${point(across / 2, 31)}Z`);
      },
    }),
    [],
  );

  return (
    <button type="button" aria-label="Turn to the next door" title="Turn to the next door" onClick={onTurn} className="group pointer-events-auto rounded-full">
      <svg viewBox="-50 -50 100 100" aria-hidden="true" className="size-24 squat:size-16 compact:size-18">
        <circle r="47" className="fill-coal/70 transition-colors duration-400 group-hover:fill-burgundy" />
        <path ref={wedge} className="fill-gold/30 stroke-gold" strokeWidth="1" strokeLinejoin="round" />
        <g ref={ring}>
          {TICKS.map((angle, i) => (
            <line key={angle} y1="-46" y2={i % 12 ? -42 : -37} transform={`rotate(${angle})`} className="stroke-mist/45" strokeWidth="1" />
          ))}
          {links.map(({ to, yaw }) => (
            <circle key={to + yaw} r="3.6" cx={Math.sin(yaw) * 31} cy={-Math.cos(yaw) * 31} className="fill-gold stroke-coal" strokeWidth="1.4" />
          ))}
        </g>
        <circle r="3" className="fill-mist" />
      </svg>
    </button>
  );
}
