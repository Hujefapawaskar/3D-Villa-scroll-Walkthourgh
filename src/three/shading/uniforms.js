import { Color, Vector3 } from "three/webgpu";
import { uniform } from "three/tsl";

/**
 * Every shader in the scene reads from here. The timeline and the
 * Sunset / Midnight switch write to these; nothing else does.
 */
export const U = {
  world: uniform(0), //  0 paper model, 1 the finished house on its site
  sky: uniform(0), //    0 studio backdrop, 1 real sky
  night: uniform(0), //  0 sunset, 1 midnight
  ink: uniform(0), //    how much of the blueprint has been drawn
  lamps: uniform(0), //  interior lighting
  time: uniform(0),
  sun: uniform(new Vector3(0.42, 0.055, -0.9).normalize()), // where the sun sits in the sky
  lineApproach: uniform(0),
  lineInterior: uniform(0),
  lineHorizon: uniform(0),
  linePlan: uniform(0),
  lineGlow: uniform(1),
};

export const PALETTE = {
  mist: new Color("#F5F2EE"),
  dune: new Color("#E9E0D4"),
  duneDeep: new Color("#DCCFBE"),
  burgundy: new Color("#2B000C"),
  wine: new Color("#6B1B2C"),
  ink: new Color("#14060A"),
  gold: new Color("#F0A93C"),
};
