import { describe, expect, it } from 'vitest';
import { toKstDateTime } from '@/shared/utils/date';
import {
  findShopOrderNumberDuplicates,
  OrderExcelRowInput,
  parseExcelPaymentDate,
  validateOrderExcelRow,
  validateOrderRowFields,
} from './orderExcelRow';

const validRow: OrderExcelRowInput = {
  shopOrderNumber: 'A-1',
  paymentDate: '2026-12-08 14:30',
  shopProductId: 'P-1',
  orderProductName: '상품',
  orderPrice: '32,000',
  orderTotalQuantity: 1,
  orderDeliveryType: '무료배송',
  orderDeliveryPrice: 0,
  orderName: '홍길동',
  orderPhoneNumber: '010-1234-5678',
  orderZipCode: '12345',
  orderAddress: '서울',
  payeeName: '김철수',
  payeePhoneNumber: '01012345678',
  payeeZipCode: '12345',
  payeeAddress: '부산',
};

const errorsOf = (row: OrderExcelRowInput): string[] => {
  const result = validateOrderExcelRow(row);
  return result.ok ? [] : result.errors;
};

describe('validateOrderExcelRow', () => {
  it('accepts a full valid row', () => {
    const result = validateOrderExcelRow(validRow);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.values.orderDeliveryType).toBe('FREE');
    expect(result.values.orderPrice).toBe(32000);
    expect(result.values.orderOption).toBeNull();
    expect(toKstDateTime(result.values.paymentDate)).toBe('2026-12-08 14:30:00');
  });

  it('collects every error in the row', () => {
    const errors = errorsOf({ ...validRow, payeeName: ' ', orderDeliveryType: '선결제' });
    expect(errors).toHaveLength(2);
    expect(errors.some((e) => e.startsWith("배송타입: '선결제'은(는) 허용되지 않습니다."))).toBe(true);
    expect(errors).toContain('수취인명: 값이 비어 있습니다.');
  });

  it('treats a missing required field as empty', () => {
    const row = { ...validRow };
    delete row.payeeAddress;
    expect(errorsOf(row)).toEqual(['수취인주소: 값이 비어 있습니다.']);
  });

  it('rejects negative and decimal numbers', () => {
    expect(errorsOf({ ...validRow, orderPrice: -1 })).toHaveLength(1);
    expect(errorsOf({ ...validRow, orderTotalQuantity: '1.5' })).toHaveLength(1);
  });

  it('rejects too long text', () => expect(errorsOf({ ...validRow, orderName: 'a'.repeat(101) })).toHaveLength(1));

  it('accepts safe number phone 0503-1234-5678', () =>
    expect(errorsOf({ ...validRow, payeePhoneNumber: '0503-1234-5678' })).toEqual([]));

  it('rejects a malformed phone', () => expect(errorsOf({ ...validRow, orderPhoneNumber: '1234' })).toHaveLength(1));

  it('orderSubTotalQuantity is free text', () => {
    const result = validateOrderExcelRow({ ...validRow, orderSubTotalQuantity: '1,2' });
    expect(result.ok && result.values.orderSubTotalQuantity).toBe('1,2');
  });

  it('rejects 2026-02-30', () => expect(errorsOf({ ...validRow, paymentDate: '2026-02-30' })).toHaveLength(1));

  it('rejects 2026/12/08', () => expect(errorsOf({ ...validRow, paymentDate: '2026/12/08' })).toHaveLength(1));
});

describe('parseExcelPaymentDate', () => {
  it('parses YYYY-MM-DD as KST midnight', () =>
    expect(toKstDateTime(parseExcelPaymentDate('2026-12-08')!)).toBe('2026-12-08 00:00:00'));

  // 엑셀 일련번호: 1899-12-30 = 0. 2026-01-01 = 46023, 12월 8일은 그해 342번째 날 → 46023 + 341 = 46364. .5 = 정오.
  it('parses excel serial date as KST wall clock', () =>
    expect(toKstDateTime(parseExcelPaymentDate(46364.5)!)).toBe('2026-12-08 12:00:00'));

  it('rejects non-positive serials', () => expect(parseExcelPaymentDate(0)).toBeNull());
});

describe('findShopOrderNumberDuplicates', () => {
  it('marks every row sharing a number and skips blanks', () => {
    const duplicates = findShopOrderNumberDuplicates([
      { shopOrderNumber: 'A' },
      { shopOrderNumber: 'B' },
      { shopOrderNumber: ' A' },
      { shopOrderNumber: '' },
      { shopOrderNumber: '' },
    ]);
    expect([...duplicates.keys()]).toEqual([0, 2]);
    expect(duplicates.get(0)).toBe(
      '쇼핑몰주문번호: 파일 안에 같은 번호가 있습니다(A). 상품 줄마다 다른 번호여야 합니다.',
    );
  });
});

describe('final review fixes', () => {
  it.each([20261208, 25000])('rejects implausible excel serial %i as payment date', (serial) =>
    expect(parseExcelPaymentDate(serial)).toBeNull(),
  );

  it('still accepts a 2026 serial', () => expect(parseExcelPaymentDate(46364.5)).not.toBeNull());

  it('rejects a code shown in exponent notation', () =>
    expect(errorsOf({ ...validRow, shopOrderNumber: '2.02612E+11' })).toEqual([
      expect.stringContaining('쇼핑몰주문번호: 지수 표기'),
    ]));
});

describe('validateOrderRowFields', () => {
  it('returns field errors with key, label and reason', () => {
    const result = validateOrderRowFields({ ...validRow, orderName: '' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors).toContainEqual({ key: 'orderName', label: '주문자명', reason: '값이 비어 있습니다.' });
  });

  it('returns the same values as validateOrderExcelRow for a valid row', () => {
    const fields = validateOrderRowFields(validRow);
    const excel = validateOrderExcelRow(validRow);
    expect(fields.ok).toBe(true);
    if (!fields.ok || !excel.ok) return;
    expect(fields.values).toEqual(excel.values);
  });

  it('keeps validateOrderExcelRow errors as "<label>: <reason>" strings', () => {
    const row = { ...validRow, orderName: '', orderPhoneNumber: '123', orderDeliveryType: 'FREE' };
    const fields = validateOrderRowFields(row);
    expect(fields.ok).toBe(false);
    if (fields.ok) return;
    expect(errorsOf(row)).toEqual(fields.fieldErrors.map((e) => `${e.label}: ${e.reason}`));
    expect(errorsOf(row)).toHaveLength(3);
  });
});
