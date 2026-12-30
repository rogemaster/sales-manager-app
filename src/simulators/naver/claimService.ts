import type { NaverRepository } from './repository';
import type { NaverOrderBatchResult, NaverOrderFailCode, NaverSeller, NaverStoredProductOrder } from './types';
import { buildCancelChange, countClaimsToGenerate, pickCancelTargets, shouldWithdraw } from './claimGeneration';
import type { Random } from './orderGeneration';
import { toBatchResult } from './orderResult';

/**
 * 그사이 일어난 취소를 진행한다. 승인된 취소의 완료는 생성 간격과 무관하게 매번,
 * 새 취소요청과 철회는 생성 시각을 선점한 조회 하나만 만든다(generateOrders와 같은 방식).
 */
export const advanceCancelClaims = async (
  repository: NaverRepository,
  sellerId: string,
  now: Date,
  random: Random,
): Promise<void> => {
  await repository.completeCancelingOrders(sellerId, now);

  const generatedAt = await repository.findClaimsGeneratedAt(sellerId);
  const count = countClaimsToGenerate(generatedAt, now);
  if (count === 0) return;

  const candidates = await repository.listCancelableOrders(sellerId);
  const requests = await repository.listCancelRequests(sellerId);
  if (candidates.length === 0 && requests.length === 0) return;

  if (!(await repository.claimClaimGeneration(sellerId, generatedAt, now))) return;

  for (const order of requests) {
    if (shouldWithdraw(order, now, random)) {
      await repository.withdrawCancelClaim(sellerId, order.productOrderId, now);
    }
  }
  for (const order of pickCancelTargets(candidates, count, random)) {
    await repository.openCancelClaim(sellerId, order, buildCancelChange(order, now, random), now);
  }
};

/** 승인 판정. 이미 승인·완료된 취소는 재시도라 성공이다. 없는 주문과 남의 주문은 같은 NOT_FOUND다. */
const approveFailCode = (order: NaverStoredProductOrder | undefined): NaverOrderFailCode | null => {
  if (!order) return 'NOT_FOUND';
  if (order.claimStatus === null || order.claimStatus === 'CANCEL_REJECT') return 'INVALID_STATUS';
  return null;
};

/** 취소 거절 API는 일부러 두지 않는다 — 거절은 쇼핑몰 관리자에서 하는 일이다. */
export const approveCancel = async (
  repository: NaverRepository,
  seller: NaverSeller,
  productOrderId: string,
  now: Date,
): Promise<NaverOrderBatchResult> => {
  const result = (code: NaverOrderFailCode | null) =>
    toBatchResult([productOrderId], new Map([[productOrderId, code]]));

  const [before] = await repository.findProductOrders(seller.id, [productOrderId]);
  if (before?.claimStatus !== 'CANCEL_REQUEST') return result(approveFailCode(before));
  if (await repository.approveCancelClaim(seller.id, productOrderId, now)) return result(null);

  // 확인과 쓰기 사이 다른 요청이 바꿨다 — 다시 읽어 사유를 정한다.
  const [current] = await repository.findProductOrders(seller.id, [productOrderId]);
  const code = approveFailCode(current);
  return result(code ?? (current?.claimStatus === 'CANCEL_REQUEST' ? 'INVALID_STATUS' : null));
};
