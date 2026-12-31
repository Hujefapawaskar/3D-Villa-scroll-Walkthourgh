/**
 * A word whose letters roll over, one after the other, when the `group` around
 * it is pointed at. Each letter can also be moved from outside by `data-letter`.
 */
export default function Roll({ children, over = "text-(--accent)", className = "" }) {
  return (
    <span className={`relative block overflow-clip leading-[1.35] ${className}`}>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" className="block whitespace-pre">
        {[...children].map((letter, i) => (
          <span key={i} data-letter className="inline-block">
            <span className="relative inline-block transition-[translate] duration-550 ease-vida group-hover:-translate-y-full group-focus-visible:-translate-y-full" style={{ transitionDelay: `${i * 14}ms` }}>
              {letter}
              <span className={`absolute top-full left-0 ${over}`}>{letter}</span>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
