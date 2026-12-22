import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Search } from "lucide-react";
import { useCategories } from "@/context/CategoriesContext";

// The search in the middle of the header: which category to look in, then what to look for. With
// only a category chosen it opens that shelf; with neither it opens the search page.
export function HeaderSearch({ className = "" }) {
  const { roots, byId } = useCategories();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const words = q.trim();

  const submit = (e) => {
    e.preventDefault();
    if (!words && cat) return nav(`/shop?category=${cat}`);
    const sp = new URLSearchParams({ ...(words ? { q: words } : {}), ...(cat ? { category: cat } : {}) }).toString();
    return nav(sp ? `/search?${sp}` : "/search");
  };

  return (
    <form onSubmit={submit} role="search" className={`h-11 lg:h-12 flex items-stretch rounded-md bg-ao-ink/[0.07] border border-transparent focus-within:border-ao-accent/60 transition-colors ${className}`} data-testid="header-search">
      {roots.length > 0 && (
        // On a smaller laptop there's only room for the words
        <label className="relative hidden min-[1440px]:flex items-center shrink-0 border-r border-ao-ink/15">
          <span className="sr-only">Category to search in</span>
          {/* the name shows through from here, so the box is only as wide as the category chosen */}
          <span aria-hidden className="pl-5 pr-10 max-w-[210px] truncate text-[17px] font-bold text-ao-ink">{byId[cat]?.name || "All categories"}</span>
          <ChevronDown aria-hidden className="absolute right-4 h-4 w-4 text-ao-ink" strokeWidth={2} />
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="absolute inset-0 w-full opacity-0 cursor-pointer" data-testid="header-search-category">
            <option value="">All categories</option>
            {roots.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
      )}
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        enterKeyHint="search"
        placeholder="What are you looking for?"
        aria-label="Search the collection"
        className="flex-1 min-w-0 bg-transparent px-4 lg:px-5 text-[17px] text-ao-ink placeholder:text-ao-muted outline-none [&::-webkit-search-cancel-button]:hidden"
        data-testid="header-search-input"
      />
      <button className="w-12 shrink-0 grid place-items-center text-ao-ink hover:text-ao-accent" aria-label="Search" data-testid="nav-search">
        <Search className="h-[22px] w-[22px]" strokeWidth={1.8} />
      </button>
    </form>
  );
}
