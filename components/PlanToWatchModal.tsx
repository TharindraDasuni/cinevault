"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, BookmarkPlus, Eye, Loader2 } from "lucide-react";
import DialogShell from "@/components/DialogShell";
import { useLibrary } from "@/components/LibraryProvider";
import SelectedTitle from "@/components/SelectedTitle";
import TmdbSearch from "@/components/TmdbSearch";
import { posterUrl, type TmdbResult } from "@/lib/tmdb";
import type { EntryStatus } from "@/lib/types";
import { fieldClassViolet } from "@/lib/ui";
import { useMediaDetails } from "@/lib/useMediaDetails";
import { useVaultStatus } from "@/lib/useVaultStatus";
import { formatDate, formatTimestamp } from "@/lib/utils";

const ALL_STATUSES: EntryStatus[] = ["watched", "watchlist"];

interface PlanToWatchModalProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function PlanToWatchModal({
  open,
  initialQuery,
  onClose,
  onSaved,
}: PlanToWatchModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <PlanToWatchDialog
          key="plan-to-watch"
          initialQuery={initialQuery}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </AnimatePresence>
  );
}

function PlanToWatchDialog({
  initialQuery,
  onClose,
  onSaved,
}: {
  initialQuery?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const uid = useId();
  const { saveEntry } = useLibrary();

  const [item, setItem] = useState<TmdbResult | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const extras = useMediaDetails(item);
  const vault = useVaultStatus(item);

  const alreadyPlanned = Boolean(vault.watchlist);
  const canSave = Boolean(item) && !alreadyPlanned && !saving;

  const requestClose = () => {
    if (!saving) {
      onClose();
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!item || !canSave) {
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      await saveEntry({
        tmdbId: item.id,
        mediaType: item.media_type,
        title: item.title,
        posterUrl: posterUrl(item.poster_path, "w342"),
        description: extras.description,
        genres: extras.genres,
        status: "watchlist",
        watchedDate: null,
        notes: note.trim(),
        photos: [],
        rating: null,
      });
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not add this title. Try again.");
      setSaving(false);
      return;
    }

    onSaved(`${item.title} added to Watchlist`);
  };

  return (
    <DialogShell
      labelledBy={`${uid}-title`}
      accent="violet"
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
              className="btn-violet bg-neon-violet/25 text-white disabled:pointer-events-none disabled:opacity-40"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BookmarkPlus className="h-4 w-4" strokeWidth={2.25} />
              )}
              {saving ? "Adding" : "Add to Watchlist"}
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-1 pr-10">
        <h2 id={`${uid}-title`} className="text-4xl leading-none text-white">
          Plan to Watch
        </h2>
        <p className="text-sm text-ink-muted">Save a movie or series for later.</p>
      </div>

      {!item ? (
        <TmdbSearch
          statuses={ALL_STATUSES}
          accent="violet"
          initialQuery={initialQuery}
          onSelect={(next) => {
            setItem(next);
            setSaveError(null);
          }}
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
            description={extras.description}
            accent="violet"
            disabled={saving}
            onChange={() => {
              setItem(null);
              setSaveError(null);
            }}
          />

          {vault.watchlist && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-neon-violet/50 bg-neon-violet/10 px-4 py-3 text-sm text-white"
            >
              <Bookmark className="mt-0.5 h-4 w-4 shrink-0 text-neon-violet" />
              <span>
                Already on your Watchlist, added {formatTimestamp(vault.watchlist.createdAt)}.
              </span>
            </p>
          )}

          {vault.watched?.watchedDate && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-neon-magenta/40 bg-neon-magenta/10 px-4 py-3 text-sm text-white"
            >
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-neon-magenta" />
              <span>
                You already watched this on {formatDate(vault.watched.watchedDate)}.
                {alreadyPlanned ? "" : " You can still add it if you plan to watch it again."}
              </span>
            </p>
          )}

          <div className="space-y-2">
            <label htmlFor={`${uid}-note`} className="text-sm font-medium text-white">
              Note <span className="font-normal text-ink-faint">Optional</span>
            </label>
            <textarea
              id={`${uid}-note`}
              rows={3}
              value={note}
              disabled={saving}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Recommended by, or why you want to watch it"
              className={`${fieldClassViolet} resize-y`}
            />
          </div>
        </motion.div>
      )}
    </DialogShell>
  );
}
