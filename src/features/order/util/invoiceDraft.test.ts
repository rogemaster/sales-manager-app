import { describe, expect, it } from 'vitest';
import { InvoiceTargetOrder } from '../types/order.types';
import {
  collectDirtyRows,
  findIncompleteDirtyRows,
  findUnsavedSelected,
  InvoiceDrafts,
  isDraftDirty,
  removeDraft,
} from './invoiceDraft';

const order = (
  orderNumber: string,
  deliveryCompany: string | null = null,
  invoiceNumber: string | null = null,
): InvoiceTargetOrder => ({
  orderNumber,
  shopOrderNumber: `S-${orderNumber}`,
  mallCode: 'NSST',
  mallName: '네이버',
  mallId: 'seller',
  orderProductName: '상품',
  payeeName: '홍길동',
  orderStatus: 'CONFIRMED_ORDER',
  deliveryCompany,
  invoiceNumber,
  mallSyncAction: null,
  mallSyncError: null,
});

describe('isDraftDirty', () => {
  it('입력하지 않은 행은 바뀐 것이 아니다', () => {
    expect(isDraftDirty(order('A'), undefined)).toBe(false);
  });

  it('비어 있는 송장에 빈 값을 넣은 것은 바뀐 것이 아니다', () => {
    expect(isDraftDirty(order('A'), { deliveryCompany: '', invoiceNumber: '' })).toBe(false);
  });

  it('앞뒤 공백만 다르면 바뀐 것이 아니다', () => {
    expect(isDraftDirty(order('A', 'CJ', '123'), { deliveryCompany: 'CJ', invoiceNumber: ' 123 ' })).toBe(false);
  });

  it('택배사만 바뀌어도 바뀐 것이다', () => {
    expect(isDraftDirty(order('A', 'CJ', '123'), { deliveryCompany: 'HANJIN', invoiceNumber: '123' })).toBe(true);
  });
});

describe('collectDirtyRows', () => {
  it('바뀐 행만 화면 순서대로 모은다', () => {
    const orders = [order('A'), order('B'), order('C')];
    const drafts: InvoiceDrafts = {
      C: { deliveryCompany: 'CJ', invoiceNumber: '3' },
      B: { deliveryCompany: '', invoiceNumber: '' },
      A: { deliveryCompany: 'CJ', invoiceNumber: '1' },
    };
    expect(collectDirtyRows(orders, drafts)).toEqual([
      { orderNumber: 'A', deliveryCompany: 'CJ', invoiceNumber: '1' },
      { orderNumber: 'C', deliveryCompany: 'CJ', invoiceNumber: '3' },
    ]);
  });
});

describe('findIncompleteDirtyRows', () => {
  it('택배사나 송장번호(공백 제외)가 빈 행의 주문번호', () => {
    expect(
      findIncompleteDirtyRows([
        { orderNumber: 'A', deliveryCompany: '', invoiceNumber: '1' },
        { orderNumber: 'B', deliveryCompany: 'CJ', invoiceNumber: '  ' },
        { orderNumber: 'C', deliveryCompany: 'CJ', invoiceNumber: '3' },
      ]),
    ).toEqual(['A', 'B']);
  });
});

describe('findUnsavedSelected', () => {
  it('체크한 행 중 저장하지 않은 행', () => {
    const orders = [order('A'), order('B', 'CJ', '2')];
    const drafts: InvoiceDrafts = {
      A: { deliveryCompany: 'CJ', invoiceNumber: '1' },
      B: { deliveryCompany: 'CJ', invoiceNumber: '2' },
    };
    expect(findUnsavedSelected(['A', 'B'], orders, drafts)).toEqual(['A']);
  });
});

describe('removeDraft', () => {
  it('그 주문의 입력만 지우고 나머지는 남긴다', () => {
    const drafts: InvoiceDrafts = {
      A: { deliveryCompany: 'CJ', invoiceNumber: '' },
      B: { deliveryCompany: 'CJ', invoiceNumber: '2' },
    };
    expect(removeDraft(drafts, 'A')).toEqual({ B: { deliveryCompany: 'CJ', invoiceNumber: '2' } });
    expect(drafts.A).toBeDefined();
  });
});
