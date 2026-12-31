import { CHANNELS, FLOOR_POSES, sampleStory } from "./timeline";

/**
 * The mutable heart of the scene. Scroll and route changes write targets here;
 * the render loop reads `pose` once a frame. Nothing in it triggers a re-render.
 */
export const stage = {
  target: 0, //        where the scroll is
  progress: 0, //      where the film is; it follows the scroll with a little weight
  bookmark: 0, //      where the home page last stood in it, or 2 once scrolled past it
  focus: 0, //         0 follows the story, 1 holds on a floor
  floorPose: { ...FLOOR_POSES.ground },
  orbit: { heading: 0, pitch: 0 }, // pointer parallax and drag, in radians
  nudge: { x: 0, y: 0 }, // slides the picture, to share the screen with a panel
  free: { first: null, last: null, plan: null }, // what the page leaves of a small screen, in pixels; null is all of it
  warmed: false, //    everything there is has been drawn once
  covered: false, //   an opaque layer hides the canvas, so skip rendering
  drawn: () => Promise.resolve(), // resolves once a frame from now on has left the graphics card
  night: 0,
  ink: 0, //           how much of the blueprint is drawn
  assembled: 0, //     0 pulled apart for the opening, 1 standing
  overlay: false, //   project the floors to SVG
  rooms: null, //      floor id whose rooms are projected
  hover: { terrace: 0, upper: 0, ground: 0 },
  lift: { ground: 0, upper: 0, terrace: 0, roof: 0 }, // metres, this frame
  pose: sampleStory(0),
  story: sampleStory(0),
};

const listeners = new Set();

/** Calls back with the film's progress (0 to 1) on every frame it moves. */
export function onProgress(listener) {
  listeners.add(listener);
  listener(stage.progress);
  return () => listeners.delete(listener);
}

/** Cuts to a moment without travelling there. */
export function cutTo(progress) {
  stage.target = stage.progress = progress;
  for (const listener of listeners) listener(progress);
}

export function updatePose(delta = 0.016) {
  const gap = stage.target - stage.progress;
  if (gap) {
    stage.progress = Math.abs(gap) < 1e-5 ? stage.target : stage.progress + gap * (1 - Math.exp(-delta * 11));
    for (const listener of listeners) listener(stage.progress);
  }

  const { focus, floorPose, story, pose } = stage;
  sampleStory(stage.progress, story);
  for (const name of CHANNELS) {
    let to = floorPose[name];
    // Take the short way round when flying from the story to a floor
    if (name === "heading") to += Math.round((story.heading - to) / (Math.PI * 2)) * Math.PI * 2;
    pose[name] = story[name] + (to - story[name]) * focus;
  }
  return pose;
}

/** SVG elements that follow the model. Components register; the projector draws. */
export const overlay = {
  floors: new Map(), // id -> { shapes: [path], anchor: element }
  rooms: new Map(), //  id -> { floor, rect, shapes: [path], anchor: element }
  version: 0, //        raised when elements register, to force one projection
};

const covers = new Set();

/** Anything opaque that hides the whole canvas says so here, and rendering rests. */
export function cover(name, on) {
  if (on) covers.add(name);
  else covers.delete(name);
  stage.covered = covers.size > 0;
}
