import { describe, expect, it } from 'vitest';
import type { NaverStoredProductOrder } from './types';
import { buildCancelChange, countClaimsToGenerate, pickCancelTargets, shouldWithdraw } from './claimGeneration';
import { SAMPLE_CANCEL_REASONS } from './orderSamples';

const NOW = new Date('2026-10-01T03:00:00.000Z');
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

const base: NaverStoredProductOrder = {
  productOrderId: '1000000000000001',
  orderId: 'O1000000000000001',
  sellerId: 'seller_1',
  productNo: 1,
  productOrderStatus: 'PAYED',
  placeOrderStatus: 'NOT_YET',
  paymentDate: minutesAgo(120),
  createdAt: minutesAgo(90),
  lastChangedAt: minutesAgo(60),
  deliveryCompany: null,
  trackingNumber: null,
  dispatchedAt: null,
  claimType: null,
  claimStatus: null,
  claimPayload: null,
  payload: {
    productName: '상품1',
    optionValues: null,
    quantity: 1,
    unitPrice: 10000,
    totalPaymentAmount: 13000,
    deliveryFeeType: 'PAID',
    deliveryFeeAmount: 3000,
    orderer: { name: '김민준', tel: '010-0000-0000' },
    shippingAddress: {
      name: '김민준',
      tel: '010-0000-0000',
      zipCode: '06236',
      baseAddress: '서울',
      detailAddress: '1층',
    },
    shippingMemo: null,
  },
};

/** quantity는 주문 객체가 아니라 payload.quantity에 있어 따로 받는다. */
const order = ({
  quantity = 1,
  ...overrides
}: Partial<NaverStoredProductOrder> & { quantity?: number }): NaverStoredProductOrder => ({
  ...base,
  payload: { ...base.payload, quantity },
  ...overrides,
});

const requestedAt = (date: Date): NaverStoredProductOrder =>
  order({
    productOrderStatus: 'PAYED',
    placeOrderStatus: 'OK',
    claimType: 'CANCEL',
    claimStatus: 'CANCEL_REQUEST',
    claimPayload: {
      claimId: '2026100100000001',
      cancelReason: '단순 변심',
      cancelDetailedReason: '',
      requestQuantity: 1,
      claimRequestDate: date.toISOString(),
      cancelApprovalDate: null,
      cancelCompletedDate: null,
    },
  });

describe('countClaimsToGenerate', () => {
  it('처음 1건, 60분마다 1건, 최대 2건', () => {
    expect(countClaimsToGenerate(null, NOW)).toBe(1);
    expect(countClaimsToGenerate(minutesAgo(59), NOW)).toBe(0);
    expect(countClaimsToGenerate(minutesAgo(60), NOW)).toBe(1);
    expect(countClaimsToGenerate(minutesAgo(600), NOW)).toBe(2);
  });
});

describe('pickCancelTargets', () => {
  it('같은 주문을 두 번 고르지 않고, 후보보다 많이 고르지 않는다', () => {
    expect(new Set(pickCancelTargets(['a', 'b', 'c'], 2, () => 0)).size).toBe(2);
    expect(pickCancelTargets(['a'], 2, () => 0.99)).toEqual(['a']);
    expect(pickCancelTargets([], 1, () => 0)).toEqual([]);
  });

  it('입력 배열을 바꾸지 않는다', () => {
    const candidates = ['a', 'b', 'c'];
    pickCancelTargets(candidates, 2, () => 0.5);
    expect(candidates).toEqual(['a', 'b', 'c']);
  });
});

describe('shouldWithdraw', () => {
  it('요청 후 60분부터 20% 확률로 철회한다', () => {
    expect(shouldWithdraw(requestedAt(minutesAgo(59)), NOW, () => 0)).toBe(false);
    expect(shouldWithdraw(requestedAt(minutesAgo(60)), NOW, () => 0.19)).toBe(true);
    expect(shouldWithdraw(requestedAt(minutesAgo(60)), NOW, () => 0.2)).toBe(false);
  });

  it('60분이 안 됐으면 난수를 뽑지 않는다', () => {
    const forbidden = () => {
      throw new Error('난수를 쓰면 안 된다');
    };
    expect(shouldWithdraw(requestedAt(minutesAgo(59)), NOW, forbidden)).toBe(false);
  });

  it('취소요청 정보가 없으면 철회하지 않는다', () => {
    expect(shouldWithdraw(order({}), NOW, () => 0)).toBe(false);
  });
});

describe('buildCancelChange', () => {
  it('발주확인 전이면 바로 취소완료, 후면 취소요청이고 수량은 전체다', () => {
    expect(buildCancelChange(order({ placeOrderStatus: 'NOT_YET', quantity: 3 }), NOW, () => 0)).toMatchObject({
      productOrderStatus: 'CANCELED',
      claimStatus: 'CANCEL_DONE',
      claimPayload: {
        requestQuantity: 3,
        claimRequestDate: NOW.toISOString(),
        cancelApprovalDate: NOW.toISOString(),
        cancelCompletedDate: NOW.toISOString(),
      },
    });
    expect(buildCancelChange(order({ placeOrderStatus: 'OK', quantity: 3 }), NOW, () => 0)).toMatchObject({
      productOrderStatus: 'PAYED',
      claimStatus: 'CANCEL_REQUEST',
      claimPayload: { cancelApprovalDate: null, cancelCompletedDate: null },
    });
  });

  it('취소 사유는 샘플 목록에서 고르고 claimId는 16자리 숫자다', () => {
    const change = buildCancelChange(order({ placeOrderStatus: 'OK' }), NOW, () => 0.99);
    const sample = SAMPLE_CANCEL_REASONS[SAMPLE_CANCEL_REASONS.length - 1];
    expect(change.claimPayload.cancelReason).toBe(sample.reason);
    expect(change.claimPayload.cancelDetailedReason).toBe(sample.detail);
    expect(change.claimPayload.claimId).toMatch(/^\d{16}$/);
  });
});

describe('SAMPLE_CANCEL_REASONS', () => {
  it('단순 변심, 다른 상품 재주문, 배송 지연, 주문 실수를 포함한다', () => {
    const reasons = SAMPLE_CANCEL_REASONS.map(({ reason }) => reason);
    expect(reasons).toEqual(expect.arrayContaining(['단순 변심', '다른 상품으로 재주문', '배송 지연', '주문 실수']));
  });
});
