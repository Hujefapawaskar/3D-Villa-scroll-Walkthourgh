"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/**
 * A card that travels beside the mouse, and beside a panel rather than over it.
 * The last thing it showed stays while it fades.
 */
export default function PointerTag({ shown, children, className = "" }) {
  const tag = useRef(null);
  const recent = useRef(null);
  if (shown) recent.current = children;

  useEffect(() => {
    const element = tag.current;
    const x = gsap.quickTo(element, "x", { duration: 0.5, ease: "power3.out" });
    const y = gsap.quickTo(element, "y", { duration: 0.5, ease: "power3.out" });
    const card = { width: 0, height: 0 };
    let mouse = null, placed = false;
    const place = () => {
      if (!mouse) return;
      const panel = mouse.target.closest?.("[data-panel]")?.getBoundingClientRect();
      const left = Math.min(Math.max(mouse.clientX + 26, panel ? panel.right + 12 : 0), innerWidth - card.width - 20);
      const top = Math.min(mouse.clientY + 22, innerHeight - card.height - 16);
      // It starts where the mouse is, not in the corner
      x(left, placed ? undefined : left);
      y(top, placed ? undefined : top);
      placed = true;
    };
    const move = (event) => {
      mouse = event;
      place();
      element.style.visibility = "visible";
    };
    const hide = () => (element.style.visibility = "hidden"); // someone is using the keyboard
    // What it shows next may be taller, and must still end above the edge of the screen
    const watch = new ResizeObserver(() => {
      Object.assign(card, { width: element.offsetWidth, height: element.offsetHeight });
      place();
    });
    watch.observe(element);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("keydown", hide);
    return () => {
      watch.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("keydown", hide);
    };
  }, []);

  return (
    <div ref={tag} aria-hidden="true" className="pointer-events-none invisible fixed top-0 left-0 z-20 hidden mouse:block">
      <div className={`w-56 origin-top-left rounded-xl bg-burgundy p-4 text-mist shadow-2xl transition-[opacity,scale] duration-400 ease-glide ${shown ? "" : "scale-90 opacity-0"} ${className}`}>{recent.current}</div>
    </div>
  );
}
