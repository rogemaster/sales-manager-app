import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ORDER_LIST_QUERY_KEY, ORDER_MALL_OPTIONS_QUERY_KEY } from '@/features/order/constant/queryKey.constant';
import { ORDER_EXCEL_FORMS_QUERY_KEY } from '../constant/queryKey.constant';
import { OrderExcelFormWriteBody } from '../types/orderExcelForm.types';
import { createOrderExcelForm } from './createOrderExcelForm';
import { updateOrderExcelForm } from './updateOrderExcelForm';
import { updateOrderExcelFormStatus } from './updateOrderExcelFormStatus';

/**
 * 폼 이름이 곧 쇼핑몰명이라, 폼이 바뀌면 주문 목록의 몰 이름과 쇼핑몰 필터 선택지도 다시 받는다.
 */
const useInvalidateFormQueries = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [ORDER_EXCEL_FORMS_QUERY_KEY, ORDER_MALL_OPTIONS_QUERY_KEY, ORDER_LIST_QUERY_KEY].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );
};

export const useCreateOrderExcelForm = () => {
  const invalidate = useInvalidateFormQueries();
  return useMutation({
    mutationFn: (body: OrderExcelFormWriteBody) => createOrderExcelForm(body),
    onSuccess: invalidate,
  });
};

export const useUpdateOrderExcelForm = () => {
  const invalidate = useInvalidateFormQueries();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: OrderExcelFormWriteBody }) => updateOrderExcelForm(id, body),
    onSuccess: invalidate,
  });
};

export const useUpdateOrderExcelFormStatus = () => {
  const invalidate = useInvalidateFormQueries();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateOrderExcelFormStatus([id], isActive),
    onSuccess: invalidate,
  });
};
