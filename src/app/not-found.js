"use client";

import { useEffect, useRef } from "react";
import Back from "@/components/Back";
import { useEntrance } from "@/lib/entrance";
import { between, HEADER, watchSize } from "@/lib/screen";
import { sceneTone, useStore } from "@/lib/store";
import { stage } from "@/three/stage";

export default function NotFound() {
  const root = useRef(null);
  const entered = useStore((s) => s.entered);
  const tone = useStore(sceneTone);
  useEntrance(root, { wait: 0.55 });

  // On a tall screen the house stands above the words
  useEffect(() => {
    const [title] = root.current.children;
    return watchSize([root.current, title], () => (stage.free.first = between(HEADER, title.offsetTop)));
  }, []);

  return (
    <div ref={root} data-tone={tone} className={`scene-ui flex min-h-svh flex-col justify-end px-gutter pb-28 text-(--ink) squat:pb-8 ${entered ? "" : "opacity-0"}`}>
      <h1 data-title className="display max-w-[9ch] text-headline">
        This door isn’t on the plan.
      </h1>
      <p data-text className="mt-5 text-lead">
        The page you asked for does not exist.
      </p>
      <Back data-enter href="/" className="mt-8">
        Back to the house
      </Back>
    </div>
  );
}
