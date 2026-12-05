"use client";

import { Star } from "lucide-react";

interface StarRatingProps {
  value: number | null;
  onChange: (next: number | null) => void;
  disabled?: boolean;
}

export default function StarRating({ value, onChange, disabled = false }: StarRatingProps) {
  return (
    <div role="radiogroup" aria-label="Rating" className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = value !== null && n <= value;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
            disabled={disabled}
            onClick={() => onChange(value === n ? null : n)}
            className="rounded-md p-1 transition-transform hover:scale-110 disabled:opacity-40"
          >
            <Star
              className={`h-6 w-6 transition-colors ${
                filled ? "fill-neon-cyan text-neon-cyan drop-glow-cyan" : "text-ink-faint"
              }`}
            />
          </button>
        );
      })}
      {value !== null && <span className="ml-2 text-xs text-ink-muted">{value} of 5</span>}
    </div>
  );
}
