"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PhotoItem } from "@/lib/types";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export function usePhotoPicker(max = 12) {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const photosRef = useRef<PhotoItem[]>([]);

  useEffect(() => {
    return () => {
      photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url));
    };
  }, []);

  const add = useCallback(
    (files: File[]) => {
      if (files.length === 0) {
        return;
      }

      const valid = files.filter(
        (file) => ACCEPTED_TYPES.includes(file.type) && file.size <= MAX_BYTES,
      );
      const accepted = valid.slice(0, Math.max(max - photosRef.current.length, 0));

      setError(
        accepted.length < files.length
          ? `Added ${accepted.length} of ${files.length}. Photos must be JPG, PNG, WebP, GIF, or AVIF under 10 MB, up to ${max} per entry.`
          : null,
      );

      if (accepted.length === 0) {
        return;
      }

      const next = [
        ...photosRef.current,
        ...accepted.map((file) => ({
          id: crypto.randomUUID(),
          name: file.name,
          url: URL.createObjectURL(file),
          file,
        })),
      ];
      photosRef.current = next;
      setPhotos(next);
    },
    [max],
  );

  const remove = useCallback((id: string) => {
    const target = photosRef.current.find((photo) => photo.id === id);
    if (target) {
      URL.revokeObjectURL(target.url);
    }
    const next = photosRef.current.filter((photo) => photo.id !== id);
    photosRef.current = next;
    setPhotos(next);
  }, []);

  return { photos, error, add, remove, max };
}
