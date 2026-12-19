import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSetAtom } from 'jotai';
import { useAlert } from '@/hooks/useAlert';
import { buildBulkResultAlert } from '@/shared/utils/bulkResultAlert';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { selectedInvoiceOrdersAtom } from '../store/invoice.store';
import { sendOrderInvoices } from './sendOrderInvoices';
import { ORDER_LIST_ACTION_MUTATION_KEY } from './useBulkUpdateOrderStatus';
import { INVOICE_TARGET_ORDERS_QUERY_KEY, ORDER_LIST_QUERY_KEY } from '@/features/order/constant/queryKey.constant';
import { HOME_ORDER_STATS_QUERY_KEY } from '@/features/home/constant/queryKey.constant';

/**
 * 송장등록 화면의 송장전송. API는 주문목록과 같고(sendOrderInvoices), 비우는 선택·무효화할 목록이 달라 훅을 따로 둔다.
 * 콜백을 훅 단위에 두는 이유는 useBulkUpdateOrderStatus와 같다(몰 호출 중 화면을 떠나도 알림이 뜬다).
 */
export const useSendInvoiceTargetOrders = () => {
  const queryClient = useQueryClient();
  const setSelectedOrders = useSetAtom(selectedInvoiceOrdersAtom);
  const { showAlert } = useAlert();

  return useMutation({
    mutationKey: [ORDER_LIST_ACTION_MUTATION_KEY, 'invoiceScreenSend'],
    mutationFn: (orderNumbers: string[]) => sendOrderInvoices(orderNumbers),
    onSuccess: ({ successCount, failures }) => {
      setSelectedOrders([]);
      showAlert(buildBulkResultAlert('전송', successCount, failures));
    },
    onError: (error) => showAlert({ type: 'error', message: getErrorMessage(error, '송장전송 실패') }),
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
