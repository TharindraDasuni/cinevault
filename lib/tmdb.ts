import type { MediaType } from "./types";

const API_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p";

export type PosterSize = "w92" | "w154" | "w185" | "w342" | "w500";

export interface TmdbResult {
  id: number;
  title: string;
  poster_path: string | null;
  overview: string;
  genres: string[];
  media_type: MediaType;
  release_date: string;
}

export interface TmdbDetails extends TmdbResult {
  runtime: number | null;
  seasons: number | null;
}

export class TmdbError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "TmdbError";
    this.status = status;
  }
}

interface RawGenre {
  id: number;
  name: string;
}

interface RawItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  poster_path?: string | null;
  overview?: string;
  genre_ids?: number[];
  release_date?: string;
  first_air_date?: string;
}

interface RawDetails extends RawItem {
  genres?: RawGenre[];
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
}

interface SearchResponse {
  results: RawItem[];
}

interface GenreListResponse {
  genres: RawGenre[];
}

export function posterUrl(path: string | null, size: PosterSize = "w185"): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}

async function request<T>(
  path: string,
  params: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<T> {
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;

  if (!key) {
    throw new TmdbError(
      "Missing NEXT_PUBLIC_TMDB_API_KEY. Add it to .env.local and restart the dev server.",
    );
  }

  const useBearer = key.startsWith("eyJ");
  const url = new URL(`${API_BASE}${path}`);

  Object.entries({ language: "en-US", ...params }).forEach(([name, value]) => {
    url.searchParams.set(name, value);
  });

  if (!useBearer) {
    url.searchParams.set("api_key", key);
  }

  const response = await fetch(url, {
    signal,
    headers: useBearer
      ? { Accept: "application/json", Authorization: `Bearer ${key}` }
      : { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new TmdbError(
      response.status === 401
        ? "TMDB rejected the API key. Check NEXT_PUBLIC_TMDB_API_KEY."
        : `TMDB request failed with status ${response.status}.`,
      response.status,
    );
  }

  return response.json() as Promise<T>;
}

let genreCache: Promise<Map<number, string>> | null = null;

function loadGenreMap(): Promise<Map<number, string>> {
  if (!genreCache) {
    genreCache = Promise.all([
      request<GenreListResponse>("/genre/movie/list"),
      request<GenreListResponse>("/genre/tv/list"),
    ])
      .then(([movie, tv]) => {
        const map = new Map<number, string>();
        [...movie.genres, ...tv.genres].forEach((genre) => map.set(genre.id, genre.name));
        return map;
      })
      .catch((error) => {
        genreCache = null;
        throw error;
      });
  }

  return genreCache;
}

function normalize(raw: RawItem, type: MediaType, genreNames: string[]): TmdbResult {
  return {
    id: raw.id,
    title: (type === "movie" ? raw.title : raw.name) ?? raw.title ?? raw.name ?? "Untitled",
    poster_path: raw.poster_path ?? null,
    overview: raw.overview ?? "",
    genres: genreNames,
    media_type: type,
    release_date: (type === "movie" ? raw.release_date : raw.first_air_date) ?? "",
  };
}

export async function searchMedia(query: string, signal?: AbortSignal): Promise<TmdbResult[]> {
  const trimmed = query.trim();

  if (trimmed.length < 2) {
    return [];
  }

  const [data, genreMap] = await Promise.all([
    request<SearchResponse>(
      "/search/multi",
      { query: trimmed, include_adult: "false", page: "1" },
      signal,
    ),
    loadGenreMap().catch(() => new Map<number, string>()),
  ]);

  return data.results
    .filter((item) => item.media_type === "movie" || item.media_type === "tv")
    .slice(0, 8)
    .map((item) => {
      const type = item.media_type as MediaType;
      const names = (item.genre_ids ?? [])
        .map((id) => genreMap.get(id))
        .filter((name): name is string => Boolean(name));
      return normalize(item, type, names);
    });
}

export async function getMediaDetails(
  type: MediaType,
  id: number,
  signal?: AbortSignal,
): Promise<TmdbDetails> {
  const data = await request<RawDetails>(`/${type}/${id}`, {}, signal);
  const names = (data.genres ?? []).map((genre) => genre.name);

  return {
    ...normalize(data, type, names),
    runtime: data.runtime || data.episode_run_time?.[0] || null,
    seasons: data.number_of_seasons ?? null,
  };
}
