import { describe, expect, it } from 'vitest';
import { ORDER_EXCEL_FIELDS, ORDER_EXCEL_REQUIRED_KEYS } from '../constant/orderExcelField.constant';
import {
  defaultFormHeaders,
  defaultFormMappings,
  findHeaderUsingField,
  findUnmappedRequiredFields,
  mergeMappingsForNewHeaders,
} from './formMapping';

describe('findUnmappedRequiredFields', () => {
  it('lists every required label when nothing is mapped', () =>
    expect(findUnmappedRequiredFields({})).toHaveLength(ORDER_EXCEL_REQUIRED_KEYS.length));

  it('returns labels in field order', () =>
    expect(findUnmappedRequiredFields({}).slice(0, 2)).toEqual(['쇼핑몰주문번호', '결제일']));

  it('default mappings cover all required fields', () =>
    expect(findUnmappedRequiredFields(defaultFormMappings())).toEqual([]));
});

describe('defaultFormHeaders', () => {
  it('is every field label in order', () =>
    expect(defaultFormHeaders()).toEqual(ORDER_EXCEL_FIELDS.map((f) => f.label)));
});

describe('findHeaderUsingField', () => {
  it('finds another header using the field', () =>
    expect(findHeaderUsingField({ A: 'payeeName' }, 'payeeName', 'B')).toBe('A'));
  it('ignores the header being edited', () =>
    expect(findHeaderUsingField({ A: 'payeeName' }, 'payeeName', 'A')).toBeNull());
});

describe('mergeMappingsForNewHeaders', () => {
  it('keeps mappings of headers that remain', () =>
    expect(mergeMappingsForNewHeaders({ A: 'payeeName', B: 'orderName' }, ['A', 'C'])).toEqual({ A: 'payeeName' }));
});
