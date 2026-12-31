import data from "./tour-scenes.json";

/**
 * The walkthrough: two furnished homes, photographed in the round. Scenes, views
 * and links come from the Marzipano export by way of scripts/prepare-tour.mjs.
 */
export const { homes: HOMES, levels: LEVELS, faceSize: FACE_SIZE } = data;

export const getHome = (id) => HOMES.find((home) => home.id === id);
export const getScene = (home, id) => getHome(home)?.scenes.find((scene) => scene.id === id);

/** "Living Room, four-bedroom walkthrough": both homes have a living room. */
export const titleOf = (home, scene) => `${getScene(home, scene).name}, ${home} walkthrough`;

export const tourPath = (home, scene) => `/tour/${home}/${scene}`;
export const imagesOf = (home, scene) => `/panoramas/${home}/${scene}`;
export const stillOf = (home, scene) => `${imagesOf(home, scene)}/still.webp`;

/** Reads "/tour/four-bedroom/kitchen", or "four-bedroom/kitchen", as a place. */
export function findPlace(path) {
  const [scene, home] = path.split("/").reverse();
  return getScene(home, scene) ? { home, scene } : null;
}
