"use client";

import { useEffect, useMemo, useState } from "react";
import { getMediaDetails, type TmdbResult } from "@/lib/tmdb";

export interface MediaExtras {
  genres: string[];
  description: string;
  runtime: number | null;
  seasons: number | null;
}

const EMPTY: MediaExtras = { genres: [], description: "", runtime: null, seasons: null };

export function useMediaDetails(item: TmdbResult | null): MediaExtras {
  const [fetched, setFetched] = useState<{ key: string; extras: MediaExtras } | null>(null);
  const key = item ? `${item.media_type}:${item.id}` : null;

  useEffect(() => {
    if (!item) {
      return;
    }

    const controller = new AbortController();
    const itemKey = `${item.media_type}:${item.id}`;

    getMediaDetails(item.media_type, item.id, controller.signal)
      .then((details) =>
        setFetched({
          key: itemKey,
          extras: {
            genres: details.genres.length > 0 ? details.genres : item.genres,
            description: details.overview || item.overview,
            runtime: details.runtime,
            seasons: details.seasons,
          },
        }),
      )
      .catch(() => undefined);

    return () => controller.abort();
  }, [item]);

  const fallback = useMemo<MediaExtras>(
    () =>
      item
        ? { genres: item.genres, description: item.overview, runtime: null, seasons: null }
        : EMPTY,
    [item],
  );

  return fetched && fetched.key === key ? fetched.extras : fallback;
}
