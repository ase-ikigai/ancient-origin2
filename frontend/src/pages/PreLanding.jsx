import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { ScrollStory } from "@/components/site/ScrollStory";
import { JourneyMap } from "@/components/site/JourneyMap";
import { Logo } from "@/components/site/Logo";
import { markStorySeen } from "@/context/AuthContext";

// The three chapters of the tale, full screen, and under them how a piece reaches its owner. Shown once to a new visitor, ending on the way into
// the store, and opened from Our story, which it goes back to. Anyone can leave early.
export default function PreLanding() {
  const back = useSearchParams()[0].get("from") === "story";
  useEffect(() => {
    markStorySeen();
    window.scrollTo(0, 0);
  }, []);

  return (
    <div data-testid="pre-landing">
      {/* keeps the name and the way out readable over the paintings, in light and dark */}
      <div aria-hidden className="fixed top-0 inset-x-0 z-40 h-32 bg-gradient-to-b from-ao-page from-35% via-ao-page/85 via-65% to-transparent pointer-events-none" />
      <div className="fixed top-0 inset-x-0 z-50 px-4 sm:px-8 h-20 flex items-center justify-between pointer-events-none">
        <span className="pointer-events-auto"><Logo /></span>
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="pointer-events-auto">
          <Link to={back ? "/home" : "/store"} replace className="text-sm text-ao-ink-2 hover:text-ao-ink underline underline-offset-4 decoration-ao-accent/50" data-testid="skip-story">
            {back ? "Back to our story" : "Skip the story"}
          </Link>
        </motion.span>
      </div>
      <ScrollStory />
      <div className="boutique relative">
        <JourneyMap />
        <p className="pb-28 text-center"><Link to="/store" className="btn-primary min-w-[280px]" data-testid="journey-store">Explore our store <ArrowRight className="h-4 w-4" /></Link></p>
      </div>
    </div>
  );
}
