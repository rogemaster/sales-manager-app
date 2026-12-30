import { describe, expect, it } from 'vitest';
import { advanceCancelClaims, approveCancel } from './claimService';
import { createFakeRepository } from './fakeRepository';
import type { NaverClaimStatus, NaverSeller, NaverStoredProductOrder } from './types';

const SELLER_ID = 'seller_1';
const OTHER_SELLER_ID = 'seller_2';
const NOW = new Date('2026-10-01T03:00:00.000Z');
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

const storedOrder = (
  productOrderId: string,
  overrides: Partial<NaverStoredProductOrder> = {},
): NaverStoredProductOrder => ({
  productOrderId,
  orderId: `O${productOrderId}`,
  sellerId: SELLER_ID,
  productNo: 1,
  productOrderStatus: 'PAYED',
  placeOrderStatus: 'OK',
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
  ...overrides,
});

const claimPayload = {
  claimId: '2026100100000001',
  cancelReason: '단순 변심',
  cancelDetailedReason: '',
  requestQuantity: 1,
  claimRequestDate: minutesAgo(5).toISOString(),
  cancelApprovalDate: minutesAgo(1).toISOString(),
  cancelCompletedDate: null,
};

const canceling = (productOrderId: string, overrides: Partial<NaverStoredProductOrder> = {}) =>
  storedOrder(productOrderId, { claimType: 'CANCEL', claimStatus: 'CANCELING', claimPayload, ...overrides });

const advance = (repository: Parameters<typeof advanceCancelClaims>[0]) =>
  advanceCancelClaims(repository, SELLER_ID, NOW, () => 0);

describe('advanceCancelClaims', () => {
  it('승인된 주문은 60분이 안 지나도 다음 조회에서 완료된다', async () => {
    const repository = createFakeRepository({
      productOrders: [canceling('P_1')],
      claimsGeneratedAt: { [SELLER_ID]: minutesAgo(1) },
    });
    await advance(repository);
    expect(repository.productOrders.get('P_1')).toMatchObject({
      claimStatus: 'CANCEL_DONE',
      productOrderStatus: 'CANCELED',
      lastChangedAt: NOW,
    });
  });

  it('발주확인된 주문에 취소요청이 생긴다', async () => {
    const repository = createFakeRepository({ productOrders: [storedOrder('P_1')] });
    await advance(repository);
    expect(repository.productOrders.get('P_1')).toMatchObject({
      claimStatus: 'CANCEL_REQUEST',
      productOrderStatus: 'PAYED',
      lastChangedAt: NOW,
    });
  });

  it('60분이 지난 취소요청은 철회되고 주문은 결제완료로 남는다', async () => {
    const requested = canceling('P_1', {
      placeOrderStatus: 'OK',
      claimStatus: 'CANCEL_REQUEST',
      claimPayload: { ...claimPayload, claimRequestDate: minutesAgo(60).toISOString(), cancelApprovalDate: null },
    });
    const repository = createFakeRepository({ productOrders: [requested] });
    await advance(repository);
    expect(repository.productOrders.get('P_1')).toMatchObject({
      claimStatus: 'CANCEL_REJECT',
      productOrderStatus: 'PAYED',
      lastChangedAt: NOW,
    });
  });

  it('후보도 요청도 없으면 선점하지 않는다', async () => {
    const repository = createFakeRepository();
    await advance(repository);
    expect(await repository.findClaimsGeneratedAt(SELLER_ID)).toBeNull();
  });

  it('선점에 실패하면 아무것도 만들지 않는다', async () => {
    const base = createFakeRepository({ productOrders: [storedOrder('P_1')] });
    await advance({ ...base, claimClaimGeneration: async () => false });
    expect(base.productOrders.get('P_1')?.claimStatus).toBeNull();
  });

  it('다른 판매자의 주문은 건드리지 않는다', async () => {
    const orders = [
      canceling('P_CANCELING', { sellerId: OTHER_SELLER_ID }),
      storedOrder('P_PAYED', { sellerId: OTHER_SELLER_ID }),
    ];
    const repository = createFakeRepository({ productOrders: orders });
    await advance(repository);
    expect([...repository.productOrders.values()]).toEqual(orders);
  });

  it('읽은 뒤 발송된 주문은 취소되지 않는다', async () => {
    const base = createFakeRepository({
      productOrders: [storedOrder('P_1', { productOrderStatus: 'DELIVERING' })],
    });
    await advance({ ...base, listCancelableOrders: async () => [storedOrder('P_1')] });
    expect(base.productOrders.get('P_1')?.claimStatus).toBeNull();
  });

  it('철회된 주문은 다시 취소되지 않는다', async () => {
    const rejected = canceling('P_1', { claimStatus: 'CANCEL_REJECT' });
    const repository = createFakeRepository({ productOrders: [rejected] });
    await advance(repository);
    expect(repository.productOrders.get('P_1')).toEqual(rejected);
  });
});

describe('approveCancel', () => {
  const SELLER: NaverSeller = { id: SELLER_ID, apiKey: 'key-1', name: '판매자1' };
  const success = { successProductOrderIds: ['P_1'], failProductOrderInfos: [] };
  const failure = (code: string) => ({
    successProductOrderIds: [],
    failProductOrderInfos: [{ productOrderId: 'P_1', code }],
  });
  const approve = (repository: Parameters<typeof approveCancel>[0]) => approveCancel(repository, SELLER, 'P_1', NOW);
  const requested = () =>
    canceling('P_1', {
      claimStatus: 'CANCEL_REQUEST',
      claimPayload: { ...claimPayload, cancelApprovalDate: null },
    });

  it('없는 주문과 다른 판매자의 주문은 NOT_FOUND다', async () => {
    expect(await approve(createFakeRepository())).toMatchObject(failure('NOT_FOUND'));
    const repository = createFakeRepository({ productOrders: [{ ...requested(), sellerId: OTHER_SELLER_ID }] });
    expect(await approve(repository)).toMatchObject(failure('NOT_FOUND'));
    expect(repository.productOrders.get('P_1')?.claimStatus).toBe('CANCEL_REQUEST');
  });

  it('취소요청은 승인되어 CANCELING이 되고 승인 시각이 남는다', async () => {
    const repository = createFakeRepository({ productOrders: [requested()] });
    expect(await approve(repository)).toEqual(success);
    expect(repository.productOrders.get('P_1')).toMatchObject({
      claimStatus: 'CANCELING',
      claimPayload: { cancelApprovalDate: NOW.toISOString() },
      lastChangedAt: NOW,
    });
  });

  it.each<NaverClaimStatus>(['CANCELING', 'CANCEL_DONE'])(
    '이미 %s인 주문은 성공으로 세되 쓰지 않는다',
    async (claimStatus) => {
      const approved = canceling('P_1', { claimStatus });
      const repository = createFakeRepository({ productOrders: [approved] });
      expect(await approve(repository)).toEqual(success);
      expect(repository.productOrders.get('P_1')).toEqual(approved);
    },
  );

  it.each<[string, Partial<NaverStoredProductOrder>]>([
    ['클레임 없는', {}],
    ['철회된', { claimType: 'CANCEL', claimStatus: 'CANCEL_REJECT', claimPayload }],
  ])('%s 주문은 INVALID_STATUS다', async (_, overrides) => {
    const order = storedOrder('P_1', overrides);
    const repository = createFakeRepository({ productOrders: [order] });
    expect(await approve(repository)).toMatchObject(failure('INVALID_STATUS'));
    expect(repository.productOrders.get('P_1')).toEqual(order);
  });

  /** 읽은 뒤 UPDATE 전에 다른 요청이 상태를 바꾼 상황. */
  const changedMeanwhile = (claimStatus: NaverClaimStatus) => {
    const base = createFakeRepository({ productOrders: [requested()] });
    return {
      ...base,
      approveCancelClaim: async () => {
        base.productOrders.set('P_1', { ...base.productOrders.get('P_1')!, claimStatus });
        return false;
      },
    };
  };

  it('UPDATE에 안 걸렸어도 다시 읽어 CANCELING이면 성공이다', async () => {
    expect(await approve(changedMeanwhile('CANCELING'))).toEqual(success);
  });

  it('UPDATE에 안 걸리고 다시 읽어 철회됐으면 INVALID_STATUS다', async () => {
    expect(await approve(changedMeanwhile('CANCEL_REJECT'))).toMatchObject(failure('INVALID_STATUS'));
  });
});
