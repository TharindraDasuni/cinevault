"use client";

import Poster from "@/components/Poster";
import { posterUrl, type TmdbResult } from "@/lib/tmdb";
import { yearOf } from "@/lib/utils";

const GENRE_STYLES = [
  "border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan",
  "border-neon-magenta/40 bg-neon-magenta/10 text-neon-magenta",
  "border-neon-violet/50 bg-neon-violet/10 text-neon-violet",
];

interface SelectedTitleProps {
  item: TmdbResult;
  genres: string[];
  runtime: number | null;
  seasons: number | null;
  description?: string;
  accent: "cyan" | "violet";
  disabled: boolean;
  onChange: () => void;
}

export default function SelectedTitle({
  item,
  genres,
  runtime,
  seasons,
  description,
  accent,
  disabled,
  onChange,
}: SelectedTitleProps) {
  const isMovie = item.media_type === "movie";
  const year = yearOf(item.release_date);
  const length = isMovie
    ? runtime
      ? `${runtime} min`
      : null
    : seasons
      ? `${seasons} ${seasons === 1 ? "season" : "seasons"}`
      : null;

  return (
    <div className="flex gap-4">
      <Poster
        src={posterUrl(item.poster_path, "w185")}
        title={item.title}
        className={`aspect-[2/3] w-24 shrink-0 rounded-xl sm:w-28 ${
          accent === "violet" ? "neon-border-violet" : "neon-border-cyan"
        }`}
      />
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-3xl leading-none text-white sm:text-4xl">{item.title}</h3>
          <button
            type="button"
            onClick={onChange}
            disabled={disabled}
            className="shrink-0 text-xs font-medium text-ink-muted underline-offset-4 transition-colors hover:text-white hover:underline disabled:opacity-40"
          >
            Change
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-xs text-ink-muted">
          <span className="rounded-full border border-white/10 px-2.5 py-1">
            {isMovie ? "Movie" : "TV series"}
          </span>
          {year && <span className="rounded-full border border-white/10 px-2.5 py-1">{year}</span>}
          {length && <span className="rounded-full border border-white/10 px-2.5 py-1">{length}</span>}
        </div>

        {genres.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Genres">
            {genres.map((genre, index) => (
              <li
                key={genre}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  GENRE_STYLES[index % GENRE_STYLES.length]
                }`}
              >
                {genre}
              </li>
            ))}
          </ul>
        )}

        {description && (
          <p className="line-clamp-3 text-xs leading-relaxed text-ink-muted">{description}</p>
        )}
      </div>
    </div>
  );
}
