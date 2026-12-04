"use client";

import { useId } from "react";
import Image from "next/image";
import { Film, Star, Tv } from "lucide-react";
import Poster from "@/components/Poster";
import type { LibraryEntry } from "@/lib/types";
import { resizePoster } from "@/lib/utils";

const GENRE_STYLES = [
  "border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan",
  "border-neon-magenta/40 bg-neon-magenta/10 text-neon-magenta",
  "border-neon-violet/50 bg-neon-violet/10 text-neon-violet",
];

interface MemoryCardProps {
  entry: LibraryEntry;
  onOpenPhoto: (index: number) => void;
}

export default function MemoryCard({ entry, onOpenPhoto }: MemoryCardProps) {
  const uid = useId();
  const isMovie = entry.mediaType === "movie";

  return (
    <article aria-labelledby={`${uid}-title`} className="space-y-5">
      <div className="flex gap-4">
        <Poster
          src={resizePoster(entry.posterUrl, "w342")}
          title={entry.title}
          className="aspect-[2/3] w-28 shrink-0 rounded-xl neon-border-cyan sm:w-32"
        />
        <div className="min-w-0 space-y-3">
          <h3 id={`${uid}-title`} className="text-3xl leading-none text-white sm:text-4xl">
            {entry.title}
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-ink-muted">
              {isMovie ? <Film className="h-3.5 w-3.5" /> : <Tv className="h-3.5 w-3.5" />}
              {isMovie ? "Movie" : "TV series"}
            </span>
            {entry.rating !== null && (
              <span
                className="inline-flex items-center gap-0.5"
                role="img"
                aria-label={`Rated ${entry.rating} out of 5`}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4 w-4 ${
                      n <= (entry.rating ?? 0) ? "fill-neon-cyan text-neon-cyan" : "text-ink-faint"
                    }`}
                  />
                ))}
              </span>
            )}
          </div>
          {entry.genres.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Genres">
              {entry.genres.map((genre, index) => (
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
        </div>
      </div>

      <section aria-labelledby={`${uid}-desc`} className="space-y-1.5">
        <h4 id={`${uid}-desc`} className="text-xl text-white">
          Description
        </h4>
        <p className="text-sm leading-relaxed text-ink-muted">
          {entry.description || "No description saved for this title."}
        </p>
      </section>

      <section aria-labelledby={`${uid}-notes`} className="space-y-1.5">
        <h4 id={`${uid}-notes`} className="text-xl text-white">
          My thoughts
        </h4>
        {entry.notes ? (
          <blockquote className="whitespace-pre-wrap border-l-2 border-neon-magenta/70 pl-4 text-sm leading-relaxed text-ink">
            {entry.notes}
          </blockquote>
        ) : (
          <p className="text-sm text-ink-faint">You haven&apos;t written any thoughts for this one.</p>
        )}
      </section>

      <section aria-labelledby={`${uid}-photos`} className="space-y-2">
        <h4 id={`${uid}-photos`} className="text-xl text-white">
          Memory photos
          {entry.photos.length > 0 && (
            <span className="ml-2 text-sm text-ink-muted">{entry.photos.length}</span>
          )}
        </h4>
        {entry.photos.length > 0 ? (
          <ul className="grid grid-cols-3 gap-2">
            {entry.photos.map((url, index) => (
              <li key={url}>
                <button
                  type="button"
                  onClick={() => onOpenPhoto(index)}
                  aria-label={`Open photo ${index + 1} of ${entry.photos.length}`}
                  className="relative block aspect-square w-full overflow-hidden rounded-xl border border-white/10 bg-void-panel transition-all duration-300 hover:scale-[1.03] hover:border-neon-cyan hover:shadow-neon-cyan focus-visible:border-neon-cyan"
                >
                  <Image
                    src={url}
                    alt={`${entry.title} memory photo ${index + 1}`}
                    fill
                    sizes="140px"
                    unoptimized
                    className="object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-faint">No memory photos attached yet.</p>
        )}
      </section>
    </article>
  );
}
