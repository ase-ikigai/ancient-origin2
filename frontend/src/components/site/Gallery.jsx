import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { img } from "@/lib/api";

const arrow = "absolute top-1/2 -translate-y-1/2 h-11 w-11 grid place-items-center bg-ao-raised/90 text-ao-ink border border-ao-line hover:text-ao-accent";

// An item's photographs: one large, whole and uncropped, the rest as small ones to choose from.
// Nothing zooms; pointing at or touching a photograph leaves it as it is.
export function Gallery({ p }) {
  const photos = p.images?.length ? p.images : [p.image_url].filter(Boolean);
  const [at, setAt] = useState(0);
  const many = photos.length > 1;
  const step = (by) => setAt((n) => (n + by + photos.length) % photos.length);
  if (!photos.length) return <div className="grid aspect-[4/5] place-items-center bg-ao-well text-ao-muted" data-testid="no-photo">Photo coming soon</div>;
  return (
    <div className={many ? "md:grid md:grid-cols-[84px_minmax(0,1fr)] md:gap-4 md:items-start" : ""} data-testid="gallery">
      <div className="relative md:order-last">
        <img src={img(photos[at])} alt={many ? `${p.name}, photo ${at + 1} of ${photos.length}` : p.name} className={`mx-auto block h-auto w-full max-h-[86vh] object-contain ${p.in_stock ? "" : "grayscale"}`} data-testid="gallery-main" />
        {many && <button onClick={() => step(-1)} className={`${arrow} left-0`} aria-label="Previous photo"><ChevronLeft className="h-6 w-6" /></button>}
        {many && <button onClick={() => step(1)} className={`${arrow} right-0`} aria-label="Next photo"><ChevronRight className="h-6 w-6" /></button>}
      </div>
      {many && (
        <ul className="mt-3 grid grid-cols-5 gap-2 md:mt-0 md:grid-cols-1">
          {photos.map((src, i) => (
            <li key={src}>
              <button onClick={() => setAt(i)} aria-label={`Show photo ${i + 1}`} aria-current={i === at ? "true" : undefined} className={`block w-full border-2 bg-ao-raised ${i === at ? "border-ao-accent" : "border-ao-line hover:border-ao-line-strong"}`} data-testid={`gallery-thumb-${i}`}>
                <img src={img(src)} alt="" className="aspect-[4/5] w-full object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
