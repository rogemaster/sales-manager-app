import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderExcelForm } from '../types/orderExcelForm.types';

export const getOrderExcelForms = async (isActive: boolean): Promise<{ forms: OrderExcelForm[] }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/order-excel-forms/list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive }),
  });
  await throwIfNotOk(response, '엑셀폼 목록 조회 실패');
  return response.json();
};
