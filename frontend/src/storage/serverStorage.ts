// Phase 2 storage: the app's own server, which saves each map and template as a file in the
// demomap/ and demosop/ folders and logs every change. Only changed maps and templates are sent.
import type { AppStorage, PackedData, SaveState } from './types';
import type { ApiAppData, ApiChange, ApiHealth, ApiImportResult, ApiLogo } from '../shared/types';
import { normalize, pack } from '../domain/normalize';
import { dcFillTemplates } from './demoFiles';
import { setSampleData } from '../domain/sampleData';

const ACTIVE_KEY = 'campus-it-readiness:server-active-map';
type Doc = { id: string } & Record<string, unknown>;

async function api<T>(method: string, url: string, body?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-cache',
  });
  if (!r.ok) {
    let detail = r.statusText;
    try {
      const j = (await r.json()) as { detail?: unknown };
      detail = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail);
    } catch {
      /* not JSON */
    }
    throw new Error(`${method} ${url}: ${r.status} ${detail}`);
  }
  return (await r.json()) as T;
}

/** Is the page served by the app's server? */
export async function serverHealth(): Promise<ApiHealth | null> {
  if (typeof fetch !== 'function' || !/^https?:$/.test(location.protocol)) return null;
  try {
    const r = await fetch('api/health', { cache: 'no-cache' });
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null;
    const j = (await r.json()) as ApiHealth;
    return j && j.ok ? j : null;
  } catch {
    return null;
  }
}

export class ServerStorage implements AppStorage {
  readonly kind = 'server' as const;
  readonly label: string;
  readonly user: string;
  private listeners = new Set<(s: SaveState, m?: string) => void>();
  /** What the server has, by id, as JSON text, so only changes are sent. */
  private savedMaps = new Map<string, string>();
  private savedTemplates = new Map<string, string>();
  private queue: Promise<void> = Promise.resolve();
  private pending: PackedData | null = null;

  constructor(health: ApiHealth) {
    this.user = health.user;
    this.label = 'Saved on the server as ' + health.user;
  }

  async load(): Promise<unknown | null> {
    const state = await api<ApiAppData>('GET', 'api/state');
    const merged = { ...state, sample: false } as unknown as PackedData;
    try {
      const active = window.localStorage.getItem(ACTIVE_KEY);
      if (active && merged.maps.some((m) => m.id === active)) merged.activeMapId = active;
    } catch {
      /* ignore */
    }
    // Templates a building names that the server doesn't have come from the built-in set, as before.
    dcFillTemplates(merged);
    const text = JSON.stringify(merged);
    // Reset in Edit mode goes back to what the server had when the page opened.
    setSampleData(() => {
      const d = normalize(JSON.parse(text));
      d.sample = false;
      return d;
    });
    const data = normalize(merged);
    if (!data) return null;
    this.remember(pack(data) as PackedData);
    return data;
  }

  save(data: PackedData): void {
    this.pending = data;
    this.queue = this.queue.then(() => this.flush());
  }

  private async flush(): Promise<void> {
    const data = this.pending;
    this.pending = null;
    if (!data) return;
    try {
      if (data.activeMapId) window.localStorage.setItem(ACTIVE_KEY, String(data.activeMapId));
    } catch {
      /* ignore */
    }
    const work: Array<() => Promise<unknown>> = [];
    const diff = (kind: 'maps' | 'templates', list: Doc[], saved: Map<string, string>) => {
      const now = new Map<string, string>();
      for (const d of list) {
        const text = JSON.stringify(d);
        now.set(d.id, text);
        if (saved.get(d.id) !== text) work.push(() => api('PUT', `api/${kind}/${encodeURIComponent(d.id)}`, d).then(() => saved.set(d.id, text)));
      }
      for (const id of [...saved.keys()]) {
        if (!now.has(id)) work.push(() => api('DELETE', `api/${kind}/${encodeURIComponent(id)}`).then(() => saved.delete(id)));
      }
    };
    diff('templates', data.templates as Doc[], this.savedTemplates);
    diff('maps', data.maps as Doc[], this.savedMaps);
    if (!work.length) return;
    this.emit('saving');
    try {
      for (const w of work) await w();
      this.emit('saved');
    } catch (e) {
      // Leave what failed marked as unsaved; the next edit tries again.
      this.emit('error', e instanceof Error ? e.message : String(e));
    }
  }

  private remember(p: PackedData) {
    this.savedMaps.clear();
    this.savedTemplates.clear();
    for (const m of p.maps as Doc[]) this.savedMaps.set(m.id, JSON.stringify(m));
    for (const t of p.templates as Doc[]) this.savedTemplates.set(t.id, JSON.stringify(t));
  }

  /** Copies maps and templates saved in this browser to the server. Returns how many changed. */
  async importData(data: PackedData): Promise<ApiImportResult> {
    const clean = normalize(data);
    if (!clean) throw new Error('The browser data could not be read.');
    return api<ApiImportResult>('POST', 'api/import', pack(clean));
  }

  async uploadLogo(file: Blob, fileName: string): Promise<ApiLogo> {
    const form = new FormData();
    form.append('file', file, fileName);
    const r = await fetch('api/logos', { method: 'POST', body: form });
    if (!r.ok) throw new Error('Logo upload failed: ' + r.status);
    return (await r.json()) as ApiLogo;
  }

  changes(limit = 50): Promise<ApiChange[]> {
    return api<ApiChange[]>('GET', `api/changes?limit=${limit}`);
  }

  undo(id: string): Promise<ApiChange> {
    return api<ApiChange>('POST', `api/changes/${encodeURIComponent(id)}/undo`);
  }

  onStatus(fn: (s: SaveState, m?: string) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(s: SaveState, m?: string) {
    this.listeners.forEach((fn) => fn(s, m));
  }
}
