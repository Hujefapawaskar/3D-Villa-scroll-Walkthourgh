import { ScrollTrigger } from "./gsap";
import { getStore } from "./store";

const bands = new Map(); // the trigger of each opaque section, and its tone

const settle = () => {
  const beneath = [...bands.keys()].findLast((trigger) => trigger.isActive);
  getStore().set({ band: bands.get(beneath) ?? null });
};

/** Tells the header which ink to use while something opaque passes beneath it. */
export function inkHeader(element, tone, end = "bottom 48px") {
  const trigger = ScrollTrigger.create({
    trigger: element,
    start: "top 48px",
    end,
    onToggle: settle,
    onKill() {
      bands.delete(trigger);
      settle();
    },
  });
  bands.set(trigger, tone);
  settle();
}
