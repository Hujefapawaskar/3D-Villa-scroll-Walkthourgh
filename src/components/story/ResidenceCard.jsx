import { FLOORS, RESIDENCE } from "@/data/residence";
import { useStore } from "@/lib/store";
import Go from "../Go";

// Its lines come in one after the other, once the card itself is in place
const line = (shown, order) => ({ className: `block transition-[translate] duration-900 ease-glide ${shown ? "" : "translate-y-[118%]"}`, style: { transitionDelay: shown ? `${0.35 + order * 0.05}s` : "0s" } });

/**
 * The facts, and the three floors as a list for anyone not using the model
 * itself. On a wide screen the card hangs midway down the room below the light
 * switch; on a small one only the list is left, above the dock.
 */
export default function ResidenceCard({ shown }) {
  const floor = useStore((s) => s.floor);
  const set = useStore((s) => s.set);
  return (
    <div className="roomy:pointer-events-none roomy:absolute roomy:top-41 roomy:right-gutter roomy:bottom-26 roomy:z-10 roomy:flex">
      <aside
        aria-label="The residence"
        inert={!shown}
        data-tone="light"
        className={`pointer-events-auto rounded-2xl border border-white/10 bg-coal/86 text-mist transition-[opacity,translate] duration-900 ease-vida compact:absolute compact:inset-x-4 compact:bottom-24 compact:z-10 compact:p-2 squat:right-gutter squat:bottom-20 squat:left-auto squat:w-56 short:bottom-20 roomy:my-auto roomy:w-76 roomy:p-6 ${shown ? "" : "opacity-0 compact:translate-y-6 roomy:translate-x-6"}`}
      >
        <div className="compact:hidden">
          <p className="label rise-mask text-[0.62rem]! text-gold">
            <span {...line(shown, 0)}>The residence</span>
          </p>
          <h3 className="display rise-mask mt-2 text-3xl">
            <span {...line(shown, 1)}>{RESIDENCE.name}</span>
          </h3>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3.5 low:mt-4 low:gap-y-2.5">
            {RESIDENCE.facts.map(([term, value], i) => (
              <div key={term}>
                <dt className="rise-mask text-[0.68rem] text-mist/60">
                  <span {...line(shown, 2 + i)}>{term}</span>
                </dt>
                <dd className="rise-mask mt-0.5 text-sm font-semibold">
                  <span {...line(shown, 3 + i)}>{value}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-xs leading-relaxed text-mist/70 low:hidden">Select a floor on the model to step inside.</p>
        </div>
        <ul className="compact:grid compact:grid-cols-3 compact:gap-1 roomy:mt-3 roomy:border-t roomy:border-white/12 roomy:pt-2 squat:grid-cols-1 squat:gap-0">
          {FLOORS.map(({ id, index, name, area }) => (
            <li key={id}>
              <Go
                href={`/residence/${id}`}
                flight
                onPointerEnter={() => set({ floor: id })}
                onPointerLeave={() => set({ floor: null })}
                onFocus={() => set({ floor: id })}
                onBlur={() => set({ floor: null })}
                className={`flex items-baseline gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors duration-300 compact:h-full compact:flex-col compact:gap-1 squat:flex-row squat:gap-3 squat:py-1.5 roomy:-mx-2.5 ${floor === id ? "bg-gold text-burgundy" : ""}`}
              >
                <span className="text-[0.68rem] tabular-nums opacity-65 short:hidden">{index}</span>
                <span className="font-semibold">{name}</span>
                <span className="text-xs opacity-65 compact:mt-auto roomy:ml-auto squat:mt-0">{area}</span>
              </Go>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
