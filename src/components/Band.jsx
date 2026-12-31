"use client";

import { useRef } from "react";
import { inkHeader } from "@/lib/band";
import { useGSAP } from "@/lib/gsap";

/** An opaque section that slides over the scene and tells the header which ink to use. */
export default function Band({ tone, className = "", children, ...rest }) {
  const root = useRef(null);
  useGSAP(() => void inkHeader(root.current, tone), { scope: root });
  return (
    <section ref={root} data-tone={tone} className={`relative z-20 ${className}`} {...rest}>
      {children}
    </section>
  );
}
