"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BRAND } from "@/data/brand";
import { FLOORS, getFloor } from "@/data/residence";
import { findPlace, getHome, getScene, HOMES, stillOf, titleOf, tourPath } from "@/data/tour";
import { useEntrance } from "@/lib/entrance";
import { gsap, prefersStill, useGSAP } from "@/lib/gsap";
import { onDeparture } from "@/lib/navigation";
import { createPanorama, prefetch } from "@/lib/panorama";
import { getStore, sceneTone, untilEntered, useStore } from "@/lib/store";
import { cover } from "@/three/stage";
import Back from "../Back";
import FillScreen from "../FillScreen";
import Dial from "./Dial";
import Doorway, { hangFlags } from "./Doorway";
import Strip from "./Strip";

// How much of the room is cut away above and below, and at the sides, in percent.
// These are tweened as numbers: from a clip-path that browsers have shortened, GSAP would start wrongly
const SHUT = { y: 50, x: 16 }, SLIT = { y: 47.5, x: 16 }, OPEN = { y: 0, x: 0 };
const cut = ({ y, x }) => `inset(${y}% ${x}%)`;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * The walkthrough. Each room is a Marzipano panorama that opens out of the 3D
 * model through a slit, and closes back into it. Walking only rewrites the
 * address, so the viewer stays up from one room to the next.
 */
export default function Tour({ home: firstHome, scene: firstScene }) {
  const root = useRef(null);
  const stageElement = useRef(null);
  const dial = useRef(null);
  const panorama = useRef(null);
  const pathname = usePathname();
  const menu = useStore((s) => s.menu);
  const tone = useStore(sceneTone);

  const place = findPlace(pathname) ?? { home: firstHome, scene: firstScene };
  const path = tourPath(place.home, place.scene);
  const home = getHome(place.home), scene = getScene(place.home, place.scene);

  const [doors, setDoors] = useState({ path: null, nodes: [], flags: [] });
  const [walking, setWalking] = useState(null); // index of the doorway taken, or -1 for a jump by the strip
  const [arrived, setArrived] = useState(false); // the room is ready and the slit parts
  const [open, setOpen] = useState(false); //       it has opened wide
  const [touched, setTouched] = useState(false);
  const [plain, setPlain] = useState(false); //     no WebGL: rooms are stills
  const [drifting, setDrifting] = useState(true);
  const [pointing, setPointing] = useState(false); // at a doorway, which should then hold still

  // The floor one came from, or the one this room belongs to
  const cameFrom = useStore((s) => s.cameFrom);
  const floor = getFloor(cameFrom) ?? FLOORS.find(({ rooms }) => rooms.some(({ tour }) => tour === `${place.home}/${place.scene}`)) ?? getFloor("ground");

  const hang = useCallback((at) => {
    const doorways = getScene(at.home, at.scene).links.map((link) => ({ ...link, name: getScene(at.home, link.to).name }));
    setDoors({ path: tourPath(at.home, at.scene), nodes: panorama.current.doorsOf(at), flags: hangFlags(doorways, panorama.current.scaleOf(at)) });
  }, []);

  const { contextSafe } = useGSAP({ scope: root });

  // Raise the viewer once, on the room in the address, and part the slit when it is sharp
  useEffect(() => {
    const { entered, look, set } = getStore();
    let live = true, view = null;
    set({ paper: false, open: false, look: null, floor: null });
    const first = { home: firstHome, scene: firstScene };
    const direct = !entered; // behind the opening titles there is no model to come out of
    const slit = root.current.querySelector("[data-slit]"), line = root.current.querySelector("[data-line]");
    const gap = { ...(direct ? OPEN : SHUT) };
    const draw = () => (slit.style.clipPath = cut(gap));
    let opening = null;

    draw();
    if (!direct) contextSafe(() => gsap.fromTo(line, { scaleX: 0 }, { scaleX: 0.72, duration: 2.4, ease: "power2.out" }))();

    const part = contextSafe(() => {
      setArrived(true);
      view?.settle();
      if (direct) return setOpen(true);
      opening = gsap
        .timeline()
        .timeScale(prefersStill() ? 20 : 1)
        .to(line, { scaleX: 1, duration: 0.35, ease: "power2.inOut", overwrite: true })
        .to(gap, { ...SLIT, duration: 0.4, ease: "vida", onUpdate: draw }, 0.28)
        .to(line, { autoAlpha: 0, duration: 0.3 }, 0.34)
        .to(gap, { ...OPEN, duration: 1.2, ease: "swift", onUpdate: draw }, 0.6)
        .call(() => live && setOpen(true), null, 1.25)
        .call(() => live && cover("tour", true), null, 1.8);
    });

    // The model needs its own first frames before anything may cover it
    const rest = direct ? useStore.subscribe(({ ready, entered }) => ready && entered && live && cover("tour", true)) : null;

    // Starting the viewer costs a few frames, so from the model it waits until the camera has come to rest
    prefetch(first);
    wait(direct || prefersStill() ? 0 : 760)
      .then(() => live && createPanorama(stageElement.current, { onLook: (facing) => dial.current?.look(facing) }))
      .then(async (made) => {
        if (!live) return made?.destroy();
        view = panorama.current = made;
        hang(first);
        await Promise.all([made.open(first, look ?? undefined), untilEntered()]);
        if (live) part();
      })
      .catch(async (error) => {
        console.warn("The panorama could not be shown, so a still stands in for it", error);
        await untilEntered();
        if (!live) return;
        setPlain(true);
        part();
      });

    // Before flying back, the slit closes on the model again
    const forget = onDeparture(
      () =>
        new Promise((done) => {
          opening?.kill();
          cover("tour", false);
          gsap.to(gap, { ...SHUT, duration: prefersStill() ? 0.01 : 0.85, ease: "swift", overwrite: true, onUpdate: draw, onComplete: done });
        }),
    );
    return () => {
      live = false;
      forget();
      rest?.();
      cover("tour", false);
      view?.destroy();
      panorama.current = null;
    };
    // The viewer outlives the room it was opened on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The address changed by other means than a doorway: the menu, or the back button
  useEffect(() => {
    const view = panorama.current;
    if (!view || view.is(place)) return;
    hang(place);
    view.open(place);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, hang]);

  useEffect(() => {
    if (arrived) panorama.current?.drift(drifting && !menu && !pointing && !prefersStill());
  }, [arrived, drifting, menu, pointing]);

  const go = async (to, door) => {
    if (walking !== null || to === path) return;
    const next = findPlace(to);
    const cross = () => {
      window.history.replaceState(null, "", to);
      document.title = `${titleOf(next.home, next.scene)} · ${BRAND.name}`;
      if (panorama.current) hang(next);
    };
    setTouched(true);
    if (!panorama.current) return cross();
    setWalking(door ?? -1);
    setPointing(false);
    await panorama.current.walk(next, scene.links[door], () => {
      cross();
      setWalking(null);
    });
  };

  // Names keep clear of one another at any window size
  useEffect(() => {
    const measure = () => panorama.current && hang(findPlace(window.location.pathname) ?? place);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hang]);

  useEntrance(root, { when: open, wait: 0.15, again: path });

  return (
    <div ref={root} className="relative h-svh overflow-hidden text-mist">
      <p data-line-name data-tone={tone} className={`label pointer-events-none fixed inset-x-0 top-[calc(50%+1.4rem)] text-center text-[0.62rem]! text-(--ink) transition-opacity duration-300 ${arrived ? "opacity-0" : ""}`} role="status">
        {arrived ? "" : scene.name}
      </p>
      <span data-line aria-hidden="true" className="fixed inset-x-[16%] top-1/2 h-0.5 bg-gold" style={{ transform: "scaleX(0)" }} />

      <div data-slit data-tone="light" className="fixed inset-0 bg-coal" style={{ clipPath: cut(SHUT) }}>
        <div
          data-lenis-prevent
          data-hint={touched || plain ? undefined : "Drag to look around"}
          role="group"
          aria-label={plain ? scene.name : `${scene.name}, in the round. Drag, or use the arrow keys, to look about.`}
          onPointerUp={() => setTouched(true)}
          className="absolute inset-0"
        >
          {plain && <Image src={stillOf(place.home, place.scene)} alt="" fill sizes="100vw" className="object-cover" />}
          <div ref={stageElement} className="absolute inset-0" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-linear-to-b from-coal/70 to-transparent squat:h-28" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-linear-to-t from-coal/78 to-transparent squat:h-36" />
      </div>

      {doors.path === path &&
        doors.nodes.map((node, i) => {
          const { to } = scene.links[i];
          return createPortal(
            <Doorway key={path} order={i} name={getScene(place.home, to).name} image={stillOf(place.home, to)} flag={doors.flags[i]} quiet={walking !== null || !open} chosen={walking === i} onPoint={setPointing} onWalk={() => go(tourPath(place.home, to), i)} />,
            node,
            `${path}/${i}`,
          );
        })}

      {/* Drawn once before it is shown, too faint to see, while the camera rests: the first drawing can stall a graphics driver */}
      <div data-tone="light" className={`scene-ui pointer-events-none fixed inset-0 ${open ? "" : doors.path ? "opacity-[0.004]" : "opacity-0"}`} inert={!open}>
        <Back href={`/residence/${floor.id}`} flight short="Back" aria-label={`Back to ${floor.name}`} className="pointer-events-auto absolute top-22 left-gutter max-[22.5rem]:gap-2 max-[22.5rem]:pr-3.5 md:top-26 squat:top-19">
          {`Back to ${floor.name}`}
        </Back>

        <HomeSwitch home={place.home} onPick={(id) => go(tourPath(id, getHome(id).scenes[0].id))} />

        <div className="absolute inset-x-gutter bottom-26 flex items-end justify-between gap-6 squat:bottom-19">
          <div>
            <p data-enter className="label mb-3 text-gold squat:hidden">
              {home.name}
            </p>
            <h1 data-title key={path} className="display text-title">
              {scene.name}
            </h1>
            <p data-enter className="mt-3 text-sm text-mist/85 squat:hidden mouse:hidden">
              <span className={`transition-opacity duration-500 ${touched ? "opacity-0" : ""}`}>{plain ? "Choose a room below to walk on." : "Drag to look around. Tap a door to walk through it."}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-end gap-3 compact:flex-col compact:items-center">
            <div className="flex flex-col gap-2 squat:hidden">
              <FillScreen className="pointer-events-auto compact:hidden" />
              {!plain && (
                <Tool label={drifting ? "Stop turning by itself" : "Turn by itself"} onClick={() => setDrifting(!drifting)}>
                  <path d={drifting ? "M5.5 3v10M10.5 3v10" : "M4.5 2.500v11l8.5-5.500z"} />
                </Tool>
              )}
            </div>
            {!plain && <Dial ref={dial} links={scene.links} onTurn={() => panorama.current?.turnToDoor()} />}
          </div>
        </div>

        <div className="absolute inset-x-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex justify-center squat:bottom-3">
          <Strip home={home} scene={place.scene} onPick={(id) => go(tourPath(place.home, id))} onPoint={(id) => prefetch({ home: place.home, scene: id })} />
        </div>
      </div>
    </div>
  );
}

const Tool = ({ label, onClick, children }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="pointer-events-auto grid size-11 place-items-center rounded-full bg-coal/75 text-mist transition-colors duration-400 hover:bg-gold hover:text-burgundy">
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current" strokeWidth="1.5" strokeLinejoin="round">
      {children}
    </svg>
  </button>
);

/** Two homes were photographed; this moves between them. */
const HomeSwitch = ({ home, onPick }) => (
  <div role="radiogroup" aria-label="Home" className="pointer-events-auto absolute top-22 right-gutter grid grid-cols-2 rounded-full border border-white/12 bg-coal/80 p-1 md:top-26 squat:top-19">
    <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-gold transition-transform duration-700 ease-vida ${home === HOMES[1].id ? "translate-x-full" : ""}`} />
    {HOMES.map(({ id, name }) => (
      <button key={id} type="button" role="radio" aria-checked={id === home} onClick={() => id !== home && onPick(id)} className={`label relative h-9 px-4 text-[0.64rem]! transition-colors duration-500 max-md:px-3 max-[22.5rem]:px-1.5 ${id === home ? "text-burgundy" : "text-mist/75 hover:text-mist"}`}>
        <span className="max-md:hidden">{name}</span>
        <span className="md:hidden">{name.replace("bedrooms", "bed")}</span>
      </button>
    ))}
  </div>
);
