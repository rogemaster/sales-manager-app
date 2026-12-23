import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderInvoiceForm } from '../types/orderInvoiceForm.types';

export const getOrderInvoiceForms = async (isActive: boolean): Promise<{ forms: OrderInvoiceForm[] }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/order-invoice-forms/list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive }),
  });
  await throwIfNotOk(response, '송장등록 폼 목록 조회 실패');
  return response.json();
};
