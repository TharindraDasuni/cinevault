"use client";

import { motion } from "framer-motion";
import { Bookmark, Eye } from "lucide-react";
import type { LibraryEntry } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const GLOWS = {
  watched: [
    "0 0 0 1px rgba(255,0,127,0.6), 0 0 18px rgba(255,0,127,0.3)",
    "0 0 0 1px rgba(255,0,127,0.95), 0 0 34px rgba(255,0,127,0.55)",
  ],
  watchlist: [
    "0 0 0 1px rgba(139,92,246,0.6), 0 0 18px rgba(139,92,246,0.3)",
    "0 0 0 1px rgba(139,92,246,0.95), 0 0 34px rgba(139,92,246,0.55)",
  ],
} as const;

export default function DuplicateBadge({ entry }: { entry: LibraryEntry }) {
  const watched = entry.status === "watched";
  const [low, high] = watched ? GLOWS.watched : GLOWS.watchlist;
  const date = entry.watchedDate ? formatDate(entry.watchedDate) : null;
  const headline = watched
    ? date
      ? `Already Watched on ${date}`
      : "Already Watched"
    : "Already on your Watchlist";

  return (
    <motion.div
      layout
      role="status"
      initial={{ opacity: 0, y: -8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1, boxShadow: [low, high, low] }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        default: { type: "spring", stiffness: 380, damping: 28 },
        boxShadow: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
      }}
      className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
        watched ? "bg-neon-magenta/10" : "bg-neon-violet/10"
      }`}
    >
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
          watched ? "bg-neon-magenta/20 text-neon-magenta" : "bg-neon-violet/20 text-neon-violet"
        }`}
      >
        {watched ? <Eye className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
      </span>
      <div className="min-w-0">
        <p
          className={`text-sm font-semibold text-white sm:text-base ${
            watched ? "text-glow-magenta" : "text-glow-violet"
          }`}
        >
          {headline}
        </p>
        <p className="truncate text-xs text-ink-muted">
          {entry.title}, {entry.mediaType === "movie" ? "Movie" : "TV series"}
        </p>
      </div>
    </motion.div>
  );
}
