"use client";

import { motion } from "framer-motion";

export interface GenreOption {
  name: string;
  count: number;
}

export function countGenres(entries: { genres: string[] }[]): GenreOption[] {
  const counts = new Map<string, number>();
  entries.forEach((entry) => {
    entry.genres.forEach((name) => counts.set(name, (counts.get(name) ?? 0) + 1));
  });
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

interface GenreFilterProps {
  options: GenreOption[];
  total: number;
  value: string;
  onChange: (genre: string) => void;
}

export default function GenreFilter({ options, total, value, onChange }: GenreFilterProps) {
  const all: GenreOption[] = [{ name: "All", count: total }, ...options];

  return (
    <div
      role="group"
      aria-label="Filter by genre"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {all.map((option) => {
        const active = value === option.name;
        return (
          <button
            key={option.name}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.name)}
            className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
              active ? "text-white" : "text-ink-muted hover:text-white"
            }`}
          >
            {active ? (
              <motion.span
                layoutId="genre-pill"
                className="absolute inset-0 rounded-full bg-neon-cyan/15 ring-1 ring-neon-cyan/70 shadow-[0_0_18px_rgba(0,240,255,0.3)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            ) : (
              <span className="absolute inset-0 rounded-full border border-white/10" />
            )}
            <span className="relative">{option.name}</span>
            <span className="relative ml-1.5 text-xs opacity-60">{option.count}</span>
          </button>
        );
      })}
    </div>
  );
}
