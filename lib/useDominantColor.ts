"use client";

import { useEffect, useState } from "react";

const SAMPLE_WIDTH = 24;
const SAMPLE_HEIGHT = 36;

function hueOf(r: number, g: number, b: number): { hue: number; saturation: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const lightness = (max + min) / 2;
  const delta = max - min;

  if (delta === 0) {
    return { hue: 0, saturation: 0 };
  }

  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue: number;

  if (max === rn) {
    hue = ((gn - bn) / delta) % 6;
  } else if (max === gn) {
    hue = (bn - rn) / delta + 2;
  } else {
    hue = (rn - gn) / delta + 4;
  }

  hue *= 60;
  if (hue < 0) {
    hue += 360;
  }

  return { hue, saturation };
}

export function useDominantColor(url: string | null): string | null {
  const [color, setColor] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setColor(null);
      return;
    }

    let active = true;
    const image = new window.Image();
    image.crossOrigin = "anonymous";

    image.onload = () => {
      if (!active) {
        return;
      }

      try {
        const canvas = document.createElement("canvas");
        canvas.width = SAMPLE_WIDTH;
        canvas.height = SAMPLE_HEIGHT;
        const context = canvas.getContext("2d", { willReadFrequently: true });

        if (!context) {
          setColor(null);
          return;
        }

        context.drawImage(image, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
        const { data } = context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);

        let r = 0;
        let g = 0;
        let b = 0;
        let total = 0;

        for (let i = 0; i < data.length; i += 4) {
          const max = Math.max(data[i], data[i + 1], data[i + 2]);
          const min = Math.min(data[i], data[i + 1], data[i + 2]);
          const saturation = max === 0 ? 0 : (max - min) / max;
          const weight = saturation * saturation * (max / 255) + 0.0005;
          r += data[i] * weight;
          g += data[i + 1] * weight;
          b += data[i + 2] * weight;
          total += weight;
        }

        const { hue, saturation } = hueOf(r / total, g / total, b / total);
        setColor(saturation < 0.2 ? null : `${Math.round(hue)} 100% 58%`);
      } catch {
        setColor(null);
      }
    };

    image.onerror = () => {
      if (active) {
        setColor(null);
      }
    };

    image.src = url;

    return () => {
      active = false;
      image.onload = null;
      image.onerror = null;
    };
  }, [url]);

  return color;
}
