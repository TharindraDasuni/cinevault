import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EntryStatus, LibraryEntry, MediaType, NewEntry } from "./types";

const TABLE = "media_entries";
const BUCKET = "memory-photos";
const SESSION_MESSAGE = "Your session has expired. Sign in again to continue.";
const CONFIG_MESSAGE =
  "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Add them to .env.local and restart the dev server.";

interface MediaEntryRow {
  id: string;
  user_id: string;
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

export interface VaultStatus {
  watched: LibraryEntry | null;
  watchlist: LibraryEntry | null;
}

let client: SupabaseClient | null = null;

export function getConfigError(): string | null {
  return process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? null
    : CONFIG_MESSAGE;
}

export function getSupabase(): SupabaseClient {
  if (client) {
    return client;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(CONFIG_MESSAGE);
  }

  client = createBrowserClient(url, key);

  return client;
}

async function requireUserId(): Promise<string> {
  const { data, error } = await getSupabase().auth.getSession();
  const id = data.session?.user.id;

  if (error || !id) {
    throw new Error(SESSION_MESSAGE);
  }

  return id;
}

function fail(error: { message: string; code?: string }): never {
  const text = error.message.toLowerCase();

  if (text.includes("jwt") || error.code === "PGRST301") {
    throw new Error(SESSION_MESSAGE);
  }

  if (text.includes("row-level security") || text.includes("row level security")) {
    throw new Error("Permission denied. Sign in again and retry.");
  }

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

function toInsertRow(entry: NewEntry, userId: string) {
  const watched = entry.status === "watched";

  return {
    user_id: userId,
    tmdb_id: entry.tmdbId,
    title: entry.title,
    media_type: entry.mediaType,
    poster_url: entry.posterUrl,
    description: entry.description,
    genres: entry.genres,
    status: entry.status,
    watched_date: watched ? entry.watchedDate : null,
    personal_notes: entry.notes,
    memory_photos: watched ? entry.photos : [],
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
  const userId = await requireUserId();

  let query = getSupabase()
    .from(TABLE)
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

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
  const userId = await requireUserId();

  const { data, error } = await getSupabase()
    .from(TABLE)
    .insert(toInsertRow(entry, userId))
    .select()
    .single();

  if (error) {
    fail(error);
  }

  return toEntry(data as MediaEntryRow);
}

export async function checkVaultStatus(
  tmdbId: number,
  mediaType: MediaType,
): Promise<VaultStatus> {
  const userId = await requireUserId();

  const { data, error } = await getSupabase()
    .from(TABLE)
    .select("*")
    .eq("user_id", userId)
    .eq("tmdb_id", tmdbId)
    .eq("media_type", mediaType);

  if (error) {
    fail(error);
  }

  const rows = ((data ?? []) as MediaEntryRow[]).map(toEntry);

  const watched =
    rows
      .filter((row) => row.status === "watched")
      .sort((a, b) => (b.watchedDate ?? "").localeCompare(a.watchedDate ?? ""))[0] ?? null;

  const watchlist = rows.find((row) => row.status === "watchlist") ?? null;

  return { watched, watchlist };
}

export async function checkIfWatched(
  tmdbId: number,
  mediaType: MediaType,
): Promise<LibraryEntry | null> {
  return (await checkVaultStatus(tmdbId, mediaType)).watched;
}

export async function uploadMemoryPhoto(file: File, folder = "uploads"): Promise<string> {
  const userId = await requireUserId();
  const supabase = getSupabase();
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${extensionFor(file)}`;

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
  const userId = await requireUserId();

  const paths = urls
    .map(pathFromPublicUrl)
    .filter((path): path is string => Boolean(path) && path!.startsWith(`${userId}/`));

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
  const userId = await requireUserId();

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
    .eq("user_id", userId)
    .eq("status", "watchlist")
    .select()
    .single();

  if (error) {
    fail(error);
  }

  return toEntry(data as MediaEntryRow);
}

export async function deleteEntry(id: string): Promise<void> {
  const userId = await requireUserId();

  const { data, error } = await getSupabase()
    .from(TABLE)
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("memory_photos")
    .maybeSingle();

  if (error) {
    fail(error);
  }

  const photos = (data as { memory_photos: string[] } | null)?.memory_photos ?? [];
  await deleteMemoryPhotos(photos).catch(() => undefined);
}
