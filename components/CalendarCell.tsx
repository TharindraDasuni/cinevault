"use client";

import Poster from "@/components/Poster";
import type { LibraryEntry } from "@/lib/types";
import { formatDate, resizePoster } from "@/lib/utils";

interface CalendarCellProps {
  day: number;
  iso: string;
  entries: LibraryEntry[];
  isToday: boolean;
  onOpen: (iso: string) => void;
}

const BASE =
  "relative min-h-[88px] overflow-hidden rounded-xl border p-1.5 text-left sm:min-h-[140px] sm:p-2";

export default function CalendarCell({ day, iso, entries, isToday, onOpen }: CalendarCellProps) {
  const shown = entries.slice(0, 2);
  const todayRing = isToday ? "ring-1 ring-neon-cyan/60" : "";

  const dayNumber = (
    <span
      className={
        isToday
          ? "relative z-10 grid h-6 w-6 place-items-center rounded-full bg-neon-cyan text-xs font-bold text-void shadow-neon-cyan"
          : "relative z-10 block text-xs font-medium text-ink-muted sm:text-sm"
      }
    >
      {day}
    </span>
  );

  if (entries.length === 0) {
    return <div className={`${BASE} border-white/[0.06] bg-white/[0.02] ${todayRing}`}>{dayNumber}</div>;
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(iso)}
      aria-label={`${formatDate(iso)}: ${entries.length} ${
        entries.length === 1 ? "title" : "titles"
      } watched. Open memories`}
      className={`${BASE} group border-neon-cyan/25 bg-white/[0.04] transition-all duration-300 hover:-translate-y-0.5 hover:border-neon-cyan/70 hover:shadow-neon-cyan ${todayRing}`}
    >
      {dayNumber}
      <span className="absolute inset-x-1.5 bottom-1.5 top-7 flex items-end justify-center sm:inset-x-2 sm:bottom-2 sm:top-10">
        {shown.map((entry, index) => (
          <span
            key={entry.id}
            className={`aspect-[2/3] h-full shrink-0 ${index > 0 ? "-ml-5 max-sm:hidden" : ""}`}
          >
            <Poster
              src={resizePoster(entry.posterUrl, "w154")}
              title={entry.title}
              className="h-full w-full rounded-md border border-white/20 shadow-[0_4px_14px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-105"
            />
          </span>
        ))}
      </span>
      {entries.length > 1 && (
        <span className="absolute bottom-1.5 right-1.5 z-10 rounded-full bg-neon-magenta px-1.5 py-0.5 text-[10px] font-bold text-white shadow-neon-magenta sm:hidden">
          +{entries.length - 1}
        </span>
      )}
      {entries.length > 2 && (
        <span className="absolute bottom-2 right-2 z-10 rounded-full bg-neon-magenta px-1.5 py-0.5 text-[10px] font-bold text-white shadow-neon-magenta max-sm:hidden">
          +{entries.length - 2}
        </span>
      )}
    </button>
  );
}
