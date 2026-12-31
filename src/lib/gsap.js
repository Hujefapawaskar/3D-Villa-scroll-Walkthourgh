import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, CustomEase);
CustomEase.create("vida", "0.65,0,0.35,1");
CustomEase.create("swift", "0.76,0,0.24,1");
CustomEase.create("glide", "0.16,1,0.3,1");
gsap.defaults({ ease: "glide", duration: 1.2 });
ScrollTrigger.config({ ignoreMobileResize: true });

// GSAP's `set` writes into the options it is given. Frozen, a slip fails at once: hand it a copy.

/** Where the letters of display type come from everywhere: below their line, tipped over. */
export const SWING = Object.freeze({ yPercent: 118, rotate: 9, transformOrigin: "0% 100%" });

/** For letters in motion. Without it the browser paints each of them afresh on every frame; `from` drops it at the end. */
export const LIFTED = Object.freeze({ willChange: "transform" });

/** The end for what lasts until the page does. At "max" itself a trigger already counts as passed. */
export const FOREVER = () => ScrollTrigger.maxScroll(window) + 1;

export const prefersStill = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export { gsap, ScrollTrigger, SplitText, useGSAP };
