"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Images } from "lucide-react";
import Poster from "@/components/Poster";
import { gridItem } from "@/lib/motion";
import type { LibraryEntry } from "@/lib/types";
import { formatDate, resizePoster } from "@/lib/utils";

interface PosterGridProps {
  entries: LibraryEntry[];
  onOpen: (entry: LibraryEntry) => void;
}

export default function PosterGrid({ entries, onOpen }: PosterGridProps) {
  return (
    <motion.ul
      layout
      className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {entries.map((entry, index) => (
          <motion.li
            key={entry.id}
            layout
            variants={gridItem}
            custom={index}
            initial="hidden"
            animate="show"
            exit="exit"
            transition={{ layout: { type: "spring", stiffness: 380, damping: 36 } }}
          >
            <button
              type="button"
              onClick={() => onOpen(entry)}
              aria-label={`Open memory: ${entry.title}`}
              className="group block w-full text-left"
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/10 bg-void-panel transition-all duration-300 ease-out group-hover:scale-[1.04] group-hover:border-neon-cyan group-hover:shadow-neon-cyan group-focus-visible:border-neon-cyan group-focus-visible:shadow-neon-cyan">
                <div className="absolute inset-0">
                  <Poster
                    src={resizePoster(entry.posterUrl, "w342")}
                    title={entry.title}
                    className="h-full w-full"
                  />
                </div>
                {entry.photos.length > 0 && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
                    <Images className="h-3 w-3 text-neon-cyan" />
                    {entry.photos.length}
                  </span>
                )}
              </div>
              <p className="mt-2.5 truncate text-sm font-medium text-white">{entry.title}</p>
              {entry.watchedDate && (
                <p className="text-xs text-ink-muted">{formatDate(entry.watchedDate)}</p>
              )}
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </motion.ul>
  );
}
