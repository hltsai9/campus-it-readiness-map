import type { AppStorage } from './types';
import { BrowserStorage } from './browserStorage';
import { ServerStorage, serverHealth } from './serverStorage';

/**
 * Picks where data is saved: the app's server when the page is served by it (phase 2),
 * otherwise this browser (phase 1, also when the page is opened as a static site).
 * ?storage=browser forces browser storage.
 */
export async function pickStorage(): Promise<AppStorage> {
  const forced = new URLSearchParams(location.search).get('storage');
  if (forced !== 'browser') {
    const health = await serverHealth();
    if (health) return new ServerStorage(health);
  }
  return new BrowserStorage();
}
