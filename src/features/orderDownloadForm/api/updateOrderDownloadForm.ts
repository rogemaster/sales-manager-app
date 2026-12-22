import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderDownloadForm, OrderDownloadFormWriteBody } from '../types/orderDownloadForm.types';

export const updateOrderDownloadForm = async (
  id: string,
  body: OrderDownloadFormWriteBody,
): Promise<{ form: OrderDownloadForm }> => {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL}/api/order-download-forms/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  await throwIfNotOk(response, '다운로드 폼 수정 실패');
  return response.json();
};
