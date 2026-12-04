"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Check, Eye, Loader2, Star, Trash2 } from "lucide-react";
import AddEntryModal from "@/components/AddEntryModal";
import { useLibrary } from "@/components/LibraryProvider";
import Poster from "@/components/Poster";
import SmartSearch from "@/components/SmartSearch";
import type { TmdbResult } from "@/lib/tmdb";
import type { LibraryEntry } from "@/lib/types";
import { gridItem } from "@/lib/motion";
import { formatDate, todayISO } from "@/lib/utils";

export default function AddPage() {
  const { entries, loading, error, refresh } = useLibrary();
  const [selected, setSelected] = useState<TmdbResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const closeModal = useCallback(() => setSelected(null), []);

  const handleSaved = useCallback((message: string) => {
    setSelected(null);
    setToast(message);
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header className="space-y-3">
        <h1 className="text-5xl text-white text-glow-cyan sm:text-6xl">Add to your vault</h1>
        <p className="max-w-xl text-ink-muted">
          Search a movie or series. Your watched list is checked first, then matches load from TMDB.
        </p>
      </header>

      <SmartSearch onSelect={setSelected} />

      <section aria-labelledby="vault-heading" className="space-y-4">
        <h2 id="vault-heading" className="text-3xl text-white">
          In your vault
        </h2>

        {loading && entries.length === 0 && (
          <p className="flex items-center gap-2 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading your vault
          </p>
        )}

        {error && (
          <div role="alert" className="glass rounded-2xl p-4 text-sm">
            <p className="text-neon-magenta">{error}</p>
            <button type="button" onClick={refresh} className="btn-ghost mt-2 px-0 text-neon-cyan">
              Try again
            </button>
          </div>
        )}

        {!loading && !error && entries.length === 0 && (
          <p className="text-sm text-ink-muted">
            Nothing saved yet. Search for a title above to add your first memory.
          </p>
        )}

        <ul className="grid gap-3 sm:grid-cols-2">
          {entries.map((entry, index) => (
            <EntryCard key={entry.id} entry={entry} index={index} />
          ))}
        </ul>
      </section>

      <AddEntryModal item={selected} onClose={closeModal} onSaved={handleSaved} />

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="glass-strong neon-border-cyan fixed bottom-6 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm text-white"
          >
            <Check className="h-4 w-4 text-neon-cyan" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EntryCard({ entry, index }: { entry: LibraryEntry; index: number }) {
  const { markAsWatched, removeEntry } = useLibrary();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const watched = entry.status === "watched";

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <motion.li
      variants={gridItem}
      custom={index}
      initial="hidden"
      animate="show"
      className="glass flex gap-3 rounded-2xl p-3"
    >
      <Poster
        src={entry.posterUrl}
        title={entry.title}
        className="h-[84px] w-14 shrink-0 rounded-lg"
      />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="truncate text-sm font-semibold text-white">{entry.title}</p>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
              watched
                ? "border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan"
                : "border-neon-magenta/40 bg-neon-magenta/10 text-neon-magenta"
            }`}
          >
            {watched ? <Eye className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
            {watched ? "Watched" : "Plan to watch"}
          </span>
          {entry.watchedDate && <span className="text-ink-muted">{formatDate(entry.watchedDate)}</span>}
          {entry.rating !== null && (
            <span className="inline-flex items-center gap-1 text-ink-muted">
              <Star className="h-3 w-3 fill-neon-cyan text-neon-cyan" />
              {entry.rating}/5
            </span>
          )}
        </div>
        {entry.genres.length > 0 && (
          <p className="truncate text-xs text-ink-faint">{entry.genres.join(", ")}</p>
        )}

        {entry.photos.length > 0 && (
          <ul className="flex gap-1.5" aria-label="Memory photos">
            {entry.photos.slice(0, 4).map((url, index) => (
              <li
                key={url}
                className="relative h-8 w-8 overflow-hidden rounded-md border border-white/10"
              >
                <Image
                  src={url}
                  alt={`${entry.title} memory ${index + 1}`}
                  fill
                  sizes="32px"
                  unoptimized
                  className="object-cover"
                />
              </li>
            ))}
            {entry.photos.length > 4 && (
              <li className="grid h-8 w-8 place-items-center rounded-md border border-white/10 text-[11px] text-ink-muted">
                +{entry.photos.length - 4}
              </li>
            )}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!watched && (
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => markAsWatched(entry.id, todayISO()))}
              className="inline-flex items-center gap-1 rounded-full border border-neon-cyan/40 px-2.5 py-1 text-xs font-medium text-neon-cyan transition-colors hover:bg-neon-cyan/10 disabled:opacity-40"
            >
              <Eye className="h-3 w-3" />
              Mark watched
            </button>
          )}

          {confirming ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => removeEntry(entry.id))}
                className="inline-flex items-center gap-1 rounded-full border border-neon-magenta/60 bg-neon-magenta/10 px-2.5 py-1 text-xs font-medium text-neon-magenta disabled:opacity-40"
              >
                {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                Delete
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(false)}
                className="rounded-full px-2.5 py-1 text-xs text-ink-muted transition-colors hover:text-white"
              >
                Keep
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirming(true)}
              aria-label={`Delete ${entry.title}`}
              className="grid h-6 w-6 place-items-center rounded-full text-ink-faint transition-colors hover:bg-white/10 hover:text-neon-magenta disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {actionError && (
          <p role="alert" className="text-xs text-neon-magenta">
            {actionError}
          </p>
        )}
      </div>
    </motion.li>
  );
}
