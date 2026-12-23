import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderInvoiceForm, OrderInvoiceFormWriteBody } from '../types/orderInvoiceForm.types';

export const updateOrderInvoiceForm = async (
  id: string,
  body: OrderInvoiceFormWriteBody,
): Promise<{ form: OrderInvoiceForm }> => {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL}/api/order-invoice-forms/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  await throwIfNotOk(response, '송장등록 폼 수정 실패');
  return response.json();
};
