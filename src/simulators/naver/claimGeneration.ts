import type { NaverCancelChange, NaverStoredProductOrder } from './types';
import { createOrderNumber, pick, type Random } from './orderGeneration';
import { SAMPLE_CANCEL_REASONS } from './orderSamples';

/**
 * 시뮬레이터의 "그사이 구매자가 낸 취소". 조회 1페이지 요청 때 orderService가 부른다.
 * 주문 생성과 같은 방식으로 now와 난수를 주입받는 순수 함수다.
 */
export const CLAIM_GENERATION_INTERVAL_MINUTES = 60;
export const CLAIM_GENERATION_MAX = 2;
/** 취소요청 후 철회 대상이 되는 최소 경과 시간과 철회 확률. */
export const CLAIM_WITHDRAW_AFTER_MINUTES = 60;
export const CLAIM_WITHDRAW_PROBABILITY = 0.2;

const MINUTE_MS = 60_000;

/** 처음이면 1건, 이후 60분마다 1건, 1회 최대 2건. 조회를 연타해도 취소가 쏟아지지 않는다. */
export const countClaimsToGenerate = (generatedAt: Date | null, now: Date): number => {
  if (generatedAt === null) return 1;
  const elapsedMinutes = (now.getTime() - generatedAt.getTime()) / MINUTE_MS;
  const count = Math.floor(elapsedMinutes / CLAIM_GENERATION_INTERVAL_MINUTES);
  return Math.max(0, Math.min(CLAIM_GENERATION_MAX, count));
};

/** 후보를 복사해 부분 셔플하므로 입력 배열은 바뀌지 않고, 같은 후보는 한 번만 고른다. */
export const pickCancelTargets = <T>(candidates: readonly T[], count: number, random: Random): T[] => {
  const pool = [...candidates];
  const picked: T[] = [];
  const limit = Math.min(count, pool.length);
  for (let i = 0; i < limit; i += 1) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
    picked.push(pool[i]);
  }
  return picked;
};

/**
 * 취소요청 후 60분이 지난 건을 20% 확률로 철회한다. 60분 전에는 난수를 뽑지 않고 아무것도 철회하지 않는다.
 */
export const shouldWithdraw = (order: NaverStoredProductOrder, now: Date, random: Random): boolean => {
  const { claimPayload } = order;
  if (claimPayload === null) return false;
  const elapsedMinutes = (now.getTime() - new Date(claimPayload.claimRequestDate).getTime()) / MINUTE_MS;
  if (elapsedMinutes < CLAIM_WITHDRAW_AFTER_MINUTES) return false;
  return random() < CLAIM_WITHDRAW_PROBABILITY;
};

/**
 * 발주확인 전 주문은 쇼핑몰이 취소를 바로 끝내므로 취소완료로 만든다.
 * 발주확인 후 주문은 취소요청으로 만들어 판매자가 발송 여부를 정해야 하게 한다. 수량은 주문 전체다.
 */
export const buildCancelChange = (order: NaverStoredProductOrder, now: Date, random: Random): NaverCancelChange => {
  const sample = pick(SAMPLE_CANCEL_REASONS, random);
  const claimId = createOrderNumber(now, random);
  const requestedAt = now.toISOString();
  const base = {
    claimId,
    cancelReason: sample.reason,
    cancelDetailedReason: sample.detail,
    requestQuantity: order.payload.quantity,
    claimRequestDate: requestedAt,
  };

  if (order.placeOrderStatus === 'NOT_YET') {
    return {
      productOrderStatus: 'CANCELED',
      claimStatus: 'CANCEL_DONE',
      claimPayload: { ...base, cancelApprovalDate: requestedAt, cancelCompletedDate: requestedAt },
    };
  }
  return {
    productOrderStatus: 'PAYED',
    claimStatus: 'CANCEL_REQUEST',
    claimPayload: { ...base, cancelApprovalDate: null, cancelCompletedDate: null },
  };
};
