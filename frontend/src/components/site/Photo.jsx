const ready = (e) => { e.currentTarget.dataset.ready = ""; };

// A photograph that develops into place once it has loaded, instead of popping in (.ao-photo). One the
// browser already has is simply there, and one that can't be loaded shows its words.
export const Photo = ({ className = "", alt, ...rest }) => (
  <img ref={(el) => { if (el?.complete) el.dataset.ready = ""; }} onLoad={ready} onError={ready} alt={alt} className={`ao-photo ${className}`} {...rest} />
);
