import Image from "next/image";
import { Film } from "lucide-react";

interface PosterProps {
  src: string | null;
  title: string;
  className?: string;
}

export default function Poster({ src, title, className = "" }: PosterProps) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={`${title} poster unavailable`}
        className={`grid place-items-center bg-void-panel text-ink-faint ${className}`}
      >
        <Film className="h-5 w-5" />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-void-panel ${className}`}>
      <Image
        src={src}
        alt={`${title} poster`}
        fill
        sizes="240px"
        unoptimized
        className="object-cover"
      />
    </div>
  );
}
