import { describe, expect, it } from 'vitest';
import {
  INVALID_DELIVERY_COMPANY_MESSAGE,
  ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE,
} from '@/features/order/util/orderWrite';
import { orderInvoiceFormListRequestSchema, orderInvoiceFormWriteSchema } from './orderInvoiceFormSchema';

describe('orderInvoiceFormWriteSchema', () => {
  const valid = { name: ' 한진 ', deliveryCompany: 'HANJIN', orderNumberColumn: 'b', invoiceNumberColumn: ' f' };
  const messageOf = (patch: object) =>
    orderInvoiceFormWriteSchema.safeParse({ ...valid, ...patch }).error?.issues[0].message;

  it('이름은 trim, 열은 대문자로 저장한다', () =>
    expect(orderInvoiceFormWriteSchema.parse(valid)).toEqual({
      name: '한진',
      deliveryCompany: 'HANJIN',
      orderNumberColumn: 'B',
      invoiceNumberColumn: 'F',
    }));
  it('빈 이름', () => expect(messageOf({ name: ' ' })).toBe('폼 이름을 입력해주세요.'));
  it('80자까지', () => {
    expect(messageOf({ name: 'a'.repeat(80) })).toBeUndefined();
    expect(messageOf({ name: 'a'.repeat(81) })).toBe('80자 이하로 입력해주세요.');
  });
  it('택배사 필수', () => {
    expect(messageOf({ deliveryCompany: '' })).toBe(ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE);
    expect(messageOf({ deliveryCompany: null })).toBe(ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE);
  });
  it('표시명은 거부', () => expect(messageOf({ deliveryCompany: '한진택배' })).toBe(INVALID_DELIVERY_COMPANY_MESSAGE));
  it('같은 열 거부', () =>
    expect(messageOf({ invoiceNumberColumn: 'B' })).toBe('주문번호와 송장번호는 서로 다른 열이어야 합니다.'));
});

describe('orderInvoiceFormListRequestSchema', () => {
  it('isActive boolean만 받는다', () => {
    expect(orderInvoiceFormListRequestSchema.safeParse({ isActive: true }).success).toBe(true);
    expect(orderInvoiceFormListRequestSchema.safeParse({ isActive: 'true' }).success).toBe(false);
  });
});
