import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";

// The founders' own words, published exactly as they wrote them: please don't correct or reword.
export default function WhoWeAre() {
  return (
    <div className="boutique relative min-h-screen flex flex-col" data-testid="who-we-are">
      <BoutiqueHeader />
      <main className="relative z-10 flex-1 mx-auto w-full max-w-[760px] px-5 sm:px-8 pt-14 sm:pt-20">
        <p className="text-[17px] text-ao-accent">Who we are</p>
        <h1 className="font-display text-[36px] sm:text-[52px] leading-[1.1] text-ao-ink mt-3">he ancient origins - Just another company?!</h1>
        <div className="mt-10 space-y-7 text-[18px] leading-[1.8] text-ao-ink-2" data-testid="who-we-are-text">
          <p>About 3 months ago, in my Dad’s mind sparked an idea that gave birth to this app - “What if, and only if, we could sell Indian traditions to people all over the world, and not only limit it to the common people ?” It looked like just another random thought that most people get at 4pm everyday. But not this time. We immediatly got to work. And after 4 months of Hard work came to life an app that was not only a website - a tradition, a lifestyle, <strong className="font-bold text-ao-ink">an emotion</strong>.</p>
          <p>The sound of handicrafters somewhere in India, The Ancient origins brings sarees, blue pottery,earrings, woodwork, leather, handmade textiles and even a Chess Board right to your doorstep! So, why are you waiting any further? Get ready to immerse yourself into a world that you’ve never seen before, including you, everyday shoppers!</p>
          <p className="text-right text-ao-ink">- Chiku, editor.</p>
        </div>
      </main>
      <BoutiqueFooter />
    </div>
  );
}
