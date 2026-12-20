import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Embers } from "@/components/site/Embers";
import { LoomBackdrop } from "@/components/site/LoomBackdrop";

export default function PreLanding() {
  const [exiting, setExiting] = useState(false);
  const navigate = useNavigate();

  const handleEnter = useCallback(() => {
    setExiting(true);
    setTimeout(() => navigate("/home"), 1200);
  }, [navigate]);

  return (
    <AnimatePresence>
      <motion.div
        className="relative h-screen overflow-hidden bg-[#100F0D]"
        data-testid="pre-landing"
        animate={exiting ? { opacity: 0, scale: 1.05 } : { opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,#5a1414_0%,#2a0d0a_35%,#100F0D_75%)] opacity-90" />
          <motion.div
            className="absolute inset-0"
            animate={exiting ? { scale: 1.15, opacity: 0 } : {}}
            transition={{ duration: 1.3, ease: "easeInOut" }}
          >
            <LoomBackdrop />
          </motion.div>
          {/* The fell line falls right behind the headline, so the cloth is dimmed where the
              type sits and left bright at the edges */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(16,15,13,0.82)_0%,rgba(16,15,13,0.5)_45%,transparent_72%)]" />
        </div>

        <Embers />

        <div className="relative z-10 flex flex-col items-center justify-center h-full px-6 text-center">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={exiting ? { opacity: 0, y: -20 } : { opacity: 1, y: 0 }}
            transition={{ duration: exiting ? 0.5 : 1, delay: exiting ? 0 : 0.3 }}
            className="text-[10px] sm:text-[11px] uppercase tracking-[0.6em] sm:tracking-[0.8em] text-[#C4A574]"
          >
            Ancient Origin
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={exiting ? { opacity: 0, y: -30 } : { opacity: 1, y: 0 }}
            transition={{ duration: exiting ? 0.6 : 1, delay: exiting ? 0.05 : 0.6 }}
            className="font-display font-medium text-4xl sm:text-6xl lg:text-8xl leading-[0.95] tracking-tight max-w-5xl mt-8 drop-shadow-[0_6px_30px_rgba(0,0,0,0.9)]"
          >
            Experience culture and design{" "}
            <span className="italic font-medium gold-text">like never before.</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={exiting ? { opacity: 0, y: -20 } : { opacity: 1, y: 0 }}
            transition={{ duration: exiting ? 0.4 : 0.8, delay: exiting ? 0.1 : 1.2 }}
            className="mt-12"
          >
            <button
              onClick={handleEnter}
              className="btn-primary group min-w-[260px]"
              data-testid="enter-button"
            >
              Explore the tale
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={exiting ? { opacity: 0 } : { opacity: 1 }}
            transition={{ duration: exiting ? 0.3 : 1, delay: exiting ? 0 : 2 }}
            className="absolute bottom-8 text-[10px] uppercase tracking-[0.5em] text-[#A8A196]/60"
          >
            Handwoven silk sarees from across India
          </motion.p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
