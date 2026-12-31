import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";

/** Things the interface needs to know about. Per-frame values live in three/stage.js. */
export const useStore = create((set) => ({
  loaded: 0, //        0 to 1 while assets and shaders are prepared
  built: false, //     the model is in the scene, though nothing has been drawn yet
  ready: false, //     the scene can be shown
  entered: false, //   the opening is under way: the page may come in, on its cues
  opened: false, //    the opening is over: the page can be scrolled
  begun: false, //     the visitor has scrolled the film, and needs no more telling how
  returning: false, // the browser has gone back, and has yet to put the scroll where it was
  failed: false, //    no WebGPU and no WebGL2: stills are shown instead
  night: false,
  menu: false,
  chapter: 0, //       index of the chapter on screen, or -1 between chapters
  stop: 0, //          index of the dock stop
  paper: true, //      the model stands on paper
  band: null, //       tone ("light" or "dark") of the section under the header
  open: false, //      floors can be picked on the building
  floor: null, //      floor under the pointer or focus
  room: null, //       room selected in the explorer
  cameFrom: null, //   floor the walkthrough was entered from
  look: null, //       where a room should face when it opens, in radians
  set,
}));

export const getStore = useStore.getState;

/** The tone of words over the scene: burgundy on paper, pale over everything else. */
export const sceneTone = ({ paper, night }) => (paper && !night ? "dark" : "light");

/** Reads several things at once, and renders again only when one of those has changed. */
export const usePick = (...names) => useStore(useShallow((state) => Object.fromEntries(names.map((name) => [name, state[name]]))));

/** Resolves once the site has been entered, or at once if it has. */
export const untilEntered = () =>
  new Promise((done) => {
    if (getStore().entered) return done();
    const stop = useStore.subscribe(({ entered }) => {
      if (!entered) return;
      stop();
      done();
    });
  });
