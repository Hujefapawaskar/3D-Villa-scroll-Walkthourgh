import Go from "./Go";
import Roll from "./Roll";

/** The gold call to action. Its label rolls over on hover. */
export default function Pill({ href, children, className = "", flight }) {
  return (
    <Go
      href={href}
      flight={flight}
      className={`group label inline-flex h-11 items-center justify-center rounded-full bg-gold px-6 whitespace-nowrap text-burgundy shadow-glow transition-colors duration-500 hover:bg-[#ffbd5c] ${className}`}
    >
      <Roll over="">{children}</Roll>
    </Go>
  );
}
