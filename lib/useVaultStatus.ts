"use client";

import { useEffect, useState } from "react";
import { useLibrary } from "@/components/LibraryProvider";
import { checkVaultStatus, type VaultStatus } from "@/lib/supabase";
import type { TmdbResult } from "@/lib/tmdb";

export function useVaultStatus(item: TmdbResult | null): VaultStatus {
  const { getWatchedEntry, getWatchlistEntry } = useLibrary();
  const [server, setServer] = useState<{ key: string; status: VaultStatus } | null>(null);
  const key = item ? `${item.media_type}:${item.id}` : null;

  useEffect(() => {
    if (!item) {
      return;
    }

    let active = true;
    const itemKey = `${item.media_type}:${item.id}`;

    checkVaultStatus(item.id, item.media_type)
      .then((status) => {
        if (active) {
          setServer({ key: itemKey, status });
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [item]);

  if (!item) {
    return { watched: null, watchlist: null };
  }

  if (server && server.key === key) {
    return server.status;
  }

  return {
    watched: getWatchedEntry(item.media_type, item.id) ?? null,
    watchlist: getWatchlistEntry(item.media_type, item.id) ?? null,
  };
}
