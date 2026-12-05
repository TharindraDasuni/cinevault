"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@/components/AuthProvider";
import * as db from "@/lib/supabase";
import type { WatchedDetails } from "@/lib/supabase";
import type { EntryStatus, LibraryEntry, MediaType, NewEntry } from "@/lib/types";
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
  findByTitle: (query: string, statuses: EntryStatus[]) => LibraryEntry[];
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
  const { user, ready, configError } = useAuth();
  const userId = user?.id ?? null;

  const refresh = useCallback(async () => {
    if (configError) {
      setError(configError);
      setLoading(false);
      return;
    }

    if (!userId) {
      setEntries([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      setEntries(await db.getEntries());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your vault.");
    } finally {
      setLoading(false);
    }
  }, [userId, configError]);

  useEffect(() => {
    if (ready) {
      refresh();
    }
  }, [ready, refresh]);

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

  const watchlistSorted = useMemo(
    () =>
      entries
        .filter((entry) => entry.status === "watchlist")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [entries],
  );

  const findByTitle = useCallback(
    (query: string, statuses: EntryStatus[]) => {
      const needle = normalizeTitle(query);

      if (needle.length < 3) {
        return [];
      }

      const seen = new Set<string>();

      return [...watchedSorted, ...watchlistSorted]
        .filter(
          (entry) =>
            statuses.includes(entry.status) && normalizeTitle(entry.title).includes(needle),
        )
        .filter((entry) => {
          const key = `${entry.status}:${entry.mediaType}:${entry.tmdbId}`;
          if (seen.has(key)) {
            return false;
          }
          seen.add(key);
          return true;
        })
        .slice(0, 3);
    },
    [watchedSorted, watchlistSorted],
  );

  const getWatchedEntry = useCallback(
    (mediaType: MediaType, tmdbId: number) =>
      watchedSorted.find((entry) => entry.mediaType === mediaType && entry.tmdbId === tmdbId),
    [watchedSorted],
  );

  const getWatchlistEntry = useCallback(
    (mediaType: MediaType, tmdbId: number) =>
      watchlistSorted.find((entry) => entry.mediaType === mediaType && entry.tmdbId === tmdbId),
    [watchlistSorted],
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
      findByTitle,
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
      findByTitle,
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
