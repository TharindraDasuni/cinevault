"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookmarkPlus, Loader2 } from "lucide-react";
import GenreFilter, { countGenres } from "@/components/GenreFilter";
import { useEntryDialogs } from "@/components/EntryDialogsProvider";
import { useLibrary } from "@/components/LibraryProvider";
import MarkWatchedModal from "@/components/MarkWatchedModal";
import Toast from "@/components/Toast";
import WatchlistCard from "@/components/WatchlistCard";

export default function WatchlistPage() {
  const { entries, loading, error, refresh, removeEntry } = useLibrary();
  const { openPlanToWatch } = useEntryDialogs();
  const [genre, setGenre] = useState("All");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const watchlist = useMemo(
    () =>
      entries
        .filter((entry) => entry.status === "watchlist")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [entries],
  );

  const genres = useMemo(() => countGenres(watchlist), [watchlist]);

  const activeGenre =
    genre === "All" || genres.some((option) => option.name === genre) ? genre : "All";

  const visible = useMemo(
    () =>
      activeGenre === "All"
        ? watchlist
        : watchlist.filter((entry) => entry.genres.includes(activeGenre)),
    [watchlist, activeGenre],
  );

  const activeEntry = watchlist.find((entry) => entry.id === activeId) ?? null;

  const closeModal = useCallback(() => setActiveId(null), []);

  const handleDone = useCallback((message: string) => {
    setActiveId(null);
    setToast(message);
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-5xl text-white text-glow-magenta sm:text-7xl">Watchlist</h1>
          <p className="text-ink-muted" aria-live="polite">
            {loading && entries.length === 0
              ? "Loading your vault"
              : watchlist.length === 0
                ? "Nothing queued up"
                : `${watchlist.length} ${watchlist.length === 1 ? "title" : "titles"} waiting for you`}
          </p>
        </div>
        <button type="button" onClick={() => openPlanToWatch()} className="btn-violet">
          <BookmarkPlus className="h-4 w-4" strokeWidth={2.25} />
          Plan to Watch
        </button>
      </header>

      {error && (
        <div role="alert" className="glass space-y-2 rounded-2xl p-4 text-sm">
          <p className="text-neon-magenta">{error}</p>
          <button type="button" onClick={refresh} className="btn-ghost px-0 text-neon-cyan">
            Try again
          </button>
        </div>
      )}

      {loading && entries.length === 0 && (
        <p role="status" className="flex items-center gap-2 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading your vault
        </p>
      )}

      {!loading && !error && watchlist.length === 0 && (
        <div className="glass mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl px-6 py-12 text-center">
          <p className="font-display text-3xl tracking-wide text-white">Your watchlist is empty</p>
          <p className="text-sm text-ink-muted">
            Search for a movie or series and save it for later.
          </p>
          <button type="button" onClick={() => openPlanToWatch()} className="btn-violet">
            <BookmarkPlus className="h-4 w-4" strokeWidth={2.25} />
            Plan to Watch
          </button>
        </div>
      )}

      {watchlist.length > 0 && (
        <section aria-label="Watchlist titles" className="space-y-6">
          {genres.length > 0 && (
            <GenreFilter
              options={genres}
              total={watchlist.length}
              value={activeGenre}
              onChange={setGenre}
            />
          )}

          <motion.ul
            layout
            className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((entry, index) => (
                <WatchlistCard
                  key={entry.id}
                  entry={entry}
                  index={index}
                  onMarkWatched={(item) => setActiveId(item.id)}
                  onRemove={removeEntry}
                />
              ))}
            </AnimatePresence>
          </motion.ul>
        </section>
      )}

      <MarkWatchedModal entry={activeEntry} onClose={closeModal} onDone={handleDone} />
      <Toast message={toast} />
    </div>
  );
}
