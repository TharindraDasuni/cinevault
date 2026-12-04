export type MediaType = "movie" | "tv";

export type EntryStatus = "watched" | "watchlist";

export interface LibraryEntry {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterUrl: string | null;
  description: string;
  genres: string[];
  status: EntryStatus;
  watchedDate: string | null;
  notes: string;
  photos: string[];
  rating: number | null;
  createdAt: string;
}

export type NewEntry = Omit<LibraryEntry, "id" | "createdAt">;

export interface PhotoItem {
  id: string;
  name: string;
  url: string;
  file: File;
}
