import { motion, useReducedMotion } from "framer-motion";
import { SPRING } from "@/lib/motion";

// Rises into place the first time it is scrolled to. `i` is its place in a row: each follows the one
// before it by a moment, and a long list never keeps anyone waiting.
export function Reveal({ i = 0, className = "", children, ...rest }) {
  const still = useReducedMotion();
  return (
    <motion.div initial={still ? false : { opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -40px" }} transition={{ ...SPRING, duration: 0.8, delay: Math.min(i, 7) * 0.05 }} className={className} {...rest}>
      {children}
    </motion.div>
  );
}
