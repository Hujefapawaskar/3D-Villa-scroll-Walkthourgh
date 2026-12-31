import Lenis from "lenis";
import { gsap, prefersStill, ScrollTrigger } from "./gsap";

let lenis = null;

/**
 * Keeps the page and its scroll animations together when the window changes size.
 *
 * ScrollTrigger ignores every resize in full screen, taking it for a video, so
 * its positions would stay those of the smaller window. And as most sections are
 * as tall as the screen, the same scroll offset would land somewhere else. This
 * remembers which section one is in and how far through it, and returns there.
 */
function keepPlace() {
  let sections = [], width = 0, height = 0, view = 0, y = window.scrollY;
  const note = () => (y = window.scrollY);
  const measure = () => {
    sections = [...document.querySelectorAll("#content > *")].map((element) => ({ element, top: element.offsetTop, height: element.offsetHeight }));
    width = window.innerWidth;
    view = window.innerHeight;
    height = document.documentElement.scrollHeight;
  };
  const restore = () => {
    // A phone's address bar coming and going resizes the window but not the page
    if (window.innerWidth === width && document.documentElement.scrollHeight === height) return;
    // By now the browser has cut the offset to fit the new page, so the last one noted is what counts
    const here = sections.findLast(({ element, top }) => element.isConnected && y >= top);
    const atEnd = y > 0 && y + view >= height - 2;
    lenis.resize();
    if (here?.height) lenis.scrollTo(atEnd ? "end" : here.element.offsetTop + ((y - here.top) / here.height) * here.element.offsetHeight, { immediate: true, force: true });
    note();
    ScrollTrigger.refresh();
  };
  ScrollTrigger.addEventListener("refresh", measure);
  const events = ["resize", "fullscreenchange", "webkitfullscreenchange"];
  events.forEach((name) => window.addEventListener(name, restore));
  window.addEventListener("scroll", note, { passive: true });
  measure();
  return () => {
    window.removeEventListener("scroll", note);
    ScrollTrigger.removeEventListener("refresh", measure);
    events.forEach((name) => window.removeEventListener(name, restore));
  };
}

/** Lenis smooths the wheel; ScrollTrigger and GSAP share its clock. */
export function startScroll() {
  lenis = new Lenis({ lerp: prefersStill() ? 1 : 0.085, wheelMultiplier: 0.9, autoRaf: false });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time) => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  const leave = keepPlace();
  if (process.env.NODE_ENV !== "production") window.__lenis = lenis;
  return () => {
    leave();
    gsap.ticker.remove(tick);
    lenis?.destroy();
    lenis = null;
  };
}

export const holdScroll = (held) => (held ? lenis?.stop() : lenis?.start());

/** Travels to an offset in the page, which goes along as Lenis's user data: see `destination`. */
export function scrollTo(to, { instant = false, duration = 1.8 } = {}) {
  const cut = instant || prefersStill();
  // The menu may be about to let go of the page, and starting Lenis then would end the journey
  if (!cut) holdScroll(false);
  lenis?.resize();
  lenis?.scrollTo(to, { force: true, immediate: cut, duration, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), userData: { to } });
}

/** Keeps up with something being dragged. */
export const followTo = (y) => lenis?.scrollTo(y, { force: true, immediate: prefersStill(), lerp: 0.2 });

/** The story registers itself, so any control can send the film to a moment. */
let storyRange = null;
export const setStoryRange = (range) => (storyRange = range);
/** Where in the page a moment of the film lies, or null when the film is not on it. */
export function storyMoment(progress) {
  if (!storyRange) return null;
  const { start, end } = storyRange();
  return start + (end - start) * progress;
}
/** The moment of the film that a journey under way leads to, or null: the visitor's own scrolling has no such end. */
export function destination() {
  const to = lenis?.isScrolling === "smooth" ? lenis.userData.to : undefined;
  if (!storyRange || to === undefined) return null;
  const { start, end } = storyRange();
  return Math.min(1, (to - start) / (end - start));
}
export function playTo(progress, options) {
  if (!storyRange) return;
  const target = storyMoment(progress);
  const distance = Math.abs(target - window.scrollY) / window.innerHeight;
  scrollTo(target, { duration: Math.min(5.5, 1.4 + distance * 0.42), ...options });
}
