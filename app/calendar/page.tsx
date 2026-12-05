"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, History } from "lucide-react";
import CalendarCell from "@/components/CalendarCell";
import DayDrawer from "@/components/DayDrawer";
import { useLibrary } from "@/components/LibraryProvider";
import MonthTimeline from "@/components/MonthTimeline";
import type { LibraryEntry } from "@/lib/types";
import { formatMonth, todayISO, toISODate } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const monthVariants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 36 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -36 }),
};

interface Cursor {
  year: number;
  month: number;
}

const subscribeNever = () => () => {};

const currentMonthIndex = () => {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
};

const serverMonthIndex = () => null;

export default function CalendarPage() {
  const { entries, loading, error, refresh } = useLibrary();
  const baseMonth = useSyncExternalStore<number | null>(
    subscribeNever,
    currentMonthIndex,
    serverMonthIndex,
  );
  const [offset, setOffset] = useState(0);
  const [direction, setDirection] = useState(0);
  const [openDate, setOpenDate] = useState<string | null>(null);

  const monthIndex = baseMonth === null ? null : baseMonth + offset;
  const cursor = useMemo<Cursor | null>(
    () =>
      monthIndex === null
        ? null
        : { year: Math.floor(monthIndex / 12), month: monthIndex % 12 },
    [monthIndex],
  );

  const byDate = useMemo(() => {
    const map = new Map<string, LibraryEntry[]>();
    entries.forEach((entry) => {
      if (entry.status === "watched" && entry.watchedDate) {
        const list = map.get(entry.watchedDate) ?? [];
        list.push(entry);
        map.set(entry.watchedDate, list);
      }
    });
    map.forEach((list) => list.sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    return map;
  }, [entries]);

  const latestISO = useMemo(() => {
    const dates = [...byDate.keys()].sort();
    return dates[dates.length - 1] ?? null;
  }, [byDate]);

  const monthPrefix = cursor ? toISODate(cursor.year, cursor.month, 1).slice(0, 7) : "";

  const monthEntries = useMemo(
    () =>
      [...byDate.entries()]
        .filter(([iso]) => iso.startsWith(monthPrefix))
        .sort(([a], [b]) => a.localeCompare(b))
        .flatMap(([, list]) => list),
    [byDate, monthPrefix],
  );

  const activeDays = useMemo(
    () => new Set(monthEntries.map((entry) => entry.watchedDate)).size,
    [monthEntries],
  );

  const cells = useMemo(() => {
    if (!cursor) {
      return [];
    }
    const lead = new Date(cursor.year, cursor.month, 1).getDay();
    const days = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const list: (number | null)[] = [
      ...Array<number | null>(lead).fill(null),
      ...Array.from({ length: days }, (_, index) => index + 1),
    ];
    while (list.length % 7 !== 0) {
      list.push(null);
    }
    return list;
  }, [cursor]);

  const today = cursor ? todayISO() : "";
  const monthLabel = cursor ? formatMonth(cursor.year, cursor.month) : "";
  const showLatest = Boolean(latestISO && cursor && !latestISO.startsWith(monthPrefix));
  const openEntries = openDate ? (byDate.get(openDate) ?? []) : [];

  const shift = (delta: number) => {
    setDirection(delta);
    setOffset((current) => current + delta);
  };

  const goToToday = () => {
    if (offset === 0) {
      return;
    }
    setDirection(offset < 0 ? 1 : -1);
    setOffset(0);
  };

  const goToLatest = () => {
    if (!latestISO || baseMonth === null || monthIndex === null) {
      return;
    }
    const [year, month] = latestISO.split("-").map(Number);
    const target = year * 12 + (month - 1);
    setDirection(target >= monthIndex ? 1 : -1);
    setOffset(target - baseMonth);
  };

  const summary = loading
    ? "Loading your vault"
    : monthEntries.length === 0
      ? "No titles watched this month"
      : `${monthEntries.length} ${monthEntries.length === 1 ? "title" : "titles"} watched across ${activeDays} ${
          activeDays === 1 ? "day" : "days"
        }`;

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="min-h-[1em] text-5xl text-white text-glow-cyan sm:text-7xl">
            {monthLabel || "Calendar"}
          </h1>
          <p className="text-sm text-ink-muted" aria-live="polite">
            {summary}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {showLatest && (
            <button type="button" onClick={goToLatest} className="btn-ghost">
              <History className="h-4 w-4" />
              Latest memory
            </button>
          )}
          <button type="button" onClick={goToToday} className="btn-ghost">
            Today
          </button>
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous month"
            className="glass grid h-10 w-10 place-items-center rounded-full text-ink-muted transition-all hover:text-white hover:shadow-neon-cyan"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Next month"
            className="glass grid h-10 w-10 place-items-center rounded-full text-ink-muted transition-all hover:text-white hover:shadow-neon-cyan"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="glass space-y-2 rounded-2xl p-4 text-sm">
          <p className="text-neon-magenta">{error}</p>
          <button type="button" onClick={refresh} className="btn-ghost px-0 text-neon-cyan">
            Try again
          </button>
        </div>
      )}

      <section aria-label="Monthly calendar" className="glass rounded-3xl p-2 sm:p-4">
        <div className="mb-2 grid grid-cols-7 gap-1.5 sm:gap-2" aria-hidden="true">
          {WEEKDAYS.map((name) => (
            <div key={name} className="py-1 text-center text-xs font-medium text-ink-faint">
              {name}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          {cursor && (
            <motion.div
              key={`${cursor.year}-${cursor.month}`}
              custom={direction}
              variants={monthVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="grid grid-cols-7 gap-1.5 sm:gap-2"
            >
              {cells.map((day, index) => {
                if (day === null) {
                  return (
                    <div
                      key={`blank-${index}`}
                      aria-hidden="true"
                      className="min-h-[88px] rounded-xl sm:min-h-[140px]"
                    />
                  );
                }
                const iso = toISODate(cursor.year, cursor.month, day);
                return (
                  <CalendarCell
                    key={iso}
                    day={day}
                    iso={iso}
                    entries={byDate.get(iso) ?? []}
                    isToday={iso === today}
                    onOpen={setOpenDate}
                  />
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {cursor && (
        <section aria-labelledby="timeline-heading" className="space-y-5">
          <h2 id="timeline-heading" className="text-4xl text-white">
            Timeline
          </h2>
          <MonthTimeline entries={monthEntries} monthLabel={monthLabel} onOpenDate={setOpenDate} />
        </section>
      )}

      <DayDrawer date={openDate} entries={openEntries} onClose={() => setOpenDate(null)} />
    </div>
  );
}
