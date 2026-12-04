export function todayISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date(y, m - 1, d));
}

export function resizePoster(
  url: string | null,
  size: "w154" | "w342" | "w500",
): string | null {
  return url ? url.replace(/\/t\/p\/w\d+\//, `/t/p/${size}/`) : null;
}

export function yearOf(iso: string): string {
  return iso ? iso.slice(0, 4) : "";
}

export function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function toISODate(year: number, month: number, day: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDateFull(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "full" }).format(parseISO(iso));
}

export function weekdayShort(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(parseISO(iso));
}

export function formatMonth(year: number, month: number): string {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(
    new Date(year, month, 1),
  );
}

export function formatTimestamp(value: string): string {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(value));
}
