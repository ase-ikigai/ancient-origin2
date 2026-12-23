// The small fire on everything that is hot: three flames, one inside the other, each swaying in its own
// time, and two sparks. `id` sets where in its sway a fire begins, so that a page of them never moves as
// one. It is still for anyone who prefers less motion, and rests while it is off the screen (index.css).
export function Fire({ id = "", className = "h-9 w-9" }) {
  const begun = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2400, 7);
  return (
    <span className={`ao-fire pointer-events-none grid place-items-center rounded-full bg-ao-page/80 ${className}`} style={{ "--begun": `-${begun}ms` }} data-testid="fire">
      <svg viewBox="0 0 24 28" className="h-[72%] w-[72%]" aria-hidden>
        <path className="ao-fire-1" fill="#e5391b" d="M12 1C13 6 20 9 20 17.5a8 8 0 0 1-16 0C4 13 6 11 7 8c1 2 2 3 3 3C11 8 10.5 4 12 1Z" />
        <path className="ao-fire-2" fill="#ff9417" d="M12.3 9.5C13 13 17.5 14.5 17.5 19.5a5.5 5.5 0 0 1-11 0C6.5 16.5 8.5 15 9 13c1 1.2 1.7 1.6 2.3 1.6C12 13 11.7 11 12.3 9.5Z" />
        <path className="ao-fire-3" fill="#ffe27a" d="M12.1 16.5C12.9 18.4 14.9 19.3 14.9 21.9a2.9 2.9 0 0 1-5.8 0C9.1 19.7 11.3 18.8 12.1 16.5Z" />
        <circle className="ao-spark" cx="8.5" cy="8" r="0.9" fill="#ff9417" />
        <circle className="ao-spark ao-spark-2" cx="16" cy="9" r="0.8" fill="#e5391b" />
      </svg>
      <span className="sr-only">Hot</span>
    </span>
  );
}
