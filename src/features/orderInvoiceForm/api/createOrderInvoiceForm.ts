import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderInvoiceForm, OrderInvoiceFormWriteBody } from '../types/orderInvoiceForm.types';

export const createOrderInvoiceForm = async (body: OrderInvoiceFormWriteBody): Promise<{ form: OrderInvoiceForm }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/order-invoice-forms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(response, '송장등록 폼 저장 실패');
  return response.json();
};
