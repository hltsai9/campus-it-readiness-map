import type { AppStorage } from './types';
import { BrowserStorage } from './browserStorage';

/**
 * Picks where data is saved. Phase 1 always uses the browser; phase 2 adds the server
 * (see serverStorage.ts) when the page is served by the app's own backend.
 */
export async function pickStorage(): Promise<AppStorage> {
  return new BrowserStorage();
}
