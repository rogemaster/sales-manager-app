import { useMutation, useQueryClient } from '@tanstack/react-query';
import { OrderExcelRowInput } from '@/features/orderExcelForm/util/orderExcelRow';
import { ORDER_LIST_QUERY_KEY } from '@/features/order/constant/queryKey.constant';
import { HOME_ORDER_STATS_QUERY_KEY } from '@/features/home/constant/queryKey.constant';
import { createOrder } from './createOrder';

/** 주문 직접 등록. 결과 알림·폼 초기화는 화면이 mutate 콜백에서 한다(폼 상태가 화면에 있다). */
export const useCreateOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ formId, order }: { formId: string; order: OrderExcelRowInput }) => createOrder(formId, order),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ORDER_LIST_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [HOME_ORDER_STATS_QUERY_KEY] });
    },
  });
};
