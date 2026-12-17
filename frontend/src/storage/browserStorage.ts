// Phase 1 storage: the browser's localStorage, started from the demo folders when served over HTTP.
import type { AppStorage, PackedData, SaveState } from './types';
import { lsKey } from '../domain/constants';
import { normalize } from '../domain/normalize';
import { addBuiltinMaps, BUILTIN_MAPS, BUILTIN_SEEN_KEY } from './builtinMaps';
import { dcLoadDemo } from './demoFiles';

export class BrowserStorage implements AppStorage {
  readonly kind = 'browser' as const;
  readonly label = 'Saved in this browser';
  private listeners = new Set<(s: SaveState, m?: string) => void>();

  async load(): Promise<unknown | null> {
    await new Promise<void>((resolve) => dcLoadDemo(resolve));
    let saved: unknown = null;
    try {
      const raw = window.localStorage.getItem(lsKey());
      if (raw) saved = normalize(JSON.parse(raw));
    } catch {
      saved = null;
    }
    if (saved) return addBuiltinMaps(saved);
    try {
      window.localStorage.setItem(BUILTIN_SEEN_KEY, JSON.stringify(BUILTIN_MAPS.map((m: { id: string }) => m.id)));
    } catch {
      /* storage full or blocked */
    }
    return null;
  }

  save(data: PackedData): void {
    try {
      window.localStorage.setItem(lsKey(), JSON.stringify(data));
      this.emit('saved');
    } catch (e) {
      this.emit('error', e instanceof Error ? e.message : String(e));
    }
  }

  onStatus(fn: (s: SaveState, m?: string) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(s: SaveState, m?: string) {
    this.listeners.forEach((fn) => fn(s, m));
  }
}

/** The data this browser saved before, as packed JSON, for "Move my browser data to the server". */
export function browserSavedData(): PackedData | null {
  try {
    const raw = window.localStorage.getItem(lsKey());
    if (!raw) return null;
    const j = JSON.parse(raw) as PackedData;
    return j && Array.isArray(j.maps) ? j : null;
  } catch {
    return null;
  }
}
