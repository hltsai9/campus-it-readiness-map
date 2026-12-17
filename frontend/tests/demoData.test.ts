// Every file in demomap/ and demosop/ loads, normalizes, and survives export unchanged.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { normalize, pack } from '../src/domain/normalize';
import { dcNormTemplates, dcWrapSingleMap } from '../src/storage/demoFiles';

const repo = path.resolve(import.meta.dirname, '../..');
const list = (dir: string): string[] => JSON.parse(fs.readFileSync(path.join(repo, dir, 'index.json'), 'utf8'));
const read = (dir: string, f: string) => JSON.parse(fs.readFileSync(path.join(repo, dir, f), 'utf8'));

describe('demomap files', () => {
  for (const f of list('demomap')) {
    it(`${f} loads and round-trips`, () => {
      const raw = read('demomap', f);
      const d = normalize(dcWrapSingleMap(raw, f));
      expect(d).toBeTruthy();
      const once = pack(d);
      const twice = pack(normalize(JSON.parse(JSON.stringify(once))));
      expect(twice).toEqual(once);
      const m = once.maps[0];
      expect(m.buildings.length).toBe(raw.buildings.length);
      expect(m.roads.length).toBe((raw.roads || []).length);
    });
  }
});

describe('demosop files', () => {
  for (const f of list('demosop')) {
    it(`${f} is a valid template`, () => {
      const raw = read('demosop', f);
      const t = dcNormTemplates(raw, f);
      expect(t.length).toBe(1);
      expect(t[0].id).toBe(raw.id);
      expect(t[0].steps.length).toBe(raw.steps.length);
    });
  }
});
