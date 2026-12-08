import { describe, expect, it } from 'vitest';
import { isExcelMallCode } from '@/shared/types/mallCode';
import { generatorExcelMallCode } from '@/utils/codeGenerator';
import { ORDER_EXCEL_FIELDS, ORDER_EXCEL_REQUIRED_KEYS } from '../constant/orderExcelField.constant';
import { resolveMallName, toOrderMallOptions } from './mallName';

const names = new Map([['XL_AB12CD34', '도매꾹']]);

describe('resolveMallName', () => {
  it('fixed mall', () => expect(resolveMallName('COUP', names)).toBe('쿠팡'));
  it('default form', () => expect(resolveMallName('XL_DEFAULT', names)).toBe('기본양식'));
  it('user form gets (엑셀)', () => expect(resolveMallName('XL_AB12CD34', names)).toBe('도매꾹 (엑셀)'));
  it('unknown excel code falls back to code', () => expect(resolveMallName('XL_ZZZZ', names)).toBe('XL_ZZZZ'));
});

describe('isExcelMallCode', () => {
  it('accepts excel codes', () => {
    expect(isExcelMallCode('XL_DEFAULT')).toBe(true);
    expect(isExcelMallCode('XL_AB12CD34')).toBe(true);
  });
  it('rejects fixed and malformed codes', () => {
    expect(isExcelMallCode('COUP')).toBe(false);
    expect(isExcelMallCode('XL_')).toBe(false);
    expect(isExcelMallCode('xl_ab12')).toBe(false);
  });
  it('generated codes are excel codes', () => expect(isExcelMallCode(generatorExcelMallCode())).toBe(true));
});

describe('ORDER_EXCEL_FIELDS', () => {
  it('labels are unique', () =>
    expect(new Set(ORDER_EXCEL_FIELDS.map((f) => f.label)).size).toBe(ORDER_EXCEL_FIELDS.length));
  it('has 16 required fields', () => expect(ORDER_EXCEL_REQUIRED_KEYS).toHaveLength(16));
});

describe('toOrderMallOptions', () => {
  it('lists fixed malls, then the default form, then excel forms with (엑셀)', () => {
    const options = toOrderMallOptions(names);
    expect(options[0]).toEqual({ id: 'AUC', name: '옥션' });
    expect(options.slice(-2)).toEqual([
      { id: 'XL_DEFAULT', name: '기본양식' },
      { id: 'XL_AB12CD34', name: '도매꾹 (엑셀)' },
    ]);
  });
});
