"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ImagePlus, X } from "lucide-react";
import type { PhotoItem } from "@/lib/types";

interface PhotoDropzoneProps {
  photos: PhotoItem[];
  max: number;
  error: string | null;
  disabled?: boolean;
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
}

export default function PhotoDropzone({
  photos,
  max,
  error,
  disabled = false,
  onAdd,
  onRemove,
}: PhotoDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const full = disabled || photos.length >= max;

  const openPicker = () => {
    if (!full) {
      inputRef.current?.click();
    }
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload memory photos"
        aria-disabled={full}
        onClick={openPicker}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openPicker();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!full) {
            setDragging(true);
          }
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!full) {
            onAdd(Array.from(event.dataTransfer.files));
          }
        }}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed px-4 py-7 text-center transition-all duration-200 ${
          dragging
            ? "border-neon-cyan bg-neon-cyan/10 shadow-neon-cyan"
            : "border-neon-violet/50 bg-neon-violet/[0.06] hover:border-neon-violet hover:bg-neon-violet/10"
        } ${full ? "cursor-not-allowed opacity-50" : ""}`}
      >
        <ImagePlus className={`h-7 w-7 ${dragging ? "text-neon-cyan" : "text-neon-violet"}`} />
        <p className="text-sm font-medium text-white">
          {dragging ? "Release to add photos" : "Drop photos here or browse"}
        </p>
        <p className="text-xs text-ink-muted">
          Images up to 10 MB each. {photos.length} of {max} added.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        multiple
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          onAdd(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />

      {error && (
        <p role="alert" className="mt-2 text-xs text-neon-magenta">
          {error}
        </p>
      )}

      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        <AnimatePresence initial={false} mode="popLayout">
          {photos.map((photo) => (
            <motion.li
              key={photo.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.18 }}
              className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-void-panel"
            >
              <Image
                src={photo.url}
                alt={`Memory photo ${photo.name}`}
                fill
                sizes="160px"
                unoptimized
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => onRemove(photo.id)}
                disabled={disabled}
                aria-label={`Remove ${photo.name}`}
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white transition-colors hover:bg-neon-magenta disabled:pointer-events-none disabled:opacity-40"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
