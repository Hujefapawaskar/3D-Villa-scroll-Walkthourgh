"use client";

import { useEffect, useRef } from "react";
import { onProgress } from "@/three/stage";

// Control points as shares of the screen: from the lower left corner up towards the sun
const ROUTE = [[0.03, 0.99], [0.14, 0.95], [0.24, 0.85], [0.36, 0.76], [0.48, 0.67], [0.54, 0.6], [0.64, 0.48], [0.74, 0.36], [0.82, 0.26], [0.92, 0.17]];
const SAMPLES = 160;

/**
 * The gold line again, this time drawn across the screen by the scroll. The
 * curve is painted once; a sliding window uncovers it, so scrolling only moves
 * layers and never repaints them.
 */
export default function Comet() {
  const root = useRef(null);

  useEffect(() => {
    const element = root.current;
    const [path, head, frame, sheet] = ["path", "[data-head]", "[data-window]", "svg"].map((q) => element.querySelector(q));
    let points = null, width = 0, latest = 0;

    const draw = (p) => {
      latest = p;
      if (!points) return;
      const at = Math.min(1, p / 0.94) * SAMPLES, i = Math.min(SAMPLES - 1, Math.floor(at)), f = at - i;
      const x = points[i].x + (points[i + 1].x - points[i].x) * f, y = points[i].y + (points[i + 1].y - points[i].y) * f;
      frame.style.transform = `translate3d(${x - width}px, 0, 0)`;
      sheet.style.transform = `translate3d(${width - x}px, 0, 0)`;
      head.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      // It hands over to the plan when the model comes apart
      element.style.opacity = Math.min(1, p / 0.02) * (1 - Math.min(1, Math.max(0, (p - 0.93) / 0.04)));
    };
    const measure = new ResizeObserver(([{ contentRect }]) => {
      width = contentRect.width;
      if (!width) return void (points = null);
      const at = ROUTE.map(([x, y]) => `${(x * width).toFixed(1)} ${(y * contentRect.height).toFixed(1)}`);
      path.setAttribute("d", `M${at[0]}C${at.slice(1).join(" ")}`);
      const length = path.getTotalLength();
      points = Array.from({ length: SAMPLES + 1 }, (_, i) => path.getPointAtLength((length * i) / SAMPLES));
      draw(latest);
    });
    measure.observe(element);
    const stop = onProgress(draw);
    return () => {
      stop();
      measure.disconnect();
    };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 will-change-[opacity] stacked:hidden">
      <div data-window className="absolute inset-0 overflow-hidden will-change-transform">
        <svg className="size-full fill-none will-change-transform">
          <defs>
            <linearGradient id="comet" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#f0a93c" stopOpacity="0" />
              <stop offset="0.4" stopColor="#f0a93c" stopOpacity="0.6" />
              <stop offset="1" stopColor="#ffe3b0" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <path stroke="url(#comet)" strokeWidth="1.6" />
        </svg>
      </div>
      <span data-head className="absolute top-0 left-0 -mt-1.5 -ml-1.5 size-3 rounded-full bg-[#fff3d8] shadow-[0_0_10px_3px_#f0a93c,0_0_36px_10px_rgb(240_169_60/0.45)] will-change-transform" />
    </div>
  );
}
