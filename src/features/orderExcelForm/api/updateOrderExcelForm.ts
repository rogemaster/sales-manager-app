import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderExcelForm, OrderExcelFormWriteBody } from '../types/orderExcelForm.types';

export const updateOrderExcelForm = async (
  id: string,
  body: OrderExcelFormWriteBody,
): Promise<{ form: OrderExcelForm }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/order-excel-forms/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(response, '엑셀폼 수정 실패');
  return response.json();
};
