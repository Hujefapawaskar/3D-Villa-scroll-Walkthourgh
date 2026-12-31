import Go from "./Go";
import Roll from "./Roll";

/**
 * The way back, to a page (`href`) or by `onClick`. A solid pill in the ink of
 * its surroundings, so that it stands out from all of them, with its arrow on
 * gold. `short` is what it says where there is no room for more.
 */
export default function Back({ href, up = false, short, children, className = "", ...rest }) {
  const Tag = href ? Go : "button";
  return (
    <Tag
      {...(href ? { href } : { type: "button" })}
      className={`group label inline-flex h-11 w-fit shrink-0 items-center gap-3 rounded-full bg-(--ink) pr-5 pl-1.5 text-[0.76rem]! font-bold! whitespace-nowrap text-(--paper) shadow-lg shadow-coal/25 ${className}`}
      {...rest}
    >
      <span className="grid size-8 place-items-center rounded-full bg-gold text-burgundy transition-colors duration-500 group-hover:bg-[#ffbd5c]">
        <svg viewBox="0 0 16 14" aria-hidden="true" className={`h-3.5 w-4 fill-none stroke-current ${up ? "rotate-90" : ""}`} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 7h-13M7 1.5 1.5 7 7 12.5" className="transition-transform duration-500 ease-glide group-hover:-translate-x-0.5" />
        </svg>
      </span>
      <span className={short ? "max-md:hidden" : ""}>
        <Roll over="">{children}</Roll>
      </span>
      {short && (
        <span className="md:hidden">
          <Roll over="">{short}</Roll>
        </span>
      )}
    </Tag>
  );
}
