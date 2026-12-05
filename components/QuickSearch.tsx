"use client";

import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, BookmarkPlus, Eye, Plus, Search, X } from "lucide-react";
import { useEntryDialogs } from "@/components/EntryDialogsProvider";
import Poster from "@/components/Poster";
import type { LibraryEntry } from "@/lib/types";
import { formatDate, normalizeTitle, resizePoster } from "@/lib/utils";

interface QuickSearchProps {
  entries: LibraryEntry[];
  ready: boolean;
  onSelect: (entry: LibraryEntry) => void;
}

export default function QuickSearch({ entries, ready, onSelect }: QuickSearchProps) {
  const listId = useId();
  const { openAddMemory, openPlanToWatch } = useEntryDialogs();
  const [query, setQuery] = useState("");
  const needle = normalizeTitle(query);

  const matches = useMemo(() => {
    if (needle.length < 2) {
      return [];
    }

    return entries
      .filter((entry) => normalizeTitle(entry.title).includes(needle))
      .sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === "watched" ? -1 : 1;
        }
        return (b.watchedDate ?? "").localeCompare(a.watchedDate ?? "");
      })
      .slice(0, 6);
  }, [entries, needle]);

  const searching = ready && needle.length >= 2;
  const watchedCount = matches.filter((entry) => entry.status === "watched").length;

  const choose = (entry: LibraryEntry) => {
    onSelect(entry);
    setQuery("");
  };

  return (
    <section aria-label="Quick search" className="mx-auto w-full max-w-2xl space-y-3">
      <div className="glass-strong flex items-center gap-3 rounded-2xl px-5 py-4 shadow-[0_0_30px_rgba(0,240,255,0.12)] transition-shadow duration-300 focus-within:shadow-neon-cyan focus-within:ring-1 focus-within:ring-neon-cyan/60">
        <Search className="h-5 w-5 shrink-0 text-neon-cyan" />
        <input
          type="text"
          aria-label="Check if you have watched a title"
          aria-controls={listId}
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && matches[0]) {
              event.preventDefault();
              choose(matches[0]);
            } else if (event.key === "Escape") {
              setQuery("");
            }
          }}
          placeholder="Have I watched this?"
          className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-ink-faint focus:outline-none focus-visible:outline-none sm:text-lg"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div id={listId} aria-live="polite">
        <AnimatePresence initial={false}>
          {searching && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="glass rounded-2xl p-2"
            >
              {matches.length === 0 ? (
                <div className="space-y-3 px-3 py-4">
                  <div className="space-y-1">
                    <p className="text-sm text-white">
                      Nothing called &ldquo;{query.trim()}&rdquo; in your vault.
                    </p>
                    <p className="text-sm text-ink-muted">You haven&apos;t watched it yet.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openAddMemory(query.trim())}
                      className="btn-neon px-4 py-2 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                      Add Memory
                    </button>
                    <button
                      type="button"
                      onClick={() => openPlanToWatch(query.trim())}
                      className="btn-violet px-4 py-2 text-xs"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" strokeWidth={2.25} />
                      Plan to Watch
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="sr-only">
                    {watchedCount > 0
                      ? `You have watched ${watchedCount} matching ${watchedCount === 1 ? "title" : "titles"}.`
                      : "Matches are on your watchlist only."}
                  </p>
                  <ul className="space-y-0.5">
                    {matches.map((entry) => {
                      const watched = entry.status === "watched";
                      return (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onClick={() => choose(entry)}
                            className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-white/[0.06] focus-visible:bg-white/[0.06]"
                          >
                            <Poster
                              src={resizePoster(entry.posterUrl, "w154")}
                              title={entry.title}
                              className="h-[60px] w-10 shrink-0 rounded-md"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-white">{entry.title}</p>
                              <p className="truncate text-xs text-ink-muted">
                                {entry.genres.slice(0, 3).join(", ") || "No genres"}
                              </p>
                            </div>
                            {watched ? (
                              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-neon-magenta/60 bg-neon-magenta/10 px-3 py-1 text-xs font-semibold text-white shadow-[0_0_14px_rgba(255,0,127,0.35)]">
                                <Eye className="h-3.5 w-3.5 text-neon-magenta" />
                                Watched
                                {entry.watchedDate ? ` on ${formatDate(entry.watchedDate)}` : ""}
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-neon-violet/50 bg-neon-violet/10 px-3 py-1 text-xs font-medium text-neon-violet">
                                <Bookmark className="h-3.5 w-3.5" />
                                On your watchlist
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
