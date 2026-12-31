import { CHAPTERS } from "@/data/story";
import { playTo } from "@/lib/scroll";

const [, arrival] = CHAPTERS;

/** A mouse whose wheel turns. */
const Wheel = () => (
  <svg viewBox="0 0 20 30" aria-hidden="true" className="hidden h-7.5 w-5 fill-none mouse:block">
    <rect x="1" y="1" width="18" height="28" rx="9" className="stroke-mist" strokeWidth="1.8" />
    <path d="M10 7.5v4.5" className="animate-wheel stroke-gold" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/** A finger that draws the page up. */
const Finger = () => (
  <svg viewBox="0 0 24 30" aria-hidden="true" className="h-8.5 w-7 overflow-visible fill-none mouse:hidden" strokeLinecap="round" strokeLinejoin="round">
    <g className="animate-swipe">
      <circle cx="9.75" cy="7" r="5.5" className="stroke-gold" strokeWidth="1.8" />
      <path d="M8 17V7.25a1.75 1.75 0 0 1 3.5 0v6.5l5.6 1.2a2.4 2.4 0 0 1 1.9 2.7l-.7 4.6a3.3 3.3 0 0 1-3.3 2.8h-3.6a3.3 3.3 0 0 1-2.6-1.3l-4-5.2a1.7 1.7 0 0 1 2.5-2.2z" className="fill-burgundy stroke-mist" strokeWidth="1.7" />
    </g>
  </svg>
);

/**
 * Says that the page is a film to be scrolled, by showing the gesture for the
 * device at hand, until the first scroll of the visit. Pressed, it plays the
 * first steps by itself. A pill above the dock where there is room, elsewhere a
 * tile beside the title.
 */
export default function ScrollCue({ shown }) {
  return (
    <div
      inert={!shown}
      className={`cue absolute right-gutter bottom-26 z-10 transition-[opacity,translate] duration-600 ease-vida roomy:inset-x-0 roomy:mx-auto roomy:w-fit stacked:bottom-44 squat:bottom-20 short:bottom-38 ${shown ? "" : "translate-y-4 opacity-0"}`}
    >
      <button
        type="button"
        data-cue
        onClick={() => playTo((arrival.from + arrival.to) / 2)}
        className="label flex flex-col items-center gap-1.5 rounded-3xl bg-burgundy p-3 text-mist shadow-glow ring-1 ring-gold/45 transition-colors duration-500 hover:bg-burgundy-lift roomy:h-13 roomy:flex-row roomy:gap-3.5 roomy:rounded-full roomy:py-0 roomy:pr-5 roomy:pl-4.5"
      >
        <Wheel />
        <Finger />
        <span className="text-center leading-snug roomy:flex roomy:gap-[0.5em]">
          <span className="block text-gold">
            <span className="hidden mouse:inline">Scroll</span>
            <span className="mouse:hidden">Swipe up</span>
          </span>{" "}
          <span className="block compact:text-[0.6rem] compact:tracking-[0.06em]">to go inside</span>
        </span>
        <svg viewBox="0 0 12 16" aria-hidden="true" className="hidden h-4 w-3 rotate-180 fill-none stroke-gold roomy:block mouse:rotate-0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m1.5 2 4.5 4.5L10.5 2" className="animate-beckon" />
          <path d="m1.5 9 4.5 4.5L10.5 9" className="animate-beckon [animation-delay:0.25s]" />
        </svg>
      </button>
    </div>
  );
}
