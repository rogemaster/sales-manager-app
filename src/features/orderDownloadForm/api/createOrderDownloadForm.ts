import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderDownloadForm, OrderDownloadFormWriteBody } from '../types/orderDownloadForm.types';

export const createOrderDownloadForm = async (
  body: OrderDownloadFormWriteBody,
): Promise<{ form: OrderDownloadForm }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/order-download-forms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(response, '다운로드 폼 저장 실패');
  return response.json();
};
