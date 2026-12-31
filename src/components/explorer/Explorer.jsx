"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FLOORS } from "@/data/residence";
import { findPlace } from "@/data/tour";
import { PAPER } from "@/data/story";
import { inkHeader } from "@/lib/band";
import { useEntrance } from "@/lib/entrance";
import { FOREVER, gsap, useGSAP } from "@/lib/gsap";
import { useNavigate } from "@/lib/navigation";
import { prefetch } from "@/lib/panorama";
import { COMPACT, fits, HEADER, ROOMY, SQUAT, watchSize } from "@/lib/screen";
import { sceneTone, usePick, useStore } from "@/lib/store";
import { aim, FLOOR_POSES } from "@/three/timeline";
import { cutTo, stage } from "@/three/stage";
import Back from "../Back";
import Go from "../Go";
import NightSwitch from "../NightSwitch";
import PointerTag from "../PointerTag";
import RoomOverlay from "./RoomOverlay";

const TURN = Math.PI * 2;

/** Sends the camera to a floor, by the short way round. */
function flyTo(id, instant) {
  const pose = { ...FLOOR_POSES[id] };
  if (stage.focus < 0.01) {
    Object.assign(stage.floorPose, pose);
    gsap.to(stage, { focus: 1, duration: instant ? 0 : 2.3, ease: "vida", overwrite: "auto" });
  } else {
    pose.heading += Math.round((stage.floorPose.heading - pose.heading) / TURN) * TURN;
    gsap.to(stage.floorPose, { ...pose, duration: 1.9, ease: "vida", overwrite: "auto" });
    gsap.to(stage, { focus: 1, duration: 1.2, ease: "vida", overwrite: "auto" });
  }
}

/** Leans the camera into a room, so that its panorama can open out of the model. */
function leanInto(floor, [x1, z1, x2, z2]) {
  const { pose, lift } = stage;
  const to = [(x1 + x2) / 2, floor.height + lift[floor.id] + 0.9, (z1 + z2) / 2];
  const from = [pose.x, pose.y, pose.z].map((n, i) => to[i] + (n - to[i]) * 0.17);
  const view = aim(from, to);
  view.heading += Math.round((stage.floorPose.heading - view.heading) / TURN) * TURN;
  gsap.to(stage.floorPose, { x: from[0], y: from[1], z: from[2], ...view, shift: 0, plan: 0, duration: 1.6, ease: "power2.inOut", overwrite: "auto" });
}

/** One floor of the model, opened up, with every room selectable on the plan. */
export default function Explorer({ floor }) {
  const root = useRef(null);
  const drag = useRef(null);
  const [turned, setTurned] = useState(false);
  const { room: roomId, floor: pointed, entered, night, failed, set } = usePick("room", "floor", "entered", "night", "failed", "set");
  const tone = useStore(sceneTone);
  const navigate = useNavigate();
  const router = useRouter();
  const hovered = floor.rooms.find(({ id }) => id === pointed);
  const position = FLOORS.indexOf(FLOORS.find(({ id }) => id === floor.id));
  const above = FLOORS[position - 1], below = FLOORS[position + 1];

  useEffect(() => {
    // Opened directly, there is no flight to make: the film waits at its last frame
    const direct = !entered;
    if (direct || stage.progress < PAPER[1]) cutTo(1);
    flyTo(floor.id, direct);
    set({ room: null, floor: null, paper: true, stop: 3, open: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floor.id, set]);

  useEntrance(root, { wait: 0.7, again: floor.id });

  // On small screens the panel is opaque: the plan gets what is left above it, or beside it
  useEffect(() => {
    const panel = root.current.querySelector("[data-panel]");
    return watchSize([root.current, panel], () => {
      const above = panel.offsetTop;
      stage.free.plan = fits(ROOMY) ? null : { left: above ? 0 : panel.offsetWidth, top: HEADER, right: window.innerWidth, bottom: above || window.innerHeight };
    });
  }, []);
  // Where the panel lies below the plan, it slides up beneath the header in time
  useGSAP(
    () => {
      gsap.matchMedia().add({ compact: COMPACT, squat: SQUAT }, ({ conditions: { compact, squat } }) => {
        if (compact && !squat) inkHeader("[data-panel]", "dark", FOREVER);
      });
    },
    { scope: root },
  );

  const enter = (room) => {
    set({ cameFrom: floor.id, look: room.look ?? null, floor: null });
    leanInto(floor, room.rect);
    navigate(`/tour/${room.tour}`, { flight: true });
  };
  // A click walks in. By touch, the first tap says what the room is and the second walks in
  const pick = (room, event) => {
    if (room.tour && (event.nativeEvent.pointerType !== "touch" || roomId === room.id)) return enter(room);
    set({ room: roomId === room.id ? null : room.id });
  };
  const point = (room) => {
    if ("leaving" in document.documentElement.dataset) return; // rooms pass under the pointer as the camera leans in
    set({ floor: room?.id ?? null });
    if (!room?.tour) return;
    prefetch(findPlace(room.tour));
    router.prefetch(`/tour/${room.tour}`);
  };

  // Dragging turns the model
  const turn = {
    onPointerDown(event) {
      if (event.target.closest("[data-panel]")) return;
      drag.current = { x: event.clientX, from: stage.orbit.heading, moved: false };
    },
    onPointerMove(event) {
      const d = drag.current;
      if (!d) return;
      const distance = event.clientX - d.x;
      if (Math.abs(distance) > 6) d.moved = stage.dragging = true;
      if (d.moved) gsap.to(stage.orbit, { heading: gsap.utils.clamp(-0.9, 0.9, d.from + (distance / innerWidth) * 2.4), duration: 0.5, ease: "power3.out", overwrite: true });
    },
    onPointerUp() {
      if (drag.current?.moved) setTurned(true);
      drag.current = null;
      setTimeout(() => (stage.dragging = false), 60);
    },
    onClickCapture(event) {
      if (!stage.dragging) return;
      event.preventDefault();
      event.stopPropagation();
    },
  };
  turn.onPointerCancel = turn.onPointerUp;

  return (
    <div ref={root} {...turn} data-tone={tone} data-hint={turned || failed ? undefined : "Drag to turn"} className={`scene-ui relative h-svh touch-pan-y overflow-hidden text-(--ink) transition-colors duration-700 compact:h-auto compact:min-h-svh compact:overflow-clip compact:pt-[52svh] squat:pt-0 ${entered ? "" : "opacity-0"}`}>
      {!failed && <RoomOverlay key={floor.id} floor={floor} onPick={pick} onPoint={point} />}
      <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 w-[36rem] bg-linear-to-r from-50% to-transparent transition-opacity duration-700 compact:hidden ${night ? "from-[#1a070e]/90" : "from-[#dcd2c4]/92"}`} />

      <div data-enter className="absolute top-22 right-gutter z-10 md:top-26 compact:fixed">
        <NightSwitch />
      </div>

      <section data-panel data-hint="" data-lenis-prevent aria-labelledby="floor-title" className="relative z-10 flex flex-col compact:rounded-t-3xl compact:bg-mist compact:px-gutter compact:pt-7 compact:pb-28 compact:text-burgundy compact:[--ink:var(--color-burgundy)] compact:[--paper:var(--color-mist)] squat:min-h-svh squat:w-[46%] squat:rounded-none squat:pt-22 squat:pb-12 roomy:absolute roomy:top-22 roomy:bottom-0 roomy:left-gutter roomy:w-92 roomy:overflow-y-auto roomy:pt-6 roomy:pr-4 roomy:pb-10 roomy:pl-5 roomy:-ml-5 roomy:mask-[linear-gradient(transparent,#000_1.5rem,#000_calc(100%-2.5rem),transparent)]">
        {/* Beside the model, whatever scrolls up beneath the logo fades out first */}
        <span aria-hidden="true" className="pointer-events-none sticky top-0 z-10 -mx-gutter -mt-22 hidden h-22 shrink-0 bg-linear-to-b from-mist from-72% to-mist/0 squat:block" />
        <Back data-enter href="/#floors" flight className="mb-5 roomy:mb-4">
          Back to the house
        </Back>

        <p data-enter className="text-sm">
          <span className="font-semibold">{floor.level}</span>, {floor.area}
        </p>
        <h1 id="floor-title" data-title className="display mt-2 text-[clamp(2.4rem,3.9vw,4.2rem)]">
          {floor.name}
        </h1>
        <p data-text className="mt-4 max-w-[38ch] leading-relaxed opacity-85">{floor.summary}</p>

        <ul className="mt-7 border-t border-current/15 roomy:mt-5">
          {floor.rooms.map((room) => {
            const { id, name, area, tour } = room;
            const chosen = id === roomId;
            return (
              <li key={id} data-enter className="border-b border-current/15">
                <button
                  type="button"
                  aria-expanded={chosen}
                  aria-label={tour ? `${name}, ${area}. Walk in` : `${name}, ${area}`}
                  onClick={(event) => pick(room, event)}
                  onPointerEnter={(event) => event.pointerType !== "touch" && point(room)}
                  onPointerLeave={() => point(null)}
                  onFocus={(event) => event.currentTarget.matches(":focus-visible") && point(room)}
                  onBlur={() => point(null)}
                  className="group flex w-full items-baseline justify-between py-2.5 text-left"
                >
                  <span className={`flex items-center gap-2.5 font-semibold transition-transform duration-500 ease-glide ${chosen ? "" : "-translate-x-4.5 group-hover:translate-x-0"}`}>
                    <span aria-hidden="true" className={`size-2 rounded-full bg-gold transition-opacity duration-300 ${chosen ? "" : "opacity-0 group-hover:opacity-100"}`} />
                    {name}
                  </span>
                  <span className="flex items-center gap-3 text-sm tabular-nums">
                    <span className="opacity-65">{area}</span>
                    {tour ? <Round className="text-gold-deep roomy:in-data-[tone=light]:text-gold" /> : <span className="w-6" />}
                  </span>
                </button>
                <div className={`grid transition-[grid-template-rows] duration-700 ease-vida ${chosen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div inert={!chosen} className="overflow-hidden">
                    {chosen && (
                      <div className="pb-5">
                        <RoomDetails room={room} className="mt-1" />
                        {tour && (
                          <button type="button" onClick={() => enter(room)} className="label mt-5 inline-flex h-11 items-center gap-3 rounded-full bg-gold px-5 text-burgundy">
                            Walk in <Round />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <nav data-enter aria-label="Other floors" className="mt-auto flex gap-8 pt-8 roomy:pt-5">
          {[
            ["Up", above],
            ["Down", below],
          ].map(
            ([label, next]) =>
              next && (
                <Go key={label} href={`/residence/${next.id}`} flight className="group">
                  <span className="block text-xs opacity-60">{label} one floor</span>
                  <span className="mt-0.5 block border-b border-current/30 pb-0.5 font-semibold transition-colors duration-400 group-hover:border-gold">{next.name}</span>
                </Go>
              ),
          )}
        </nav>
      </section>

      <PointerTag shown={Boolean(hovered)} className="w-64! compact:hidden">
        {hovered && (
          <>
            <p className="flex justify-between text-[0.7rem] text-mist/65">
              <span>{floor.level}</span>
              <span>{hovered.area}</span>
            </p>
            <p className="display mt-1.5 mb-2 text-xl">{hovered.name}</p>
            <RoomDetails room={hovered} />
            {hovered.tour && (
              <p className="label mt-3 flex items-center justify-between border-t border-white/15 pt-3 text-[0.62rem]! text-gold">
                Walk in <Round />
              </p>
            )}
          </>
        )}
      </PointerTag>

      <p data-enter className="absolute right-gutter bottom-8 rounded-full bg-mist/88 px-4 py-2 text-xs text-burgundy compact:hidden">Drag to turn the model. Click a room to walk in.</p>
    </div>
  );
}

const RoomDetails = ({ room, className = "" }) => (
  <div className={className}>
    <p className="max-w-[36ch] text-sm leading-relaxed opacity-85">{room.note}</p>
    <dl className="mt-3 grid grid-cols-2 gap-4 text-sm">
      <div>
        <dt className="text-xs opacity-60">Finish</dt>
        <dd>{room.finish}</dd>
      </div>
      <div>
        <dt className="text-xs opacity-60">Aspect</dt>
        <dd>{room.aspect}</dd>
      </div>
    </dl>
  </div>
);

/** A full turn: this room can be walked into. */
const Round = ({ className = "" }) => (
  <svg viewBox="0 0 24 14" aria-hidden="true" className={`h-3.5 w-6 fill-none stroke-current ${className}`} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 11.700C4 11 1 9.3 1 7c0-3 4.9-5.5 11-5.500S23 4 23 7c0 2.4-3.2 4.4-7.6 5.200M17.8 9.600l-2.6 2.6 2.9 1.5" />
  </svg>
);
