// The lists of pieces already seen on this visit, so that a shelf opens at once and is then brought up
// to date, instead of keeping its place empty while the server is asked again.
const seen = new Map();
const key = ({ section = "all", origin = "", category = "", state = "", sort = "newest" } = {}) => [section, origin, category, state, sort].join("|");

// An empty shelf isn't worth remembering: it may have been filled since, and says nothing if the server fails
export const recall = (shelf) => (seen.get(key(shelf))?.length ? seen.get(key(shelf)) : null);
export const remember = (shelf, items) => {
  seen.set(key(shelf), items);
  return items;
};
export const forget = () => seen.clear();
