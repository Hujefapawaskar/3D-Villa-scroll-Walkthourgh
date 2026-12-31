/** The layout's own media queries, for scripts. Each is the variant of the same name in globals.css. */
export const STACKED = "not all and (min-aspect-ratio: 11/10)";
export const ROOMY = "(min-width: 64rem) and (min-height: 32.01rem) and (min-aspect-ratio: 11/10)";
export const COMPACT = `not all and ${ROOMY}`;
export const SQUAT = "(max-height: 32rem) and (min-aspect-ratio: 11/10)";

export const fits = (query) => window.matchMedia(query).matches;

/** Down to here, in pixels, the header has the top of the screen to itself. */
export const HEADER = 72;

/** What a tall screen has free between two heights. A wide one keeps to the film's own composition. */
export const between = (top, bottom) => (fits(STACKED) ? { left: 0, right: window.innerWidth, top, bottom } : null);

/** Calls back now, and again whenever one of the elements changes size. */
export function watchSize(elements, callback) {
  // An element that leaves with its page is reported once more, as nothing by nothing
  const watch = new ResizeObserver(() => elements.every((element) => element.isConnected) && callback());
  elements.forEach((element) => watch.observe(element));
  return () => watch.disconnect();
}
