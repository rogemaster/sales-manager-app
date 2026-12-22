import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderDownloadForm } from '../types/orderDownloadForm.types';

export const getOrderDownloadForms = async (isActive: boolean): Promise<{ forms: OrderDownloadForm[] }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/order-download-forms/list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive }),
  });
  await throwIfNotOk(response, '다운로드 폼 목록 조회 실패');
  return response.json();
};
