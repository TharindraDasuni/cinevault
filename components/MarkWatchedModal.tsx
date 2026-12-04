"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, X } from "lucide-react";
import { useLibrary } from "@/components/LibraryProvider";
import PhotoDropzone from "@/components/PhotoDropzone";
import Poster from "@/components/Poster";
import { deleteMemoryPhotos, uploadMemoryPhoto } from "@/lib/supabase";
import type { LibraryEntry } from "@/lib/types";
import { usePhotoPicker } from "@/lib/usePhotoPicker";
import { resizePoster, todayISO } from "@/lib/utils";

const fieldClass =
  "w-full rounded-xl border border-white/10 bg-void-raised/70 px-4 py-3 text-sm text-ink placeholder:text-ink-faint transition focus:border-neon-cyan/60 focus:outline-none focus:ring-1 focus:ring-neon-cyan/40 disabled:cursor-not-allowed disabled:opacity-40";

interface MarkWatchedModalProps {
  entry: LibraryEntry | null;
  onClose: () => void;
  onDone: (message: string) => void;
}

export default function MarkWatchedModal({ entry, onClose, onDone }: MarkWatchedModalProps) {
  return (
    <AnimatePresence>
      {entry && <MarkDialog key={entry.id} entry={entry} onClose={onClose} onDone={onDone} />}
    </AnimatePresence>
  );
}

function MarkDialog({
  entry,
  onClose,
  onDone,
}: {
  entry: LibraryEntry;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const uid = useId();
  const { markAsWatched } = useLibrary();
  const dialogRef = useRef<HTMLFormElement>(null);
  const picker = usePhotoPicker(12);

  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState(entry.notes);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const canSave = !saving && Boolean(date);

  const requestClose = useCallback(() => {
    if (!saving) {
      onClose();
    }
  }, [saving, onClose]);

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

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!canSave) {
      return;
    }

    setSaving(true);
    setSaveError(null);

    let uploaded: string[] = [];

    try {
      const folder = `${entry.mediaType}-${entry.tmdbId}`;
      const results = await Promise.allSettled(
        picker.photos.map((photo) => uploadMemoryPhoto(photo.file, folder)),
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

      await markAsWatched(entry.id, date, {
        notes: notes.trim(),
        photos: [...entry.photos, ...uploaded],
      });
    } catch (err) {
      if (uploaded.length > 0) {
        await deleteMemoryPhotos(uploaded).catch(() => undefined);
      }
      setSaveError(err instanceof Error ? err.message : "Could not update this title. Try again.");
      setSaving(false);
      return;
    }

    onDone(`${entry.title} moved to Watched`);
  };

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
        className="glass-strong relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl focus:outline-none"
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

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
          <div className="flex items-center gap-4 pr-10">
            <Poster
              src={resizePoster(entry.posterUrl, "w154")}
              title={entry.title}
              className="h-[84px] w-14 shrink-0 rounded-lg neon-border-cyan"
            />
            <div className="min-w-0 space-y-1">
              <h2 id={`${uid}-title`} className="text-4xl leading-none text-white">
                Mark as watched
              </h2>
              <p className="truncate text-sm text-ink-muted">{entry.title}</p>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor={`${uid}-date`} className="text-sm font-medium text-white">
              Watched date
            </label>
            <input
              id={`${uid}-date`}
              type="date"
              required
              max={todayISO()}
              value={date}
              disabled={saving}
              onChange={(event) => setDate(event.target.value)}
              className={`${fieldClass} sm:max-w-xs`}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor={`${uid}-notes`} className="text-sm font-medium text-white">
              My thoughts / review
            </label>
            <textarea
              id={`${uid}-notes`}
              rows={4}
              value={notes}
              disabled={saving}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Who you watched it with, favorite scenes, how it made you feel"
              className={`${fieldClass} resize-y`}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-white">
              Memory photos <span className="font-normal text-ink-faint">Optional</span>
            </p>
            <PhotoDropzone
              photos={picker.photos}
              max={picker.max}
              error={picker.error}
              disabled={saving}
              onAdd={picker.add}
              onRemove={picker.remove}
            />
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
              ) : (
                <Check className="h-4 w-4" strokeWidth={2.5} />
              )}
              {saving ? "Saving" : "Move to Watched"}
            </button>
          </div>
        </div>
      </motion.form>
    </motion.div>
  );
}
