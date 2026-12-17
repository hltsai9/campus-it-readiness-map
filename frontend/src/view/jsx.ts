// Small helpers the ported screens use to render the view model the way the design's template did.
import type { CSSProperties } from 'react';

type Handler = (...args: never[]) => unknown;

/** Text for a binding: null, undefined and false show nothing, like the design's template. */
export function tx(value: unknown): string | number | null {
  if (value == null || value === false || value === '') return null;
  return typeof value === 'number' ? value : String(value);
}

/** A value inside a mixed string, such as `left: ${s(x)}px`. */
export function s(value: unknown): string {
  return value == null || value === false ? '' : String(value);
}

/** Event handlers: only functions are passed on, as the design's runtime did. */
export function ev<T>(value: T): (T & Handler) | undefined {
  return typeof value === 'function' ? (value as T & Handler) : undefined;
}

const cache = new Map<string, CSSProperties>();
const CACHE_MAX = 20000;
const camel = (k: string) => (k.startsWith('--') ? k : k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()));

/**
 * Turns a CSS declaration string from the view model into a React style object.
 * The map re-renders often with the same strings, so results are cached.
 */
export function css(text: unknown): CSSProperties | undefined {
  if (text == null || text === false || text === '') return undefined;
  if (typeof text === 'object') return text as CSSProperties;
  const key = String(text);
  const hit = cache.get(key);
  if (hit) return hit;
  const out: Record<string, string> = {};
  let depth = 0, start = 0;
  const push = (decl: string) => {
    const i = decl.indexOf(':');
    if (i < 0) return;
    const k = decl.slice(0, i).trim();
    const v = decl.slice(i + 1).trim();
    if (k && v !== '') out[camel(k)] = v;
  };
  for (let i = 0; i < key.length; i++) {
    const c = key[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ';' && depth === 0) { push(key.slice(start, i)); start = i + 1; }
  }
  push(key.slice(start));
  if (cache.size > CACHE_MAX) cache.clear();
  cache.set(key, out as CSSProperties);
  return out as CSSProperties;
}
