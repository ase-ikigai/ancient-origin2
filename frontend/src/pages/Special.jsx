import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Embers } from "@/components/site/Embers";
import { ArchMark } from "@/components/site/ArchMark";
import { Footer } from "@/components/site/Footer";

// The page a QR sticker opens (see /qr for the printable sheet). No header, no store nav:
// someone who just scanned a bag at a stall gets the story first, and chooses to go in.
const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 26 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] },
});

const EYEBROW = "text-[12px] uppercase tracking-[0.2em] text-[#D4AF37]";

export default function Special() {
  return (
    <div className="min-h-screen" data-testid="special-page">
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[#8B1E1E]/20 blur-[120px]" aria-hidden />
        <div className="pointer-events-none absolute top-1/3 -right-32 h-[420px] w-[420px] rounded-full bg-[#D4AF37]/10 blur-[130px]" aria-hidden />
        <Embers count={22} />

        <div className="relative mx-auto max-w-3xl px-5 sm:px-8 pt-20 sm:pt-28 pb-20">
          <motion.div {...rise(0)} className="flex flex-col items-center text-center">
            <ArchMark className="h-14 w-12 text-[#D4AF37]" />
            <p className={`${EYEBROW} mt-6`} data-testid="special-eyebrow">You found us</p>
          </motion.div>

          <motion.h1 {...rise(0.1)} className="font-display text-[40px] leading-[1.08] sm:text-6xl text-center mt-7 text-[#F5EFE6]" data-testid="special-title">
            The Ancient Origins
            <span className="block font-serif-it text-[#E06D3B] mt-3 text-[30px] sm:text-5xl">just another company?!</span>
          </motion.h1>

          <motion.div {...rise(0.2)} className="zari-divider mt-12 mb-12" aria-hidden />

          <motion.div {...rise(0.25)} className="space-y-7 text-[17px] sm:text-[19px] leading-[1.75] text-[#A89F91]" data-testid="special-story">
            <p>
              <span className="float-left font-display text-[64px] leading-[0.78] text-[#D4AF37] mr-3 mt-1.5">A</span>
              bout four months ago, an idea sparked in my Dad's mind that gave birth to this app &mdash; <span className="font-serif-it text-[#F3E5AB]">&ldquo;What if, and only if, we could sell Indian traditions to people all over the world, and not limit it only to the common people?&rdquo;</span>
            </p>
            <p>
              It looked like just another random thought &mdash; the kind most people get at 4pm every day. But not this time. We immediately got to work. And after months of hard work, an app came to life that is not just an app, but a tradition, a lifestyle, <strong className="font-semibold text-[#F5EFE6]">an emotion</strong>.
            </p>
            <p>
              Hear the voice of Indian makers, who have not been heard until now. The Ancient Origins brings sarees, blue pottery, earrings, woodwork, leather, handmade textiles &mdash; and even a chess board.
            </p>
            <p className="font-display text-[26px] sm:text-[30px] leading-snug text-[#F5EFE6]">
              So, why wait any longer? Get ready to immerse yourself in a world you've never seen before &mdash; and that includes you, everyday shoppers.
            </p>
          </motion.div>

          <motion.p {...rise(0.35)} className="mt-10 text-right font-serif-it text-[#A89F91] text-lg" data-testid="special-signature">
            &mdash; Chiku, editor
          </motion.p>

          <motion.div {...rise(0.45)} className="mt-16 flex flex-col items-center gap-5">
            <Link
              to="/store"
              className="btn-glow group inline-flex items-center gap-3 rounded-full bg-[#D4AF37] px-9 py-4 font-display text-xl sm:text-[22px] text-[#0B0907] hover:bg-[#F3E5AB]"
              data-testid="special-explore-button"
            >
              Want to Explore? Take your time.
              <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.75} />
            </Link>
            <Link to="/" className="text-sm text-[#6E6558] hover:text-[#F3E5AB] transition-colors" data-testid="special-home-link">
              Or start from the beginning
            </Link>
          </motion.div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
