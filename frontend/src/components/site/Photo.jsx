import { ImageIcon } from "lucide-react";

const ready = (e) => { e.currentTarget.dataset.ready = ""; };

// A photograph that develops into place once it has loaded, instead of popping in (.ao-photo). One the
// browser already has is simply there, and one that can't be loaded shows its words.
export const Photo = ({ className = "", alt, ...rest }) => (
  <img ref={(el) => { if (el?.complete) el.dataset.ready = ""; }} onLoad={ready} onError={ready} alt={alt} className={`ao-photo ${className}`} {...rest} />
);

// The place a photograph will take, for a piece that has none yet
export const NoPhoto = ({ className = "" }) => (
  <span className={`grid aspect-square w-full place-items-center bg-ao-well text-ao-muted ${className}`} data-testid="no-photo">
    <span className="text-center text-[16px]"><ImageIcon className="mx-auto mb-2 h-8 w-8" strokeWidth={1.2} aria-hidden />Photo coming soon</span>
  </span>
);
