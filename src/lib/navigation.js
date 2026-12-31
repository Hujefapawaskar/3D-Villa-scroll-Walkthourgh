"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { cutTo, stage } from "@/three/stage";
import { prefersStill } from "./gsap";
import { getStore } from "./store";
import { scrollTo, storyMoment } from "./scroll";
import { coverPage, revealPage, shutPage } from "./veil";

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * What the next page should do once it has mounted, read once by the shell. `from`
 * is the page on screen, and `popped` means that the browser will put the scroll back.
 */
export const arrival = { hash: "", kind: null, popped: false, from: null };

/** A page may ask for a moment to close itself before a flight leaves it. */
let closing = null;
export function onDeparture(close) {
  closing = close;
  return () => {
    if (closing === close) closing = null;
  };
}

/** Where a section of the open page begins, or null when it has none of that name. */
function placeOf(hash) {
  if (!hash) return 0;
  if (hash === "#floors") return storyMoment(1);
  const section = document.getElementById(hash.slice(1));
  return section && section.getBoundingClientRect().top + window.scrollY;
}

/** Moves to a section of the page that is already open. */
export function goToSection(hash, options) {
  const place = placeOf(hash);
  if (place !== null) scrollTo(place, options);
}

/** As many screens away, a section is still scrolled to. */
const NEAR = 5;

/** A link within the page. Where the whole film would have to race past, the page is changed behind the veil instead. */
async function moveTo(hash) {
  const place = placeOf(hash) ?? window.scrollY;
  if (Math.abs(place - window.scrollY) < NEAR * window.innerHeight || prefersStill()) return scrollTo(place);
  arrival.kind = "veil";
  await coverPage();
  if (arrival.popped) return; // the visitor has gone back in the meantime
  goToSection(hash, { instant: true });
  cutTo(stage.target);
  await revealPage();
  if (!arrival.popped) arrival.kind = null;
}

/** Whether a click asks for a new tab or window, which is for the browser to open. */
export const opensElsewhere = ({ metaKey, ctrlKey, shiftKey, altKey }) => metaKey || ctrlKey || shiftKey || altKey;

/**
 * Navigates with a transition. `flight` keeps the 3D scene in view and lets the
 * camera do the travelling; everything else passes behind the veil.
 */
export function useNavigate() {
  const router = useRouter();
  return useCallback(
    async (href, { flight = false } = {}) => {
      const url = new URL(href, window.location.href);
      getStore().set({ menu: false });
      if (arrival.kind) return;
      if (url.pathname === window.location.pathname) return moveTo(url.hash);
      arrival.kind = flight ? "flight" : "veil";
      arrival.hash = url.hash;
      if (flight) {
        document.documentElement.dataset.leaving = "";
        await Promise.all([wait(420), closing?.()]);
      } else await coverPage();
      router.push(href, { scroll: false });
    },
    [router],
  );
}

/** Whether a page shows the house taken apart, which its floors and rooms are entered from. The home page does at the end of its film. */
const atHouse = (path) => /^\/(residence|tour)\//.test(path) || (path === "/" && stage.bookmark > 0.97 && stage.bookmark <= 1);

/**
 * The browser's own back and forward swap the page at once. Between the house,
 * its floors and its rooms the camera can still travel. Anywhere else the veil
 * is simply there, and lifts once the page has settled.
 */
export function watchHistory() {
  const onPop = () => {
    const { from } = arrival, to = window.location.pathname;
    if (to === from) return;
    const flies = atHouse(from) && atHouse(to);
    Object.assign(arrival, { hash: "", kind: flies ? "flight" : "veil", popped: true });
    getStore().set({ returning: true });
    if (!flies) shutPage();
  };
  window.addEventListener("popstate", onPop);
  return () => window.removeEventListener("popstate", onPop);
}
