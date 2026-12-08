import { describe, expect, it } from 'vitest';
import { toSheetName } from './formDownload';

describe('toSheetName', () => {
  it('replaces characters excel forbids in sheet names', () => expect(toSheetName('A/B:C*?[x]\\')).toBe('A_B_C___x__'));
  it('keeps a plain name', () => expect(toSheetName('도매꾹')).toBe('도매꾹'));
  it('truncates to 31 characters', () => expect(toSheetName('가'.repeat(40))).toHaveLength(31));
});
