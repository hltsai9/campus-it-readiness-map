import { describe, expect, it } from 'vitest';
import { buildingInfo, phaseInfo } from '../src/domain/progress';

const stages = [
  { id: 'bu', name: 'Budgeting' },
  { id: 'co', name: 'Construction' },
];
const steps = [
  { id: 's1', name: 'Budget approved', stageId: 'bu' },
  { id: 's2', name: 'Cabling', stageId: 'co' },
  { id: 's3', name: 'Switches', stageId: 'co' },
  { id: 's4', name: 'Wi-Fi', stageId: 'co' },
];
function building(over: Record<string, unknown> = {}) {
  return { id: 'b1', code: 'B-1', name: 'One', type: 'Office', stages, steps, parts: [{ id: 'p1', name: 'Whole building', done: [] as string[] }], milestones: [], target: '', blocked: false, phaseIds: ['ph1'], ...over };
}

describe('buildingInfo', () => {
  it('counts done steps as a percent', () => {
    const it1 = buildingInfo(building({ parts: [{ id: 'p1', name: 'All', done: ['s1', 's2'] }] }), '2026-12-17');
    expect(it1.n).toBe(4);
    expect(it1.pct).toBe(50);
    expect(it1.status).toBe('progress');
    expect(it1.curStage).toBe('Construction');
  });
  it('is ready only when every step of every half is done', () => {
    const all = ['s1', 's2', 's3', 's4'];
    const it1 = buildingInfo(building({ parts: [{ id: 'a', name: 'North', done: all }, { id: 'b', name: 'South', done: ['s1'] }] }), '2026-12-17');
    expect(it1.split).toBe(true);
    expect(it1.pct).toBe(63); // (100 + 25) / 2, rounded
    expect(it1.status).toBe('progress');
    const it2 = buildingInfo(building({ parts: [{ id: 'a', name: 'North', done: all }, { id: 'b', name: 'South', done: all }] }), '2026-12-17');
    expect(it2.status).toBe('ready');
  });
  it('shows blocked when a building is blocked and not done', () => {
    expect(buildingInfo(building({ blocked: true }), '2026-12-17').status).toBe('blocked');
  });
  it('flags an overdue target date', () => {
    expect(buildingInfo(building({ target: '2026-01-01' }), '2026-12-17').overdue).toBe(true);
    expect(buildingInfo(building({ target: '2027-01-01' }), '2026-12-17').overdue).toBe(false);
  });
});

describe('phaseInfo', () => {
  const ph = {
    id: 'ph1', name: 'Phase 1', leadId: 'b1',
    tranches: [
      { id: 't1', months: 12, amount: 1000, received: true, gateStepId: '' },
      { id: 't2', months: 0, amount: 1000, received: false, gateStepId: 's2' },
    ],
  };
  it('adds up planned, received, and the money of the POs this phase pays', () => {
    const b = building({ phaseIds: ['ph1'], parts: [{ id: 'p1', name: 'All', done: ['s1'] }] });
    const pos = [
      { id: 'po1', ref: 'PO-1', amount: 600, paid: 200, phaseId: 'ph1', buildings: [{ id: 'b1', share: null }, { id: 'b2', share: null }] },
      { id: 'po2', ref: 'PO-2', amount: 999, paid: 999, phaseId: 'other', buildings: [{ id: 'b1', share: null }] },
    ];
    const pi = phaseInfo(ph, [buildingInfo(b, '2026-12-17')], '2026-12-17', pos);
    expect(pi.planned).toBe(2000);
    expect(pi.received).toBe(1000);
    expect(pi.committed).toBe(600);
    expect(pi.paid).toBe(200);
    expect(pi.usedPct).toBe(30);
    expect(pi.execPct).toBe(60);
    expect(pi.lead.b.id).toBe('b1');
  });
  it('marks a gated tranche late once its step is done and the money has not come', () => {
    const b = building({ phaseIds: ['ph1'], parts: [{ id: 'p1', name: 'All', done: ['s1', 's2'] }] });
    const pi = phaseInfo(ph, [buildingInfo(b, '2026-12-17')], '2026-12-17', []);
    expect(pi.overdue.map((x: { label: string }) => x.label)).toEqual(['T2']);
  });
});
