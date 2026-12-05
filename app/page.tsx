"use client";

import { useCallback, useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Plus } from "lucide-react";
import GenreFilter, { type GenreOption } from "@/components/GenreFilter";
import { useEntryDialogs } from "@/components/EntryDialogsProvider";
import { useLibrary } from "@/components/LibraryProvider";
import MemoryDetailModal from "@/components/MemoryDetailModal";
import PosterCarousel from "@/components/PosterCarousel";
import PosterGrid from "@/components/PosterGrid";
import AmbientGlow from "@/components/AmbientGlow";
import QuickSearch from "@/components/QuickSearch";
import type { LibraryEntry } from "@/lib/types";
import { useDominantColor } from "@/lib/useDominantColor";
import { resizePoster } from "@/lib/utils";

const GLOW_PALETTE = ["184 100% 50%", "333 100% 50%", "263 90% 66%"];

export default function HomePage() {
  const { entries, loading, error, refresh } = useLibrary();
  const { openAddMemory } = useEntryDialogs();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [genre, setGenre] = useState("All");

  const watched = useMemo(
    () =>
      entries
        .filter((entry) => entry.status === "watched")
        .sort(
          (a, b) =>
            (b.watchedDate ?? "").localeCompare(a.watchedDate ?? "") ||
            b.createdAt.localeCompare(a.createdAt),
        ),
    [entries],
  );

  const recent = useMemo(() => watched.slice(0, 12), [watched]);

  const genres = useMemo<GenreOption[]>(() => {
    const counts = new Map<string, number>();
    watched.forEach((entry) => {
      entry.genres.forEach((name) => counts.set(name, (counts.get(name) ?? 0) + 1));
    });
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [watched]);

  const activeGenre =
    genre === "All" || genres.some((option) => option.name === genre) ? genre : "All";

  const filtered = useMemo(
    () =>
      activeGenre === "All"
        ? watched
        : watched.filter((entry) => entry.genres.includes(activeGenre)),
    [watched, activeGenre],
  );

  const selected = entries.find((entry) => entry.id === selectedId) ?? null;
  const backdrop = resizePoster(recent[heroIndex]?.posterUrl ?? null, "w154");
  const dominant = useDominantColor(backdrop);
  const glowColor = dominant ?? GLOW_PALETTE[heroIndex % GLOW_PALETTE.length];

  const openEntry = useCallback((entry: LibraryEntry) => setSelectedId(entry.id), []);
  const closeEntry = useCallback(() => setSelectedId(null), []);

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-7rem] z-0 h-[700px] w-screen -translate-x-1/2 overflow-hidden"
      >
        <AnimatePresence>
          {backdrop && (
            <motion.div
              key={backdrop}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.32 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1 }}
              className="absolute inset-0"
            >
              <Image
                src={backdrop}
                alt=""
                fill
                unoptimized
                className="scale-125 object-cover blur-3xl"
              />
            </motion.div>
          )}
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-void/70 to-void" />
      </div>

      <div className="relative z-10 space-y-14">
        <QuickSearch entries={entries} ready={!loading && !error} onSelect={openEntry} />

        <section aria-labelledby="hero-heading" className="relative space-y-2">
          {recent.length > 0 && <AmbientGlow color={glowColor} />}
          <header className="relative z-10 space-y-2 text-center">
            <h1 id="hero-heading" className="text-5xl text-white text-glow-cyan sm:text-7xl">
              Recently watched
            </h1>
            {watched.length > 0 && (
              <p className="text-ink-muted">
                {watched.length} {watched.length === 1 ? "title" : "titles"} in your vault
              </p>
            )}
          </header>

          {loading && entries.length === 0 && (
            <div
              role="status"
              className="flex h-[420px] items-center justify-center gap-2 text-sm text-ink-muted"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading your vault
            </div>
          )}

          {error && (
            <div role="alert" className="glass mx-auto max-w-md space-y-2 rounded-2xl p-5 text-center">
              <p className="text-sm text-neon-magenta">{error}</p>
              <button type="button" onClick={refresh} className="btn-ghost text-neon-cyan">
                Try again
              </button>
            </div>
          )}

          {!loading && !error && watched.length === 0 && (
            <div className="glass mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl px-6 py-12 text-center">
              <p className="font-display text-3xl tracking-wide text-white">Your vault is empty</p>
              <p className="text-sm text-ink-muted">
                Add the first movie or series you have watched and it shows up here.
              </p>
              <button type="button" onClick={() => openAddMemory()} className="btn-neon">
                <Plus className="h-4 w-4" strokeWidth={2.5} />
                Add Memory
              </button>
            </div>
          )}

          {recent.length > 0 && (
            <PosterCarousel entries={recent} onOpen={openEntry} onActiveChange={setHeroIndex} />
          )}
        </section>

        {watched.length > 0 && (
          <section aria-labelledby="browse-heading" className="space-y-5">
            <div className="space-y-4">
              <h2 id="browse-heading" className="text-4xl text-white">
                Browse by genre
              </h2>
              <GenreFilter
                options={genres}
                total={watched.length}
                value={activeGenre}
                onChange={setGenre}
              />
            </div>
            <p className="text-sm text-ink-muted" aria-live="polite">
              Showing {filtered.length} {filtered.length === 1 ? "title" : "titles"}
              {activeGenre !== "All" ? ` in ${activeGenre}` : ""}
            </p>
            <PosterGrid entries={filtered} onOpen={openEntry} />
          </section>
        )}
      </div>

      <MemoryDetailModal entry={selected} onClose={closeEntry} />
    </div>
  );
}
