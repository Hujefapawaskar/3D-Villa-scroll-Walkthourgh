/**
 * The five chapters. `from` and `to` are moments in the film (see
 * three/timeline.js) between which the words are on screen.
 */
export const CHAPTERS = [
  { id: "overview", rail: "Overview", from: 0, to: 0.13, eyebrow: "BR Residences · Villa 07", title: "One line.\nAn entire\nhome.", text: "A journey drawn from blueprint to horizon." },
  { id: "arrival", rail: "Arrival", from: 0.185, to: 0.275, eyebrow: "The Arrival", title: "Your journey starts here.", text: "A threshold composed in stone, glass, and light." },
  { id: "interior", rail: "Interior", from: 0.335, to: 0.475, eyebrow: "The Interior", title: "Space follows the journey.", text: "Travertine, limestone, and open air in quiet continuity." },
  { id: "horizon", rail: "The Horizon", from: 0.55, to: 0.78, eyebrow: "The Horizon", title: "The view was designed first.", text: "Every room resolves toward the sea." },
  { id: "villa", rail: "Villa", from: 0.85, to: 1.01, eyebrow: "Villa 07", title: "Your odyssey\nends at the\nhorizon.", text: "An architecture of arrival." },
];

/** Where each stop of the dock sends the film. */
export const STOPS = [
  { label: "Overview", at: 0, from: 0, image: "/stills/hero.webp" },
  { label: "Lounge", at: 0.385, from: 0.3, image: "/stills/lounge.webp" },
  { label: "Pool", at: 0.62, from: 0.52, image: "/stills/pool.webp" },
  { label: "Floors", at: 1, from: 0.92, image: "/stills/floors.webp" },
];

/** The model stands on paper, not on its site, before and after these moments. */
export const PAPER = [0.165, 0.935];

/** The building can be opened by floor at both ends of the film. */
export const floorsOpen = (p) => p < 0.075 || p > 0.955;

/** Screens of scrolling the film takes, and the share held still at the end. */
export const LENGTH = 11;
export const HOLD = 0.09;
