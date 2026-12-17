import { describe, expect, it } from 'vitest';
import { parseCsv, parseMoney, parsePaid, poColKey } from '../src/domain/poCsv';
import { money } from '../src/domain/format';

describe('PO upload parsing', () => {
  it('reads quoted cells, commas and new lines', () => {
    const rows = parseCsv('\uFEFFRef,Desc,Amount\r\nPO-1,"Racks, PDUs",1200\nPO-2,"Say ""hi""",5\n');
    expect(rows[0]).toEqual(['Ref', 'Desc', 'Amount']);
    expect(rows[1]).toEqual(['PO-1', 'Racks, PDUs', '1200']);
    expect(rows[2][1]).toBe('Say "hi"');
  });
  it('reads money in common formats', () => {
    expect(parseMoney('$1,200.50')).toBe(1200.5);
    expect(parseMoney('1.234.567')).toBe(1234567);
    expect(parseMoney('1.200,50')).toBe(1200.5);
    expect(parseMoney('(300)')).toBe(-300);
    expect(parseMoney('USD 99')).toBe(99);
    expect(parseMoney('')).toBe(0);
    expect(Number.isNaN(parseMoney('abc'))).toBe(true);
  });
  it('reads Paid as an amount, a percent, or yes / no', () => {
    expect(parsePaid('yes', 800)).toBe(800);
    expect(parsePaid('no', 800)).toBe(0);
    expect(parsePaid('25%', 800)).toBe(200);
    expect(parsePaid('150', 800)).toBe(150);
  });
  it('recognizes the template column names', () => {
    expect(poColKey('PO / PR number')).toBe('ref');
    expect(poColKey('Building')).toBe('building');
    expect(poColKey('Amount')).toBe('amount');
  });
  it('formats money short and in full', () => {
    expect(money(2100000, false)).toBe('$2.1M');
    expect(money(12500, false)).toBe('$13K');
    expect(money(1234.4, true)).toBe('$1,234');
  });
});
