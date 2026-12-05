"use client";

import { useEffect, useState } from "react";
import { getMediaDetails, type TmdbResult } from "@/lib/tmdb";

export interface MediaExtras {
  genres: string[];
  description: string;
  runtime: number | null;
  seasons: number | null;
}

const EMPTY: MediaExtras = { genres: [], description: "", runtime: null, seasons: null };

export function useMediaDetails(item: TmdbResult | null): MediaExtras {
  const [extras, setExtras] = useState<MediaExtras>(EMPTY);

  useEffect(() => {
    if (!item) {
      setExtras(EMPTY);
      return;
    }

    setExtras({ genres: item.genres, description: item.overview, runtime: null, seasons: null });

    const controller = new AbortController();

    getMediaDetails(item.media_type, item.id, controller.signal)
      .then((details) =>
        setExtras({
          genres: details.genres.length > 0 ? details.genres : item.genres,
          description: details.overview || item.overview,
          runtime: details.runtime,
          seasons: details.seasons,
        }),
      )
      .catch(() => undefined);

    return () => controller.abort();
  }, [item]);

  return extras;
}
