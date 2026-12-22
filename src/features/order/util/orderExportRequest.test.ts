import { describe, expect, it } from 'vitest';
import { ORDER_EXPORT_TOO_MANY_MESSAGE, orderExportRequestSchema } from './orderExportRequest';

const filters = {
  dateType: 'orderCollectionDate',
  startDate: '2026-12-01',
  endDate: '2026-12-22',
  mallCode: 'ALL',
  mallId: 'ALL',
  deliveryCompany: 'ALL',
  orderStatus: 'ALL',
  searchType: 'orderName',
  searchValue: '',
};

describe('orderExportRequestSchema', () => {
  it('주문번호 목록을 받고 중복을 없앤다', () => {
    expect(orderExportRequestSchema.parse({ orderNumbers: ['A', 'A', 'B'] })).toEqual({ orderNumbers: ['A', 'B'] });
  });

  it('주문번호 1,000개는 받는다', () => {
    const orderNumbers = Array.from({ length: 1000 }, (_, i) => `O${i}`);
    expect(orderExportRequestSchema.safeParse({ orderNumbers }).success).toBe(true);
  });

  it('주문번호 1,001개는 상한 메시지로 실패', () => {
    const result = orderExportRequestSchema.safeParse({
      orderNumbers: Array.from({ length: 1001 }, (_, i) => `O${i}`),
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(ORDER_EXPORT_TOO_MANY_MESSAGE);
  });

  it('빈 주문번호 목록은 실패 — 화면은 선택이 없으면 filters를 보낸다', () => {
    expect(orderExportRequestSchema.safeParse({ orderNumbers: [] }).success).toBe(false);
  });

  it('주문번호와 filters를 함께 보내면 실패', () => {
    expect(orderExportRequestSchema.safeParse({ orderNumbers: ['A'], filters }).success).toBe(false);
  });

  it('둘 다 없으면 실패', () => {
    expect(orderExportRequestSchema.safeParse({}).success).toBe(false);
  });

  it('filters는 주문목록 필터 스키마로 검증한다', () => {
    expect(orderExportRequestSchema.safeParse({ filters }).success).toBe(true);
    expect(orderExportRequestSchema.safeParse({ filters: { ...filters, orderStatus: 'X' } }).success).toBe(false);
  });
});
