/**
 * The first view as one score, in seconds on the clock of the opening in
 * Preloader.jsx. The panels part, hold for a breath and leave (1.75 to 3); the
 * name flies up into the header (1.6 to 2.8); the house comes together behind
 * (0.75 to 3.25), and everything else comes in on these cues.
 */
const CUES = {
  label: 2.45, // the hero text rises as the panel clears it
  title: 2.55,
  mark: 2.6, //   the logo's frame is drawn, then its gold line
  nav: 2.8, //    just after the name has landed
  call: 3.05,
  text: 3.1,
  menu: 3.25,
  rail: 3.3,
  dock: 3.4,
  scroll: 4, //   last of all, what to do next
};

let startedAt = -Infinity;
export const startOpening = () => (startedAt = performance.now());

/** When to come in: on cue during the opening, or after `otherwise` seconds on any later visit to the page. */
export const cue = (name, otherwise = 0) => (performance.now() - startedAt < 400 ? CUES[name] : otherwise);
