"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Check, Eye, Loader2, Star, X } from "lucide-react";
import { getMediaDetails, posterUrl, type TmdbResult } from "@/lib/tmdb";
import { checkIfWatched, deleteMemoryPhotos, uploadMemoryPhoto } from "@/lib/supabase";
import type { EntryStatus, LibraryEntry, PhotoItem } from "@/lib/types";
import { useLibrary } from "@/components/LibraryProvider";
import PhotoDropzone from "@/components/PhotoDropzone";
import Poster from "@/components/Poster";
import { formatDate, todayISO, yearOf } from "@/lib/utils";

const MAX_PHOTOS = 12;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

const GENRE_STYLES = [
  "border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan",
  "border-neon-magenta/40 bg-neon-magenta/10 text-neon-magenta",
  "border-neon-violet/50 bg-neon-violet/10 text-neon-violet",
];

const STATUS_OPTIONS = [
  {
    value: "watched",
    label: "Watched",
    icon: Eye,
    pill: "bg-neon-cyan/15 ring-neon-cyan/60 shadow-[0_0_18px_rgba(0,240,255,0.25)]",
  },
  {
    value: "watchlist",
    label: "Watchlist (Plan to Watch)",
    icon: Bookmark,
    pill: "bg-neon-magenta/15 ring-neon-magenta/60 shadow-[0_0_18px_rgba(255,0,127,0.25)]",
  },
] as const;

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-void-raised/70 px-4 py-3 text-sm text-ink placeholder:text-ink-faint transition focus:border-neon-cyan/60 focus:outline-none focus:ring-1 focus:ring-neon-cyan/40 disabled:cursor-not-allowed disabled:opacity-40";

interface AddEntryModalProps {
  item: TmdbResult | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function AddEntryModal({ item, onClose, onSaved }: AddEntryModalProps) {
  return (
    <AnimatePresence>
      {item && (
        <EntryDialog
          key={`${item.media_type}-${item.id}`}
          item={item}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </AnimatePresence>
  );
}

function StarRating({
  value,
  onChange,
  disabled,
}: {
  value: number | null;
  onChange: (next: number | null) => void;
  disabled: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Rating" className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = value !== null && n <= value;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
            disabled={disabled}
            onClick={() => onChange(value === n ? null : n)}
            className="rounded-md p-1 transition-transform hover:scale-110 disabled:opacity-40"
          >
            <Star
              className={`h-6 w-6 transition-colors ${
                filled ? "fill-neon-cyan text-neon-cyan drop-glow-cyan" : "text-ink-faint"
              }`}
            />
          </button>
        );
      })}
      {value !== null && <span className="ml-2 text-xs text-ink-muted">{value} of 5</span>}
    </div>
  );
}

function EntryDialog({
  item,
  onClose,
  onSaved,
}: {
  item: TmdbResult;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const uid = useId();
  const { getWatchedEntry, getWatchlistEntry, saveEntry, markAsWatched } = useLibrary();
  const dialogRef = useRef<HTMLFormElement>(null);
  const photosRef = useRef<PhotoItem[]>([]);

  const onWatchlist = getWatchlistEntry(item.media_type, item.id);

  const [previous, setPrevious] = useState<LibraryEntry | undefined>(() =>
    getWatchedEntry(item.media_type, item.id),
  );
  const [genres, setGenres] = useState<string[]>(item.genres);
  const [extra, setExtra] = useState<{ runtime: number | null; seasons: number | null }>({
    runtime: null,
    seasons: null,
  });
  const [description, setDescription] = useState(onWatchlist?.description || item.overview);
  const [status, setStatus] = useState<EntryStatus>("watched");
  const [watchedDate, setWatchedDate] = useState(todayISO());
  const [rating, setRating] = useState<number | null>(null);
  const [notes, setNotes] = useState(onWatchlist?.notes ?? "");
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const year = yearOf(item.release_date);
  const isMovie = item.media_type === "movie";
  const blockedByWatchlist = status === "watchlist" && Boolean(onWatchlist);
  const canSave = !saving && !blockedByWatchlist && (status === "watchlist" || Boolean(watchedDate));

  const requestClose = useCallback(() => {
    if (!saving) {
      onClose();
    }
  }, [saving, onClose]);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    return () => {
      photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url));
    };
  }, []);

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
      if (event.key === "Escape") {
        requestClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [requestClose]);

  useEffect(() => {
    const controller = new AbortController();

    getMediaDetails(item.media_type, item.id, controller.signal)
      .then((details) => {
        if (details.genres.length > 0) {
          setGenres(details.genres);
        }
        setExtra({ runtime: details.runtime, seasons: details.seasons });
        setDescription((current) => current || details.overview);
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [item]);

  useEffect(() => {
    let active = true;

    checkIfWatched(item.id, item.media_type)
      .then((found) => {
        if (active) {
          setPrevious(found ?? undefined);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [item]);

  const addFiles = (files: File[]) => {
    if (files.length === 0) {
      return;
    }

    const valid = files.filter(
      (file) => ACCEPTED_TYPES.includes(file.type) && file.size <= MAX_PHOTO_BYTES,
    );
    const accepted = valid.slice(0, Math.max(MAX_PHOTOS - photos.length, 0));

    setPhotoError(
      accepted.length < files.length
        ? `Added ${accepted.length} of ${files.length}. Photos must be JPG, PNG, WebP, GIF, or AVIF under 10 MB, up to ${MAX_PHOTOS} per entry.`
        : null,
    );

    if (accepted.length === 0) {
      return;
    }

    setPhotos((current) => [
      ...current,
      ...accepted.map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        url: URL.createObjectURL(file),
        file,
      })),
    ]);
  };

  const removePhoto = (id: string) => {
    const target = photos.find((photo) => photo.id === id);
    if (target) {
      URL.revokeObjectURL(target.url);
    }
    setPhotos((current) => current.filter((photo) => photo.id !== id));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!canSave) {
      return;
    }

    setSaving(true);
    setSaveError(null);

    let uploaded: string[] = [];
    let message = "";

    try {
      const folder = `${item.media_type}-${item.id}`;
      const results = await Promise.allSettled(
        photos.map((photo) => uploadMemoryPhoto(photo.file, folder)),
      );

      uploaded = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));

      const failure = results.find(
        (result): result is PromiseRejectedResult => result.status === "rejected",
      );

      if (failure) {
        throw new Error(
          failure.reason instanceof Error
            ? `Photo upload failed: ${failure.reason.message}`
            : "Photo upload failed. Check your connection and try again.",
        );
      }

      if (status === "watched" && onWatchlist) {
        await markAsWatched(onWatchlist.id, watchedDate, {
          description: description.trim(),
          notes: notes.trim(),
          rating,
          photos: [...onWatchlist.photos, ...uploaded],
        });
        message = `${item.title} moved to Watched`;
      } else {
        await saveEntry({
          tmdbId: item.id,
          mediaType: item.media_type,
          title: item.title,
          posterUrl: posterUrl(item.poster_path, "w342"),
          description: description.trim(),
          genres,
          status,
          watchedDate: status === "watched" ? watchedDate : null,
          notes: notes.trim(),
          photos: uploaded,
          rating: status === "watched" ? rating : null,
        });
        message = `${item.title} saved to ${status === "watched" ? "Watched" : "Watchlist"}`;
      }
    } catch (err) {
      if (uploaded.length > 0) {
        await deleteMemoryPhotos(uploaded).catch(() => undefined);
      }
      setSaveError(err instanceof Error ? err.message : "Could not save this entry. Try again.");
      setSaving(false);
      return;
    }

    onSaved(message);
  };

  const runtimeLabel = isMovie
    ? extra.runtime
      ? `${extra.runtime} min`
      : null
    : extra.seasons
      ? `${extra.seasons} ${extra.seasons === 1 ? "season" : "seasons"}`
      : null;

  const submitLabel =
    status === "watchlist"
      ? "Add to watchlist"
      : onWatchlist
        ? "Move to watched"
        : "Save to watched";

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
        onClick={requestClose}
        aria-hidden="true"
      />

      <motion.form
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        aria-busy={saving}
        tabIndex={-1}
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="glass-strong relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl focus:outline-none"
      >
        <div className="neon-divider" />

        <button
          type="button"
          onClick={requestClose}
          disabled={saving}
          aria-label="Close"
          className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid flex-1 gap-6 overflow-y-auto p-5 sm:p-7 md:grid-cols-[220px_1fr]">
          <div className="mx-auto w-full max-w-[220px] space-y-4 md:mx-0">
            <Poster
              src={posterUrl(item.poster_path, "w342")}
              title={item.title}
              className="aspect-[2/3] w-full rounded-2xl neon-border-cyan"
            />
            <div className="flex flex-wrap gap-2 text-xs text-ink-muted">
              <span className="rounded-full border border-white/10 px-2.5 py-1">
                {isMovie ? "Movie" : "TV series"}
              </span>
              {year && <span className="rounded-full border border-white/10 px-2.5 py-1">{year}</span>}
              {runtimeLabel && (
                <span className="rounded-full border border-white/10 px-2.5 py-1">{runtimeLabel}</span>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-5">
            <div className="space-y-3 pr-10">
              <h2 id={`${uid}-title`} className="text-4xl leading-none text-white sm:text-5xl">
                {item.title}
              </h2>
              {genres.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Genres">
                  {genres.map((genre, index) => (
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
              {previous?.watchedDate && (
                <p className="flex items-center gap-2 text-xs text-neon-magenta">
                  <Eye className="h-4 w-4 shrink-0" />
                  You already watched this on {formatDate(previous.watchedDate)}.
                </p>
              )}
              {onWatchlist && (
                <p className="flex items-center gap-2 text-xs text-neon-violet">
                  <Bookmark className="h-4 w-4 shrink-0" />
                  This is on your watchlist. Saving it as Watched moves it instead of adding a copy.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor={`${uid}-desc`} className="text-sm font-medium text-white">
                Description
              </label>
              <textarea
                id={`${uid}-desc`}
                rows={5}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={saving}
                placeholder="Add a short description"
                className={`${fieldClass} resize-y`}
              />
              <p className="text-xs text-ink-faint">Filled in from TMDB. Edit it freely.</p>
            </div>

            <div className="space-y-2">
              <p id={`${uid}-status`} className="text-sm font-medium text-white">
                Save as
              </p>
              <div
                role="radiogroup"
                aria-labelledby={`${uid}-status`}
                className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-void-raised/80 p-1"
              >
                {STATUS_OPTIONS.map(({ value, label, icon: Icon, pill }) => {
                  const selected = status === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={saving}
                      onClick={() => setStatus(value)}
                      className={`relative flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-center text-sm font-medium leading-tight transition-colors ${
                        selected ? "text-white" : "text-ink-muted hover:text-white"
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="status-pill"
                          className={`absolute inset-0 rounded-xl ring-1 ${pill}`}
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        />
                      )}
                      <Icon className="relative h-4 w-4 shrink-0" />
                      <span className="relative">{label}</span>
                    </button>
                  );
                })}
              </div>
              {blockedByWatchlist && (
                <p className="text-xs text-neon-violet">
                  Already on your watchlist. Choose Watched to move it.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor={`${uid}-date`} className="text-sm font-medium text-white">
                Watched date
              </label>
              <input
                id={`${uid}-date`}
                type="date"
                max={todayISO()}
                value={watchedDate}
                disabled={status === "watchlist" || saving}
                onChange={(event) => setWatchedDate(event.target.value)}
                className={`${fieldClass} sm:max-w-xs`}
              />
              {status === "watchlist" && (
                <p className="text-xs text-ink-faint">Not needed for Plan to Watch.</p>
              )}
            </div>

            {status === "watched" && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-white">Rating</p>
                <StarRating value={rating} onChange={setRating} disabled={saving} />
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor={`${uid}-notes`} className="text-sm font-medium text-white">
                My thoughts / review
              </label>
              <textarea
                id={`${uid}-notes`}
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                disabled={saving}
                placeholder="Who you watched it with, favorite scenes, how it made you feel"
                className={`${fieldClass} resize-y`}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-white">Memory photos</p>
              <PhotoDropzone
                photos={photos}
                max={MAX_PHOTOS}
                error={photoError}
                disabled={saving}
                onAdd={addFiles}
                onRemove={removePhoto}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-void/60 px-5 py-4 sm:px-7">
          <p role="alert" className="min-w-0 flex-1 text-xs text-neon-magenta">
            {saveError}
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <button type="button" onClick={requestClose} disabled={saving} className="btn-ghost">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className="btn-neon disabled:pointer-events-none disabled:animate-none disabled:opacity-40"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : status === "watched" ? (
                <Check className="h-4 w-4" strokeWidth={2.5} />
              ) : (
                <Bookmark className="h-4 w-4" strokeWidth={2.5} />
              )}
              {saving ? "Saving" : submitLabel}
            </button>
          </div>
        </div>
      </motion.form>
    </motion.div>
  );
}
