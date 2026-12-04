import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { EntryStatus, LibraryEntry, MediaType, NewEntry } from "./types";

const TABLE = "media_entries";
const BUCKET = "memory-photos";

interface MediaEntryRow {
  id: string;
  tmdb_id: number;
  title: string;
  media_type: MediaType;
  poster_url: string | null;
  description: string;
  genres: string[];
  status: EntryStatus;
  watched_date: string | null;
  personal_notes: string;
  memory_photos: string[];
  rating: number | null;
  created_at: string;
}

export interface WatchedDetails {
  description?: string;
  notes?: string;
  rating?: number | null;
  photos?: string[];
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) {
    return client;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Add them to .env.local and restart the dev server.",
    );
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return client;
}

function fail(error: { message: string }): never {
  throw new Error(error.message);
}

function toEntry(row: MediaEntryRow): LibraryEntry {
  return {
    id: row.id,
    tmdbId: row.tmdb_id,
    mediaType: row.media_type,
    title: row.title,
    posterUrl: row.poster_url,
    description: row.description,
    genres: row.genres ?? [],
    status: row.status,
    watchedDate: row.watched_date,
    notes: row.personal_notes,
    photos: row.memory_photos ?? [],
    rating: row.rating,
    createdAt: row.created_at,
  };
}

function toInsertRow(entry: NewEntry) {
  const watched = entry.status === "watched";

  return {
    tmdb_id: entry.tmdbId,
    title: entry.title,
    media_type: entry.mediaType,
    poster_url: entry.posterUrl,
    description: entry.description,
    genres: entry.genres,
    status: entry.status,
    watched_date: watched ? entry.watchedDate : null,
    personal_notes: entry.notes,
    memory_photos: entry.photos,
    rating: watched ? entry.rating : null,
  };
}

function extensionFor(file: File): string {
  const byType: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif",
  };

  return byType[file.type] ?? file.name.split(".").pop()?.toLowerCase() ?? "jpg";
}

function pathFromPublicUrl(url: string): string | null {
  const marker = `/object/public/${BUCKET}/`;
  const index = url.indexOf(marker);

  if (index === -1) {
    return null;
  }

  return decodeURIComponent(url.slice(index + marker.length).split("?")[0]);
}

export async function getEntries(status?: EntryStatus): Promise<LibraryEntry[]> {
  let query = getSupabase().from(TABLE).select("*").order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    fail(error);
  }

  return ((data ?? []) as MediaEntryRow[]).map(toEntry);
}

export async function addEntry(entry: NewEntry): Promise<LibraryEntry> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .insert(toInsertRow(entry))
    .select()
    .single();

  if (error) {
    fail(error);
  }

  return toEntry(data as MediaEntryRow);
}

export async function checkIfWatched(
  tmdbId: number,
  mediaType: MediaType,
): Promise<LibraryEntry | null> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("*")
    .eq("tmdb_id", tmdbId)
    .eq("media_type", mediaType)
    .eq("status", "watched")
    .order("watched_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    fail(error);
  }

  return data ? toEntry(data as MediaEntryRow) : null;
}

export async function uploadMemoryPhoto(file: File, folder = "uploads"): Promise<string> {
  const supabase = getSupabase();
  const path = `${folder}/${crypto.randomUUID()}.${extensionFor(file)}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    fail(error);
  }

  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function deleteMemoryPhotos(urls: string[]): Promise<void> {
  const paths = urls
    .map(pathFromPublicUrl)
    .filter((path): path is string => Boolean(path));

  if (paths.length === 0) {
    return;
  }

  const { error } = await getSupabase().storage.from(BUCKET).remove(paths);

  if (error) {
    fail(error);
  }
}

export async function moveWatchlistToWatched(
  id: string,
  watchedDate: string,
  details: WatchedDetails = {},
): Promise<LibraryEntry> {
  const patch: Record<string, unknown> = {
    status: "watched",
    watched_date: watchedDate,
  };

  if (details.description !== undefined) {
    patch.description = details.description;
  }
  if (details.notes !== undefined) {
    patch.personal_notes = details.notes;
  }
  if (details.rating !== undefined) {
    patch.rating = details.rating;
  }
  if (details.photos !== undefined) {
    patch.memory_photos = details.photos;
  }

  const { data, error } = await getSupabase()
    .from(TABLE)
    .update(patch)
    .eq("id", id)
    .eq("status", "watchlist")
    .select()
    .single();

  if (error) {
    fail(error);
  }

  return toEntry(data as MediaEntryRow);
}

export async function deleteEntry(id: string): Promise<void> {
  const { data, error } = await getSupabase()
    .from(TABLE)
    .delete()
    .eq("id", id)
    .select("memory_photos")
    .maybeSingle();

  if (error) {
    fail(error);
  }

  const photos = (data as { memory_photos: string[] } | null)?.memory_photos ?? [];
  await deleteMemoryPhotos(photos).catch(() => undefined);
}
