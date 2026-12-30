import type { NaverOrderBatchResult, NaverOrderFailCode, NaverOrderFailInfo } from './types';

/** 발주확인·발송처리·취소 승인이 함께 쓰는 건별 응답 조립. */
const FAIL_MESSAGES: Record<NaverOrderFailCode, string> = {
  NOT_FOUND: '상품주문이 존재하지 않습니다.',
  INVALID_STATUS: '처리할 수 없는 주문 상태입니다.',
  NOT_CONFIRMED: '발주확인되지 않은 주문입니다.',
  INVALID_INPUT: '택배사 또는 송장번호가 올바르지 않습니다.',
};

const fail = (productOrderId: string, code: NaverOrderFailCode): NaverOrderFailInfo => ({
  productOrderId,
  code,
  message: FAIL_MESSAGES[code],
});

/** 결과를 요청 순서대로 모은다. code가 null이면 성공. */
export const toBatchResult = (
  ids: string[],
  outcome: Map<string, NaverOrderFailCode | null>,
): NaverOrderBatchResult => {
  const result: NaverOrderBatchResult = { successProductOrderIds: [], failProductOrderInfos: [] };
  for (const id of ids) {
    const code = outcome.get(id) ?? null;
    if (code) result.failProductOrderInfos.push(fail(id, code));
    else result.successProductOrderIds.push(id);
  }
  return result;
};
