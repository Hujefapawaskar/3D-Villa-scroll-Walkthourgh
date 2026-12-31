"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersStill } from "@/lib/gsap";

const SNAPS = "a, button, label:has(input[type=radio]), input:not([type=radio]), textarea";
const REST = 17; //  side of the frame while it follows, turned to a diamond
const OPEN = 46; //  side of the frame over a floor or a room of the model
const ARM = 9; //    length of each corner's arms
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

/**
 * The pointer is the glowing tip of the gold line. That tip is a real cursor
 * image (see globals.css), so it never lags behind the hand. This component
 * adds what trails it: a small drafting frame on a gold thread, which squares
 * up and closes its corners around anything that can be pressed.
 */
export default function Cursor() {
  const root = useRef(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const element = root.current;
    const frame = element.querySelector("[data-frame]"), thread = element.querySelector("[data-thread]"), hint = element.querySelector("[data-hint-text]");
    const corners = [...frame.children];
    const still = prefersStill();
    const pointer = { x: 0, y: 0 };
    const now = { x: 0, y: 0, w: REST, h: REST, turn: 45, thread: 0 };
    const shown = { tone: "", words: "" };
    let under = null, target = null, model = false, pressed = false, seen = false, asleep = false;

    const wake = () => (asleep = false);
    const look = (node) => {
      const found = node?.closest?.(SNAPS);
      under = node;
      target = found && !found.disabled ? found : null;
      model = Boolean(target instanceof SVGElement || node?.closest?.("[data-room]"));
      element.toggleAttribute("data-bare", Boolean(node?.closest?.("[data-cursor=bare]")));
      wake();
    };
    // The page can change beneath a resting hand, as the film does, so its tone and its hint are read on every frame
    const read = () => {
      if (under && !under.isConnected) look(document.elementFromPoint(pointer.x, pointer.y));
      const tone = under?.closest?.("[data-tone]")?.dataset.tone ?? "dark";
      const words = target || model ? "" : (under?.closest?.("[data-hint]")?.dataset.hint ?? "");
      if (tone !== shown.tone) element.dataset.tone = shown.tone = tone;
      if (words === shown.words) return;
      shown.words = words;
      if (words) hint.textContent = words;
      element.toggleAttribute("data-hinting", Boolean(words));
    };
    const onMove = (event) => {
      if (event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!seen) {
        seen = true;
        Object.assign(now, pointer);
        element.style.opacity = 1;
      }
      wake();
    };
    const onOver = (event) => event.pointerType !== "touch" && look(event.target);
    const onLeave = () => {
      seen = false;
      element.style.opacity = 0;
    };
    const onPress = (event) => {
      pressed = event.type === "pointerdown";
      wake();
    };

    const tick = (time, delta) => {
      if (!seen) return;
      read();
      if (asleep) return;
      const goal = { ...pointer, w: REST, h: REST, turn: 45 };
      if (model) Object.assign(goal, { w: OPEN, h: OPEN, turn: 0 });
      else if (target) {
        const box = target.getBoundingClientRect();
        Object.assign(goal, { x: box.x + box.width / 2, y: box.y + box.height / 2, w: box.width + 14, h: box.height + 12, turn: 0 });
      }
      if (pressed) {
        goal.w -= target ? 8 : 6;
        goal.h -= target ? 8 : 6;
      }

      const ease = (rate) => (still ? 1 : 1 - Math.exp((-Math.min(delta, 60) / 1000) * rate));
      const follow = ease(target || model ? 15 : 10), shape = ease(13);
      now.x += (goal.x - now.x) * follow;
      now.y += (goal.y - now.y) * follow;
      now.w += (goal.w - now.w) * shape;
      now.h += (goal.h - now.h) * shape;
      now.turn += (goal.turn - now.turn) * shape;

      const dx = pointer.x - now.x, dy = pointer.y - now.y, away = Math.hypot(dx, dy);
      // The thread pays out as the frame falls behind, and is let go when it snaps
      now.thread += ((target || model ? 0 : gsap.utils.clamp(0, 1, (away - 14) / 40)) - now.thread) * ease(18);

      frame.style.transform = `translate3d(${now.x}px, ${now.y}px, 0) rotate(${now.turn}deg)`;
      corners.forEach((corner, i) => {
        const [sx, sy] = CORNERS[i];
        corner.style.transform = `translate3d(${(sx * now.w) / 2 - (sx > 0 ? ARM : 0)}px, ${(sy * now.h) / 2 - (sy > 0 ? ARM : 0)}px, 0)`;
      });
      thread.style.transform = `translate3d(${now.x}px, ${now.y}px, 0) rotate(${Math.atan2(dy, dx)}rad) scaleX(${away})`;
      thread.style.opacity = now.thread;
      hint.style.transform = `translate3d(${now.x}px, ${now.y}px, 0)`;

      // Nothing under a resting pointer moves unless it is an element that can scroll away
      asleep = !target && away < 0.1 && Math.abs(goal.w - now.w) + Math.abs(goal.turn - now.turn) + now.thread < 0.05;
    };

    const events = [[window, "pointermove", onMove], [document, "pointerover", onOver], [window, "pointerdown", onPress], [window, "pointerup", onPress], [document.documentElement, "pointerleave", onLeave]];
    for (const [on, type, listener] of events) on.addEventListener(type, listener, { passive: true });
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      for (const [on, type, listener] of events) on.removeEventListener(type, listener);
    };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="group/cursor pointer-events-none fixed inset-0 z-80 hidden overflow-hidden text-(--accent) opacity-0 transition-[opacity,color] duration-300 mouse:block">
      <span data-thread className="absolute top-0 left-0 h-[1.5px] w-px origin-left bg-current will-change-transform" style={{ opacity: 0 }} />
      <div data-frame className="absolute top-0 left-0 transition-opacity duration-300 will-change-transform group-data-bare/cursor:opacity-0">
        {["border-t-2 border-l-2", "border-t-2 border-r-2", "border-r-2 border-b-2", "border-b-2 border-l-2"].map((sides) => (
          <span key={sides} className={`absolute top-0 left-0 border-current will-change-transform ${sides}`} style={{ width: ARM, height: ARM }} />
        ))}
      </div>
      <span data-hint-text className="label absolute top-4 left-5 rounded-full bg-burgundy/88 px-3 py-1.5 text-[0.6rem]! whitespace-nowrap text-gold opacity-0 transition-opacity duration-400 group-data-hinting/cursor:opacity-100" />
    </div>
  );
}
