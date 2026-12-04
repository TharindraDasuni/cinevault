"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as db from "@/lib/supabase";
import type { WatchedDetails } from "@/lib/supabase";
import type { LibraryEntry, MediaType, NewEntry } from "@/lib/types";
import { normalizeTitle } from "@/lib/utils";

interface LibraryValue {
  entries: LibraryEntry[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  saveEntry: (draft: NewEntry) => Promise<LibraryEntry>;
  markAsWatched: (
    id: string,
    watchedDate: string,
    details?: WatchedDetails,
  ) => Promise<LibraryEntry>;
  removeEntry: (id: string) => Promise<void>;
  findWatchedByTitle: (query: string) => LibraryEntry[];
  getWatchedEntry: (mediaType: MediaType, tmdbId: number) => LibraryEntry | undefined;
  getWatchlistEntry: (mediaType: MediaType, tmdbId: number) => LibraryEntry | undefined;
}

const LibraryContext = createContext<LibraryValue | null>(null);

function latestFirst(a: LibraryEntry, b: LibraryEntry) {
  return (b.watchedDate ?? "").localeCompare(a.watchedDate ?? "");
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setEntries(await db.getEntries());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your vault.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveEntry = useCallback(async (draft: NewEntry) => {
    const created = await db.addEntry(draft);
    setEntries((previous) => [created, ...previous]);
    return created;
  }, []);

  const markAsWatched = useCallback(
    async (id: string, watchedDate: string, details?: WatchedDetails) => {
      const updated = await db.moveWatchlistToWatched(id, watchedDate, details);
      setEntries((previous) => previous.map((entry) => (entry.id === id ? updated : entry)));
      return updated;
    },
    [],
  );

  const removeEntry = useCallback(async (id: string) => {
    await db.deleteEntry(id);
    setEntries((previous) => previous.filter((entry) => entry.id !== id));
  }, []);

  const watchedSorted = useMemo(
    () => entries.filter((entry) => entry.status === "watched").sort(latestFirst),
    [entries],
  );

  const findWatchedByTitle = useCallback(
    (query: string) => {
      const needle = normalizeTitle(query);

      if (needle.length < 3) {
        return [];
      }

      const seen = new Set<string>();

      return watchedSorted
        .filter((entry) => normalizeTitle(entry.title).includes(needle))
        .filter((entry) => {
          const key = `${entry.mediaType}:${entry.tmdbId}`;
          if (seen.has(key)) {
            return false;
          }
          seen.add(key);
          return true;
        })
        .slice(0, 3);
    },
    [watchedSorted],
  );

  const getWatchedEntry = useCallback(
    (mediaType: MediaType, tmdbId: number) =>
      watchedSorted.find((entry) => entry.mediaType === mediaType && entry.tmdbId === tmdbId),
    [watchedSorted],
  );

  const getWatchlistEntry = useCallback(
    (mediaType: MediaType, tmdbId: number) =>
      entries.find(
        (entry) =>
          entry.status === "watchlist" && entry.mediaType === mediaType && entry.tmdbId === tmdbId,
      ),
    [entries],
  );

  const value = useMemo(
    () => ({
      entries,
      loading,
      error,
      refresh,
      saveEntry,
      markAsWatched,
      removeEntry,
      findWatchedByTitle,
      getWatchedEntry,
      getWatchlistEntry,
    }),
    [
      entries,
      loading,
      error,
      refresh,
      saveEntry,
      markAsWatched,
      removeEntry,
      findWatchedByTitle,
      getWatchedEntry,
      getWatchlistEntry,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryValue {
  const context = useContext(LibraryContext);

  if (!context) {
    throw new Error("useLibrary must be used inside LibraryProvider");
  }

  return context;
}
