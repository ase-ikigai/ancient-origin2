import { Link } from "react-router-dom";
import { Reveal } from "@/components/site/Reveal";
import { useCategories } from "@/context/CategoriesContext";

// The way from the film to Blue Art Pottery, where the Godawan plate is the first piece
function Support() {
  const { flat } = useCategories();
  const pottery = flat.find((c) => c.name.trim().toLowerCase() === "blue art pottery");
  return <Link to={pottery ? `/shop?category=${pottery.id}` : "/shop"} className="bq-btn whitespace-nowrap max-sm:!px-4 max-[400px]:!text-[15px]" data-testid="godawan-sign">Want to support these birds? Click here!</Link>;
}

// A film the owner chose, played by YouTube. It is fetched only as someone scrolls near it, and from
// the address that leaves no cookies until it is played.
export function GodawanTribute() {
  return (
    <section className="mx-auto max-w-[1080px] px-4 pt-14 sm:px-8 sm:pt-20" aria-labelledby="godawan-title" data-testid="godawan">
      <Reveal className="text-center">
        <h2 id="godawan-title" className="font-display text-[34px] leading-[1.1] text-ao-ink sm:text-[44px]">A tribute to the Godawan</h2>
        <p className="mx-auto mt-3 max-w-[58ch] text-[18px] leading-relaxed text-ao-muted">The long and painful history of the great Indian bustard, India's endangered bird, told through over 5,200 blue pottery plates.</p>
      </Reveal>
      <Reveal className="mt-8">
        <iframe
          src="https://www.youtube-nocookie.com/embed/LrwwRPqEl5Y"
          title="The Godawan: a story of India's endangered bird, the great Indian bustard"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="block aspect-video w-full rounded-[18px] border border-ao-line-strong bg-black"
        />
      </Reveal>
      <Reveal className="mt-6 text-center"><Support /></Reveal>
    </section>
  );
}
