import { FACE_SIZE, getScene, imagesOf, LEVELS } from "@/data/tour";
import { prefersStill } from "./gsap";

const TURN = Math.PI * 2;
const RADIANS = Math.PI / 180;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const smooth = (from, to, x) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** `angle`, by whichever full turn puts it closest to `near`. */
const closest = (angle, near) => angle + Math.round((near - angle) / TURN) * TURN;

const fetched = new Map();
const engine = () => import("marzipano"); // it needs a window, so it is only ever fetched by one

/** Loads the viewer and a room's first images, so that walking into it never shows a gap. */
export function prefetch({ home, scene }) {
  const base = imagesOf(home, scene);
  if (!fetched.has(base)) {
    const load = (file) =>
      new Promise((done) => {
        const image = new Image();
        image.crossOrigin = "anonymous"; // as Marzipano asks for them, so both share one download
        image.onload = image.onerror = done;
        image.src = `${base}/${file}`;
      });
    fetched.set(base, Promise.all([engine(), ...["preview.webp", ...[..."flrbud"].map((face) => `1/${face}/0/0.webp`)].map(load)]));
  }
  return fetched.get(base);
}

/**
 * The Marzipano viewer, reduced to what the tour does with it: open a room, walk
 * through a doorway, turn slowly when left alone. `onLook` hears every movement.
 */
export async function createPanorama(element, { onLook }) {
  const { default: Marzipano } = await engine();
  const cursor = { active: "inherit", inactive: "inherit", disabled: "inherit" }; // the site draws its own
  const viewer = new Marzipano.Viewer(element, { controls: { mouseViewMode: "drag" }, cursors: { drag: cursor } });
  const geometry = new Marzipano.CubeGeometry(LEVELS);
  const limiter = Marzipano.RectilinearView.limit.traditional(FACE_SIZE, 100 * RADIANS, 120 * RADIANS);
  const rooms = new Map();
  let current = null;

  // The export was framed for wide screens; a tall one needs a taller view to take in as much
  const framed = (fov) => (element.clientWidth < element.clientHeight ? Math.min(1.7, fov * 1.18) : fov);

  const enter = (place) => {
    const key = `${place.home}/${place.scene}`;
    if (!rooms.has(key)) {
      const { view: opening, links } = getScene(place.home, place.scene);
      const base = imagesOf(place.home, place.scene);
      const source = Marzipano.ImageUrlSource.fromString(`${base}/{z}/{f}/{y}/{x}.webp`, { cubeMapPreviewUrl: `${base}/preview.webp` });
      const view = new Marzipano.RectilinearView({ ...opening, fov: framed(opening.fov) }, limiter);
      const scene = viewer.createScene({ source, geometry, view, pinFirstLevel: true });
      // An empty element per doorway; React draws into them
      const doors = links.map(({ yaw, pitch }) => {
        const node = document.createElement("div");
        node.className = "has-[button:hover]:z-10 has-[button:focus-visible]:z-10";
        scene.hotspotContainer().createHotspot(node, { yaw, pitch });
        return node;
      });
      rooms.set(key, { key, scene, view, opening, links, doors });
    }
    return rooms.get(key);
  };

  /** Resolves once a room is sharp, or after a moment if the connection is slow. */
  const sharp = ({ scene }) =>
    Promise.race([
      wait(2600),
      new Promise((done) => {
        const layer = scene.layer();
        const listen = (stable) => {
          if (!stable) return;
          layer.removeEventListener("renderComplete", listen);
          done();
        };
        layer.addEventListener("renderComplete", listen);
      }),
    ]);

  const look = () => {
    if (!current) return;
    const { view } = current;
    onLook({ yaw: view.yaw(), across: 2 * Math.atan(Math.tan(view.fov() / 2) * (view.width() / view.height() || 1)) });
  };
  viewer.addEventListener("viewChange", look);

  const prefetchBeyond = ({ home }, { links }) => links.forEach(({ to }) => prefetch({ home, scene: to }));

  return {
    is: ({ home, scene }) => current?.key === `${home}/${scene}`,
    doorsOf: (place) => enter(place).doors,
    /** Pixels per radian at the middle of a room's opening view. */
    scaleOf: ({ home, scene }) => element.clientHeight / 2 / Math.tan(framed(getScene(home, scene).view.fov) / 2),

    /** Puts a room on screen at once. `yaw` overrides where it looks first. */
    async open(place, yaw) {
      const room = enter(place);
      room.view.setParameters({ ...room.opening, yaw: yaw ?? room.opening.yaw, fov: framed(room.opening.fov) });
      current = room;
      const ready = sharp(room);
      room.scene.switchTo({ transitionDuration: 0 });
      look();
      await ready;
      prefetchBeyond(place, room);
    },

    /** The first breath of a room: the view settles from wide to its own framing. */
    settle() {
      const { view, scene } = current;
      const { yaw, pitch, fov } = view.parameters();
      if (prefersStill()) return;
      view.setParameters({ yaw: yaw - 0.42, pitch, fov: fov * 1.22 });
      scene.lookTo({ yaw, pitch, fov }, { transitionDuration: 2600, controlsInterrupt: true, ease: (t) => 1 - (1 - t) ** 3 });
    },

    /** Turns to a doorway, moves through it, and arrives facing the way one walked. */
    async walk(place, link, onCross) {
      const here = current, there = enter(place);
      viewer.stopMovement();
      await Promise.all([Promise.race([prefetch(place), wait(1500)]), wait(240)]);
      if (current !== here) return; // something else was opened meanwhile

      const { opening } = there;
      const back = there.links.find(({ to }) => `${place.home}/${to}` === here.key);
      const from = here.view.parameters(), fov = framed(opening.fov);
      const arriving = link && back ? back.yaw + Math.PI : opening.yaw;
      const door = link ? { yaw: closest(link.yaw, from.yaw), pitch: link.pitch * 0.5 } : from;
      there.view.setParameters({ yaw: arriving, pitch: link ? 0 : opening.pitch, fov });
      current = there;
      onCross();

      const still = prefersStill();
      await new Promise((done) =>
        there.scene.switchTo(
          {
            transitionDuration: still ? 0 : link ? 1500 : 1000,
            transitionUpdate(t, next) {
              const turn = smooth(0, 0.62, t);
              if (!still) {
                here.view.setParameters({ yaw: from.yaw + (door.yaw - from.yaw) * turn, pitch: from.pitch + (door.pitch - from.pitch) * turn, fov: from.fov * (1 - 0.48 * t * t * (link ? 1 : 0.4)) });
                there.view.setFov(fov * (1 + 0.2 * (1 - smooth(0.4, 1, t))));
              }
              next.listLayers().forEach((layer) => layer.setEffects({ opacity: smooth(link ? 0.42 : 0.1, 0.92, t) }));
            },
          },
          done,
        ),
      );
      here.view.setParameters(from);
      prefetchBeyond(place, there);

      const turn = Math.abs(closest(opening.yaw, arriving) - arriving);
      if (current === there && turn > 0.05) there.scene.lookTo({ yaw: opening.yaw, pitch: opening.pitch }, { transitionDuration: still ? 0 : 1100 + turn * 650, controlsInterrupt: true });
    },

    /** Turns to the next doorway, clockwise. */
    turnToDoor() {
      const { view, scene, links } = current;
      const ahead = ({ yaw }) => (yaw - view.yaw() - 0.05 + 2 * TURN) % TURN;
      const { yaw, pitch } = links.toSorted((a, b) => ahead(a) - ahead(b))[0];
      const turn = Math.abs(closest(yaw, view.yaw()) - view.yaw());
      scene.lookTo({ yaw, pitch: pitch * 0.5 }, { transitionDuration: prefersStill() ? 0 : 700 + turn * 450, controlsInterrupt: true });
    },

    /** Lets the room turn by itself whenever nobody has touched it for a while. */
    drift(on) {
      viewer.stopMovement();
      viewer.setIdleMovement(on ? 5000 : Infinity, on ? Marzipano.autorotate({ yawSpeed: 0.045, yawAccel: 0.02, targetPitch: 0 }) : null);
    },
    destroy: () => viewer.destroy(),
  };
}
