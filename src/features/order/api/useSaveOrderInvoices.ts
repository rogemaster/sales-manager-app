import { useMutation, useQueryClient } from '@tanstack/react-query';
import { saveOrderInvoices } from './saveOrderInvoices';
import { ORDER_LIST_ACTION_MUTATION_KEY } from './useBulkUpdateOrderStatus';
import { INVOICE_TARGET_ORDERS_QUERY_KEY, ORDER_LIST_QUERY_KEY } from '@/features/order/constant/queryKey.constant';
import { HOME_ORDER_STATS_QUERY_KEY } from '@/features/home/constant/queryKey.constant';

/**
 * 송장 일괄 저장. 결과 알림과 입력 초기화는 화면이 mutate() 콜백으로 한다 — 입력값(drafts)이 화면 지역 상태라서다.
 * 저장도 발주확인을 송장등록으로 바꾸므로 주문목록·홈 통계까지 무효화한다.
 */
export const useSaveOrderInvoices = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [ORDER_LIST_ACTION_MUTATION_KEY, 'invoiceSave'],
    mutationFn: saveOrderInvoices,
    // promise를 돌려준다 — 새 목록이 올 때까지 mutation이 진행 중으로 남아 버튼이 잠기고, 화면의 입력 초기화도
    // 새 값이 도착한 뒤에 일어난다. 돌려주지 않으면 그 사이 옛 서버 값이 보여 "저장한 값이 사라졌다"로 읽힌다.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [INVOICE_TARGET_ORDERS_QUERY_KEY] }),
        queryClient.invalidateQueries({ queryKey: [ORDER_LIST_QUERY_KEY] }),
        queryClient.invalidateQueries({ queryKey: [HOME_ORDER_STATS_QUERY_KEY] }),
      ]),
  });
};
