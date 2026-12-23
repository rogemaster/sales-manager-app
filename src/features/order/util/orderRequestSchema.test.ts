import { describe, expect, it } from 'vitest';
import {
  orderCommentRequestSchema,
  orderInvoiceListRequestSchema,
  orderInvoiceSaveRequestSchema,
  orderListRequestSchema,
  orderStatusBulkRequestSchema,
} from './orderRequestSchema';

const filters = {
  dateType: 'orderCollectionDate',
  startDate: '2026-09-01',
  endDate: '2026-09-30',
  mallCode: 'ALL',
  mallId: 'ALL',
  deliveryCompany: 'ALL',
  orderStatus: 'ALL',
  searchType: 'orderName',
  searchValue: '',
};

describe('orderListRequestSchema', () => {
  it.each(['orderCollectionDate', 'paymentDate', 'invoiceRegisteredAt', 'invoiceSentAt'])(
    '날짜 기준 %s를 받는다',
    (dateType) => {
      expect(
        orderListRequestSchema.safeParse({ filters: { ...filters, dateType }, page: 1, pageSize: 20 }).success,
      ).toBe(true);
    },
  );

  it('옛 배송일(deliveryDate)은 거절한다 — 조용히 수집일로 걸러지던 결함', () => {
    expect(
      orderListRequestSchema.safeParse({ filters: { ...filters, dateType: 'deliveryDate' }, page: 1 }).success,
    ).toBe(false);
  });

  it('목록 밖 택배사·상태·검색 기준은 거절한다', () => {
    for (const patch of [{ deliveryCompany: 'DHL' }, { orderStatus: 'SHIPPED' }, { searchType: 'email' }]) {
      expect(orderListRequestSchema.safeParse({ filters: { ...filters, ...patch }, page: 1 }).success).toBe(false);
    }
  });

  it.each(['COUP', 'XL_AB12CD34', 'XL_DEFAULT'])('쇼핑몰 %s를 받는다(고정 몰·엑셀폼 몰)', (mallCode) => {
    expect(orderListRequestSchema.safeParse({ filters: { ...filters, mallCode }, page: 1 }).success).toBe(true);
  });

  it.each(['xl_abc', 'FOO', 'XL_'])('알 수 없는 쇼핑몰 코드 %s는 거절한다', (mallCode) => {
    expect(orderListRequestSchema.safeParse({ filters: { ...filters, mallCode }, page: 1 }).success).toBe(false);
  });

  it('클라이언트가 보낸 ownerId는 버린다', () => {
    const parsed = orderListRequestSchema.parse({ ownerId: 'someone', filters, page: 1 });
    expect(parsed).not.toHaveProperty('ownerId');
  });
});

describe('orderStatusBulkRequestSchema', () => {
  it('ids 중복을 합치고 상태 코드를 검사한다', () => {
    expect(orderStatusBulkRequestSchema.parse({ ids: ['a', 'a', 'b'], orderStatus: 'CONFIRMED_ORDER' }).ids).toEqual([
      'a',
      'b',
    ]);
    expect(orderStatusBulkRequestSchema.safeParse({ ids: ['a'], orderStatus: 'SHIPPED' }).success).toBe(false);
    expect(orderStatusBulkRequestSchema.safeParse({ orderStatus: 'CONFIRMED_ORDER' }).success).toBe(false);
  });
});

describe('orderCommentRequestSchema', () => {
  it('공백뿐인 코멘트는 거절한다', () => {
    expect(orderCommentRequestSchema.safeParse({ content: '   ' }).success).toBe(false);
    expect(orderCommentRequestSchema.parse({ content: ' 확인 ' }).content).toBe('확인');
  });
});

describe('orderInvoiceListRequestSchema', () => {
  const invoiceFilters = Object.fromEntries(Object.entries(filters).filter(([key]) => key !== 'deliveryCompany'));
  const parse = (patch: Record<string, string>) =>
    orderInvoiceListRequestSchema.safeParse({ filters: { ...invoiceFilters, ...patch }, page: 1 }).success;

  it.each(['ALL', 'CONFIRMED_ORDER', 'INVOICE_REGISTER'])('주문상태 %s를 받는다', (orderStatus) => {
    expect(parse({ orderStatus })).toBe(true);
  });

  it.each(['INVOICE_COMPLETE', 'NEW_ORDER'])('송장 화면 대상이 아닌 상태 %s는 거절한다', (orderStatus) => {
    expect(parse({ orderStatus })).toBe(false);
  });

  it('송장전송완료일 기준은 거절한다 — 대상 주문에 그 날짜가 없다', () => {
    expect(parse({ dateType: 'invoiceSentAt' })).toBe(false);
  });
});

describe('orderInvoiceSaveRequestSchema', () => {
  const row = { orderNumber: 'A', deliveryCompany: 'CJ', invoiceNumber: '123' };

  it('빈 행 목록은 거절하고 1행은 받는다', () => {
    expect(orderInvoiceSaveRequestSchema.safeParse({ rows: [] }).success).toBe(false);
    expect(orderInvoiceSaveRequestSchema.safeParse({ rows: [row] }).success).toBe(true);
  });

  it('송장번호가 글자가 아니면 거절한다', () => {
    expect(orderInvoiceSaveRequestSchema.safeParse({ rows: [{ ...row, invoiceNumber: 123 }] }).success).toBe(false);
  });
});

describe('orderInvoiceSaveRequestSchema 건수', () => {
  it('송장 저장은 1,000건까지 받는다', () => {
    const rows = (count: number) => ({
      rows: Array.from({ length: count }, (_, i) => ({
        orderNumber: `O-${i}`,
        deliveryCompany: 'CJ',
        invoiceNumber: '1',
      })),
    });
    expect(orderInvoiceSaveRequestSchema.safeParse(rows(1000)).success).toBe(true);
    expect(orderInvoiceSaveRequestSchema.safeParse(rows(1001)).success).toBe(false);
  });
});
