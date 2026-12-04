"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import Lightbox from "@/components/Lightbox";
import MemoryCard from "@/components/MemoryCard";
import type { LibraryEntry } from "@/lib/types";
import { formatDateFull } from "@/lib/utils";

interface DayDrawerProps {
  date: string | null;
  entries: LibraryEntry[];
  onClose: () => void;
}

export default function DayDrawer({ date, entries, onClose }: DayDrawerProps) {
  return (
    <AnimatePresence>
      {date && entries.length > 0 && (
        <DrawerPanel key={date} date={date} entries={entries} onClose={onClose} />
      )}
    </AnimatePresence>
  );
}

function DrawerPanel({
  date,
  entries,
  onClose,
}: {
  date: string;
  entries: LibraryEntry[];
  onClose: () => void;
}) {
  const uid = useId();
  const panelRef = useRef<HTMLElement>(null);
  const [photoView, setPhotoView] = useState<{ entryId: string; index: number } | null>(null);
  const viewed = photoView ? entries.find((entry) => entry.id === photoView.entryId) : undefined;

  useEffect(() => {
    panelRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }
      if (photoView) {
        setPhotoView(null);
      } else {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [photoView, onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <motion.aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        tabIndex={-1}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 320, damping: 34 }}
        className="glass-strong relative flex h-full w-full max-w-xl flex-col focus:outline-none sm:rounded-l-3xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-5 sm:px-7">
          <div className="space-y-1">
            <h2 id={`${uid}-title`} className="text-4xl leading-none text-white text-glow-cyan">
              {formatDateFull(date)}
            </h2>
            <p className="text-sm text-ink-muted">
              {entries.length} {entries.length === 1 ? "title" : "titles"} watched
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-8 overflow-y-auto px-5 py-6 sm:px-7">
          {entries.map((entry, index) => (
            <div key={entry.id} className="space-y-8">
              {index > 0 && <div className="neon-divider" />}
              <MemoryCard
                entry={entry}
                onOpenPhoto={(photoIndex) => setPhotoView({ entryId: entry.id, index: photoIndex })}
              />
            </div>
          ))}
        </div>
      </motion.aside>

      <AnimatePresence>
        {photoView && viewed && (
          <Lightbox
            key="lightbox"
            photos={viewed.photos}
            index={photoView.index}
            title={viewed.title}
            onIndexChange={(index) => setPhotoView({ entryId: viewed.id, index })}
            onClose={() => setPhotoView(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
