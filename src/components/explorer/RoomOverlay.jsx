"use client";

import { useEffect } from "react";
import { usePick } from "@/lib/store";
import { overlay, stage } from "@/three/stage";

/** The rooms of one floor as SVG shapes, projected onto the open model. */
export default function RoomOverlay({ floor, onPick, onPoint }) {
  const { room, floor: hovered, menu } = usePick("room", "floor", "menu");

  useEffect(() => {
    stage.rooms = floor.id;
    overlay.version += 1;
    return () => {
      stage.rooms = null;
    };
  }, [floor.id]);

  const register = (data) => (group) => {
    if (!group) return void overlay.rooms.delete(data.id);
    overlay.rooms.set(data.id, { ...overlay.rooms.get(data.id), floor: floor.id, rect: data.rect, shapes: [...group.querySelectorAll("path")] });
    overlay.version += 1;
  };
  const registerLabel = (id) => (anchor) => {
    if (anchor) overlay.rooms.set(id, { ...overlay.rooms.get(id), anchor });
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 h-lvh animate-[appear_0.8s_1.7s_both]">
      <svg className="absolute inset-0 size-full" role="group" aria-label={`Rooms on the ${floor.level.toLowerCase()}`}>
        {floor.rooms.map((data) => {
          const lit = room === data.id || hovered === data.id;
          return (
            <g
              key={data.id}
              ref={register(data)}
              onClick={(event) => onPick(data, event)}
              onPointerEnter={(event) => event.pointerType !== "touch" && onPoint(data)}
              onPointerLeave={() => onPoint(null)}
              data-room
              className="cursor-open"
            >
              <path fill="#f0a93c" stroke="#f0a93c" strokeWidth={lit ? 2.5 : 1.25} strokeLinejoin="round" pointerEvents={menu ? "none" : "all"} className="transition-[fill-opacity,stroke-opacity] duration-400" style={{ fillOpacity: lit ? 0.34 : 0.02, strokeOpacity: lit ? 1 : 0.5 }} />
            </g>
          );
        })}
      </svg>
      {floor.rooms.map(({ id, name }) => {
        const lit = room === id || hovered === id;
        return (
          <div key={id} ref={registerLabel(id)} aria-hidden="true" className="absolute top-0 left-0">
            <span className={`label absolute flex -translate-1/2 items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 text-[0.6rem]! whitespace-nowrap shadow-lg transition-colors duration-400 compact:p-1 ${lit ? "bg-gold text-burgundy" : "bg-burgundy/88 text-mist"}`}>
              <span className="grid size-5 place-items-center rounded-full border border-current text-xs leading-none">+</span>
              <span className={lit ? "" : "compact:hidden"}>{name}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
