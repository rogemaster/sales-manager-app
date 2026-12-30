import { describe, expect, it } from 'vitest';
import { createFakeRepository } from './fakeRepository';
import type {
  NaverCancelClaimPayload,
  NaverClaimStatus,
  NaverProductRequest,
  NaverStoredProduct,
  NaverStoredProductOrder,
} from './types';

const request = { name: '새 상품' } as unknown as NaverProductRequest;

const seeded = (productNo: number): NaverStoredProduct =>
  ({ productNo, sellerId: 'seller_1', name: `상품${productNo}`, statusType: 'SALE', payload: request }) as NaverStoredProduct;

describe('createFakeRepository.insertProduct', () => {
  it('비어 있으면 1번부터 발급한다', async () => {
    const repository = createFakeRepository();
    expect(await repository.insertProduct('seller_1', request)).toBe(1);
  });

  it('번호가 연속이 아닌 시드가 있어도 기존 상품을 덮어쓰지 않는다', async () => {
    const repository = createFakeRepository({ products: [seeded(2)] });

    const productNo = await repository.insertProduct('seller_1', request);

    expect(productNo).toBeGreaterThan(2);
    expect((await repository.findProductByNo(2))?.name).toBe('상품2');
  });

  it('연달아 넣으면 매번 다른 번호를 준다', async () => {
    const repository = createFakeRepository();

    const first = await repository.insertProduct('seller_1', request);
    const second = await repository.insertProduct('seller_1', request);

    expect(second).not.toBe(first);
  });
});

const NOW = new Date('2026-12-31T03:00:00.000Z');
const LATER = new Date('2026-12-31T04:00:00.000Z');
const BEFORE = new Date('2026-12-31T01:00:00.000Z');

const CLAIM: NaverCancelClaimPayload = {
  claimId: '2026123100000001',
  cancelReason: 'INTENT_CHANGED',
  cancelDetailedReason: '단순 변심',
  requestQuantity: 1,
  claimRequestDate: BEFORE.toISOString(),
  cancelApprovalDate: null,
  cancelCompletedDate: null,
};

const order = (productOrderId: string, overrides: Partial<NaverStoredProductOrder> = {}) =>
  ({
    productOrderId,
    sellerId: 'seller_1',
    productOrderStatus: 'PAYED',
    placeOrderStatus: 'OK',
    createdAt: BEFORE,
    lastChangedAt: BEFORE,
    claimType: null,
    claimStatus: null,
    claimPayload: null,
    ...overrides,
  }) as NaverStoredProductOrder;

const claimed = (productOrderId: string, claimStatus: NaverClaimStatus) =>
  order(productOrderId, { claimType: 'CANCEL', claimStatus, claimPayload: CLAIM });

describe('createFakeRepository 취소 클레임', () => {
  const change = { productOrderStatus: 'CANCELED', claimStatus: 'CANCEL_DONE', claimPayload: CLAIM } as const;

  it('openCancelClaim은 읽은 뒤 발송되거나 발주확인된 주문을 덮어쓰지 않는다', async () => {
    const repo = createFakeRepository({
      productOrders: [order('A', { productOrderStatus: 'DELIVERING' }), order('B')],
    });

    expect(await repo.openCancelClaim('seller_1', { productOrderId: 'A', placeOrderStatus: 'OK' }, change, NOW)).toBe(
      false,
    );
    expect(
      await repo.openCancelClaim('seller_1', { productOrderId: 'B', placeOrderStatus: 'NOT_YET' }, change, NOW),
    ).toBe(false);
    expect(repo.productOrders.get('B')?.claimStatus).toBeNull();
  });

  it('openCancelClaim은 클레임 세 값과 상태를 남기고, 이미 클레임이 있으면 거절한다', async () => {
    const repo = createFakeRepository({ productOrders: [order('B')] });
    const target = { productOrderId: 'B', placeOrderStatus: 'OK' } as const;

    expect(await repo.openCancelClaim('seller_2', target, change, NOW)).toBe(false);
    expect(await repo.openCancelClaim('seller_1', target, change, NOW)).toBe(true);
    expect(repo.productOrders.get('B')).toMatchObject({
      productOrderStatus: 'CANCELED',
      claimType: 'CANCEL',
      claimStatus: 'CANCEL_DONE',
      claimPayload: CLAIM,
      lastChangedAt: NOW,
    });

    const rejected = createFakeRepository({ productOrders: [claimed('R', 'CANCEL_REJECT')] });
    expect(
      await rejected.openCancelClaim('seller_1', { productOrderId: 'R', placeOrderStatus: 'OK' }, change, NOW),
    ).toBe(false);
  });

  it('승인 → 완료로 진행하며 날짜를 남긴다', async () => {
    const repo = createFakeRepository({ productOrders: [claimed('C', 'CANCEL_REQUEST')] });

    expect(await repo.approveCancelClaim('seller_1', 'C', NOW)).toBe(true);
    expect(await repo.approveCancelClaim('seller_1', 'C', LATER)).toBe(false);
    await repo.completeCancelingOrders('seller_1', LATER);
    expect(repo.productOrders.get('C')).toMatchObject({
      productOrderStatus: 'CANCELED',
      claimStatus: 'CANCEL_DONE',
      lastChangedAt: LATER,
      claimPayload: { cancelApprovalDate: NOW.toISOString(), cancelCompletedDate: LATER.toISOString() },
    });
  });

  it('completeCancelingOrders는 다른 판매자와 승인 전 주문을 건드리지 않는다', async () => {
    const repo = createFakeRepository({
      productOrders: [claimed('REQ', 'CANCEL_REQUEST'), { ...claimed('OTHER', 'CANCELING'), sellerId: 'seller_2' }],
    });

    await repo.completeCancelingOrders('seller_1', NOW);

    expect(repo.productOrders.get('REQ')?.claimStatus).toBe('CANCEL_REQUEST');
    expect(repo.productOrders.get('OTHER')?.claimStatus).toBe('CANCELING');
  });

  it('withdrawCancelClaim은 요청 상태만 철회한다', async () => {
    const repo = createFakeRepository({
      productOrders: [claimed('REQ', 'CANCEL_REQUEST'), claimed('ING', 'CANCELING')],
    });

    expect(await repo.withdrawCancelClaim('seller_2', 'REQ', NOW)).toBe(false);
    expect(await repo.withdrawCancelClaim('seller_1', 'ING', NOW)).toBe(false);
    expect(await repo.withdrawCancelClaim('seller_1', 'REQ', NOW)).toBe(true);
    expect(repo.productOrders.get('REQ')).toMatchObject({ claimStatus: 'CANCEL_REJECT', lastChangedAt: NOW });
  });

  it('dispatchProductOrder는 클레임이 없거나 철회된 주문만 발송한다', async () => {
    const repo = createFakeRepository({
      productOrders: [claimed('REQ', 'CANCEL_REQUEST'), claimed('REJ', 'CANCEL_REJECT')],
    });
    const item = (productOrderId: string) => ({ productOrderId, deliveryCompanyCode: 'CJ', trackingNumber: '1' });

    expect(await repo.dispatchProductOrder('seller_1', item('REQ'), NOW)).toBe(false);
    expect(await repo.dispatchProductOrder('seller_1', item('REJ'), NOW)).toBe(true);
  });

  it('listCancelableOrders는 클레임 없는 PAYED를 최근 생성순 100건까지 준다', async () => {
    const many = Array.from({ length: 101 }, (_, i) =>
      order(`P${i}`, { createdAt: new Date(BEFORE.getTime() + i * 1000) }),
    );
    const repo = createFakeRepository({
      productOrders: [
        ...many,
        order('SHIPPED', { productOrderStatus: 'DELIVERING', createdAt: LATER }),
        order('REJ', { claimType: 'CANCEL', claimStatus: 'CANCEL_REJECT', createdAt: LATER }),
        order('OTHER', { sellerId: 'seller_2', createdAt: LATER }),
      ],
    });

    const result = await repo.listCancelableOrders('seller_1');

    expect(result).toHaveLength(100);
    expect(result[0].productOrderId).toBe('P100');
    expect(result.at(-1)?.productOrderId).toBe('P1');
  });

  it('listCancelRequests는 요청 상태인 자기 주문만 준다', async () => {
    const repo = createFakeRepository({
      productOrders: [
        claimed('REQ', 'CANCEL_REQUEST'),
        claimed('ING', 'CANCELING'),
        { ...claimed('OTHER', 'CANCEL_REQUEST'), sellerId: 'seller_2' },
      ],
    });

    expect((await repo.listCancelRequests('seller_1')).map((o) => o.productOrderId)).toEqual(['REQ']);
  });

  it('claimClaimGeneration은 읽은 시각이 그대로일 때만 선점한다', async () => {
    const repo = createFakeRepository({ claimsGeneratedAt: { seller_1: BEFORE } });

    expect(await repo.claimClaimGeneration('seller_1', null, NOW)).toBe(false);
    expect(await repo.claimClaimGeneration('seller_1', BEFORE, NOW)).toBe(true);
    expect(await repo.findClaimsGeneratedAt('seller_1')).toEqual(NOW);
    expect(await repo.findClaimsGeneratedAt('seller_2')).toBeNull();
    // 주문 생성 시각과는 별개다.
    expect(await repo.findOrdersGeneratedAt('seller_1')).toBeNull();
  });
});
