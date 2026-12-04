import type { Variants } from "framer-motion";

export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const gridItem: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.96 },
  show: (index: number = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay: Math.min(index, 10) * 0.05, duration: 0.45, ease: EASE },
  }),
  exit: { opacity: 0, scale: 0.92, transition: { duration: 0.2 } },
};
