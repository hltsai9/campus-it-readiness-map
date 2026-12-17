import { describe, expect, it } from 'vitest';
import { buildingPoMoney, parsePoBuildings, phasePoMoney, poBuildingsText, poShare, type PurchaseOrder } from '../src/domain/funding';
import { normalize, pack } from '../src/domain/normalize';

const po = (over: Partial<PurchaseOrder>): PurchaseOrder => ({ id: 'po', ref: 'PO', desc: '', amount: 1000, paid: 0, source: '', owner: '', supplier: '', notes: '', phaseId: 'ph1', buildings: [], ...over });

describe('PO shares', () => {
  it('gives a single building the whole PO', () => {
    expect(poShare(po({ buildings: [{ id: 'a', share: null }] }), 'a')).toBe(1);
  });
  it('splits evenly when no shares are given', () => {
    const o = po({ buildings: [{ id: 'a', share: null }, { id: 'b', share: null }, { id: 'c', share: null }, { id: 'd', share: null }] });
    expect(poShare(o, 'a')).toBe(0.25);
    expect(poShare(o, 'x')).toBe(0);
  });
  it('uses given shares and splits the rest', () => {
    const o = po({ buildings: [{ id: 'a', share: 60 }, { id: 'b', share: null }, { id: 'c', share: null }] });
    expect(poShare(o, 'a')).toBe(0.6);
    expect(poShare(o, 'b')).toBeCloseTo(0.2);
    expect(poBuildingsText(o, (id) => id.toUpperCase())).toBe('A 60% · B 20% · C 20%');
  });
  it('weights a building\'s PO money by its share, and counts phase money once', () => {
    const pos = [
      po({ id: '1', amount: 1000, paid: 500, buildings: [{ id: 'a', share: 40 }, { id: 'b', share: 60 }] }),
      po({ id: '2', amount: 200, paid: 300, buildings: [{ id: 'a', share: null }] }),
      po({ id: '3', amount: 50, phaseId: 'ph2', buildings: [{ id: 'b', share: null }] }),
    ];
    expect(buildingPoMoney(pos, 'a')).toEqual({ committed: 600, paid: 400 });
    expect(phasePoMoney(pos, 'ph1')).toEqual({ committed: 1200, paid: 700, count: 2 });
  });
  it('reads several buildings with shares from an upload cell', () => {
    expect(parsePoBuildings('FAB-A 60%; FAB-B 40%')).toEqual([{ key: 'fab-a', share: 60 }, { key: 'fab-b', share: 40 }]);
    expect(parsePoBuildings('OFC-1')).toEqual([{ key: 'ofc-1', share: null }]);
    expect(parsePoBuildings('FAB-A / FAB-B')).toEqual([{ key: 'fab-a', share: null }, { key: 'fab-b', share: null }]);
  });
});

describe('moving old map data to schema 2', () => {
  const tpl = { id: 't', name: 'T', stages: [{ id: 'co', name: 'Construction' }], steps: [{ id: 's1', name: 'Step', stageId: 'co' }] };
  const oldMap = {
    id: 'm', name: 'Old', mapW: 1000, mapD: 800, roads: [], greens: [],
    phases: [{ id: 'ph1', name: 'Phase 1', leadId: 'b1', tranches: [] }],
    buildings: [
      { id: 'b1', code: 'B1', phaseId: 'ph1', steps: tpl.steps, stages: tpl.stages, budget: { tranches: [], pos: [{ id: 'po1', ref: 'PO-1', amount: 100, paid: 10 }] } },
      { id: 'b2', code: 'B2', phaseId: '', steps: tpl.steps, stages: tpl.stages, budget: { tranches: [], pos: [{ id: 'po2', ref: 'PO-2', amount: 7, paid: 0 }] } },
    ],
  };
  it('moves each PO to its building\'s phase, serving that building in full', () => {
    const d = normalize({ templates: [tpl], maps: [oldMap] });
    expect(d.buildings[0].phaseIds).toEqual(['ph1']);
    expect(d.buildings[1].phaseIds).toEqual([]);
    expect(d.buildings[0].budget).toBeUndefined();
    expect(d.buildings[0].phaseId).toBeUndefined();
    expect(d.pos).toEqual([
      expect.objectContaining({ id: 'po1', phaseId: 'ph1', amount: 100, buildings: [{ id: 'b1', share: null }] }),
      expect.objectContaining({ id: 'po2', phaseId: '', amount: 7, buildings: [{ id: 'b2', share: null }] }),
    ]);
    expect(d.phases[0].leadId).toBe('b1');
    const p = pack(d);
    expect(p.maps[0].schemaVersion).toBe(2);
    expect(pack(normalize(JSON.parse(JSON.stringify(p))))).toEqual(p);
  });
  it('keeps a building in several phases, and drops links to missing phases and buildings', () => {
    const m = { ...oldMap, phases: [...oldMap.phases, { id: 'ph2', name: 'Phase 2', tranches: [] }],
      buildings: oldMap.buildings.map((b) => ({ ...b, phaseId: undefined, budget: undefined, phaseIds: ['ph1', 'ph2', 'gone'] })),
      pos: [{ id: 'x', ref: 'X', amount: 5, phaseId: 'gone', buildings: [{ id: 'b1', share: 70 }, { id: 'nope', share: 30 }, { id: 'b2', share: 'abc' }] }] };
    const d = normalize({ templates: [tpl], maps: [m] });
    expect(d.buildings[0].phaseIds).toEqual(['ph1', 'ph2']);
    expect(d.pos[0].phaseId).toBe('');
    expect(d.pos[0].buildings).toEqual([{ id: 'b1', share: 70 }, { id: 'b2', share: null }]);
  });
});
