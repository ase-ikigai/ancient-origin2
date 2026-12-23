import { useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { NoPhoto } from "@/components/site/Photo";
import { img, isSample } from "@/lib/api";
import { PIECE } from "@/lib/motion";

const arrow = "absolute top-1/2 -translate-y-1/2 h-11 w-11 grid place-items-center rounded-full bg-ao-raised/90 text-ao-ink border border-ao-line hover:text-ao-accent";

// An item's photographs and its video: one large and whole, the rest as a row of small ones under it.
// Nothing zooms; pointing at or touching a photograph leaves it as it is.
export function Gallery({ p }) {
  const photos = p.images?.length ? p.images : [p.image_url].filter(Boolean);
  const all = [...photos.map((src) => ({ src })), ...(p.video_url ? [{ src: p.video_url, video: true }] : [])];
  const [at, setAt] = useState(0);
  const many = all.length > 1;
  const step = (by) => setAt((n) => (n + by + all.length) % all.length);
  if (!all.length) return <NoPhoto className="rounded-[22px]" />;
  const now = all[at];
  return (
    <div data-testid="gallery">
      <div className="relative overflow-hidden rounded-[22px] bg-ao-raised">
        {now.video
          ? <video key={now.src} src={img(now.src)} poster={photos[0] && img(photos[0])} controls playsInline preload="metadata" aria-label={`Video of ${p.name}`} className="block w-full max-h-[86vh]" data-testid="gallery-video" />
          : <img src={img(now.src)} alt={photos.length > 1 ? `${p.name}, photo ${at + 1} of ${photos.length}` : p.name} className={`mx-auto block h-auto w-full max-h-[86vh] object-contain ${p.in_stock ? "" : "grayscale"}`} style={{ viewTransitionName: PIECE }} data-piece data-testid="gallery-main" />}
        {many && <button onClick={() => step(-1)} className={`${arrow} left-3`} aria-label="Previous photo"><ChevronLeft className="h-6 w-6" /></button>}
        {many && <button onClick={() => step(1)} className={`${arrow} right-3`} aria-label="Next photo"><ChevronRight className="h-6 w-6" /></button>}
      </div>
      {isSample(now.src) && <p className="mt-3 text-center text-[16px] text-ao-muted" data-testid="sample-note">This is a sample picture. Our own photographs are on the way.</p>}
      {many && (
        <ul className="mt-3 sm:mt-4 grid grid-cols-4 sm:grid-cols-5 gap-2.5 sm:gap-4">
          {all.map(({ src, video }, i) => (
            <li key={src}>
              <button onClick={() => setAt(i)} aria-label={video ? "Play the video" : `Show photo ${i + 1}`} aria-current={i === at ? "true" : undefined} className={`relative block w-full overflow-hidden rounded-[14px] border-2 bg-ao-well ${i === at ? "border-ao-ink" : "border-transparent hover:border-ao-line-strong"}`} data-testid={`gallery-thumb-${i}`}>
                <img src={img(video ? photos[0] : src)} alt="" className="aspect-square w-full object-cover" />
                {video && <span className="absolute inset-0 grid place-items-center bg-ao-ink/40"><span className="grid h-10 w-10 place-items-center rounded-full bg-ao-page text-ao-ink"><Play className="h-5 w-5 translate-x-px" fill="currentColor" /></span></span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
