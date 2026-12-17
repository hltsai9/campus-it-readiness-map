// The design's tweak controls (its data-props), shown in the Display panel and remembered per browser.

export type TweakSpec =
  | { editor: 'enum'; options: string[]; default: string; section: string }
  | { editor: 'range'; min: number; max: number; step: number; default: number; section: string }
  | { editor: 'boolean'; default: boolean; section: string };

export interface Tweaks {
  typeface: string;
  labelScale: number;
  showNames: boolean;
  animation: boolean;
  leftCards: boolean;
}

export const TWEAK_SPEC: Record<keyof Tweaks, TweakSpec> = {
  typeface: { editor: 'enum', options: ['Claude-like', 'Source Sans + Serif', 'IBM Plex Sans', 'Inter', 'System UI'], default: 'Claude-like', section: 'Type' },
  labelScale: { editor: 'range', min: 0.6, max: 1.6, step: 0.05, default: 0.65, section: 'Map' },
  showNames: { editor: 'boolean', default: true, section: 'Map' },
  animation: { editor: 'boolean', default: true, section: 'Map' },
  leftCards: { editor: 'boolean', default: true, section: 'Map' },
};

export const TWEAK_LABELS: Record<keyof Tweaks, string> = {
  typeface: 'Typeface',
  labelScale: 'Label size',
  showNames: 'Show building names',
  animation: 'Animation (cars, people, cranes, camera)',
  leftCards: 'Show the cards on the left',
};

export const TWEAK_KEY = 'campus-it-readiness:tweaks';

export function defaultTweaks(): Tweaks {
  return {
    typeface: 'Claude-like',
    labelScale: 0.65,
    showNames: true,
    animation: true,
    leftCards: true,
  };
}

/** Reads saved tweaks, keeping only values the spec allows. */
export function cleanTweaks(saved: unknown): Tweaks {
  const out = defaultTweaks();
  if (!saved || typeof saved !== 'object') return out;
  const src = saved as Record<string, unknown>;
  for (const key of Object.keys(TWEAK_SPEC) as (keyof Tweaks)[]) {
    if (!(key in src)) continue;
    const sp = TWEAK_SPEC[key];
    const v = src[key];
    if (sp.editor === 'enum') {
      if (typeof v === 'string' && sp.options.includes(v)) (out as unknown as Record<string, unknown>)[key] = v;
    } else if (sp.editor === 'range') {
      const n = Number(v);
      if (Number.isFinite(n)) (out as unknown as Record<string, unknown>)[key] = Math.min(sp.max, Math.max(sp.min, n));
    } else {
      (out as unknown as Record<string, unknown>)[key] = !!v;
    }
  }
  return out;
}
