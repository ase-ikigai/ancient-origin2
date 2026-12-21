import { useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ScrollStory } from "@/components/site/ScrollStory";
import { Logo } from "@/components/site/Logo";
import { markStorySeen } from "@/context/AuthContext";

// Shown once, right after a first sign-in: the three chapters of the tale, which end on the
// way into the store. Anyone can leave early with "Skip the story".
export default function PreLanding() {
  useEffect(() => {
    markStorySeen();
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="bg-[#100F0D]" data-testid="pre-landing">
      <div className="fixed top-0 inset-x-0 z-50 px-4 sm:px-8 h-20 flex items-center justify-between pointer-events-none">
        <span className="pointer-events-auto"><Logo /></span>
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="pointer-events-auto">
          <Link to="/store" replace className="text-sm text-[#CFC8BC] hover:text-white underline underline-offset-4 decoration-[#C4A574]/50" data-testid="skip-story">
            Skip the story
          </Link>
        </motion.span>
      </div>
      <ScrollStory />
    </div>
  );
}
