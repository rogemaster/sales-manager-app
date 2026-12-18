import { describe, expect, it } from 'vitest';
import { OrderExcelRowValues } from '@/features/orderExcelForm/util/orderExcelRow';
import { resolveUploadForm } from './orderExcelUpload';
import {
  buildManualOrderInsert,
  fillShopOrderNumber,
  ORDER_FORM_INACTIVE_MESSAGE,
  orderCreateRequestSchema,
} from './orderCreate';

const values: OrderExcelRowValues = {
  shopOrderNumber: 'A-1',
  paymentDate: new Date('2026-12-18T05:30:00Z'),
  shopProductId: 'P-1',
  orderProductName: '상품',
  orderPrice: 10000,
  orderTotalQuantity: 1,
  orderOption: null,
  orderSubOption: null,
  orderSubTotalQuantity: null,
  orderDeliveryType: 'FREE',
  orderDeliveryPrice: 0,
  deliveryMessage: null,
  orderName: '홍길동',
  orderPhoneNumber: '010-1234-5678',
  orderZipCode: '12345',
  orderAddress: '서울',
  orderDetailAddress: null,
  payeeName: '홍길동',
  payeePhoneNumber: '010-1234-5678',
  payeeZipCode: '12345',
  payeeAddress: '서울',
  payeeDetailAddress: null,
};

describe('buildManualOrderInsert', () => {
  it('builds an account-less new order row', () => {
    const now = new Date('2026-12-18T06:00:00Z');
    expect(
      buildManualOrderInsert(values, {
        orderNumber: 'order_ab',
        ownerId: 'owner1',
        mallCode: 'XL_DEFAULT',
        email: 'a@b.c',
        now,
      }),
    ).toEqual({
      ...values,
      orderNumber: 'order_ab',
      ownerId: 'owner1',
      mallCode: 'XL_DEFAULT',
      mallId: 'a@b.c',
      orderStatus: 'NEW_ORDER',
      collectedAt: now,
      shoppingAccountId: null,
    });
  });
});

describe('fillShopOrderNumber', () => {
  it('fills a blank number with the order number', () => {
    expect(fillShopOrderNumber({ shopOrderNumber: '   ' }, 'order_ab').shopOrderNumber).toBe('order_ab');
    expect(fillShopOrderNumber({ shopOrderNumber: null }, 'order_ab').shopOrderNumber).toBe('order_ab');
    expect(fillShopOrderNumber({}, 'order_ab').shopOrderNumber).toBe('order_ab');
  });

  it('keeps a given number', () => {
    expect(fillShopOrderNumber({ shopOrderNumber: 'TEL-01' }, 'order_ab').shopOrderNumber).toBe('TEL-01');
  });

  it('does not mutate the input', () => {
    const order = { shopOrderNumber: '' };
    fillShopOrderNumber(order, 'order_ab');
    expect(order.shopOrderNumber).toBe('');
  });
});

describe('orderCreateRequestSchema', () => {
  it('accepts formId and an order object', () =>
    expect(orderCreateRequestSchema.safeParse({ formId: 'DEFAULT', order: {} }).success).toBe(true));

  it('rejects an empty formId, array order or missing order', () => {
    expect(orderCreateRequestSchema.safeParse({ formId: '', order: {} }).success).toBe(false);
    expect(orderCreateRequestSchema.safeParse({ formId: 'DEFAULT', order: [] }).success).toBe(false);
    expect(orderCreateRequestSchema.safeParse({ formId: 'DEFAULT' }).success).toBe(false);
  });
});

describe('resolveUploadForm inactive message', () => {
  it('uses the given message for an inactive form', () =>
    expect(resolveUploadForm('f1', { mallCode: 'XL_a', isActive: false }, ORDER_FORM_INACTIVE_MESSAGE)).toEqual({
      ok: false,
      status: 400,
      error: ORDER_FORM_INACTIVE_MESSAGE,
    }));
});
