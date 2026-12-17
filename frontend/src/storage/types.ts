// The storage interface. Every save in the app goes through one of these, so the screens
// don't know whether data lives in this browser (phase 1) or on the server (phase 2).

/** The packed app data: the same JSON as Export / Import. */
export interface PackedData {
  sample?: boolean;
  updatedAt?: string;
  activeMapId?: string | null;
  templates: Array<Record<string, unknown>>;
  maps: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export interface AppStorage {
  readonly kind: 'browser' | 'server';
  /** A short line for the header, such as "Saved in this browser". */
  readonly label: string;
  /**
   * Prepares the starting data and returns the saved data, already normalized for the app,
   * or null when nothing is saved yet (the app then starts from the demo or sample data).
   */
  load(): Promise<unknown | null>;
  /** Saves the whole data set. Calls come at most every 300 ms. */
  save(data: PackedData): void;
  /** Subscribe to save progress; returns an unsubscribe function. */
  onStatus(fn: (state: SaveState, message?: string) => void): () => void;
}
