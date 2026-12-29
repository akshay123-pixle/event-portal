import { type CSSProperties, type SyntheticEvent, useState } from 'react';

const SIZE = 32;
const HUE_STEPS = 24;
/** Softer than most photos, so a whole page in this colour stays calm. */
const MAX_CHROMA = 0.105;

/** The hue and chroma of one pixel in OKLCH (https://bottosson.github.io/posts/oklab). */
function hueAndChroma(red: number, green: number, blue: number) {
  const linear = (value: number) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = [linear(red), linear(green), linear(blue)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { hue: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360, chroma: Math.hypot(a, bb) };
}

/** The colour that stands out most in a photo: the hue with the most chroma in total. */
function readTone(image: HTMLImageElement): CSSProperties {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return {};
  context.drawImage(image, 0, 0, SIZE, SIZE);
  const { data } = context.getImageData(0, 0, SIZE, SIZE);

  const steps = Array.from({ length: HUE_STEPS }, () => ({ total: 0, hue: 0, squares: 0 }));
  for (let i = 0; i < data.length; i += 4) {
    const { hue, chroma } = hueAndChroma(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
    const step = steps[Math.floor((hue / 360) * HUE_STEPS) % HUE_STEPS];
    if (!step) continue;
    step.total += chroma;
    step.hue += hue * chroma;
    step.squares += chroma * chroma;
  }
  const best = steps.reduce((a, b) => (b.total > a.total ? b : a));
  if (best.total === 0) return {};
  return {
    '--tone-hue': (best.hue / best.total).toFixed(1),
    '--tone-chroma': Math.min(MAX_CHROMA, best.squares / best.total).toFixed(3),
  } as CSSProperties;
}

const known = new Map<string, CSSProperties>();

/**
 * Styles for a `.tone` element, taken from a photo. Pass `onLoad` to that photo's image. The
 * colour is remembered, so it is there at once the next time the photo is shown.
 */
export function useTone(url: string | undefined) {
  const [, setRead] = useState(0);
  return {
    style: url ? known.get(url) : undefined,
    onLoad: (event: SyntheticEvent<HTMLImageElement>) => {
      if (!url || known.has(url)) return;
      known.set(url, readTone(event.currentTarget));
      setRead((count) => count + 1);
    },
  };
}
