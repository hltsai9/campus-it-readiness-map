// Funding rules for purchase orders (POs).
// A PO belongs to one funding phase (the phase that pays it) and serves one or more buildings.
// Each building on a PO can carry a rough share of the amount in percent. Buildings without a share
// split whatever the given shares leave, evenly.

/** The map file schema. 2 = POs on the map, linked to a phase and to buildings; phaseIds on buildings. */
export const MAP_SCHEMA = 2;

export interface PoBuilding {
  id: string;
  /** Percent of the PO for this building, 0-100. null = an even split of what is left. */
  share: number | null;
}

export interface PurchaseOrder {
  id: string;
  ref: string;
  desc: string;
  amount: number;
  paid: number;
  source: string;
  owner: string;
  supplier: string;
  notes: string;
  /** The funding phase that pays for this PO; '' when it has none yet. */
  phaseId: string;
  buildings: PoBuilding[];
}

/** The fraction (0-1) of a PO that counts for one building. */
export function poShare(po: Pick<PurchaseOrder, 'buildings'>, buildingId: string): number {
  const list = po.buildings || [];
  const me = list.find((b) => b.id === buildingId);
  if (!me) return 0;
  if (list.length === 1) return me.share === null ? 1 : me.share / 100;
  const given = list.filter((b) => b.share !== null).reduce((a, b) => a + (b.share as number), 0);
  if (me.share !== null) return me.share / 100;
  const open = list.filter((b) => b.share === null).length;
  return open ? Math.max(0, 100 - given) / 100 / open : 0;
}

/** The POs that serve a building. */
export function posForBuilding<T extends Pick<PurchaseOrder, 'buildings'>>(pos: T[], buildingId: string): T[] {
  return (pos || []).filter((o) => (o.buildings || []).some((b) => b.id === buildingId));
}

/** A building's part of the PO money: amount and paid, each weighted by its share. */
export function buildingPoMoney(pos: PurchaseOrder[], buildingId: string): { committed: number; paid: number } {
  let committed = 0, paid = 0;
  for (const o of posForBuilding(pos, buildingId)) {
    const f = poShare(o, buildingId);
    committed += o.amount * f;
    paid += Math.min(o.paid, o.amount) * f;
  }
  return { committed, paid };
}

/** All PO money of one phase, counted once per PO. */
export function phasePoMoney(pos: PurchaseOrder[], phaseId: string): { committed: number; paid: number; count: number } {
  let committed = 0, paid = 0, count = 0;
  for (const o of pos || []) {
    if (o.phaseId !== phaseId) continue;
    committed += o.amount;
    paid += Math.min(o.paid, o.amount);
    count++;
  }
  return { committed, paid, count };
}

/** Text for the buildings on a PO, such as "FAB-A 60% · FAB-B 40%". */
export function poBuildingsText(po: Pick<PurchaseOrder, 'buildings'>, nameOf: (id: string) => string): string {
  const list = po.buildings || [];
  if (list.length <= 1) return list.map((b) => nameOf(b.id)).join('');
  return list.map((b) => nameOf(b.id) + ' ' + Math.round(poShare(po, b.id) * 100) + '%').join(' · ');
}

/**
 * Reads the Building cell of a PO upload: one building, or several separated by ";", "/" or "+",
 * each with an optional share such as "FAB-A 60%".
 */
export function parsePoBuildings(cell: string): Array<{ key: string; share: number | null }> {
  return String(cell || '')
    .split(/[;/+\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const m = /^(.*?)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*%$/.exec(x);
      if (m && m[1].trim()) return { key: m[1].trim().toLowerCase(), share: Math.min(100, parseFloat(m[2].replace(',', '.'))) };
      return { key: x.toLowerCase(), share: null };
    });
}
