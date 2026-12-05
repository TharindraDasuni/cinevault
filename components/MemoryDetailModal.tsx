"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, CalendarDays, Film, Loader2, Star, Trash2, Tv, X } from "lucide-react";
import Lightbox from "@/components/Lightbox";
import { useLibrary } from "@/components/LibraryProvider";
import Poster from "@/components/Poster";
import type { LibraryEntry } from "@/lib/types";
import { formatDate, resizePoster } from "@/lib/utils";

const GENRE_STYLES = [
  "border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan",
  "border-neon-magenta/40 bg-neon-magenta/10 text-neon-magenta",
  "border-neon-violet/50 bg-neon-violet/10 text-neon-violet",
];

interface MemoryDetailModalProps {
  entry: LibraryEntry | null;
  onClose: () => void;
}

export default function MemoryDetailModal({ entry, onClose }: MemoryDetailModalProps) {
  return (
    <AnimatePresence>
      {entry && <MemoryDialog key={entry.id} entry={entry} onClose={onClose} />}
    </AnimatePresence>
  );
}

function MemoryDialog({ entry, onClose }: { entry: LibraryEntry; onClose: () => void }) {
  const uid = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const watched = entry.status === "watched";
  const isMovie = entry.mediaType === "movie";
  const { removeEntry } = useLibrary();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await removeEntry(entry.id);
      onClose();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete this entry. Try again.");
      setDeleting(false);
      setConfirming(false);
    }
  };

  useEffect(() => {
    dialogRef.current?.focus();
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
      if (lightbox !== null) {
        setLightbox(null);
      } else {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightbox, onClose]);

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
        onClick={onClose}
        aria-hidden="true"
      />

      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        tabIndex={-1}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="glass-strong relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl focus:outline-none"
      >
        <div className="neon-divider" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid gap-6 overflow-y-auto p-5 sm:p-7 md:grid-cols-[240px_1fr]">
          <div className="mx-auto w-full max-w-[240px] md:mx-0">
            <Poster
              src={resizePoster(entry.posterUrl, "w500")}
              title={entry.title}
              className="aspect-[2/3] w-full rounded-2xl neon-border-cyan"
            />
          </div>

          <div className="min-w-0 space-y-6">
            <div className="space-y-3 pr-10">
              <h2 id={`${uid}-title`} className="text-4xl leading-none text-white sm:text-5xl">
                {entry.title}
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-ink-muted">
                  {isMovie ? <Film className="h-3.5 w-3.5" /> : <Tv className="h-3.5 w-3.5" />}
                  {isMovie ? "Movie" : "TV series"}
                </span>
                {watched && entry.watchedDate ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-neon-cyan/50 bg-neon-cyan/10 px-3 py-1 font-medium text-neon-cyan">
                    <CalendarDays className="h-3.5 w-3.5" />
                    Watched on {formatDate(entry.watchedDate)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-neon-violet/50 bg-neon-violet/10 px-3 py-1 font-medium text-neon-violet">
                    <Bookmark className="h-3.5 w-3.5" />
                    On your watchlist
                  </span>
                )}
                {entry.rating !== null && (
                  <span
                    className="inline-flex items-center gap-0.5"
                    role="img"
                    aria-label={`Rated ${entry.rating} out of 5`}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-4 w-4 ${
                          n <= (entry.rating ?? 0)
                            ? "fill-neon-cyan text-neon-cyan"
                            : "text-ink-faint"
                        }`}
                      />
                    ))}
                  </span>
                )}
              </div>

              {entry.genres.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Genres">
                  {entry.genres.map((genre, index) => (
                    <li
                      key={genre}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        GENRE_STYLES[index % GENRE_STYLES.length]
                      }`}
                    >
                      {genre}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <section aria-labelledby={`${uid}-desc`} className="space-y-2">
              <h3 id={`${uid}-desc`} className="text-2xl text-white">
                Description
              </h3>
              <p className="max-w-prose leading-relaxed text-ink-muted">
                {entry.description || "No description saved for this title."}
              </p>
            </section>

            <section aria-labelledby={`${uid}-notes`} className="space-y-2">
              <h3 id={`${uid}-notes`} className="text-2xl text-white">
                My thoughts
              </h3>
              {entry.notes ? (
                <blockquote className="max-w-prose whitespace-pre-wrap border-l-2 border-neon-magenta/70 pl-4 leading-relaxed text-ink">
                  {entry.notes}
                </blockquote>
              ) : (
                <p className="text-sm text-ink-faint">You haven&apos;t written any thoughts for this one.</p>
              )}
            </section>

            <section aria-labelledby={`${uid}-photos`} className="space-y-3">
              <h3 id={`${uid}-photos`} className="text-2xl text-white">
                Memory photos
                {entry.photos.length > 0 && (
                  <span className="ml-2 text-base text-ink-muted">{entry.photos.length}</span>
                )}
              </h3>
              {entry.photos.length > 0 ? (
                <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {entry.photos.map((url, index) => (
                    <li key={url}>
                      <button
                        type="button"
                        onClick={() => setLightbox(index)}
                        aria-label={`Open photo ${index + 1} of ${entry.photos.length}`}
                        className="group relative block aspect-square w-full overflow-hidden rounded-xl border border-white/10 bg-void-panel transition-all duration-300 hover:scale-[1.03] hover:border-neon-cyan hover:shadow-neon-cyan focus-visible:border-neon-cyan"
                      >
                        <Image
                          src={url}
                          alt={`${entry.title} memory photo ${index + 1}`}
                          fill
                          sizes="(min-width: 640px) 200px, 45vw"
                          unoptimized
                          className="object-cover"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-faint">No memory photos attached yet.</p>
              )}
            </section>

            <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
              {confirming ? (
                <>
                  <p className="text-sm text-ink-muted">
                    Delete this entry{entry.photos.length > 0 ? " and its photos" : ""}?
                  </p>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="inline-flex items-center gap-1.5 rounded-full border border-neon-magenta/60 bg-neon-magenta/10 px-3.5 py-1.5 text-xs font-medium text-neon-magenta disabled:opacity-50"
                  >
                    {deleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    disabled={deleting}
                    className="rounded-full px-3 py-1.5 text-xs text-ink-muted transition-colors hover:text-white"
                  >
                    Keep
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-ink-faint transition-colors hover:text-neon-magenta"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete entry
                </button>
              )}
              {deleteError && (
                <p role="alert" className="text-xs text-neon-magenta">
                  {deleteError}
                </p>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {lightbox !== null && (
          <Lightbox
            key="lightbox"
            photos={entry.photos}
            index={lightbox}
            title={entry.title}
            onIndexChange={setLightbox}
            onClose={() => setLightbox(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
