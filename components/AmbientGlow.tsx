"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export default function AmbientGlow({ color }: { color: string }) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-[62%] z-0 h-[480px] w-[min(1100px,100vw)] -translate-x-1/2 -translate-y-1/2"
    >
      <AnimatePresence>
        <motion.div
          key={color}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: "easeInOut" }}
        >
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{
              background: `radial-gradient(closest-side, hsl(${color} / 0.5), hsl(${color} / 0.16) 58%, transparent)`,
            }}
            animate={reduceMotion ? undefined : { opacity: [0.6, 1, 0.6], scale: [1, 1.08, 1] }}
            transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute left-[52%] top-[10%] h-[70%] w-[55%] rounded-full"
            style={{
              background: "radial-gradient(closest-side, rgba(139,92,246,0.3), transparent)",
            }}
            animate={reduceMotion ? undefined : { opacity: [1, 0.55, 1], scale: [1.05, 0.95, 1.05] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
