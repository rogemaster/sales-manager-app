import { InvoiceSearchType, InvoiceTargetOrderList } from '../types/order.types';
import { throwIfNotOk } from '@/shared/utils/apiResponse';

export const getInvoiceTargetOrders = async (
  filters: InvoiceSearchType,
  page: number,
  pageSize: number = 20,
): Promise<InvoiceTargetOrderList> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/orders/invoice/list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filters, page, pageSize }),
  });

  await throwIfNotOk(response, '송장 대상 주문 조회 실패');
  return response.json();
};
