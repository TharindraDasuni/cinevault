"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";

export default function Toast({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          className="glass-strong neon-border-cyan fixed bottom-[calc(1.5rem_+_env(safe-area-inset-bottom))] left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm text-white"
        >
          <Check className="h-4 w-4 text-neon-cyan" />
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
