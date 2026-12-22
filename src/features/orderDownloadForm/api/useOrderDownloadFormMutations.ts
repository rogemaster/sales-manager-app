import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ORDER_DOWNLOAD_FORMS_QUERY_KEY } from '../constant/queryKey.constant';
import { OrderDownloadFormWriteBody } from '../types/orderDownloadForm.types';
import { createOrderDownloadForm } from './createOrderDownloadForm';
import { updateOrderDownloadForm } from './updateOrderDownloadForm';
import { updateOrderDownloadFormStatus } from './updateOrderDownloadFormStatus';

// 다운로드 폼은 주문 데이터를 바꾸지 않으므로 폼 목록(관리 탭과 주문목록의 폼 선택지)만 다시 받는다.
const useInvalidateDownloadForms = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [ORDER_DOWNLOAD_FORMS_QUERY_KEY] });
};

export const useCreateOrderDownloadForm = () => {
  const invalidate = useInvalidateDownloadForms();
  return useMutation({
    mutationFn: (body: OrderDownloadFormWriteBody) => createOrderDownloadForm(body),
    onSuccess: invalidate,
  });
};

export const useUpdateOrderDownloadForm = () => {
  const invalidate = useInvalidateDownloadForms();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: OrderDownloadFormWriteBody }) => updateOrderDownloadForm(id, body),
    onSuccess: invalidate,
  });
};

export const useUpdateOrderDownloadFormStatus = () => {
  const invalidate = useInvalidateDownloadForms();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateOrderDownloadFormStatus([id], isActive),
    onSuccess: invalidate,
  });
};
