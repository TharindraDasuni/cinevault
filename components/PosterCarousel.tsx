"use client";

import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Autoplay, EffectCoverflow, Keyboard } from "swiper/modules";
import { useReducedMotion } from "framer-motion";
import "swiper/css";
import "swiper/css/effect-coverflow";
import Poster from "@/components/Poster";
import type { LibraryEntry } from "@/lib/types";
import { formatDate, resizePoster } from "@/lib/utils";

interface PosterCarouselProps {
  entries: LibraryEntry[];
  onOpen: (entry: LibraryEntry) => void;
  onActiveChange: (index: number) => void;
}

const EDGE_MASK = "linear-gradient(90deg, transparent, black 10%, black 90%, transparent)";

export default function PosterCarousel({ entries, onOpen, onActiveChange }: PosterCarouselProps) {
  const reduceMotion = useReducedMotion();
  const loop = entries.length >= 7;

  return (
    <div
      className="relative left-1/2 w-screen -translate-x-1/2"
      style={{ maskImage: EDGE_MASK, WebkitMaskImage: EDGE_MASK }}
    >
      <Swiper
        key={`${loop}-${entries.length}`}
        modules={[EffectCoverflow, Autoplay, Keyboard, A11y]}
        effect="coverflow"
        coverflowEffect={{
          rotate: 36,
          stretch: 0,
          depth: 180,
          modifier: 1,
          scale: 0.88,
          slideShadows: false,
        }}
        centeredSlides
        slidesPerView="auto"
        grabCursor
        loop={loop}
        rewind={!loop}
        speed={800}
        keyboard={{ enabled: true }}
        autoplay={
          reduceMotion
            ? false
            : { delay: 3400, disableOnInteraction: false, pauseOnMouseEnter: true }
        }
        onSlideChange={(swiper) => onActiveChange(swiper.realIndex)}
        className="!overflow-visible !py-10"
      >
        {entries.map((entry) => (
          <SwiperSlide key={entry.id} className="!w-[190px] sm:!w-[230px] md:!w-[260px]">
            {({ isActive }) => (
              <button
                type="button"
                onClick={() => onOpen(entry)}
                aria-label={`Open memory: ${entry.title}`}
                className={`group relative block aspect-[2/3] w-full overflow-hidden rounded-2xl border bg-void-panel text-left transition-all duration-300 ease-out hover:scale-[1.06] hover:border-neon-cyan hover:opacity-100 hover:shadow-neon-cyan ${
                  isActive
                    ? "border-neon-cyan/50 shadow-[0_0_34px_rgba(0,240,255,0.28)]"
                    : "border-white/10 opacity-60"
                }`}
              >
                <div className="absolute inset-0">
                  <Poster
                    src={resizePoster(entry.posterUrl, "w500")}
                    title={entry.title}
                    className="h-full w-full"
                  />
                </div>
                <div
                  className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-3 pt-14 transition-opacity duration-300 ${
                    isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  }`}
                >
                  <p className="truncate font-display text-2xl tracking-wide text-white">
                    {entry.title}
                  </p>
                  {entry.watchedDate && (
                    <p className="text-xs text-ink-muted">Watched {formatDate(entry.watchedDate)}</p>
                  )}
                </div>
              </button>
            )}
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
