"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";

interface DialogShellProps {
  labelledBy: string;
  accent: "cyan" | "violet";
  busy: boolean;
  onRequestClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
  footer: React.ReactNode;
  children: React.ReactNode;
}

export default function DialogShell({
  labelledBy,
  accent,
  busy,
  onRequestClose,
  onSubmit,
  footer,
  children,
}: DialogShellProps) {
  const panelRef = useRef<HTMLFormElement>(null);
  const [opener] = useState<Element | null>(() =>
    typeof document === "undefined" ? null : document.activeElement,
  );

  useEffect(() => {
    if (panelRef.current && !panelRef.current.contains(document.activeElement)) {
      panelRef.current.focus();
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement) {
        opener.focus();
      }
    };
  }, [opener]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onRequestClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onRequestClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[60] grid place-items-center p-3 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onRequestClose}
        aria-hidden="true"
      />

      <motion.form
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-busy={busy}
        tabIndex={-1}
        onSubmit={onSubmit}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="glass-strong relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl focus:outline-none"
      >
        <div
          className={
            accent === "violet"
              ? "h-px w-full bg-gradient-to-r from-transparent via-neon-violet to-transparent"
              : "neon-divider"
          }
        />

        <button
          type="button"
          onClick={onRequestClose}
          disabled={busy}
          aria-label="Close"
          className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">{children}</div>

        <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-void/60 px-5 py-4 sm:px-7">
          {footer}
        </div>
      </motion.form>
    </motion.div>
  );
}
