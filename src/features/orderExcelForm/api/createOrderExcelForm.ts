import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderExcelForm, OrderExcelFormWriteBody } from '../types/orderExcelForm.types';

export const createOrderExcelForm = async (body: OrderExcelFormWriteBody): Promise<{ form: OrderExcelForm }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/order-excel-forms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(response, '엑셀폼 저장 실패');
  return response.json();
};
