import { describe, expect, it } from 'vitest';
import { extractFormHeaders, findMissingHeaders, mapSheetRow, toColumnLetter } from './formHeaders';

describe('extractFormHeaders', () => {
  it('normalizes header whitespace', () =>
    expect(extractFormHeaders([' 주문번호 ', '', '받는분', null])).toEqual({
      ok: true,
      headers: ['주문번호', '받는분'],
    }));

  it('rejects duplicate headers', () => {
    const result = extractFormHeaders(['A', ' A']);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('A');
  });

  it('rejects empty first row', () => expect(extractFormHeaders(['', '  ']).ok).toBe(false));
});

describe('findMissingHeaders', () => {
  const mappings = { 주문번호: 'shopOrderNumber', 받는분: 'payeeName' } as const;

  it('passes when columns reordered', () =>
    expect(findMissingHeaders(mappings, ['받는분', '기타', '주문번호'])).toEqual([]));

  it('reports missing mapped header', () =>
    expect(findMissingHeaders(mappings, ['주문번호', '기타'])).toEqual(['받는분']));

  it('ignores unmapped headers', () =>
    expect(findMissingHeaders({ 주문번호: 'shopOrderNumber' }, [' 주문번호'])).toEqual([]));
});

describe('mapSheetRow', () => {
  it('keeps only mapped cells and finds keys with stray spaces', () =>
    expect(mapSheetRow({ ' 주문번호': 'A-1', 기타: 'x', __sheetRow: 2 }, { 주문번호: 'shopOrderNumber' })).toEqual({
      shopOrderNumber: 'A-1',
    }));
});

describe('toColumnLetter', () => {
  it.each([
    [0, 'A'],
    [25, 'Z'],
    [26, 'AA'],
    [51, 'AZ'],
    [701, 'ZZ'],
    [702, 'AAA'],
  ])('%i → %s', (index, letter) => expect(toColumnLetter(index)).toBe(letter));
});
