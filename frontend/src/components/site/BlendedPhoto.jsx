// A photograph with no frame: it dissolves into the page (see .ao-blend in index.css). The blurred
// copy underneath is decoration, so only the sharp one carries the description.
// Shape it with Tailwind arbitrary properties on className, e.g. "[--bx:38%] lg:[--rx:60%]".
export function BlendedPhoto({ src, alt, className = "", fit = "", priority = false, testId }) {
  return (
    <div className={`ao-blend ${className}`} data-testid={testId}>
      <img src={src} alt="" aria-hidden className={`ao-blend-halo ${fit}`} />
      <img src={src} alt={alt} className={`ao-blend-sharp ${fit}`} fetchpriority={priority ? "high" : undefined} />
      <div className="ao-blend-tint" />
      <div className="ao-blend-wash" />
    </div>
  );
}
