import { buildBulkResultAlert } from '@/shared/utils/bulkResultAlert';
import { AlertOptions } from '@/types/common.type';
import { BulkOrderStatusResult } from '../types/order.types';

/**
 * 주문 일괄 처리(상태 변경·송장전송) 결과 알림. 쇼핑몰 취소를 반영한 주문은 요청한 상태가 된 것도 실패한 것도 아니라
 * 따로 알린다. 나머지 문구는 공용 알림과 같다.
 */
export const buildOrderBulkAlert = (verb: '변경' | '전송', result: BulkOrderStatusResult): AlertOptions => {
  const { successCount, cancelledCount = 0, failures } = result;
  if (cancelledCount === 0) return buildBulkResultAlert(verb, successCount, failures);

  const messages = [`${cancelledCount}건은 쇼핑몰에서 이미 취소되어 취소완료로 변경했습니다.`];
  if (successCount > 0) messages.unshift(buildBulkResultAlert(verb, successCount, []).message);
  if (failures.length > 0) messages.push(buildBulkResultAlert(verb, 0, failures).message);
  return { type: 'warning', message: messages.join(' ') };
};
