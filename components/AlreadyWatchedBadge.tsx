"use client";

import { motion } from "framer-motion";
import { Eye } from "lucide-react";
import type { LibraryEntry } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const GLOW_LOW =
  "0 0 0 1px rgba(255,0,127,0.6), 0 0 18px rgba(255,0,127,0.3)";
const GLOW_HIGH =
  "0 0 0 1px rgba(255,0,127,0.95), 0 0 34px rgba(255,0,127,0.55)";

export default function AlreadyWatchedBadge({ entry }: { entry: LibraryEntry }) {
  const date = entry.watchedDate ? formatDate(entry.watchedDate) : null;

  return (
    <motion.div
      layout
      role="status"
      initial={{ opacity: 0, y: -8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1, boxShadow: [GLOW_LOW, GLOW_HIGH, GLOW_LOW] }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        default: { type: "spring", stiffness: 380, damping: 28 },
        boxShadow: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
      }}
      className="flex items-center gap-3 rounded-2xl bg-neon-magenta/10 px-4 py-3"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-neon-magenta/20 text-neon-magenta">
        <Eye className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white text-glow-magenta sm:text-base">
          {date ? `Already Watched on ${date}` : "Already Watched"}
        </p>
        <p className="truncate text-xs text-ink-muted">
          {entry.title}, {entry.mediaType === "movie" ? "Movie" : "TV series"}
        </p>
      </div>
    </motion.div>
  );
}
