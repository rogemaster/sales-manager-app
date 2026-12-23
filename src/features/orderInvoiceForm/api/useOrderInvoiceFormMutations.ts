import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ORDER_INVOICE_FORMS_QUERY_KEY } from '../constant/queryKey.constant';
import { OrderInvoiceFormWriteBody } from '../types/orderInvoiceForm.types';
import { createOrderInvoiceForm } from './createOrderInvoiceForm';
import { updateOrderInvoiceForm } from './updateOrderInvoiceForm';
import { updateOrderInvoiceFormStatus } from './updateOrderInvoiceFormStatus';

// 송장등록 폼은 주문 데이터를 바꾸지 않으므로 폼 목록(관리 탭과 송장등록 화면의 폼 선택지)만 다시 받는다.
const useInvalidateInvoiceForms = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [ORDER_INVOICE_FORMS_QUERY_KEY] });
};

export const useCreateOrderInvoiceForm = () => {
  const invalidate = useInvalidateInvoiceForms();
  return useMutation({
    mutationFn: (body: OrderInvoiceFormWriteBody) => createOrderInvoiceForm(body),
    onSuccess: invalidate,
  });
};

export const useUpdateOrderInvoiceForm = () => {
  const invalidate = useInvalidateInvoiceForms();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: OrderInvoiceFormWriteBody }) => updateOrderInvoiceForm(id, body),
    onSuccess: invalidate,
  });
};

export const useUpdateOrderInvoiceFormStatus = () => {
  const invalidate = useInvalidateInvoiceForms();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateOrderInvoiceFormStatus([id], isActive),
    onSuccess: invalidate,
  });
};
