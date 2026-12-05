"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Film, Loader2, Plus, Search, Tv, X } from "lucide-react";
import DuplicateBadge from "@/components/DuplicateBadge";
import { useLibrary } from "@/components/LibraryProvider";
import Poster from "@/components/Poster";
import { posterUrl, searchMedia, type TmdbResult } from "@/lib/tmdb";
import type { EntryStatus } from "@/lib/types";
import { yearOf } from "@/lib/utils";

type SearchStatus = "idle" | "loading" | "done" | "error";

interface SearchOutcome {
  query: string;
  results: TmdbResult[];
  error: string | null;
}

const NO_RESULTS: TmdbResult[] = [];

interface TmdbSearchProps {
  statuses: EntryStatus[];
  accent: "cyan" | "violet";
  initialQuery?: string;
  onSelect: (item: TmdbResult) => void;
}

const ACCENT = {
  cyan: {
    field: "focus-within:shadow-neon-cyan focus-within:ring-neon-cyan/60",
    icon: "text-neon-cyan",
    active: "bg-white/[0.07] ring-1 ring-neon-cyan/40",
  },
  violet: {
    field: "focus-within:shadow-neon-violet focus-within:ring-neon-violet/60",
    icon: "text-neon-violet",
    active: "bg-white/[0.07] ring-1 ring-neon-violet/50",
  },
};

export default function TmdbSearch({
  statuses,
  accent,
  initialQuery = "",
  onSelect,
}: TmdbSearchProps) {
  const listId = useId();
  const { entries, findByTitle, error: libraryError } = useLibrary();
  const [query, setQuery] = useState(initialQuery);
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const [active, setActive] = useState(-1);
  const styles = ACCENT[accent];

  const duplicates = useMemo(() => findByTitle(query, statuses), [findByTitle, query, statuses]);
  const trimmed = query.trim();
  const searching = trimmed.length >= 2;
  const current = outcome && outcome.query === trimmed ? outcome : null;
  const results = searching && outcome ? outcome.results : NO_RESULTS;
  const status: SearchStatus = !searching
    ? "idle"
    : !current
      ? "loading"
      : current.error
        ? "error"
        : "done";
  const error = current?.error ?? "";
  const showPanel = searching;

  useEffect(() => {
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const data = await searchMedia(trimmed, controller.signal);
        setOutcome({ query: trimmed, results: data, error: null });
        setActive(-1);
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        setOutcome({
          query: trimmed,
          results: [],
          error: err instanceof Error ? err.message : "Search failed. Try again.",
        });
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  const flagsFor = (item: TmdbResult) => {
    const related = entries.filter(
      (entry) => entry.mediaType === item.media_type && entry.tmdbId === item.id,
    );
    return {
      watched: statuses.includes("watched") && related.some((entry) => entry.status === "watched"),
      watchlist:
        statuses.includes("watchlist") && related.some((entry) => entry.status === "watchlist"),
    };
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setActive((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setActive((index) => (index <= 0 ? results.length - 1 : index - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const pick = results[active >= 0 ? active : 0];
      if (pick) {
        onSelect(pick);
      }
    }
  };

  return (
    <section aria-label="Search TMDB" className="space-y-4">
      <div
        className={`glass-strong flex items-center gap-3 rounded-2xl px-4 py-3.5 transition-shadow duration-300 focus-within:ring-1 ${styles.field}`}
      >
        <Search className={`h-5 w-5 shrink-0 ${styles.icon}`} />
        <input
          type="text"
          role="combobox"
          autoFocus
          aria-label="Search movies and series"
          aria-expanded={showPanel && results.length > 0}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search movies and series"
          className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-ink-faint focus:outline-none focus-visible:outline-none"
        />
        {status === "loading" && (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ink-muted" />
        )}
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActive(-1);
            }}
            aria-label="Clear search"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {libraryError && (
        <p role="alert" className="text-xs text-neon-magenta">
          Your vault could not be loaded, so the duplicate check is off. {libraryError}
        </p>
      )}

      <AnimatePresence mode="popLayout">
        {duplicates.map((entry) => (
          <DuplicateBadge key={entry.id} entry={entry} />
        ))}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {showPanel && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="glass rounded-2xl p-2"
          >
            {status === "loading" && results.length === 0 && (
              <ul aria-hidden="true" className="space-y-1">
                {[0, 1, 2].map((row) => (
                  <li key={row} className="flex animate-pulse items-center gap-3 p-2.5">
                    <div className="h-[60px] w-10 rounded-md bg-white/10" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/5 rounded bg-white/10" />
                      <div className="h-3 w-3/5 rounded bg-white/5" />
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {status === "error" && <p className="px-3 py-4 text-sm text-neon-magenta">{error}</p>}

            {status === "done" && results.length === 0 && (
              <p className="px-3 py-4 text-sm text-ink-muted">
                No results for &ldquo;{trimmed}&rdquo;. Check the spelling or try the original title.
              </p>
            )}

            {results.length > 0 && status !== "error" && (
              <ul id={listId} role="listbox" aria-label="Search results" className="space-y-0.5">
                {results.map((item, index) => {
                  const flags = flagsFor(item);
                  const year = yearOf(item.release_date);
                  const isMovie = item.media_type === "movie";

                  return (
                    <li
                      key={`${item.media_type}-${item.id}`}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === active}
                      onMouseEnter={() => setActive(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => onSelect(item)}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl p-2.5 transition-colors ${
                        index === active ? styles.active : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <Poster
                        src={posterUrl(item.poster_path, "w92")}
                        title={item.title}
                        className="h-[60px] w-10 shrink-0 rounded-md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <p className="truncate text-sm font-semibold text-white">{item.title}</p>
                          {year && <span className="shrink-0 text-xs text-ink-muted">{year}</span>}
                        </div>
                        <p className="truncate text-xs text-ink-muted">
                          {item.genres.slice(0, 3).join(", ") || item.overview || "No details yet"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {flags.watched && (
                          <span className="hidden items-center gap-1 rounded-full border border-neon-magenta/50 bg-neon-magenta/10 px-2 py-0.5 text-[11px] font-medium text-neon-magenta sm:inline-flex">
                            <Check className="h-3 w-3" />
                            Watched
                          </span>
                        )}
                        {flags.watchlist && (
                          <span className="hidden items-center gap-1 rounded-full border border-neon-violet/50 bg-neon-violet/10 px-2 py-0.5 text-[11px] font-medium text-neon-violet sm:inline-flex">
                            <Check className="h-3 w-3" />
                            Watchlist
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            isMovie
                              ? "border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan"
                              : "border-neon-violet/50 bg-neon-violet/10 text-neon-violet"
                          }`}
                        >
                          {isMovie ? <Film className="h-3 w-3" /> : <Tv className="h-3 w-3" />}
                          {isMovie ? "Movie" : "TV series"}
                        </span>
                        <Plus className="h-4 w-4 text-ink-faint" />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
