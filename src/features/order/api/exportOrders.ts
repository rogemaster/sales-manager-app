import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { OrderSearchType, OrderView } from '../types/order.types';

/** 주문 엑셀 다운로드 대상 조회. 선택한 주문이 있으면 orderNumbers, 없으면 확정된 검색 조건을 보낸다. */
export const exportOrders = async (
  body: { orderNumbers: string[] } | { filters: OrderSearchType },
): Promise<{ orders: OrderView[] }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/orders/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  await throwIfNotOk(response, '주문 다운로드 실패');
  return response.json();
};
