"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Film, Loader2, Trash2, Tv } from "lucide-react";
import Poster from "@/components/Poster";
import { gridItem } from "@/lib/motion";
import type { LibraryEntry } from "@/lib/types";
import { formatTimestamp, resizePoster } from "@/lib/utils";

interface WatchlistCardProps {
  entry: LibraryEntry;
  index: number;
  onMarkWatched: (entry: LibraryEntry) => void;
  onRemove: (id: string) => Promise<void>;
}

export default function WatchlistCard({
  entry,
  index,
  onMarkWatched,
  onRemove,
}: WatchlistCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMovie = entry.mediaType === "movie";

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await onRemove(entry.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove this title. Try again.");
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <motion.li
      layout
      variants={gridItem}
      custom={index}
      initial="hidden"
      animate="show"
      exit="exit"
      transition={{ layout: { type: "spring", stiffness: 380, damping: 36 } }}
      className="group glass flex flex-col overflow-hidden rounded-2xl transition-[border-color,box-shadow] duration-300 hover:border-neon-cyan/50 hover:shadow-[0_0_32px_rgba(0,240,255,0.18)]"
    >
      <div className="relative aspect-[2/3] overflow-hidden">
        <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-105">
          <Poster
            src={resizePoster(entry.posterUrl, "w342")}
            title={entry.title}
            className="h-full w-full"
          />
        </div>

        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
          {isMovie ? (
            <Film className="h-3 w-3 text-neon-cyan" />
          ) : (
            <Tv className="h-3 w-3 text-neon-violet" />
          )}
          {isMovie ? "Movie" : "TV series"}
        </span>

        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-label={`Remove ${entry.title} from watchlist`}
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-ink-muted opacity-100 backdrop-blur transition-colors hover:text-neon-magenta sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        >
          <Trash2 className="h-4 w-4" />
        </button>

        <AnimatePresence>
          {confirming && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/85 p-4 text-center backdrop-blur-sm"
            >
              <p className="text-sm font-medium text-white">Remove from watchlist?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={remove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-neon-magenta/60 bg-neon-magenta/10 px-3 py-1.5 text-xs font-medium text-neon-magenta disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                  Remove
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirming(false)}
                  className="rounded-full px-3 py-1.5 text-xs text-ink-muted transition-colors hover:text-white"
                >
                  Keep
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="space-y-1.5">
          <h3 className="font-display text-3xl leading-none text-white">{entry.title}</h3>
          {entry.genres.length > 0 && (
            <p className="truncate text-xs text-ink-muted">{entry.genres.slice(0, 3).join(", ")}</p>
          )}
          <p className="text-xs text-ink-faint">Added {formatTimestamp(entry.createdAt)}</p>
        </div>

        {entry.description && (
          <p className="line-clamp-3 text-xs leading-relaxed text-ink-muted">{entry.description}</p>
        )}

        {error && (
          <p role="alert" className="text-xs text-neon-magenta">
            {error}
          </p>
        )}

        <button type="button" onClick={() => onMarkWatched(entry)} className="btn-neon mt-auto w-full">
          <Check className="h-4 w-4" strokeWidth={2.5} />
          Mark as Watched
        </button>
      </div>
    </motion.li>
  );
}
