"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check } from "lucide-react";

interface ToastProps {
  message: string | null;
  variant?: "success" | "error";
}

export default function Toast({ message, variant = "success" }: ToastProps) {
  const isError = variant === "error";

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={`${variant}-${message}`}
          role={isError ? "alert" : "status"}
          aria-live={isError ? "assertive" : "polite"}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          className={`glass-strong fixed bottom-[calc(1.5rem_+_env(safe-area-inset-bottom))] left-1/2 z-[70] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-3 rounded-2xl px-5 py-3.5 text-sm text-white ${
            isError ? "neon-border-magenta" : "neon-border-cyan"
          }`}
        >
          {isError ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-neon-magenta" />
          ) : (
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-neon-cyan" />
          )}
          <span>{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
