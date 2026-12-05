"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { useEntryDialogs } from "@/components/EntryDialogsProvider";
import Poster from "@/components/Poster";
import { gridItem } from "@/lib/motion";
import type { LibraryEntry } from "@/lib/types";
import { resizePoster, weekdayShort } from "@/lib/utils";

interface MonthTimelineProps {
  entries: LibraryEntry[];
  monthLabel: string;
  onOpenDate: (iso: string) => void;
}

export default function MonthTimeline({ entries, monthLabel, onOpenDate }: MonthTimelineProps) {
  const { openAddMemory } = useEntryDialogs();

  if (entries.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        Nothing watched in {monthLabel} yet.{" "}
        <button
          type="button"
          onClick={() => openAddMemory()}
          className="text-neon-cyan underline-offset-4 hover:underline"
        >
          Add a memory
        </button>
      </p>
    );
  }

  return (
    <ol className="relative ml-2 space-y-4 border-l border-white/10">
      {entries.map((entry, index) => {
        const iso = entry.watchedDate ?? "";
        return (
          <motion.li
            key={entry.id}
            variants={gridItem}
            custom={index}
            initial="hidden"
            animate="show"
            className="relative pl-6"
          >
            <span
              aria-hidden="true"
              className="absolute -left-[5px] top-9 h-2.5 w-2.5 rounded-full bg-neon-cyan shadow-neon-cyan"
            />
            <button
              type="button"
              onClick={() => onOpenDate(iso)}
              className="glass glass-hover flex w-full items-center gap-4 rounded-2xl p-3 text-left"
            >
              <span className="w-12 shrink-0 text-center">
                <span className="block font-display text-3xl leading-none text-white">
                  {Number(iso.slice(8, 10))}
                </span>
                <span className="block text-xs text-ink-muted">{weekdayShort(iso)}</span>
              </span>
              <Poster
                src={resizePoster(entry.posterUrl, "w154")}
                title={entry.title}
                className="h-[60px] w-10 shrink-0 rounded-md"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{entry.title}</span>
                <span className="block truncate text-xs text-ink-muted">
                  {entry.genres.slice(0, 3).join(", ") || "No genres"}
                </span>
              </span>
              {entry.rating !== null && (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs text-ink-muted">
                  <Star className="h-3.5 w-3.5 fill-neon-cyan text-neon-cyan" />
                  {entry.rating}/5
                </span>
              )}
            </button>
          </motion.li>
        );
      })}
    </ol>
  );
}
