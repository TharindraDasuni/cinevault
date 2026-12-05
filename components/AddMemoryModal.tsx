"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Check, Eye, Loader2 } from "lucide-react";
import DialogShell from "@/components/DialogShell";
import { useLibrary } from "@/components/LibraryProvider";
import PhotoDropzone from "@/components/PhotoDropzone";
import SelectedTitle from "@/components/SelectedTitle";
import StarRating from "@/components/StarRating";
import TmdbSearch from "@/components/TmdbSearch";
import { deleteMemoryPhotos, uploadMemoryPhoto } from "@/lib/supabase";
import { posterUrl, type TmdbResult } from "@/lib/tmdb";
import type { EntryStatus } from "@/lib/types";
import { fieldClass } from "@/lib/ui";
import { useMediaDetails } from "@/lib/useMediaDetails";
import { usePhotoPicker } from "@/lib/usePhotoPicker";
import { useVaultStatus } from "@/lib/useVaultStatus";
import { formatDate, todayISO } from "@/lib/utils";

const WATCHED_ONLY: EntryStatus[] = ["watched"];

interface AddMemoryModalProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function AddMemoryModal({
  open,
  initialQuery,
  onClose,
  onSaved,
}: AddMemoryModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <AddMemoryDialog
          key="add-memory"
          initialQuery={initialQuery}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </AnimatePresence>
  );
}

function AddMemoryDialog({
  initialQuery,
  onClose,
  onSaved,
}: {
  initialQuery?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const uid = useId();
  const { saveEntry, markAsWatched } = useLibrary();
  const picker = usePhotoPicker(12);

  const [item, setItem] = useState<TmdbResult | null>(null);
  const [descriptionEdit, setDescriptionEdit] = useState<string | null>(null);
  const [watchedDate, setWatchedDate] = useState(todayISO());
  const [rating, setRating] = useState<number | null>(null);
  const [notesEdit, setNotesEdit] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const extras = useMediaDetails(item);
  const vault = useVaultStatus(item);

  const description = descriptionEdit ?? (vault.watchlist?.description || extras.description);
  const notes = notesEdit ?? vault.watchlist?.notes ?? "";
  const canSave = Boolean(item) && Boolean(watchedDate) && !saving;

  const requestClose = () => {
    if (!saving) {
      onClose();
    }
  };

  const handleSelect = (next: TmdbResult) => {
    setItem(next);
    setDescriptionEdit(null);
    setSaveError(null);
  };

  const handleChangeTitle = () => {
    setItem(null);
    setDescriptionEdit(null);
    setSaveError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!item || !canSave) {
      return;
    }

    setSaving(true);
    setSaveError(null);

    let uploaded: string[] = [];
    let message = "";

    try {
      const folder = `${item.media_type}-${item.id}`;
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

      if (vault.watchlist) {
        await markAsWatched(vault.watchlist.id, watchedDate, {
          description: description.trim(),
          notes: notes.trim(),
          rating,
          photos: [...vault.watchlist.photos, ...uploaded],
        });
        message = `${item.title} moved to Watched`;
      } else {
        await saveEntry({
          tmdbId: item.id,
          mediaType: item.media_type,
          title: item.title,
          posterUrl: posterUrl(item.poster_path, "w342"),
          description: description.trim(),
          genres: extras.genres,
          status: "watched",
          watchedDate,
          notes: notes.trim(),
          photos: uploaded,
          rating,
        });
        message = `${item.title} saved to Watched`;
      }
    } catch (err) {
      if (uploaded.length > 0) {
        await deleteMemoryPhotos(uploaded).catch(() => undefined);
      }
      setSaveError(err instanceof Error ? err.message : "Could not save this memory. Try again.");
      setSaving(false);
      return;
    }

    onSaved(message);
  };

  return (
    <DialogShell
      labelledBy={`${uid}-title`}
      accent="cyan"
      busy={saving}
      onRequestClose={requestClose}
      onSubmit={handleSubmit}
      footer={
        <>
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
              {saving ? "Saving" : vault.watchlist ? "Move to Watched" : "Save Memory"}
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-1 pr-10">
        <h2 id={`${uid}-title`} className="text-4xl leading-none text-white">
          Add Memory
        </h2>
        <p className="text-sm text-ink-muted">Log a movie or series you have already watched.</p>
      </div>

      {!item ? (
        <TmdbSearch
          statuses={WATCHED_ONLY}
          accent="cyan"
          initialQuery={initialQuery}
          onSelect={handleSelect}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-6"
        >
          <SelectedTitle
            item={item}
            genres={extras.genres}
            runtime={extras.runtime}
            seasons={extras.seasons}
            accent="cyan"
            disabled={saving}
            onChange={handleChangeTitle}
          />

          {vault.watched?.watchedDate && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-xl border border-neon-magenta/40 bg-neon-magenta/10 px-4 py-3 text-sm text-white"
            >
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-neon-magenta" />
              <span>
                You already watched this on {formatDate(vault.watched.watchedDate)}. Saving adds
                another watch.
              </span>
            </p>
          )}

          {vault.watchlist && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-xl border border-neon-violet/40 bg-neon-violet/10 px-4 py-3 text-sm text-white"
            >
              <Bookmark className="mt-0.5 h-4 w-4 shrink-0 text-neon-violet" />
              <span>This is on your watchlist. Saving moves it to Watched instead of adding a copy.</span>
            </p>
          )}

          <div className="space-y-2">
            <label htmlFor={`${uid}-date`} className="text-sm font-medium text-white">
              Watched date <span className="text-neon-magenta">*</span>
            </label>
            <input
              id={`${uid}-date`}
              type="date"
              required
              max={todayISO()}
              value={watchedDate}
              disabled={saving}
              onChange={(event) => setWatchedDate(event.target.value)}
              className={`${fieldClass} sm:max-w-xs`}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-white">Rating</p>
            <StarRating value={rating} onChange={setRating} disabled={saving} />
          </div>

          <div className="space-y-2">
            <label htmlFor={`${uid}-notes`} className="text-sm font-medium text-white">
              Personal notes
            </label>
            <textarea
              id={`${uid}-notes`}
              rows={4}
              value={notes}
              disabled={saving}
              onChange={(event) => setNotesEdit(event.target.value)}
              placeholder="Who you watched it with, favorite scenes, how it made you feel"
              className={`${fieldClass} resize-y`}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-white">Memory photos</p>
            <PhotoDropzone
              photos={picker.photos}
              max={picker.max}
              error={picker.error}
              disabled={saving}
              onAdd={picker.add}
              onRemove={picker.remove}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor={`${uid}-desc`} className="text-sm font-medium text-white">
              Description
            </label>
            <textarea
              id={`${uid}-desc`}
              rows={4}
              value={description}
              disabled={saving}
              onChange={(event) => setDescriptionEdit(event.target.value)}
              placeholder="Add a short description"
              className={`${fieldClass} resize-y`}
            />
            <p className="text-xs text-ink-faint">Filled in from TMDB. Edit it freely.</p>
          </div>
        </motion.div>
      )}
    </DialogShell>
  );
}
