"use client";

import Link from "next/link";
import { opensElsewhere, useNavigate } from "@/lib/navigation";

/** A link that leaves through a transition. `flight` keeps the 3D scene in view. */
export default function Go({ href, flight = false, onClick, children, ...rest }) {
  const navigate = useNavigate();
  return (
    <Link
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || opensElsewhere(event)) return;
        event.preventDefault();
        navigate(href, { flight });
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}
